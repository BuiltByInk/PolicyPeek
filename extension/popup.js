import { API_BASE_URL } from "./config.js";
import { BADGE_COPY, iconPathsFor } from "./badgeCopy.js";
import { findEntry, loadCatalog } from "./catalog.js";
import { lookUp } from "./lookup.js";
import { describePlan, fromCatalog, fromV1, isVerdict, PLAN_TABS, PLANS, snippetFor, stackUrl } from "./plans.js";
import { BLOCKED, loadPolicy, markTab, parsePolicy, POLICY_KEY, uncheckedRules, violation } from "./policy.js";

const badgeEl = document.getElementById("badge");
const statusEl = document.getElementById("status");
const actionsEl = document.getElementById("actions");
const plansEl = document.getElementById("plans");
const panelEl = document.getElementById("plan");
const linksEl = document.getElementById("links");
const bannerEl = document.getElementById("policy-banner");
const policyBox = document.getElementById("policy");
const policyStatus = document.getElementById("policy-status");

let policy = null;
// What the popup is showing: { tab, hostname, state, result }. result is null until known.
let current = null;

function renderBadge({ label, color, shape }) {
  badgeEl.textContent = label;
  badgeEl.className = `badge ${color} ${shape}`;
}

// Only meaningful for the activeTab-granted tab -- setIcon/setTitle scoped
// to tabId so we never touch the toolbar's default state for other tabs.
function setTabIcon(tabId, state) {
  chrome.action.setIcon({ tabId, path: iconPathsFor(state) });
}

/** Shows or clears the team policy banner, and marks the toolbar icon to match. */
function applyPolicy() {
  const why = current && violation(policy, current.hostname, current.result?.views);
  bannerEl.hidden = !why;
  bannerEl.replaceChildren(...(why ? [node("strong", { textContent: BLOCKED }), node("p", { textContent: why })] : []));
  if (current) markTab(current.tab.id, Boolean(why), BADGE_COPY[current.state].label).catch(() => {});
}

function showMessage(text) {
  statusEl.textContent = text;
}

function showDetails(on) {
  for (const el of [plansEl, panelEl, linksEl]) el.hidden = !on;
}

function clearActions() {
  actionsEl.replaceChildren();
}

// Short-TTL cache so reopening the popup on the same tab (e.g. after an SPA
// route change within the same domain) doesn't necessarily refetch --
// exact invalidation strategy flagged as an implementation detail in
// SCOPE.md, this is that detail. Session-only would also be defensible;
// TTL was picked so a stale "not in catalog" doesn't linger too long after
// a submission gets approved.
const CACHE_TTL_MS = 5 * 60 * 1000;

async function getCachedLookup(hostname) {
  const key = `lookup:${hostname}`;
  const result = await chrome.storage.local.get(key);
  const entry = result[key];
  // Version 0.2 cached another shape, without "result".
  if (entry && "result" in entry && Date.now() - entry.ts < CACHE_TTL_MS) return entry;
  return null;
}

async function setCachedLookup(hostname, entry) {
  const key = `lookup:${hostname}`;
  await chrome.storage.local.set({ [key]: { ...entry, ts: Date.now() } });
}

async function clearCachedLookup(hostname) {
  await chrome.storage.local.remove(`lookup:${hostname}`);
}

async function getHostnameForActiveTab() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab || !tab.url) return null;

  let url;
  try {
    url = new URL(tab.url);
  } catch {
    return null;
  }
  // Excludes chrome://, about:, file://, the new-tab page, etc. -- nothing
  // to check there, and no point sending them to the backend as "domains".
  if (url.protocol !== "http:" && url.protocol !== "https:") return null;

  return { tab, hostname: url.hostname };
}

function describeCheckError(status, error, reason) {
  const known = {
    invalid_domain: "That domain doesn't look valid.",
    missing_source_url: "Missing the page URL to submit.",
    invalid_source_url: "That page URL doesn't look valid.",
    source_url_domain_mismatch: "The current page isn't on this domain.",
    blocked_url: `That URL can't be fetched${reason ? `: ${reason}` : "."}`,
    fetch_failed: `Couldn't fetch that page${reason ? `: ${reason}` : "."}`,
    insert_failed: "Something went wrong saving this check.",
  };
  return known[error] || `Something went wrong (status ${status}).`;
}

function renderCheckButton(tab, hostname) {
  clearActions();

  const button = document.createElement("button");
  button.className = "primary";
  button.textContent = "Check this site";
  button.addEventListener("click", () => submitCheck(tab, hostname, button));
  actionsEl.appendChild(button);

  const hint = document.createElement("p");
  hint.className = "hint";
  hint.textContent = "For best results, click this from the site's privacy policy page.";
  actionsEl.appendChild(hint);
}

// After a new submission is accepted, ask the same public lookup the popup
// already uses whether it has published yet. A clean result publishes within
// seconds; anything else waits for a person, with no set time. matched_domain
// must equal the submitted host: lookup also matches parent domains, and a
// parent's verdict isn't this site's.
const POLL_INTERVAL_MS = 3000;
const POLL_TRIES = 10;

async function pollForPublished(hostname) {
  for (let i = 0; i < POLL_TRIES; i++) {
    await new Promise((resolve) => setTimeout(resolve, POLL_INTERVAL_MS));
    try {
      const res = await fetch(`${API_BASE_URL}/v1/lookup?domain=${encodeURIComponent(hostname)}`);
      if (!res.ok) continue;
      const data = await res.json();
      if (data.matched_domain === hostname && isVerdict(data.compliance_status)) return data;
    } catch {
      // A failed poll is just tried again.
    }
  }
  return null;
}

// Drops the query string and fragment before the URL leaves the browser.
// Those parts routinely carry session tokens, share links or personal
// identifiers, and this URL is stored and later shown as a public source link
// -- a privacy tool shouldn't be the thing that leaks them.
function urlWithoutQueryOrHash(rawUrl) {
  try {
    const url = new URL(rawUrl);
    url.search = "";
    url.hash = "";
    url.username = "";
    url.password = "";
    return url.toString();
  } catch {
    return rawUrl;
  }
}

// Submits the CURRENT tab's own URL as source_url, not a discovered policy
// link (out of MVP scope per SCOPE.md's "Non-goals") -- this also happens
// to be exactly what isSourceHostAllowedForDomain requires (source_url's
// host must equal or be a real subdomain of domain), so no extra
// client-side validation is needed to satisfy that check.
async function submitCheck(tab, hostname, button) {
  button.disabled = true;
  button.textContent = "Submitting…";

  let res;
  try {
    res = await fetch(`${API_BASE_URL}/v1/check`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ domain: hostname, source_url: urlWithoutQueryOrHash(tab.url) }),
    });
  } catch {
    clearActions();
    showMessage("Couldn't reach PolicyPeek to submit this check.");
    return;
  }

  const data = await res.json().catch(() => ({}));
  clearActions();

  // 202: queued. A clean extraction publishes itself within seconds, so poll
  // briefly for it; anything else waits for a person with no set time, and
  // we say so rather than promising one. The earlier "not in catalog" answer
  // is cached, so clear it or reopening the popup would show that stale state.
  // 202 with already_queued: this site was already submitted and is waiting
  // for a person. The API reused that check and didn't count this one.
  if (res.status === 202 && data.already_queued) {
    await clearCachedLookup(hostname);
    showMessage("This site has already been submitted and is waiting for review. Your daily check wasn't used. Reopen this popup later to see the verdict.");
    return;
  }

  if (res.status === 202) {
    await clearCachedLookup(hostname);
    showMessage("Submitted. Checking now. Some results publish within about a minute; a good verdict for a new tool is always checked by a person first.");
    const published = await pollForPublished(hostname);
    if (published) {
      const result = (await lookUp(hostname).catch(() => null)) ?? fromV1(published);
      await setCachedLookup(hostname, { result });
      showResult(tab, hostname, result);
      return;
    }
    showMessage("Submitted. No verdict yet. Some results appear within a minute; a good verdict for a new tool, and anything unclear, is checked by a person first, with no set time. Reopen this popup later to see it.");
    return;
  }

  if (data.error === "daily_capacity_reached") {
    showMessage("PolicyPeek has reached its check limit for today. Your own daily check is unused, so try again tomorrow.");
    return;
  }

  if (res.status === 429) {
    const resetText = data.resets_at
      ? ` It resets ${new Date(data.resets_at).toLocaleString()}.`
      : "";
    showMessage(`You've already used today's free check.${resetText}`);
    return;
  }

  showMessage(describeCheckError(res.status, data.error, data.reason));
}

// "19 Sep 2026" from a date; empty string if missing or unparseable.
function formatChecked(iso) {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
}

function showNotInCatalog(tab, hostname) {
  current = { tab, hostname, state: "not_in_catalog", result: null };
  renderBadge(BADGE_COPY.not_in_catalog);
  setTabIcon(tab.id, "not_in_catalog");
  showDetails(false);
  statusEl.replaceChildren(node("span", { className: "mono", textContent: hostname }), " isn't in the catalog yet.");
  renderCheckButton(tab, hostname);
  applyPolicy();
}

// The toolbar icon keeps the consumer verdict, as on the site. The badge in the
// popup follows the plan the person picks.
function showResult(tab, hostname, result) {
  const state = result.views.consumer_free.status;
  current = { tab, hostname, state, result };
  setTabIcon(tab.id, state);
  statusEl.replaceChildren(
    ...(result.name ? [node("strong", { className: "name", textContent: result.name })] : []),
    node("span", { className: "mono", textContent: hostname }),
  );
  clearActions();
  renderDetails(result);
  applyPolicy();
}

async function runLookup(tab, hostname) {
  const cached = await getCachedLookup(hostname);
  if (cached) {
    if (cached.result) showResult(tab, hostname, cached.result);
    else showNotInCatalog(tab, hostname);
    return;
  }

  current = { tab, hostname, state: "loading", result: null };
  renderBadge(BADGE_COPY.loading);
  setTabIcon(tab.id, "loading");
  showMessage("Checking…");
  clearActions();
  applyPolicy(); // A deny list needs no lookup.

  let result;
  try {
    result = await lookUp(hostname);
  } catch {
    showMessage("Couldn't get an answer from PolicyPeek. Try again in a moment.");
    return;
  }
  await setCachedLookup(hostname, { result });
  if (result) showResult(tab, hostname, result);
  else showNotInCatalog(tab, hostname);
}

// Everything from the catalog or the API goes in through textContent and checked
// https links. Nothing here parses markup.
function node(tag, props = {}, ...children) {
  const n = Object.assign(document.createElement(tag), props);
  n.append(...children);
  return n;
}
const linkTo = (href, text, className = "") => node("a", { href, className, textContent: text, target: "_blank", rel: "noopener noreferrer" });

const planTabs = Object.entries(PLANS).map(([plan, label], i, all) => {
  const tab = node("button", { type: "button", id: `tab-${plan}`, textContent: PLAN_TABS[plan] });
  tab.setAttribute("role", "tab");
  tab.setAttribute("aria-label", label);
  tab.setAttribute("aria-controls", "plan");
  tab.addEventListener("click", () => showPlan(plan));
  tab.addEventListener("keydown", (e) => {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (!step) return;
    e.preventDefault();
    showPlan(all[(i + step + all.length) % all.length][0], true);
  });
  return { plan, tab };
});
plansEl.append(...planTabs.map((t) => t.tab));

function showPlan(plan, focus) {
  for (const { plan: own, tab } of planTabs) {
    const on = own === plan;
    tab.setAttribute("aria-selected", String(on));
    tab.tabIndex = on ? 0 : -1;
    if (on && focus) tab.focus();
  }
  panelEl.setAttribute("aria-labelledby", `tab-${plan}`);

  const d = describePlan(current.result, plan);
  renderBadge(d.badge);
  const parts = [];
  if (d.facts.length) {
    parts.push(node("dl", {}, ...d.facts.map(([term, answer, href]) => node("div", {}, node("dt", { textContent: term }), node("dd", {}, href ? linkTo(href, answer) : answer)))));
  }
  if (d.optOutUrl) parts.push(linkTo(d.optOutUrl, "Opt out of training", "primary"));
  if (d.note) parts.push(node("p", { className: "hint", textContent: d.note }));
  if (d.quote) parts.push(node("blockquote", { textContent: d.quote }));
  const checked = formatChecked(d.checked);
  if (d.source) parts.push(node("p", { className: "hint" }, linkTo(d.source, "Source"), ...(checked ? [", checked ", node("span", { className: "mono", textContent: checked })] : [])));
  else if (checked) parts.push(node("p", { className: "hint", textContent: `Checked ${checked}` }));
  panelEl.replaceChildren(...parts);
}

function renderDetails(result) {
  const copy = node("button", { type: "button", className: "secondary", textContent: "Copy CLI / MCP lookup" });
  copy.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(snippetFor(result.domain));
      copy.textContent = "Copied";
    } catch {
      copy.textContent = "Copy failed";
    }
  });
  linksEl.replaceChildren(
    ...(result.via === "device" ? [moreFactsButton(result.domain)] : []),
    copy,
    linkTo(`https://getpolicypeek.com/tools/${encodeURIComponent(result.domain)}/`, "Open on PolicyPeek", "secondary"),
    linkTo(stackUrl(result.domain), "Open in your stack", "secondary"),
  );
  showDetails(true);
  showPlan(policy?.context ?? "consumer_free");
}

// A tool in the bundled list is shown without telling the API which site this is.
// The list has no DPA facts, so asking for them is the person's choice, and the
// button says what it sends.
function moreFactsButton(domain) {
  const button = node("button", { type: "button", className: "secondary", textContent: `Get DPA and latest facts (sends "${domain}" to PolicyPeek)` });
  button.addEventListener("click", async () => {
    button.disabled = true;
    const { tab, hostname } = current;
    const plan = planTabs.find((t) => t.tab.getAttribute("aria-selected") === "true").plan;
    const result = await lookUp(domain).catch(() => null);
    // v1 knows less than the bundled list, so it isn't an improvement.
    if (result?.via !== "v2") {
      button.textContent = "Couldn't get more facts. Try again later.";
      return;
    }
    await setCachedLookup(domain, { result });
    showResult(tab, hostname, result);
    showPlan(plan, true);
  });
  return button;
}

function showPolicyStatus(message) {
  const lines = message ? [message] : [];
  if (policy) {
    const { allow_domains = [], deny_domains = [] } = policy.rules ?? {};
    lines.push(`Active. Plan: ${PLANS[policy.context]}. Allowed: ${allow_domains.length}. Denied: ${deny_domains.length}.`);
    const unchecked = uncheckedRules(policy);
    if (unchecked.length) lines.push(`Not checked in the browser: ${unchecked.join(", ")}.`);
  }
  policyStatus.replaceChildren(...lines.map((l) => node("p", { className: "hint", textContent: l })));
  document.getElementById("policy-remove").hidden = !policy;
}

function setUpPolicy() {
  const refresh = (message) => {
    policyBox.value = policy ? JSON.stringify(policy, null, 2) : "";
    showPolicyStatus(message);
    if (current?.result) showPlan(policy?.context ?? "consumer_free");
    applyPolicy();
  };
  document.getElementById("policy-save").addEventListener("click", async () => {
    let next;
    try {
      next = parsePolicy(policyBox.value);
    } catch (err) {
      showPolicyStatus(`Not saved. ${err.message}`);
      return;
    }
    await chrome.storage.local.set({ [POLICY_KEY]: next });
    policy = next;
    refresh("Saved on this device.");
  });
  document.getElementById("policy-remove").addEventListener("click", async () => {
    await chrome.storage.local.remove(POLICY_KEY);
    policy = null;
    refresh("Policy removed.");
  });
  refresh();
}

async function setUpDailyUpdate() {
  const box = document.getElementById("daily");
  const { dailyUpdate = true } = await chrome.storage.local.get("dailyUpdate");
  box.checked = dailyUpdate;
  box.addEventListener("change", () => chrome.storage.local.set({ dailyUpdate: box.checked }));
}

(async function init() {
  setUpDailyUpdate();
  policy = await loadPolicy();
  setUpPolicy();
  const page = await getHostnameForActiveTab();
  if (!page) {
    badgeEl.hidden = true; // Nothing was checked, so there is no verdict to show.
    showMessage("PolicyPeek can't check this page.");
    return;
  }

  // A tool we already have is answered here, without telling the API.
  const entry = findEntry(await loadCatalog(), page.hostname);
  if (entry && isVerdict(entry.status)) {
    const cached = await getCachedLookup(entry.domain);
    showResult(page.tab, page.hostname, cached?.result ?? fromCatalog(entry));
    return;
  }
  await runLookup(page.tab, page.hostname);
})();

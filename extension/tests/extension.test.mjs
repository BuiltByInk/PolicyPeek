import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { beforeEach, describe, it } from "node:test";
import { aliasTarget as backendAliasTarget, CUSTOMER_HOSTS as BACKEND_CUSTOMER_HOSTS, DOMAIN_ALIASES as BACKEND_ALIASES } from "../../backend/src/domainAliases.ts";
import { aliasTarget, CUSTOMER_HOSTS, DOMAIN_ALIASES } from "../aliases.js";
import { matchesFor } from "../scripts/sync-manifest-matches.mjs";

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");
const catalog = JSON.parse(read("catalog-domains.json"));
const manifest = JSON.parse(read("manifest.json"));

const store = {};
const icons = [];
const titles = [];
const badges = [];
const requests = [];
const alarms = new Map();
let network;
const on = () => {
  const fns = [];
  return { addListener: (f) => fns.push(f), fns };
};
const events = { installed: on(), startup: on(), message: on(), changed: on(), alarm: on() };
globalThis.chrome = {
  runtime: { id: "ext", getURL: (p) => `chrome-extension://ext/${p}`, onInstalled: events.installed, onStartup: events.startup, onMessage: events.message },
  storage: {
    local: {
      get: async (k) => (k in store ? { [k]: store[k] } : {}),
      set: async (o) => void Object.assign(store, o),
    },
    onChanged: events.changed,
  },
  alarms: {
    onAlarm: events.alarm,
    get: async (n) => alarms.get(n),
    create: async (n, o) => void alarms.set(n, o),
    clear: async (n) => alarms.delete(n),
  },
  action: {
    setIcon: async (o) => void icons.push(o),
    setTitle: async (o) => void titles.push(o.title),
    setBadgeText: async (o) => void badges.push(o),
    setBadgeBackgroundColor: async () => {},
  },
};
globalThis.fetch = async (url, init) => {
  if (String(url).startsWith("chrome-extension://")) return Response.json(catalog);
  requests.push({ url: String(url), init });
  return network();
};
const { changedEntries, findEntry, loadCatalog, refreshCatalog, DATASET_URL } = await import("../catalog.js");
const { handlePage } = await import("../background.js");
const { describePlan, fromCatalog, snippetFor, stackUrl } = await import("../plans.js");
const { BLOCKED } = await import("../policy.js");

beforeEach(() => {
  for (const k of Object.keys(store)) delete store[k];
  for (const list of [icons, titles, badges, requests]) list.length = 0;
  alarms.clear();
  network = () => {
    throw new Error("no network expected");
  };
});
const page = (url) => handlePage({ id: "ext", url, tab: { id: 5 } });

describe("manifest", () => {
  it("runs only on named catalog domains, never everywhere", () => {
    const [script] = manifest.content_scripts;
    assert.deepEqual(script.matches, matchesFor(catalog));
    for (const m of [...script.matches, ...manifest.host_permissions]) assert.match(m, /^https:\/\/(\*\.)?[a-z0-9-]+(\.[a-z0-9-]+)+\/\*$/);
    for (const bad of ["<all_urls>", "*://*/*", "https://*/*", "http://"]) assert.ok(!read("manifest.json").includes(bad), bad);
    assert.ok(!script.matches.some((m) => /google\.com|microsoft\.com|amazon\.com/.test(m)), "shared domains are not one tool");
    assert.ok(!script.all_frames);
  });
  it("is version 0.3.0", () => assert.equal(manifest.version, "0.3.0"));
  it("asks for nothing beyond activeTab, storage and alarms", () => {
    assert.deepEqual([...manifest.permissions].sort(), ["activeTab", "alarms", "storage"]);
    assert.deepEqual(manifest.host_permissions, ["https://api.getpolicypeek.com/*"]);
  });
  it("refuses a wildcard in the catalog", () => {
    assert.throws(() => matchesFor({ domains: { "*": { match: true } } }));
    assert.throws(() => matchesFor({ domains: { "*.com": { match: true } } }));
  });
});

describe("visiting a page", () => {
  it("answers from the device, with the icon and no request", async () => {
    const info = await page("https://www.claude.com/some/path?q=private");
    assert.equal(info.entry.domain, "claude.com");
    assert.equal(info.badge.label, "Trains by default, you can opt out");
    assert.equal(info.api, "Doesn't train on your data");
    assert.equal((await page("https://otter.ai/")).api, "Not checked separately");
    assert.deepEqual([icons[0].tabId, icons[0].path[16]], [5, "icons/compliant_with_caveats-16.png"]);
    assert.deepEqual(requests, []);
    assert.deepEqual(store, {}, "no visit is recorded");
  });
  it("stays out of unknown sites, shared domains and other senders", async () => {
    assert.equal(await page("https://example.com/"), null);
    assert.equal(await page("https://mail.google.com/"), null);
    assert.equal(await page("https://notclaude.com/"), null);
    assert.equal(await handlePage({ id: "other", url: "https://claude.com/", tab: { id: 1 } }), null);
    assert.deepEqual(icons, []);
  });
  it("remembers a dismissed domain", async () => {
    store["dismissed:claude.com"] = true;
    assert.equal((await page("https://claude.com/")).dismissed, true);
    assert.equal((await page("https://notion.com/")).dismissed, false);
  });
  it("marks a tab that breaks the team policy, on the device", async () => {
    store.teamPolicy = { version: "1", context: "business_team", rules: { deny_domains: ["claude.com"] } };
    await page("https://claude.com/");
    await page("https://notion.com/");
    assert.deepEqual(badges, [{ tabId: 5, text: "!" }, { tabId: 5, text: "" }]);
    assert.equal(titles[0], BLOCKED);
    assert.match(titles[1], /^PolicyPeek: /);
    assert.deepEqual(requests, []);
  });
  it("has no network code in the content script", () => {
    assert.doesNotMatch(read("content.js"), /fetch\(|XMLHttpRequest|WebSocket|sendBeacon|innerHTML|location\b/);
  });
});

describe("domain aliases", () => {
  it("is the same map as the API's, and points only at single-product catalog entries", () => {
    assert.deepEqual(DOMAIN_ALIASES, BACKEND_ALIASES);
    for (const [alias, target] of Object.entries(DOMAIN_ALIASES)) {
      assert.equal(catalog.domains[target]?.match, true, `${target} is one tool`);
      assert.ok(!Object.hasOwn(catalog.domains, alias), `${alias} has its own entry, so drop the alias`);
      assert.ok(manifest.content_scripts[0].matches.includes(`https://*.${alias}/*`), alias);
    }
  });
  it("shows the catalog verdict on an alias site, on the device", async () => {
    for (const [url, domain] of [
      ["https://chatgpt.com/c/private", "openai.com"],
      ["https://claude.ai/new", "claude.com"],
      ["https://console.anthropic.com/", "claude.com"],
      ["https://www.perplexity.com/", "perplexity.ai"],
      ["https://www.notion.so/x", "notion.com"],
      ["https://duck.ai/", "duckduckgo.com"],
      ["https://poe.com/", "poe.com"],
    ]) {
      const info = await page(url);
      assert.equal(info?.entry.domain, domain, url);
      assert.equal(info.entry.name, catalog.domains[domain].name);
    }
    assert.deepEqual(requests, []);
    assert.deepEqual(store, {}, "no visit is recorded");
  });
  it("shows nothing on an app that one of Railway's customers runs", async () => {
    assert.deepEqual(CUSTOMER_HOSTS, BACKEND_CUSTOMER_HOSTS);
    assert.deepEqual(manifest.content_scripts[0].exclude_matches, CUSTOMER_HOSTS.map((h) => `https://*.${h}/*`));
    for (const host of ["up.railway.app", "shop.up.railway.app"]) {
      assert.equal(aliasTarget(host), null, host);
      assert.equal(backendAliasTarget(host), null, host);
      assert.ok(!(await page(`https://${host}/`)), host);
    }
    assert.equal(aliasTarget("railway.app"), "railway.com");
    assert.equal(aliasTarget("console.neon.tech"), "neon.com");
  });
  it("covers only the alias and its subdomains", () => {
    for (const host of ["notchatgpt.com", "chatgpt.com.evil.example", "claude.ai.example", "ai", "constructor", "character.ai"]) assert.equal(aliasTarget(host), null, host);
    assert.equal(aliasTarget("CHATGPT.com."), "openai.com");
  });
  it("prefers the host's own entry", () => {
    const domains = { ...catalog.domains, "chatgpt.com": { name: "Own" } };
    assert.equal(findEntry(domains, "chatgpt.com").name, "Own");
    assert.equal(findEntry({}, "chatgpt.com"), null);
  });
  it("finds the parent entry for shared-domain products, without a label on the page", async () => {
    for (const [host, domain] of [["gemini.google.com", "google.com"], ["aistudio.google.com", "google.com"], ["copilot.microsoft.com", "microsoft.com"]]) {
      const entry = findEntry(catalog.domains, host);
      assert.deepEqual([entry.domain, entry.status], [domain, "shared_domain_unverified"]);
      assert.equal(await page(`https://${host}/`), null);
    }
  });
  it("applies a team policy written for either name", async () => {
    const blocked = async (url, rules) => {
      badges.length = 0;
      store.teamPolicy = { version: "1", context: "consumer_free", rules };
      await page(url);
      return badges[0].text === "!";
    };
    assert.equal(await blocked("https://chatgpt.com/", { deny_domains: ["openai.com"] }), true);
    assert.equal(await blocked("https://chatgpt.com/", { deny_domains: ["chatgpt.com"] }), true);
    assert.equal(await blocked("https://openai.com/", { deny_domains: ["chatgpt.com"] }), false);
    const strict = { fail_on_status: ["compliant_with_caveats"] };
    assert.equal(await blocked("https://chatgpt.com/", strict), true);
    assert.equal(await blocked("https://chatgpt.com/", { ...strict, allow_domains: ["openai.com"] }), false);
  });
});

describe("daily update", () => {
  const row = (o) => ({ domain: "claude.com", verdict: "not_compliant", opt_out_url: "https://claude.com/x", opt_out_method: "m", source_url: "https://claude.com/p", last_verified_at: "2027-01-05", business_plan_note: null, ...o });

  it("is on by default, and stops when switched off", async () => {
    await events.installed.fns[0]();
    assert.equal(alarms.get("refresh-catalog").periodInMinutes, 1440);
    store.dailyUpdate = false;
    events.changed.fns[0]({ dailyUpdate: { newValue: false } }, "local");
    await new Promise((r) => setTimeout(r));
    assert.equal(alarms.size, 0);
  });
  it("downloads one fixed public file and uses what changed", async () => {
    network = () => Response.json({ version: "2027-01-05", tools: [row({})] });
    assert.equal(await refreshCatalog(), true);
    assert.equal(requests.length, 1);
    assert.equal(requests[0].url, DATASET_URL);
    assert.equal(requests[0].init.credentials, "omit");
    const entry = findEntry(await loadCatalog(), "claude.com");
    assert.deepEqual([entry.status, entry.quote, entry.checked, entry.match], ["not_compliant", null, "2027-01-05", true]);
    assert.ok(findEntry(await loadCatalog(), "notion.com").quote, "others keep their quote");
  });
  it("ignores bad rows, new domains and script links", () => {
    const base = catalog.domains;
    assert.deepEqual(changedEntries(base, [row({ domain: "evil.example" }), row({ domain: "__proto__" }), row({ verdict: "great" }), row({ last_verified_at: "soon" }), null, 5]), {});
    assert.deepEqual(changedEntries(base, "nope"), {});
    assert.equal(changedEntries(base, [row({ opt_out_url: "javascript:alert(1)" })])["claude.com"].opt_out_url, null);
  });
  it("prefers a newer extension over an older download", async () => {
    store.catalogUpdate = { version: "2020-01-01", domains: { "claude.com": { ...catalog.domains["claude.com"], status: "unrated" } } };
    assert.equal(findEntry(await loadCatalog(), "claude.com").status, "compliant_with_caveats");
  });
});

describe("popup details", () => {
  const entry = findEntry(catalog.domains, "claude.com");
  it("quotes the evidence, and gives no verdict for an unchecked plan", () => {
    const consumer = describePlan(fromCatalog(entry), "consumer_free");
    assert.ok(consumer.quote && consumer.source.startsWith("https://"));
    const unchecked = fromCatalog(findEntry(catalog.domains, "otter.ai"));
    for (const plan of ["paid_personal", "business_team", "api_sdk"]) assert.equal(describePlan(unchecked, plan).badge.label, "Not checked separately");
    const checked = describePlan(fromCatalog(entry), "api_sdk");
    assert.equal(checked.badge.label, "Doesn't train on your data");
    assert.ok(checked.quote && checked.source.startsWith("https://"));
  });
  it("builds the snippet and stack link", () => {
    assert.match(snippetFor("claude.com"), /^npx policypeek lookup claude\.com\n/);
    assert.equal(stackUrl("claude.com"), "https://getpolicypeek.com/stack/?add=claude.com");
  });
  it("keeps the API lookup and Check this site for sites not in the list", () => {
    const js = read("popup.js");
    assert.ok(js.indexOf("findEntry(await loadCatalog()") < js.lastIndexOf("await runLookup("));
    assert.match(js, /\/v1\/check/);
  });
  it("uses the site's badge wording", () => {
    const verdicts = readFileSync(new URL("../../frontend/src/verdicts.ts", import.meta.url), "utf8");
    for (const status of new Set(Object.values(catalog.domains).map((d) => d.status))) {
      const label = describePlan(fromCatalog({ ...entry, status }), "consumer_free").badge.label;
      assert.ok(verdicts.includes(`status: "${status}", label: "${label}"`), status);
    }
  });
});

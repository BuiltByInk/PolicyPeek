// Runs the real popup.js against a small stand-in for the DOM. It has no HTML
// parser: any use of innerHTML and friends throws, and text stays text.
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { describe, it } from "node:test";
import { evaluateContext } from "../../packages/core/src/evaluate.ts";

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");
const catalog = JSON.parse(read("catalog-domains.json"));
const { tools } = JSON.parse(readFileSync(new URL("../../packages/cli/src/data/catalog-snapshot.json", import.meta.url), "utf8"));

class El {
  constructor(tag) {
    Object.assign(this, { tag, children: [], attrs: {}, listeners: {}, hidden: false, value: "" });
  }
  append(...c) { this.children.push(...c); }
  appendChild(c) { this.children.push(c); }
  replaceChildren(...c) { this.children = c; }
  set textContent(t) { this.children = [String(t)]; }
  get textContent() { return this.children.map((c) => (typeof c === "string" ? c : c.textContent)).join(" "); }
  setAttribute(k, v) { this.attrs[k] = v; }
  getAttribute(k) { return this.attrs[k] ?? null; }
  addEventListener(type, f) { this.listeners[type] = f; }
  focus() {}
  all() { return [this, ...this.children.flatMap((c) => (typeof c === "string" ? [] : c.all()))]; }
}
for (const p of ["innerHTML", "outerHTML", "insertAdjacentHTML", "srcdoc"]) {
  const no = () => { throw new Error(`${p} used`); };
  Object.defineProperty(El.prototype, p, { get: no, set: no });
}
const tick = () => new Promise((r) => setTimeout(r, 5));
let run = 0;

/** Opens the popup on a page. `api` maps a path to its answer. */
async function open(url, { store = {}, api = {} } = {}) {
  const byId = Object.fromEntries([...read("popup.html").matchAll(/id="([\w-]+)"/g)].map(([, id]) => [id, new El("div")]));
  const requests = [];
  const badges = [];
  globalThis.document = { getElementById: (id) => byId[id] ?? null, createElement: (tag) => new El(tag) };
  globalThis.chrome = {
    runtime: { getURL: (p) => `chrome-extension://ext/${p}` },
    tabs: { query: async () => [{ id: 7, url }] },
    storage: { local: { get: async (k) => (k in store ? { [k]: store[k] } : {}), set: async (o) => void Object.assign(store, o), remove: async (k) => void delete store[k] } },
    action: { setIcon: async () => {}, setTitle: async () => {}, setBadgeText: async (o) => void badges.push(o.text), setBadgeBackgroundColor: async () => {} },
  };
  globalThis.fetch = async (u) => {
    if (String(u).startsWith("chrome-extension://")) return Response.json(catalog);
    requests.push(String(u));
    const { status = 200, body } = api[new URL(u).pathname] ?? { status: 500, body: {} };
    return Response.json(body, { status });
  };
  await import(`../popup.js?run=${run++}`);
  await tick();
  const click = async (el) => { await el.listeners.click(); await tick(); };
  return { byId, store, requests, badges, click, plan: (p) => click(byId.plans.children.find((t) => t.id === `tab-${p}`)) };
}
const answer = (t, host) => ({ body: { tool: { ...t, domain: host, matched_domain: t.domain }, evaluation: evaluateContext(t) } });
const known = (domain) => ({ body: { matched_domain: domain, name: "New", compliance_status: "not_compliant" } });
const claude = tools.find((t) => t.domain === "claude.com");

describe("popup", () => {
  it("switches plans on a listed site without a request", async () => {
    const p = await open("https://claude.com/chat/secret");
    assert.equal(p.byId.badge.textContent, "Trains by default, you can opt out");
    assert.deepEqual(p.byId.plans.children.map((t) => t.textContent), ["Free", "Paid", "Business", "API"]);
    assert.deepEqual(p.byId.plans.children.map((t) => t.getAttribute("aria-label")), ["Consumer Free", "Paid Personal", "Business & Team", "API"]);
    await p.plan("business_team");
    assert.equal(p.byId.badge.textContent, "Doesn't train on your data");
    assert.equal(p.byId.plans.children[2].getAttribute("aria-selected"), "true");
    await p.plan("paid_personal");
    assert.equal(p.byId.badge.textContent, "Not checked separately");
    assert.deepEqual(p.requests, []);
    assert.deepEqual(p.store, {}, "no visit is recorded");
  });
  it("shows the card and plan switcher on an alias site without a request", async () => {
    for (const [url, name] of [["https://chatgpt.com/c/secret", "ChatGPT"], ["https://claude.ai/chat/secret", "Claude"]]) {
      const p = await open(url);
      assert.equal(p.byId.status.textContent, `${name} ${new URL(url).hostname}`);
      assert.equal(p.byId.badge.textContent, "Trains by default, you can opt out");
      assert.equal(p.byId.plans.hidden, false);
      await p.plan("api_sdk");
      assert.equal(p.byId.badge.textContent, "Doesn't train on your data");
      assert.deepEqual([p.requests, p.store], [[], {}]);
    }
  });
  it("asks for more facts on a listed site only when clicked, and keeps the plan", async () => {
    const t = structuredClone(claude);
    t.tier_facts.business_team.dpa_available = "yes";
    const p = await open("https://www.claude.com/x", { api: { "/v1/lookup": known("claude.com"), "/v2/lookup": answer(t, "claude.com") } });
    await p.plan("business_team");
    const button = p.byId.links.children[0];
    assert.match(button.textContent, /sends "claude\.com" to PolicyPeek/);
    await p.click(button);
    assert.deepEqual(p.requests, ["v1", "v2"].map((v) => `https://api.getpolicypeek.com/${v}/lookup?domain=claude.com`));
    assert.match(p.byId.plan.textContent, /DPA Yes/);
    assert.equal(p.byId.plans.children[2].getAttribute("aria-selected"), "true");
  });
  it("looks up an unlisted site, and offers a check when it is unknown, without asking v2", async () => {
    const v1 = await open("https://app.new.example/", { api: { "/v1/lookup": known("new.example") } });
    assert.equal(v1.byId.badge.textContent, "Trains on your data, no opt-out");
    assert.deepEqual(v1.requests.map((r) => r.slice(29)), ["/v1/lookup?domain=app.new.example", "/v2/lookup?domain=new.example"]);
    const none = await open("https://new.example/", { api: { "/v1/lookup": { status: 404, body: { error: "not_found", domain: "new.example" } } } });
    assert.match(none.byId.actions.textContent, /Check this site/);
    assert.deepEqual(none.requests, ["https://api.getpolicypeek.com/v1/lookup?domain=new.example"]);
  });
  it("saves, applies and removes a team policy on the device", async () => {
    const p = await open("https://claude.com/");
    const banner = p.byId["policy-banner"];
    assert.equal(banner.hidden, true);
    p.byId.policy.value = '{"version":"1","rules":{"deny":["claude.com"]}}';
    await p.click(p.byId["policy-save"]);
    assert.match(p.byId["policy-status"].textContent, /Not saved\. Unknown rule "deny"/);
    assert.equal(p.store.teamPolicy, undefined);

    p.byId.policy.value = '{"version":"1","context":"business_team","rules":{"deny_domains":["claude.com"]}}';
    await p.click(p.byId["policy-save"]);
    assert.equal(banner.hidden, false);
    assert.match(banner.textContent, /^Blocked by your team's PolicyPeek policy claude\.com is on/);
    assert.equal(p.badges.at(-1), "!");
    assert.equal(p.byId.plans.children[2].getAttribute("aria-selected"), "true", "opens on the team's plan");

    await p.click(p.byId["policy-remove"]);
    assert.deepEqual([banner.hidden, p.badges.at(-1), p.store.teamPolicy], [true, "", undefined]);
    assert.deepEqual(p.requests, []);
  });
  it("shows a denied, unlisted site as blocked even when the API is down", async () => {
    const store = { teamPolicy: { version: "1", context: "api_sdk", rules: { deny_domains: ["new.example"] } } };
    const p = await open("https://new.example/", { store });
    assert.equal(p.byId["policy-banner"].hidden, false);
    assert.ok(p.requests.every((r) => r.endsWith("?domain=new.example")), "the policy is never sent");
  });
  it("keeps hostile API text as text and hostile links out", async () => {
    const evil = '<img src=x onerror="alert(1)">';
    const t = structuredClone(claude);
    Object.assign(t, { name: evil, summary: evil });
    t.policy_facts.business_plan_note = evil;
    t.policy_facts.opt_out_method = evil;
    t.policy_facts.opt_out_url = "javascript:alert(1)";
    t.policy_facts.source_url = "data:text/html,<script>alert(1)</script>";
    Object.assign(t.tier_facts.api_sdk, { dpa_available: "yes", dpa_url: "javascript:alert(1)", source_url: " javascript:alert(1)" });
    t.tier_facts.api_sdk.evidence = { trains_by_default: { quote: evil } };
    t.tier_facts.business_team = undefined;
    const p = await open("https://evil.example/", { api: { "/v1/lookup": known("evil.example"), "/v2/lookup": answer(t, "evil.example") } });
    assert.ok(p.byId.status.textContent.startsWith(evil));
    let seen = "";
    for (const plan of ["consumer_free", "paid_personal", "business_team", "api_sdk"]) {
      await p.plan(plan);
      seen += p.byId.plan.textContent;
      for (const el of Object.values(p.byId).flatMap((e) => e.all())) {
        assert.ok(!["img", "script", "iframe"].includes(el.tag));
        if (el.tag === "a") assert.match(el.href, /^https:\/\//);
      }
    }
    assert.ok(seen.split(evil).length > 3, "shown as plain text");
  });
  it("has no markup parsing, remote code or wider network access in any script", () => {
    for (const f of readdirSync(new URL("..", import.meta.url)).filter((n) => n.endsWith(".js"))) {
      assert.doesNotMatch(read(f), /innerHTML|outerHTML|insertAdjacentHTML|document\.write|srcdoc|\beval\(|new Function|DOMParser|sendBeacon|XMLHttpRequest|WebSocket/, f);
      for (const [url] of read(f).matchAll(/https:\/\/[\w.-]+/g)) assert.match(url, /^https:\/\/(api\.)?getpolicypeek\.com$/, f);
    }
    assert.doesNotMatch(read("policy.js"), /fetch\(|storage\.sync/);
  });
});

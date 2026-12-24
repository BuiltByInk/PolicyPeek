// Plans, the v2-then-v1 lookup and team policies. The verdict and preset tables are
// compared with packages/core, so the two can't drift apart unnoticed.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { beforeEach, describe, it } from "node:test";
import { evaluateContext, evaluatePolicyRules, POLICY_PRESETS } from "../../packages/core/src/evaluate.ts";
import { lookUp } from "../lookup.js";
import { describePlan, fromCatalog, fromV1, fromV2, PLANS } from "../plans.js";
import { parsePolicy, PRESETS, uncheckedRules, violation } from "../policy.js";

const json = (p) => JSON.parse(readFileSync(new URL(p, import.meta.url), "utf8"));
const { domains } = json("../catalog-domains.json");
const { tools } = json("../../packages/cli/src/data/catalog-snapshot.json");
const CONTEXTS = Object.keys(PLANS);
const v2Body = (tool, host = tool.domain) => ({ tool: { ...tool, domain: host, matched_domain: tool.domain }, evaluation: evaluateContext(tool, "consumer_free") });
const tool = (domain) => tools.find((t) => t.domain === domain);
const device = (domain) => fromCatalog({ domain, ...domains[domain] });

let requests;
let routes;
beforeEach(() => {
  requests = [];
  globalThis.fetch = async (url, init) => {
    const u = new URL(url);
    requests.push({ url: u, init });
    return routes[u.pathname]();
  };
});

describe("lookup", () => {
  const v1 = () => Response.json({ domain: "www.claude.com", matched_domain: "claude.com", name: "Claude", compliance_status: "compliant_with_caveats", last_checked_at: "2026-10-28T00:00:00Z" });
  const sent = () => requests.map((r) => r.url.pathname + r.url.search);

  it("asks v1 about the site, then v2 about the catalog domain only", async () => {
    routes = { "/v1/lookup": v1, "/v2/lookup": () => Response.json(v2Body(tool("claude.com"))) };
    const result = await lookUp("www.claude.com");
    assert.deepEqual([result.via, result.domain], ["v2", "claude.com"]);
    assert.equal(result.views.api_sdk.status, "compliant");
    assert.deepEqual(sent(), ["/v1/lookup?domain=www.claude.com", "/v2/lookup?domain=claude.com"]);
    for (const { init } of requests) assert.deepEqual([init.credentials, init.headers, init.method], ["omit", undefined, undefined], "a simple request, so no preflight");
  });
  const broken = {
    "has no v2 route": () => Response.json({ error: "not_found" }, { status: 404 }),
    "fails": () => new Response("oops", { status: 500 }),
    "is rate limited": () => Response.json({ error: "rate_limited" }, { status: 429 }),
    "is unreachable": () => {
      throw new TypeError("Failed to fetch");
    },
    "answers something else": () => Response.json({ tool: { compliance_status: "great" } }),
    "answers null": () => Response.json(null),
  };
  for (const [name, v2] of Object.entries(broken)) {
    it(`keeps the v1 result when v2 ${name}`, async () => {
      routes = { "/v2/lookup": v2, "/v1/lookup": v1 };
      const result = await lookUp("www.claude.com");
      assert.equal(result.via, "v1");
      assert.equal(describePlan(result, "consumer_free").badge.label, "Trains by default, you can opt out");
      assert.equal(describePlan(result, "api_sdk").badge.label, "Not checked separately");
    });
  }
  it("never asks v2 about a site v1 doesn't know, or when v1 doesn't answer", async () => {
    routes = { "/v1/lookup": () => Response.json({ error: "not_found", domain: "example.com" }, { status: 404 }) };
    assert.equal(await lookUp("example.com"), null);
    for (const fails of [broken.fails, broken["is unreachable"], broken["is rate limited"], broken["answers null"]]) {
      routes = { "/v1/lookup": fails };
      await assert.rejects(lookUp("example.com"));
    }
    assert.deepEqual(new Set(sent()), new Set(["/v1/lookup?domain=example.com"]));
  });
});

describe("plans", () => {
  it("gives the shared evaluator's verdict for every tool and plan, from both sources", () => {
    for (const t of tools) {
      const sources = [fromV2(v2Body(t)), ...(domains[t.domain] ? [device(t.domain)] : [])];
      for (const context of CONTEXTS) {
        const ev = evaluateContext(t, context);
        for (const s of sources) {
          assert.equal(s.views[context].status, ev.effective_status, `${t.domain} ${context} ${s.via}`);
          assert.equal(s.views[context].verified, ev.tier_verified || ev.effective_status === "shared_domain_unverified", `${t.domain} ${context} ${s.via}`);
        }
        const v = sources[0].views[context];
        if (v.verified) assert.deepEqual([v.trains, v.optOut, v.dpa], [ev.trains_by_default, ev.opt_out_available, ev.dpa_available], `${t.domain} ${context}`);
      }
    }
  });
  it("shows training, opt-out, DPA and source for the plan", () => {
    const t = structuredClone(tool("claude.com"));
    Object.assign(t.tier_facts.business_team, { dpa_available: "enterprise_only", dpa_url: "https://claude.com/dpa" });
    const d = describePlan(fromV2(v2Body(t)), "business_team");
    assert.deepEqual(d.facts, [["Trains by default", "No", null], ["Opt-out", "Not applicable", null], ["DPA", "Enterprise plans only", "https://claude.com/dpa"]]);
    assert.ok(d.source.startsWith("https://"));
    assert.equal(d.optOutUrl, null);
    assert.ok(describePlan(fromV2(v2Body(t)), "consumer_free").optOutUrl.startsWith("https://"));
  });
  it("doesn't call a fact unclear when the source just doesn't carry it", () => {
    const dpa = describePlan(device("claude.com"), "business_team").facts.find(([term]) => term === "DPA");
    assert.equal(dpa[1], "Not known here");
  });
  it("drops links that aren't https and values it doesn't know", () => {
    const t = structuredClone(tool("claude.com"));
    Object.assign(t.tier_facts.api_sdk, { source_url: "javascript:alert(1)", dpa_url: "data:text/html,x", opt_out_url: "http://x.example", dpa_available: "<b>yes</b>", trains_by_default: "nah" });
    const v = fromV2(v2Body(t)).views.api_sdk;
    assert.deepEqual([v.source, v.dpaUrl, v.optOutUrl, v.dpa, v.trains, v.status], [null, null, null, "unclear", "unclear", "unrated"]);
    assert.equal(fromV1({ compliance_status: "constructor" }), null);
  });
});

describe("team policy file", () => {
  const parse = (o) => parsePolicy(JSON.stringify(o));
  it("reads a CLI policy, with the CLI's default plan", () => {
    assert.equal(parse({ version: "1" }).context, "api_sdk");
    assert.equal(parse({ $schema: "x", version: "1", context: "business_team", preset: "strict-gdpr", rules: { deny_domains: ["x.ai"] }, ignore_paths: ["a"], custom_mappings: { a: "b.com" } }).context, "business_team");
  });
  it("refuses anything that would quietly weaken it", () => {
    for (const bad of [
      { version: "2" }, {}, [], null, { version: "1", deny_domains: ["x.ai"] }, { version: "1", rules: { deny_domain: ["x.ai"] } }, { version: "1", rules: null },
      { version: "1", rules: { deny_domains: "x.ai" } }, { version: "1", rules: { deny_domains: ["https://x.ai/"] } }, { version: "1", rules: { deny_domains: ["*.ai"] } },
      { version: "1", context: "toString" }, { version: "1", context: ["api_sdk"] }, { version: "1", preset: "lenient" }, { version: "1", rules: { fail_on_status: ["bad"] } },
    ]) assert.throws(() => parse(bad), Error, JSON.stringify(bad));
    for (const bad of ["", "{", '{"version":"1","__proto__":{}}', `"${"x".repeat(200_001)}"`]) assert.throws(() => parsePolicy(bad));
  });
  it("names the rules it can't check", () => {
    assert.deepEqual(uncheckedRules(parse({ version: "1" })), []);
    assert.deepEqual(uncheckedRules(parse({ version: "1", rules: { require_dpa: true, max_retention_days: 0 } })), ["DPA", "retention limit"]);
    assert.deepEqual(uncheckedRules(parse({ version: "1", preset: "strict-gdpr" })), ["vendors PolicyPeek hasn't rated", "DPA", "retention limit"]);
    assert.deepEqual(uncheckedRules(parse({ version: "1", preset: "strict-gdpr", rules: { max_retention_days: null, fail_on_unknown: false } })), ["DPA"]);
    assert.deepEqual(uncheckedRules(parse({ version: "1", preset: "dpa-required" })), ["DPA"]);
    assert.deepEqual(uncheckedRules(parse({ version: "1", preset: "dpa-required", context: "paid_personal" })), []);
    assert.deepEqual(uncheckedRules(parse({ version: "1", preset: "enterprise-audit" })), ["vendors PolicyPeek hasn't rated"]);
  });
});

describe("team policy matching", () => {
  const policy = (rules, more) => parsePolicy(JSON.stringify({ version: "1", rules, ...more }));
  it("does nothing without a policy", () => assert.equal(violation(null, "claude.com", device("claude.com").views), null));
  it("denies the domain and its subdomains, before any lookup", () => {
    const p = policy({ deny_domains: ["www.Example.com"] });
    for (const host of ["example.com", "chat.example.com", "EXAMPLE.com."]) assert.match(violation(p, host), /^example\.com is on your team's deny list/);
    for (const host of ["notexample.com", "example.com.evil.net", "com"]) assert.equal(violation(p, host), null);
  });
  it("lets deny win over allow, and allow win over the verdict", () => {
    const { views } = device("openai.com");
    const strict = { fail_on_status: [views.api_sdk.status] };
    assert.ok(violation(policy(strict), "openai.com", views));
    assert.equal(violation(policy({ ...strict, allow_domains: ["openai.com"] }), "chat.openai.com", views), null);
    assert.ok(violation(policy({ allow_domains: ["openai.com"], deny_domains: ["openai.com"] }), "openai.com", views));
  });
  it("judges the team's plan, not the consumer one", () => {
    const { views } = device("claude.com");
    const zero = { preset: "api-zero-training" };
    assert.equal(violation(policy({}, { ...zero, context: "business_team" }), "claude.com", views), null);
    assert.match(violation(policy({}, { ...zero, context: "consumer_free" }), "claude.com", views), /^Consumer Free plan: Trains by default/);
    assert.match(violation(policy({}, { ...zero, context: "paid_personal" }), "claude.com", views), /wasn't checked separately/);
  });
  it("doesn't judge a company-wide domain by its verdict", () => {
    const p = policy({}, { preset: "strict-gdpr" });
    assert.equal(violation(p, "mail.google.com", device("google.com").views), null);
    assert.ok(violation(policy({ deny_domains: ["google.com"] }), "mail.google.com"));
  });
  it("agrees with the CLI for every tool, preset and plan", () => {
    const checkable = /deny-domain|status-|unverified-tier/;
    for (const [preset, core] of Object.entries(POLICY_PRESETS)) {
      const own = PRESETS[preset];
      assert.ok(own, `the extension doesn't know ${preset}`);
      assert.deepEqual(own, { fail_on_status: core.fail_on_status, fail_on_unverified_tier: core.fail_on_unverified_tier });
      for (const context of CONTEXTS) {
        for (const t of tools.filter((x) => !x.shared_domain && domains[x.domain])) {
          const p = { version: "1", context, preset };
          const cli = evaluatePolicyRules([evaluateContext(t, context)], [], p).violations.some((v) => v.severity === "error" && checkable.test(v.rule_id));
          assert.equal(Boolean(violation(p, t.domain, device(t.domain).views)), cli, `${t.domain} ${preset} ${context}`);
        }
      }
    }
    // These two reach packages/core with PR #165. Once they are there, the loop above compares them too.
    const extra = Object.keys(PRESETS).filter((p) => !Object.hasOwn(POLICY_PRESETS, p));
    assert.ok(extra.every((p) => ["dpa-required", "enterprise-audit"].includes(p)), extra.join());
  });
});

import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { describe, it } from "node:test";
import { evaluateContext, evaluatePolicyRules, type PolicyConfig, type UsageContext } from "../../core/src/index.ts";
import { CATALOG_REGISTRY } from "../../core/src/registry/index.ts";
import { snapshotTools } from "../src/catalog.ts";
import { httpsUrl, planFixes, type VendorFix } from "../src/fix.ts";
import { CONTEXTS, validateConfig } from "../src/policy.ts";
import { run, SECRET, tempRepo } from "./helpers.ts";

const tools = snapshotTools();
const toolOf = (domain: string) => tools.find((t) => t.domain === domain)!;
const category = (domain: string) => CATALOG_REGISTRY.entries.find((e) => e.domain === domain)?.category;

/** Every catalog vendor at once, so the rules below hold for real data and not one example. */
function planAll(context: UsageContext, extra: Partial<PolicyConfig> = {}): VendorFix[] {
  const config: PolicyConfig = { version: "1", context, ...extra };
  const result = evaluatePolicyRules(tools.map((t) => evaluateContext(t, context)), [], config);
  return planFixes({ result, vendors: [], pbom: null as never, snapshotDate: null }, config);
}
const planOne = (domain: string, context: UsageContext, extra?: Partial<PolicyConfig>) => planAll(context, extra).find((f) => f.domain === domain)!;

describe("fix options, for every vendor in the catalog", () => {
  for (const context of CONTEXTS) {
    it(`are backed by the catalog on ${context}`, () => {
      const fixes = planAll(context);
      assert.ok(fixes.length > 0);
      for (const { domain, options } of fixes) {
        const tool = toolOf(domain);
        for (const p of options.upgrade_plans) {
          assert.notEqual(p.tier, context);
          const facts = tool.tier_facts[p.tier]!;
          assert.equal(facts.trains_by_default, "no", domain);
          assert.equal(p.quote, facts.evidence.trains_by_default!.quote);
          assert.ok(facts.evidence.trains_by_default!.url.includes(p.source_url));
          assert.ok(!tool.shared_domain);
        }
        if (options.opt_out) {
          assert.match(options.opt_out.url, /^https:\/\//);
          assert.notEqual(tool.opt_out_available, false, domain);
        }
        assert.ok(options.alternatives.length <= 3);
        for (const a of options.alternatives) {
          assert.notEqual(a.domain, domain);
          assert.equal(toolOf(a.domain).compliance_status, "compliant");
          assert.equal(category(a.domain), category(domain));
          assert.equal(a.policypeek_url, `https://getpolicypeek.com/tools/${a.domain}/`);
        }
      }
    });
  }

  it("shows the plan, quote and source of an upgrade", () => {
    const [plan, ...rest] = planOne("deepl.com", "consumer_free").options.upgrade_plans;
    assert.deepEqual(rest, []);
    assert.equal(plan!.tier, "business_team");
    assert.match(plan!.quote, /will not be used/);
    assert.equal(plan!.source_url, "https://www.deepl.com/en/privacy");
    assert.deepEqual(planOne("deepl.com", "business_team"), undefined);
  });

  it("does not offer a lower plan", () => {
    // v0 is verified on paid_personal only, which is not above business_team.
    assert.equal(planOne("v0.app", "consumer_free").options.upgrade_plans[0]!.tier, "paid_personal");
    assert.deepEqual(planOne("v0.app", "business_team").options.upgrade_plans, []);
  });

  it("does not offer an upgrade when training is not the problem", () => {
    const openai = planOne("openai.com", "api_sdk", { preset: "dpa-required" });
    assert.deepEqual(openai.violations.map((v) => v.rule_id), ["policypeek/require-dpa"]);
    assert.deepEqual([openai.options.upgrade_plans, openai.options.opt_out], [[], null]);
  });

  it("says when an opt-out was not checked for the plan, and skips a link that is not an opt-out", () => {
    assert.equal(planOne("openai.com", "consumer_free").options.opt_out!.verified_for_context, true);
    assert.match(planOne("openai.com", "consumer_free").options.opt_out!.method!, /Improve the model/);
    assert.equal(planOne("deepseek.com", "api_sdk").options.opt_out!.verified_for_context, false);
    assert.equal(planOne("mistral.ai", "api_sdk").options.opt_out!.verified_for_context, false);
    assert.ok(toolOf("replit.com").policy_facts!.opt_out_url);
    assert.equal(planOne("replit.com", "consumer_free").options.opt_out, null);
  });

  it("leaves denied vendors out of the alternatives, and marks those that fail the policy", () => {
    const denied = planOne("deepseek.com", "api_sdk").options.alternatives[0]!.domain;
    const rules = { deny_domains: [denied] };
    const names = planOne("deepseek.com", "api_sdk", { rules }).options.alternatives.map((a) => a.domain);
    assert.ok(names.length > 0 && !names.includes(denied));
    assert.ok(planOne("deepseek.com", "api_sdk").options.alternatives.every((a) => a.passes_policy));
    // strict-gdpr also wants a DPA for the plan, and only some of these vendors have one on file.
    const strict = ["deepseek.com", "arize.com"].flatMap((d) => planOne(d, "api_sdk", { preset: "strict-gdpr" }).options.alternatives);
    for (const a of strict) assert.equal(a.passes_policy, toolOf(a.domain).tier_facts.api_sdk?.dpa_available === "yes", a.domain);
    assert.ok(strict.some((a) => a.passes_policy) && strict.some((a) => !a.passes_policy));
  });

  it("offers no exception, upgrade or opt-out for a denied vendor", () => {
    const { options } = planOne("deepseek.com", "consumer_free", { rules: { deny_domains: ["deepseek.com"] } });
    assert.deepEqual([options.exception, options.opt_out, options.upgrade_plans], [null, null, []]);
  });

  it("accepts only plain https links", () => {
    for (const bad of ["http://a.example", "javascript:alert(1)", "https://u:p@a.example", "nope", "", null]) assert.equal(httpsUrl(bad), null);
    assert.equal(httpsUrl("https://a.example/x"), "https://a.example/x");
  });
});

describe("fix", () => {
  it("is deterministic, offline, changes nothing and leaks nothing", async (t) => {
    const dir = tempRepo(t);
    const before = readdirSync(dir).sort();
    for (const args of [[], ["--json"], ["--markdown"], ["--offline"]]) {
      const env = { POLICYPEEK_API_KEY: SECRET };
      const a = await run(dir, ["fix", ...args], { env });
      const b = await run(dir, ["fix", ...args], { env });
      assert.equal(a.code, 0, a.err);
      assert.equal(a.out, b.out);
      assert.equal(a.requests.length, 0);
      for (const s of [SECRET, "MY_PRIVATE_THING", "corp.internal"]) assert.ok(!(a.out + a.err).includes(s), `${args} leaks ${s}`);
    }
    assert.deepEqual(readdirSync(dir).sort(), before);
  });

  it("covers exactly the vendors that scan flags, failures first", async (t) => {
    const dir = tempRepo(t);
    const report = JSON.parse((await run(dir, ["fix", "--json"])).out);
    const scan = JSON.parse((await run(dir, ["scan", "--offline", "--format", "json"])).out);
    const domains = (list: { domain: string }[]) => [...new Set(list.map((v) => v.domain))].sort();
    assert.deepEqual(domains(report.vendors), domains(scan.violations));
    const severities = report.vendors.map((v: VendorFix) => v.severity);
    assert.deepEqual(severities, [...severities].sort());
    assert.equal(report.passed, false);
    const unknown = report.vendors.find((v: VendorFix) => v.domain === "mcp.unrated.example");
    assert.deepEqual([unknown.policypeek_url, unknown.options.alternatives], [null, []]);
  });

  it("gives an exception that works and keeps the existing ones", async (t) => {
    const dir = tempRepo(t, { "package.json": `{"dependencies":{"deepl-node":"1"}}` });
    const base = { version: "1", rules: { allow_domains: ["example.com"], require_dpa: false } };
    writeFileSync(join(dir, "policypeek.json"), JSON.stringify(base));
    const { vendors } = JSON.parse((await run(dir, ["fix", "--json"])).out);
    const { exception } = vendors[0].options;
    assert.deepEqual(exception, { rules: { allow_domains: ["example.com", "deepl.com"] } });
    const merged = { ...base, rules: { ...base.rules, ...exception.rules } };
    validateConfig(merged);
    writeFileSync(join(dir, "policypeek.json"), JSON.stringify(merged));
    assert.equal((await run(dir, ["scan", "--offline"])).code, 0);
    assert.match((await run(dir, ["fix"])).out, /Nothing to fix/);
  });

  it("prints all four options in both text formats", async (t) => {
    const dir = tempRepo(t, { "package.json": `{"dependencies":{"openai":"1"}}` });
    for (const args of [[], ["--markdown"]]) {
      const { out } = await run(dir, ["fix", "--context", "consumer_free", ...args]);
      for (const s of ["Business / team", "By default, we don't use inputs or outputs", "https://help.openai.com/en/articles/5722486", "Improve the model for everyone", "https://getpolicypeek.com/tools/abacus.ai/", '"allow_domains": [', "not legal advice"]) {
        assert.ok(out.includes(s), `${args} lacks ${s}`);
      }
    }
  });

  it("cannot be broken by a hostile file name", async (t) => {
    const dir = tempRepo(t, { "\u001b[2J`|](x)<img>\n## x/requirements.txt": "deepl\n" });
    const pretty = (await run(dir, ["fix"])).out;
    assert.ok(!pretty.includes("\u001b"));
    const { out } = await run(dir, ["fix", "--markdown"]);
    assert.ok(!out.includes("\u001b"));
    assert.equal(out.split("\n").filter((l) => l.startsWith("## ")).length, 1);
    const found = out.split("\n").filter((l) => l.startsWith("- Found in"));
    assert.equal(found.length, 1);
    assert.equal(found[0]!.split("`").length - 1, 2);
  });

  it("writes to --out, and refuses bad input", async (t) => {
    const dir = tempRepo(t);
    const r = await run(dir, ["fix", "--markdown", "--out", "fixes.md"]);
    assert.deepEqual([r.code, r.out], [0, ""]);
    assert.match(readFileSync(join(dir, "fixes.md"), "utf8"), /^# PolicyPeek fixes/);
    for (const bad of [["--json", "--markdown"], ["missing"], ["--context", "x"], ["--preset", "x"], ["--sign"], ["--config", "none.json"]]) {
      assert.equal((await run(dir, ["fix", ...bad])).code, 2, bad.join(" "));
    }
    assert.ok(!existsSync(join(dir, "policypeek.json")));
  });
});

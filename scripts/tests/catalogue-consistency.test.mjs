import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import { checkCatalogue, expectedVerdict } from "../lib/catalogue-consistency.mjs";

const ROOT = fileURLToPath(new URL("../..", import.meta.url));
const base = {
  name: "T", domain: "t.ai", compliance_status: "compliant_with_caveats", trains_on_user_data: true, opt_out_available: true,
  shared_domain: false, source_urls: ["https://t.ai/privacy"],
  policy_facts: { trains_by_default: "yes", opt_out_method: "Settings > Privacy", opt_out_available_on: "free", source_url: "https://t.ai/privacy" },
};
const checks = (t) => checkCatalogue([t]).map((f) => f.check);

test("a consistent card has no findings", () => assert.deepEqual(checks(base), []));

test("opt-out method listed but availability unclear", () => {
  assert.deepEqual(checks({ ...base, policy_facts: { ...base.policy_facts, opt_out_available_on: "unclear" } }), ["opt_out_listed_but_availability_unclear"]);
  // "None found" / "Not applicable" aren't methods.
  assert.deepEqual(checks({ ...base, compliance_status: "not_compliant", opt_out_available: false, policy_facts: { ...base.policy_facts, opt_out_method: "None found", opt_out_available_on: "unclear" } }), []);
});

test("training fields disagree (but not on company-wide cards, whose facts are unclear by design)", () => {
  assert.deepEqual(checks({ ...base, policy_facts: { ...base.policy_facts, trains_by_default: "no" } }), ["training_fields_disagree"]);
  assert.deepEqual(checks({ ...base, compliance_status: "shared_domain_unverified", shared_domain: true, policy_facts: { ...base.policy_facts, trains_by_default: "unclear" } }), []);
});

test("verdict disagrees with the training/opt-out flags", () => {
  assert.deepEqual(checks({ ...base, opt_out_available: null }), ["verdict_disagrees_with_training"]);
  assert.deepEqual(checks({ ...base, compliance_status: "compliant" }), ["verdict_disagrees_with_training"]);
  assert.deepEqual(checks({ ...base, compliance_status: "unrated", trains_on_user_data: null, opt_out_available: null, policy_facts: { ...base.policy_facts, trains_by_default: "unclear", opt_out_method: null } }), []);
});

test("definite verdict without a source", () => {
  assert.deepEqual(checks({ ...base, source_urls: [] }), ["verdict_without_source"]);
  assert.deepEqual(checks({ ...base, source_urls: ["not a url"] }), ["verdict_without_source"]);
  assert.deepEqual(checks({ ...base, policy_facts: { ...base.policy_facts, source_url: null } }), ["verdict_without_source"]);
  assert.deepEqual(checks({ ...base, compliance_status: "unrated", trains_on_user_data: null, opt_out_available: null, source_urls: [], policy_facts: null }), []);
});

test("expectedVerdict mirrors computeVerdict() in backend/src/rules.ts", () => {
  const rules = readFileSync(join(ROOT, "backend/src/rules.ts"), "utf8");
  const body = rules.slice(rules.indexOf("export function computeVerdict"), rules.indexOf("\n}", rules.indexOf("export function computeVerdict")));
  // If these lines change, update expectedVerdict() too.
  for (const line of [
    'if (opts?.sharedDomain) return "shared_domain_unverified";',
    'return detectNotAiTool(facts) ? "not_ai_tool" : "unrated";',
    'if (facts.trains_on_user_data === false) return "compliant";',
    'return facts.opt_out_available === true ? "compliant_with_caveats" : "not_compliant";',
  ]) assert.ok(body.includes(line), `rules.ts computeVerdict changed: ${line}`);
  assert.equal(expectedVerdict({ shared_domain: true, trains_on_user_data: false }), "shared_domain_unverified");
  assert.deepEqual(expectedVerdict({ trains_on_user_data: null }), ["unrated", "not_ai_tool"]);
  assert.equal(expectedVerdict({ trains_on_user_data: false }), "compliant");
  assert.equal(expectedVerdict({ trains_on_user_data: true, opt_out_available: true }), "compliant_with_caveats");
  assert.equal(expectedVerdict({ trains_on_user_data: true, opt_out_available: null }), "not_compliant");
});

test("CLI: fails on findings, --warn reports and exits 0, and it never writes tools.json", () => {
  const before = readFileSync(join(ROOT, "frontend/data/tools.json"), "utf8");
  const strict = spawnSync("node", ["scripts/check-catalogue-consistency.mjs"], { cwd: ROOT, encoding: "utf8" });
  const warn = spawnSync("node", ["scripts/check-catalogue-consistency.mjs", "--warn"], { cwd: ROOT, encoding: "utf8" });
  const found = checkCatalogue(JSON.parse(before)).length;
  assert.equal(strict.status, found ? 1 : 0);
  assert.equal(warn.status, 0);
  assert.equal(warn.stdout, strict.stdout);
  assert.equal(readFileSync(join(ROOT, "frontend/data/tools.json"), "utf8"), before);
});

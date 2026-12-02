// Catalogue consistency checks (2 Dec 2026): scripts/catalogue-consistency-lib.mjs
// and the CLI that predeploy-check.mjs runs. The checks only report; they never
// change card data.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { checkTool, checkCatalogue, isRealOptOutMethod } from "../../scripts/catalogue-consistency-lib.mjs";

const CLI = fileURLToPath(new URL("../../scripts/check-catalogue-consistency.mjs", import.meta.url));
const committed = JSON.parse(readFileSync(new URL("../data/tools.json", import.meta.url), "utf8"));

const facts = (over = {}) => ({
  trains_by_default: "yes", opt_out_method: "Settings > Data", opt_out_url: null, opt_out_available_on: "free",
  retention_period: null, retention_days: null, zero_data_retention_offered: "unclear", business_plan_differs: "unclear",
  business_plan_note: null, source_url: "https://example.com/privacy", last_verified_at: "2026-12-01", ...over,
});
const tool = (over = {}, pf = {}) => ({
  name: "Example", domain: "example.com", compliance_status: "compliant_with_caveats", trains_on_user_data: true,
  opt_out_available: true, source_urls: ["https://example.com/privacy"], policy_facts: facts(pf), ...over,
});
const codes = (t) => checkTool(t).map((i) => i.code).sort();

test("a consistent card passes every check", () => {
  assert.deepEqual(codes(tool()), []);
  assert.deepEqual(codes(tool({ compliance_status: "compliant", trains_on_user_data: false }, { trains_by_default: "no", opt_out_method: "Not applicable (does not train by default)", opt_out_available_on: "not_applicable" })), []);
  assert.deepEqual(codes(tool({ compliance_status: "unrated", trains_on_user_data: null, source_urls: [] }, { trains_by_default: "unclear", opt_out_method: null, opt_out_available_on: "unclear" })), []);
});

test("opt-out method listed with availability unclear fails; non-methods don't count", () => {
  assert.deepEqual(codes(tool({}, { opt_out_available_on: "unclear" })), ["opt_out_method_but_availability_unclear"]);
  for (const m of [null, "", "  ", "Not applicable (does not train by default)", "None found", "none"]) {
    assert.equal(isRealOptOutMethod(m), false, String(m));
    assert.deepEqual(codes(tool({}, { opt_out_method: m, opt_out_available_on: "unclear" })), [], String(m));
  }
});

test("trains_on_user_data and trains_by_default must agree (true/yes, false/no, null/unclear)", () => {
  assert.deepEqual(codes(tool({ compliance_status: "shared_domain_unverified" }, { trains_by_default: "unclear", opt_out_method: null, opt_out_available_on: "unclear" })), ["training_fields_disagree"]);
  assert.ok(codes(tool({ trains_on_user_data: false, compliance_status: "compliant" }, { trains_by_default: "yes" })).includes("training_fields_disagree"));
  assert.ok(codes(tool({ trains_on_user_data: null, compliance_status: "unrated" }, { trains_by_default: "no" })).includes("training_fields_disagree"));
});

test("the verdict must match the training fields the way rules.ts maps them", () => {
  // flag says no training but the badge says it trains
  assert.deepEqual(codes(tool({ trains_on_user_data: false }, { trains_by_default: "no" })), ["training_flag_vs_verdict", "trains_by_default_vs_verdict"]);
  // compliant but trains by default
  assert.deepEqual(codes(tool({ compliance_status: "compliant" })), ["training_flag_vs_verdict", "trains_by_default_vs_verdict"]);
  // unrated with a definite flag
  assert.ok(codes(tool({ compliance_status: "unrated" })).includes("training_flag_vs_verdict"));
  // shared_domain_unverified is a hard override in rules.ts: the flag isn't compared with it
  assert.ok(!codes(tool({ compliance_status: "shared_domain_unverified" })).includes("training_flag_vs_verdict"));
});

test("a verdict that rests on a vendor page needs a source", () => {
  for (const v of ["compliant_with_caveats", "not_compliant", "shared_domain_unverified"]) {
    const t = tool({ compliance_status: v, source_urls: [] }, { source_url: "" });
    assert.ok(codes(t).includes("verdict_without_source"), v);
  }
  assert.ok(!codes(tool({ source_urls: [] })).includes("verdict_without_source"), "policy_facts.source_url is enough");
  assert.ok(!codes(tool({ compliance_status: "not_ai_tool", trains_on_user_data: null, source_urls: [], policy_facts: null })).includes("verdict_without_source"));
});

// Known contradictions in the catalogue when the check was added (2 Dec 2026).
// Fixing one is fine (the list only shrinks); a new contradiction fails here.
// Remove an entry from this list when its card is fixed.
const KNOWN = new Set([
  "amazon.com training_fields_disagree", "google.com training_fields_disagree", "microsoft.com training_fields_disagree",
  ...["openai.com", "claude.com", "cursor.com", "deepseek.com", "elevenlabs.io", "figma.com", "freshdesk.com", "granola.ai",
    "heygen.com", "hubspot.com", "intercom.com", "jetbrains.com", "kimi.com", "kling.ai", "meshy.ai", "mistral.ai",
    "otter.ai", "photoroom.com", "slack.com", "zendesk.com"].map((d) => `${d} opt_out_method_but_availability_unclear`),
]);

test("the committed catalogue has no contradictions beyond the known list", () => {
  const found = checkCatalogue(committed).map((i) => `${i.domain} ${i.code}`);
  assert.deepEqual(found.filter((f) => !KNOWN.has(f)), []);
});

test("the CLI fails on contradictions, and --warn reports them without failing", () => {
  const strict = spawnSync("node", [CLI], { encoding: "utf8" });
  const warn = spawnSync("node", [CLI, "--warn"], { encoding: "utf8" });
  const issues = checkCatalogue(committed);
  assert.equal(strict.status, issues.length ? 1 : 0);
  assert.equal(warn.status, 0);
  for (const i of issues) assert.match(warn.stdout, new RegExp(i.domain.replace(/\./g, "\\.")));
  const json = JSON.parse(spawnSync("node", [CLI, "--json"], { encoding: "utf8" }).stdout);
  assert.deepEqual(json, issues);
});

test("the checks never modify the rows they read", () => {
  const copy = structuredClone(committed);
  checkCatalogue(copy);
  assert.deepEqual(copy, committed);
});

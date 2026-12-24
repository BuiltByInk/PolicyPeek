// Checks what the action produced for basic-app. Run by .github/workflows/action-smoke.yml
// from the repo root, with the step's outputs as JSON in ACTION_OUTPUTS.
//
// The policy allows one vendor, denies one and maps one to a domain that is in no
// catalog, so the findings stay the same when the catalog's verdicts change.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { schemaErrors } from "../../packages/cli/test/jsonSchema.ts";

const FIXTURE = "action/test-fixtures/basic-app";
const read = (path) => readFileSync(path, "utf8");
const json = (path) => JSON.parse(read(path));

assert.match(read("action/action.yml"), /^ {2}using: node24$/m);

const outputs = JSON.parse(process.env.ACTION_OUTPUTS ?? "{}");
const { "new-vendors-json": newVendors, ...rest } = outputs;
assert.deepEqual(rest, {
  passed: "false",
  "vendor-count": "3",
  "violation-count": "1",
  "sarif-path": "policypeek.sarif",
  "pbom-path": "ai-pbom.json",
});
// Which vendors are new depends on the base commit. That they could be compared does not.
if (process.env.GITHUB_EVENT_NAME === "pull_request") assert.ok(Array.isArray(JSON.parse(newVendors)));
else assert.equal(newVendors, "");

const sarif = json(outputs["sarif-path"]);
assert.deepEqual(schemaErrors(json("packages/cli/test/fixtures/sarif-schema-2.1.0.json"), sarif), []);
assert.equal(sarif.version, "2.1.0");
assert.equal(sarif.runs.length, 1);
assert.equal(sarif.runs[0].tool.driver.name, "PolicyPeek");

const manifest = read(`${FIXTURE}/package.json`).split("\n");
const at = (dependency) => `${FIXTURE}/package.json:${manifest.findIndex((l) => l.includes(`"${dependency}":`)) + 1}`;
const findings = sarif.runs[0].results.map((r) => ({
  rule: r.ruleId,
  level: r.level,
  at: r.locations.map(({ physicalLocation: p }) => `${p.artifactLocation.uri}:${p.region.startLine}`),
}));
assert.deepEqual(
  findings.sort((a, b) => a.rule.localeCompare(b.rule)),
  [
    { rule: "policypeek/deny-domain/openai.com", level: "error", at: [at("openai")] },
    { rule: "policypeek/unknown-vendor/unlisted-vendor.example", level: "note", at: [at("acme-llm-sdk")] },
  ],
);

const { payload } = json(outputs["pbom-path"]);
assert.equal(payload.policy_passed, false);
assert.deepEqual(payload.vendors.map((v) => v.domain), ["claude.com", "openai.com", "unlisted-vendor.example"]);

console.log(`Valid SARIF 2.1.0 with the expected findings:\n${findings.map((f) => `  ${f.level} ${f.rule} (${f.at})`).join("\n")}`);

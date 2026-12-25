import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, it } from "node:test";
import { auditVendors } from "../src/audit.ts";
import { offlineCatalog } from "../src/catalog.ts";
import { formatSarif } from "../src/formatters/sarif.ts";
import { schemaErrors } from "./jsonSchema.ts";
import { PASSING, REPO, run, tempRepo } from "./helpers.ts";

const SCHEMA = JSON.parse(readFileSync(join(import.meta.dirname, "fixtures/sarif-schema-2.1.0.json"), "utf8"));

interface Result {
  ruleId: string;
  ruleIndex: number;
  level: string;
  message: { text: string };
  locations: { physicalLocation: { artifactLocation: { uri: string }; region: { startLine: number } } }[];
}
interface Rule {
  id: string;
  helpUri: string;
  defaultConfiguration: { level: string };
}
async function sarif(dir: string, ...args: string[]) {
  const { out } = await run(dir, ["scan", ...args, "--offline", "--format", "sarif"]);
  const doc = JSON.parse(out);
  return { doc, results: doc.runs[0].results as Result[], rules: doc.runs[0].tool.driver.rules as Rule[] };
}

describe("SARIF", () => {
  it("is valid against the official 2.1.0 schema for every preset, and when nothing is found", async (t) => {
    for (const dir of [tempRepo(t), tempRepo(t, PASSING), tempRepo(t, { "README.md": "" })]) {
      for (const preset of ["startup-default", "api-zero-training", "strict-gdpr"]) {
        assert.deepEqual(schemaErrors(SCHEMA, (await sarif(dir, "--preset", preset)).doc), []);
      }
    }
  });

  it("the schema check does catch a broken document", async (t) => {
    const broken = async (change: (doc: any) => void) => {
      const { doc } = await sarif(tempRepo(t));
      change(doc);
      return schemaErrors(SCHEMA, doc);
    };
    assert.match((await broken((d) => (d.version = "2.0.0"))).join(), /2\.0\.0/);
    assert.match((await broken((d) => delete d.runs[0].tool.driver.name)).join(), /no name/);
    assert.match((await broken((d) => (d.runs[0].results[0].level = "info"))).join(), /info/);
    assert.match((await broken((d) => (d.runs[0].results[0].extra = 1))).join(), /extra/);
    assert.match((await broken((d) => (d.runs[0].results[0].locations[0].physicalLocation.region.startLine = 0))).join(), /too small/);
  });

  it("links each rule to the vendor's page, and an unlisted vendor to the catalog", async (t) => {
    const { results, rules } = await sarif(tempRepo(t), "--preset", "strict-gdpr");
    assert.equal(new Set(rules.map((r) => r.id)).size, rules.length);
    for (const r of results) {
      const rule = rules[r.ruleIndex]!;
      assert.equal(rule.id, r.ruleId);
      assert.equal(rule.defaultConfiguration.level, r.level);
      const domain = r.ruleId.split("/").at(-1);
      assert.equal(rule.helpUri, domain === "mcp.unrated.example" ? "https://getpolicypeek.com/tools/" : `https://getpolicypeek.com/tools/${domain}/`);
    }
    assert.ok(results.some((r) => r.ruleId === "policypeek/unknown-vendor/mcp.unrated.example"));
  });

  it("maps a failure to error, a warning to warning, and no answer to note", async () => {
    const source = (domain: string) => ({ domain, inferred_name: domain, inferred_context: "api_sdk" as const, sources: [{ ecosystem: "npm" as const, identifier: "x", file_path: "package.json", line: 1 }] });
    const audit = await auditVendors({
      vendors: ["deepl.com", "google.com", "never.example"].map(source),
      config: { version: "1", context: "consumer_free", rules: { fail_on_status: [] } },
      catalog: offlineCatalog,
      project: { name: "x" },
    });
    const v = audit.result.violations[0]!;
    audit.result.violations = [
      { ...v, rule_id: "policypeek/status-not_compliant", severity: "error" },
      { ...v, rule_id: "policypeek/status-compliant_with_caveats", severity: "warning" },
      { ...v, rule_id: "policypeek/status-unrated", severity: "warning" },
      { ...v, rule_id: "policypeek/status-shared_domain_unverified", severity: "warning" },
      { ...v, rule_id: "policypeek/unknown-vendor", severity: "warning" },
      { ...v, rule_id: "policypeek/unknown-vendor", domain: "other.example", severity: "error" },
    ];
    const levels = JSON.parse(formatSarif(audit, "0")).runs[0].results.map((r: Result) => r.level);
    assert.deepEqual(levels, ["error", "warning", "note", "note", "note", "error"]);
  });

  it("gives exact files and lines, relative to where the command runs", async (t) => {
    const files = { "infra/a b.tf": '\n\nvariable "replicate_api_token" {}\n', "infra/Dockerfile": "FROM node\nENV DEEPSEEK_API_KEY=x\n" };
    const places = (results: Result[]) =>
      results.flatMap((r) => r.locations.map(({ physicalLocation: p }) => `${p.artifactLocation.uri}:${p.region.startLine}`)).sort();
    const dir = tempRepo(t, files);
    const want = ["infra/Dockerfile:2", "infra/a%20b.tf:3"];
    assert.deepEqual(places((await sarif(dir)).results), want);
    assert.deepEqual(places((await sarif(dir, "infra")).results), want);
    assert.deepEqual(places((await sarif(join(dir, "infra"))).results), ["Dockerfile:2", "a%20b.tf:3"]);
    assert.deepEqual(places((await sarif(join(dir, "infra"), "..")).results), want);
  });

  it("reports the same locations as the scan for the main fixture", async (t) => {
    const { results } = await sarif(tempRepo(t), "--preset", "strict-gdpr");
    for (const r of results) {
      for (const { physicalLocation: p } of r.locations) {
        const row = REPO[p.artifactLocation.uri]?.split("\n")[p.region.startLine - 1];
        assert.ok(row?.trim(), `${p.artifactLocation.uri}:${p.region.startLine}`);
      }
    }
  });
});

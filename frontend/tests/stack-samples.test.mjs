// Sample stacks and the security questionnaire CSV on /stack/ (src/lib/stackSamples.ts, src/lib/stackCsv.ts).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { SAMPLE_STACKS } from "../src/lib/stackSamples.ts";
import { CSV_COLUMNS, csvCell, NOT_CHECKED, questionnaireCsv } from "../src/lib/stackCsv.ts";

const tools = JSON.parse(readFileSync(new URL("../data/tools.json", import.meta.url), "utf8"));
const labels = { compliant: "Doesn't train on your data", shared_domain_unverified: "Company-wide policy" };
const entry = (over = {}) => ({
  domain: "a.com", name: "A", effective_status: "compliant", tier_verified: true, trains_by_default: "no", opt_out_available: "not_applicable",
  zero_data_retention: "unclear", retention_days: null, dpa_available: "yes", dpa_url: null, eu_data_residency: "unclear",
  source_urls: ["https://a.com/privacy"], last_verified_at: "2026-12-01T10:00:00Z", ...over,
});
const lines = (entries, plan = "business_team") =>
  questionnaireCsv(entries.map((e) => e.domain), plan, { snapshot_date: null, contexts: { [plan]: entries } }, labels).split("\r\n");

test("every sample tool is a rated AI tool in the catalog", () => {
  const rated = new Set(tools.filter((t) => t.compliance_status !== "not_ai_tool").map((t) => t.domain));
  assert.deepEqual(SAMPLE_STACKS.map((s) => s.label), ["AI Coding Startup", "SaaS Operations Team", "Content & Media Team"]);
  for (const s of SAMPLE_STACKS) {
    assert.equal(new Set(s.domains).size, 5, s.id);
    for (const d of s.domains) assert.ok(rated.has(d), `${s.id}: ${d}`);
  }
});

test("cells that a spreadsheet would run as a formula get a leading quote", () => {
  for (const lead of ["=", "+", "-", "@", "\t"]) assert.equal(csvCell(`${lead}1`), `'${lead}1`);
  assert.equal(csvCell("\r=1"), `"'\r=1"`);
  assert.equal(csvCell('=HYPERLINK("https://evil.example","x")'), `"'=HYPERLINK(""https://evil.example"",""x"")"`);
  assert.equal(csvCell("a=b-c"), "a=b-c");
});

test("RFC 4180 quoting", () => {
  assert.equal(csvCell('a,"b"'), '"a,""b"""');
  assert.equal(csvCell("a\nb"), '"a\nb"');
  assert.equal(csvCell(null), "");
});

test("the CSV has the promised columns, CRLF line ends and only the picked tools", () => {
  assert.deepEqual(CSV_COLUMNS, ["Tool Name", "Domain", "Selected Plan", "Verdict", "Trains by Default", "Opt-Out Available", "DPA Available", "Source URL", "Last Verified Date"]);
  assert.deepEqual(lines([entry()]), [CSV_COLUMNS.join(","), "A,a.com,Business / team,Doesn't train on your data,No,Not applicable,Yes,https://a.com/privacy,2026-12-01", ""]);
  const csv = questionnaireCsv(["a.com"], "api_sdk", { snapshot_date: null, contexts: { api_sdk: [entry(), entry({ domain: "b.com" })] } }, labels);
  assert.ok(!csv.includes("b.com"));
  assert.match(lines([entry({ name: "=1+1" })])[1], /^'=1\+1,/);
});

test("a plan we didn't check never shows consumer answers as its own", () => {
  assert.equal(lines([entry({ tier_verified: false, dpa_available: "unclear" })])[1], `A,a.com,Business / team,${NOT_CHECKED}. Consumer verdict: Doesn't train on your data,${NOT_CHECKED},${NOT_CHECKED},Not on file,https://a.com/privacy,2026-12-01`);
  const shared = entry({ tier_verified: false, effective_status: "shared_domain_unverified", trains_by_default: "unclear", opt_out_available: "unclear", source_urls: ["javascript:alert(1)"], last_verified_at: null });
  assert.equal(lines([shared], "consumer_free")[1], "A,a.com,Consumer / free,Company-wide policy,Unclear,Unclear,Yes,Not on file,Not on file");
});

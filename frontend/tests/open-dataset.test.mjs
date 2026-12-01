// Open dataset (Phase 3, 30 Nov 2026): /data/policypeek.json, /data/policypeek.csv
// and the /data/ page with schema.org Dataset markup. Builds its own dist.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const FRONTEND = fileURLToPath(new URL("..", import.meta.url));
const tools = JSON.parse(readFileSync(join(FRONTEND, "data/tools.json"), "utf8"));
const EVIDENCE = JSON.parse(readFileSync(join(FRONTEND, "data/policy-facts-evidence.json"), "utf8"));
const ldBlocks = (h) => [...h.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].flatMap((m) => { const v = JSON.parse(m[1]); return Array.isArray(v) ? v : [v]; });
const included = tools.filter((t) => t.compliance_status !== "not_ai_tool" && t.policy_facts);
const FACT_KEYS = ["trains_by_default", "opt_out_method", "opt_out_url", "opt_out_available_on", "retention_period", "retention_days", "zero_data_retention_offered", "business_plan_differs", "business_plan_note", "source_url", "last_verified_at"];

// Minimal RFC 4180 parser (quoted fields, "" escapes, CRLF rows).
function parseCsv(s) {
  const rows = []; let row = [], cell = "", q = false;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (q) { if (c === '"' && s[i + 1] === '"') { cell += '"'; i++; } else if (c === '"') q = false; else cell += c; }
    else if (c === '"') q = true;
    else if (c === ",") { row.push(cell); cell = ""; }
    else if (c === "\r" && s[i + 1] === "\n") { row.push(cell); rows.push(row); row = []; cell = ""; i++; }
    else cell += c;
  }
  return rows;
}

let dist;
before(() => {
  dist = mkdtempSync(join(tmpdir(), "pp-data-test-"));
  const env = { ...process.env }; delete env.PUBLIC_CF_BEACON_TOKEN;
  execFileSync("npx", ["astro", "build", "--outDir", dist], { cwd: FRONTEND, env, stdio: "pipe" });
});
after(() => dist && rmSync(dist, { recursive: true, force: true }));

test("JSON: licence, citation, field list and one row per rated tool, values straight from tools.json", () => {
  const j = JSON.parse(readFileSync(join(dist, "data/policypeek.json"), "utf8"));
  assert.equal(j.license, "CC BY 4.0");
  assert.equal(j.license_url, "https://creativecommons.org/licenses/by/4.0/");
  assert.equal(j.citation, "Cite PolicyPeek (getpolicypeek.com)");
  assert.equal(j.record_count, included.length);
  assert.equal(j.tools.length, included.length);
  assert.deepEqual(j.fields.map((f) => f.name), Object.keys(j.tools[0]));
  for (const t of included) {
    const r = j.tools.find((x) => x.domain === t.domain);
    assert.ok(r, t.domain);
    for (const k of FACT_KEYS) assert.deepEqual(r[k], t.policy_facts[k], `${t.domain}.${k}`);
    assert.equal(r.verdict, t.compliance_status);
    assert.equal(r.verdict_label, j.verdict_codes[t.compliance_status]);
    assert.equal(r.tool_page, `https://getpolicypeek.com/tools/${t.domain}/`);
    assert.ok(r.source_url.startsWith("https://") && t.source_urls.includes(r.source_url), `${t.domain}: vendor source`);
    assert.match(r.last_verified_at, /^\d{4}-\d{2}-\d{2}$/);
  }
  assert.ok(!j.tools.some((r) => r.domain === "hancocyber.com"), "not_ai_tool rows are left out");
  assert.equal(j.date_modified, included.map((t) => t.policy_facts.last_verified_at).sort().at(-1), "modified = latest verification, not the build date");
});

test("no vendor quotes in the licensed files (they aren't ours to license)", () => {
  const blob = readFileSync(join(dist, "data/policypeek.json"), "utf8") + readFileSync(join(dist, "data/policypeek.csv"), "utf8");
  for (const ev of Object.values(EVIDENCE)) for (const e of Object.values(ev)) if (e.quote && e.quote.length > 40) assert.ok(!blob.includes(e.quote), e.quote.slice(0, 50));
});

test("CSV: same rows and columns as the JSON, RFC 4180, formula-safe", () => {
  const j = JSON.parse(readFileSync(join(dist, "data/policypeek.json"), "utf8"));
  const csv = readFileSync(join(dist, "data/policypeek.csv"), "utf8");
  const rows = parseCsv(csv);
  assert.deepEqual(rows[0], j.fields.map((f) => f.name));
  assert.equal(rows.length - 1, j.tools.length);
  for (const [i, r] of j.tools.entries()) {
    const cells = rows[i + 1];
    for (const [c, f] of j.fields.entries()) assert.equal(cells[c], r[f.name] == null ? "" : String(r[f.name]), `${r.domain}.${f.name}`);
  }
  for (const r of rows.slice(1)) for (const c of r) assert.doesNotMatch(c, /^[=+\-@]/);
});

test("/data/ page: downloads, licence, how to cite, every field explained, schema.org Dataset", () => {
  const h = readFileSync(join(dist, "data/index.html"), "utf8");
  assert.match(h, /href="\/data\/policypeek.json"/);
  assert.match(h, /href="\/data\/policypeek.csv"/);
  assert.match(h, /rel="license"/);
  assert.match(h, /Cite PolicyPeek \(getpolicypeek.com\)/);
  const j = JSON.parse(readFileSync(join(dist, "data/policypeek.json"), "utf8"));
  for (const f of j.fields) assert.match(h, new RegExp(`<code[^>]*>${f.name}</code>`), f.name);
  const ds = ldBlocks(h).find((b) => b["@type"] === "Dataset");
  assert.ok(ds);
  assert.equal(ds.license, "https://creativecommons.org/licenses/by/4.0/");
  assert.equal(ds.creator.name, "PolicyPeek");
  assert.deepEqual(ds.distribution.map((d) => [d.encodingFormat, d.contentUrl]), [["application/json", "https://getpolicypeek.com/data/policypeek.json"], ["text/csv", "https://getpolicypeek.com/data/policypeek.csv"]]);
  assert.equal(ds.variableMeasured.length, j.fields.length);
  assert.equal(ds.dateModified, j.date_modified);
  assert.ok(ds.description.length >= 50 && ds.name && ds.url === "https://getpolicypeek.com/data/");
});

test("headers: dataset files are readable cross-origin and skip the Pages function", () => {
  const hdr = readFileSync(join(FRONTEND, "public/_headers"), "utf8");
  assert.match(hdr, /\/data\/policypeek\.json\n  Content-Type: application\/json; charset=utf-8\n  Access-Control-Allow-Origin: \*/);
  assert.match(hdr, /\/data\/policypeek\.csv\n  Content-Type: text\/csv; charset=utf-8\n  Access-Control-Allow-Origin: \*/);
  const routes = JSON.parse(readFileSync(join(FRONTEND, "public/_routes.json"), "utf8"));
  assert.ok(routes.exclude.includes("/data/*.json") && routes.exclude.includes("/data/*.csv"));
});

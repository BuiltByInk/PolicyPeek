// Open dataset (Phase 3, 30 Nov 2026): /data/policypeek.json, /data/policypeek.csv
// and the /data/ page with schema.org Dataset markup. Builds its own dist.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, existsSync, readdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { runAstroBuild } from "./_helpers.mjs";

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

// Published dated snapshots are immutable (Elliot, 2 Dec 2026). A rename doesn't
// change the version date, so until the next dated snapshot the latest file may
// differ from this version's snapshot by display name only: same version, same
// fields, same domains, every other value equal. Rows may move only because a
// renamed tool sorts elsewhere. Returns the renamed domains.
function nameOnlyDiff(snapRows, latestRows, nameKey, domainKey) {
  const byDomain = (rows) => { const m = new Map(rows.map((r) => [r[domainKey], r])); assert.equal(m.size, rows.length, "duplicate domain"); return m; };
  const s = byDomain(snapRows), l = byDomain(latestRows);
  assert.deepEqual([...s.keys()].sort(), [...l.keys()].sort(), "same tools in snapshot and latest");
  const strip = (r) => { const c = Array.isArray(r) ? [...r] : { ...r }; c[nameKey] = null; return c; };
  const renamed = [];
  for (const [d, r] of s) {
    assert.deepEqual(strip(l.get(d)), strip(r), `${d}: only the name may differ`);
    if (r[nameKey] !== l.get(d)[nameKey]) renamed.push(d);
  }
  const order = (rows) => rows.map((r) => r[domainKey]).filter((d) => !renamed.includes(d));
  assert.deepEqual(order(latestRows), order(snapRows), "row order differs beyond the renamed tools");
  return renamed;
}
function assertSnapshotMatchesLatest(snapJson, latestJson, snapCsv, latestCsv) {
  if (snapJson.replace(/\r\n/g, "\n") === latestJson.replace(/\r\n/g, "\n") && snapCsv.replace(/\r\n/g, "\n") === latestCsv.replace(/\r\n/g, "\n")) return [];
  const sj = JSON.parse(snapJson), lj = JSON.parse(latestJson);
  assert.equal(lj.version, sj.version, "same version date");
  const { tools: st, ...sMeta } = sj; const { tools: lt, ...lMeta } = lj;
  assert.deepEqual(lMeta, sMeta, "snapshot metadata = latest");
  const renamedJson = nameOnlyDiff(st, lt, "name", "domain");
  const sc = parseCsv(snapCsv), lc = parseCsv(latestCsv);
  assert.deepEqual(lc[0], sc[0], "same CSV header");
  const ni = sc[0].indexOf("name"), di = sc[0].indexOf("domain");
  const renamedCsv = nameOnlyDiff(sc.slice(1), lc.slice(1), ni, di);
  assert.deepEqual(renamedCsv.sort(), renamedJson.slice().sort(), "CSV and JSON renames agree");
  assert.ok(renamedJson.length > 0, "files differ, but not in any name");
  return renamedJson;
}

test("name-only snapshot check: allows a rename, rejects any other difference", () => {
  const meta = { version: "2026-12-02" };
  const row = (name, domain, verdict = "compliant") => ({ name, domain, verdict });
  const snap = JSON.stringify({ ...meta, tools: [row("Alpha", "a.com"), row("Cursor", "cursor.com"), row("Zed", "z.com")] });
  const csv = (rows) => ["name,domain,verdict", ...rows.map((r) => `${r.name},${r.domain},${r.verdict}`), ""].join("\r\n");
  const snapCsv = csv(JSON.parse(snap).tools);
  const renamedRows = [row("Alpha", "a.com"), row("Grok Build", "cursor.com"), row("Zed", "z.com")];
  assert.deepEqual(assertSnapshotMatchesLatest(snap, JSON.stringify({ ...meta, tools: renamedRows }), snapCsv, csv(renamedRows)), ["cursor.com"]);
  const verdictChanged = [row("Alpha", "a.com"), row("Grok Build", "cursor.com", "not_compliant"), row("Zed", "z.com")];
  assert.throws(() => assertSnapshotMatchesLatest(snap, JSON.stringify({ ...meta, tools: verdictChanged }), snapCsv, csv(verdictChanged)));
  assert.throws(() => assertSnapshotMatchesLatest(snap, JSON.stringify({ version: "2026-12-03", tools: renamedRows }), snapCsv, csv(renamedRows)));
  const added = [...renamedRows, row("New", "new.com")];
  assert.throws(() => assertSnapshotMatchesLatest(snap, JSON.stringify({ ...meta, tools: added }), snapCsv, csv(added)));
});

let dist;
before(() => {
  dist = mkdtempSync(join(tmpdir(), "pp-data-test-"));
  const env = { ...process.env }; delete env.PUBLIC_CF_BEACON_TOKEN;
  runAstroBuild(dist, { cwd: FRONTEND, env, stdio: "pipe" });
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
  const FIRST = JSON.parse(readFileSync(join(FRONTEND, "data/first-published.json"), "utf8"));
  const expected = included.flatMap((t) => [t.policy_facts.last_verified_at, FIRST[t.domain] ?? ""]).filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d)).sort().at(-1);
  assert.equal(j.version, expected, "version = latest verified/first-published date in the data, not the build date");
  assert.equal(j.date_modified, j.version);
  assert.equal(j.snapshot_json, `https://getpolicypeek.com/data/policypeek-${j.version}.json`);
  assert.equal(j.snapshot_csv, `https://getpolicypeek.com/data/policypeek-${j.version}.csv`);
  assert.match(j.suggested_citation, new RegExp(`version ${j.version}\\. https://getpolicypeek\\.com/data/policypeek-${j.version}\\.csv\\. Licensed under CC BY 4\\.0\\.$`));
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
  assert.deepEqual(ds.distribution.map((d) => [d["@type"], d.encodingFormat, d.contentUrl]), [["DataDownload", "application/json", "https://getpolicypeek.com/data/policypeek.json"], ["DataDownload", "text/csv", "https://getpolicypeek.com/data/policypeek.csv"]]);
  assert.equal(ds.variableMeasured.length, j.fields.length);
  assert.equal(ds.dateModified, j.date_modified);
  assert.equal(ds.version, j.version);
  assert.equal(ds["@context"], "https://schema.org");
  assert.match(ds.datePublished, /^\d{4}-\d{2}-\d{2}$/);
  assert.ok(ds.datePublished <= ds.dateModified);
  for (const k of ["name", "description", "url", "license", "creator", "distribution", "version", "dateModified"]) assert.ok(ds[k], `Dataset.${k}`);
  assert.equal(ds.citation, j.suggested_citation);
  assert.ok(ds.description.length >= 50 && ds.name && ds.url === "https://getpolicypeek.com/data/");
});

test("headers: dataset files are readable cross-origin and skip the Pages function", () => {
  const hdr = readFileSync(join(FRONTEND, "public/_headers"), "utf8").replace(/\r\n/g, "\n");
  assert.match(hdr, /\/data\/policypeek\.json\n  Content-Type: application\/json; charset=utf-8\n  Access-Control-Allow-Origin: \*/);
  assert.match(hdr, /\/data\/policypeek\.csv\n  Content-Type: text\/csv; charset=utf-8\n  Access-Control-Allow-Origin: \*/);
  const routes = JSON.parse(readFileSync(join(FRONTEND, "public/_routes.json"), "utf8"));
  assert.ok(routes.exclude.includes("/data/*.json") && routes.exclude.includes("/data/*.csv"));
});

// ---- PR A (1 Dec 2026): dictionary, snapshots, stats, changelog, citation ----

const readDist = (p) => readFileSync(join(dist, p), "utf8");
const latestJson = () => JSON.parse(readDist("data/policypeek.json"));

test("data dictionary: every column with allowed values and meaning, in the JSON, the CSV and on the page", () => {
  const j = latestJson();
  const dict = parseCsv(readDist("data/policypeek-data-dictionary.csv"));
  assert.deepEqual(dict[0], ["field", "allowed_values", "meaning"]);
  assert.deepEqual(dict.slice(1).map((r) => r[0]), j.fields.map((f) => f.name));
  for (const [i, f] of j.fields.entries()) {
    assert.ok(f.allowed && f.description, f.name);
    assert.equal(dict[i + 1][1], f.codes ? f.codes.join(", ") : f.allowed);
    assert.equal(dict[i + 1][2], f.description);
  }
  // Allowed values listed for coded columns really cover the data.
  const coded = { trains_by_default: ["yes", "no", "unclear"], zero_data_retention_offered: ["yes", "no", "unclear"], business_plan_differs: ["yes", "no", "unclear"], opt_out_available_on: ["free", "paid", "business", "none", "not_applicable", "unclear"] };
  for (const [k, vals] of Object.entries(coded)) {
    const f = j.fields.find((x) => x.name === k);
    for (const v of vals) assert.ok(f.allowed.includes(v), `${k} lists ${v}`);
    for (const r of j.tools) assert.ok(vals.includes(r[k]), `${r.domain}.${k}=${r[k]}`);
  }
  const vf = j.fields.find((x) => x.name === "verdict");
  assert.deepEqual([...vf.codes].sort(), Object.keys(j.verdict_codes).sort());
  for (const r of j.tools) assert.ok(vf.codes.includes(r.verdict), r.domain);
  const h = readDist("data/index.html");
  assert.match(h, /href="\/data\/policypeek-data-dictionary.csv"/);
  for (const f of j.fields) assert.ok(h.includes(f.allowed.replace(/'/g, "&#39;")) || h.includes(f.allowed), `page lists allowed values for ${f.name}`);
});

test("dated snapshots: this version's files are served, committed and never rewritten, matching latest (or differing by display name only)", () => {
  const j = latestJson();
  const v = j.version;
  // Byte-identical, or (until the next dated snapshot) differing only in display names.
  assertSnapshotMatchesLatest(readDist(`data/policypeek-${v}.json`), readDist("data/policypeek.json"), readDist(`data/policypeek-${v}.csv`), readDist("data/policypeek.csv"));
  // The served snapshot is the committed file, never rewritten by the build.
  assert.equal(readDist(`data/policypeek-${v}.json`), readFileSync(join(FRONTEND, `public/data/policypeek-${v}.json`), "utf8"));
  assert.ok(existsSync(join(FRONTEND, `public/data/policypeek-${v}.json`)), "run node scripts/snapshot-dataset.mjs and commit");
  const h = readDist("data/index.html");
  assert.match(h, new RegExp(`href="/data/policypeek-${v}\\.json"`));
  assert.match(h, new RegExp(`href="/data/policypeek-${v}\\.csv"`));
  // Every committed snapshot is a well-formed, self-consistent dataset and is in the build.
  const snaps = readdirSync(join(FRONTEND, "public/data")).filter((f) => /^policypeek-\d{4}-\d{2}-\d{2}\.(json|csv)$/.test(f));
  for (const f of snaps) {
    assert.ok(existsSync(join(dist, "data", f)), `${f} served`);
    if (f.endsWith(".json")) {
      const s = JSON.parse(readFileSync(join(FRONTEND, "public/data", f), "utf8"));
      assert.equal(`policypeek-${s.version}.json`, f, "file name matches its version");
      assert.equal(s.record_count, s.tools.length);
      assert.ok(existsSync(join(FRONTEND, "public/data", f.replace(/\.json$/, ".csv"))), `${f} has a CSV twin`);
    }
  }
  // The "latest" URLs stay put.
  assert.ok(existsSync(join(dist, "data/policypeek.json")) && existsSync(join(dist, "data/policypeek.csv")));
  const hdr = readFileSync(join(FRONTEND, "public/_headers"), "utf8").replace(/\r\n/g, "\n");
  assert.match(hdr, /\/data\/policypeek-\*\n  Access-Control-Allow-Origin: \*/);
});

test("headline figures match the data and always show their denominator", () => {
  const j = latestJson();
  const N = j.tools.length;
  const n = (k, v) => j.tools.filter((r) => r[k] === v).length;
  const h = readDist("data/index.html").replace(/<[^>]+>/g, "");
  const expect = [
    [n("trains_by_default", "yes"), "tools say they train on your data by default"],
    [n("trains_by_default", "no"), "say they don't train on your data by default"],
    [n("trains_by_default", "unclear"), "the policy doesn't say clearly"],
    [n("opt_out_available_on", "free"), "offer an opt-out on every plan, including free"],
    [n("opt_out_available_on", "none"), "we found no opt-out"],
    [n("zero_data_retention_offered", "yes"), "state they offer zero data retention"],
    [n("business_plan_differs", "yes"), "say business or enterprise plans are treated differently"],
  ];
  const norm = (x) => x.replace(/&#39;|&apos;/g, "'");
  for (const [c, text] of expect) assert.ok(norm(h).includes(`${c} of ${N}`) && norm(h).includes(text), `${c} of ${N} ${text}`);
  assert.equal(n("trains_by_default", "yes") + n("trains_by_default", "no") + n("trains_by_default", "unclear"), N);
  for (const [code, lab] of Object.entries(j.verdict_codes)) {
    const c = j.tools.filter((r) => r.verdict === code).length;
    if (c) assert.ok(norm(h).includes(`${lab} ${c} of ${N}`), `${lab} ${c} of ${N}`);
  }
  // No hard-coded figure in the page source: every count is an expression.
  const src = readFileSync(join(FRONTEND, "src/pages/data/index.astro"), "utf8");
  assert.doesNotMatch(src, /\b\d+ of \d+\b/);
});

test("how to cite: CC BY 4.0 and a suggested citation pinned to the version", () => {
  const j = latestJson();
  const h = readDist("data/index.html");
  assert.match(h, /CC BY 4\.0/);
  assert.ok(h.includes(j.suggested_citation.replace(/&/g, "&amp;")), "suggested citation shown");
});

test("dataset changelog: from git history, newest first, latest counts match the data", () => {
  const log = JSON.parse(readFileSync(join(FRONTEND, "data/dataset-changelog.json"), "utf8"));
  assert.ok(log.length > 0);
  const dates = log.map((e) => e.date);
  assert.deepEqual(dates, [...dates].sort().reverse());
  assert.equal(new Set(dates).size, dates.length, "one entry per day");
  for (const e of log) {
    assert.match(e.commit, /^[0-9a-f]{7}$/);
    assert.ok(e.added.length || e.removed.length || e.moved.length || e.verdict_changes.length || e.facts_added || e.facts_updated, `${e.date} has a real change`);
  }
  const rated = tools.filter((t) => t.compliance_status !== "not_ai_tool");
  assert.equal(log[0].counts.rated_tools, rated.length, "latest entry = current catalogue: rerun scripts/build-dataset-changelog.mjs");
  const byV = {};
  for (const t of rated) byV[t.compliance_status] = (byV[t.compliance_status] ?? 0) + 1;
  assert.deepEqual(log[0].counts.by_verdict, Object.fromEntries(Object.entries(byV).sort()));
  const h = readDist("data/index.html");
  for (const e of log) assert.match(h, new RegExp(`datetime="${e.date}"`), e.date);
});

test("llms.txt lists the dataset, this version's snapshots and the citation", () => {
  const j = latestJson();
  const l = readDist("llms.txt");
  assert.match(l, /## Data\n/);
  assert.ok(l.includes(`https://getpolicypeek.com/data/policypeek-${j.version}.csv`));
  assert.ok(l.includes(`https://getpolicypeek.com/data/policypeek-data-dictionary.csv`));
  assert.ok(l.includes(j.suggested_citation));
  assert.ok(l.includes(`${j.tools.filter((r) => r.trains_by_default === "yes").length} of ${j.tools.length} train on your data by default`));
});

// ---- PR #97 (2 Dec 2026): moved catalogue keys and the catalogue/dataset count note ----

test("changelog script: a moved key is one move (plus any verdict change), not removed + added", async () => {
  const { diffDay } = await import("../../scripts/build-dataset-changelog.mjs");
  const prev = [
    { name: "v0", domain: "vercel.com", compliance_status: "shared_domain_unverified", policy_facts: { a: 1 } },
    { name: "Gone", domain: "gone.ai", compliance_status: "compliant" },
  ];
  const next = [
    { name: "v0", domain: "v0.app", compliance_status: "compliant_with_caveats", policy_facts: { a: 2 } },
    { name: "New", domain: "new.ai", compliance_status: "unrated" },
  ];
  const d = diffDay(prev, next);
  assert.deepEqual(d.moved, [{ tool: "v0", from: "vercel.com", to: "v0.app" }]);
  assert.deepEqual(d.added, ["New"]);
  assert.deepEqual(d.removed, ["Gone"]);
  assert.deepEqual(d.verdict_changes, [{ tool: "v0", from: "shared_domain_unverified", to: "compliant_with_caveats" }]);
  assert.equal(d.facts_updated, 1);
  // Ambiguous names are never paired.
  const amb = diffDay([{ name: "X", domain: "a.ai", compliance_status: "unrated" }], [{ name: "X", domain: "b.ai", compliance_status: "unrated" }, { name: "x", domain: "c.ai", compliance_status: "unrated" }]);
  assert.deepEqual(amb.moved, []);
  assert.deepEqual(amb.removed, ["X"]);
});

test("changelog: 2 Dec shows v0 moved to v0.app with its verdict change; 18 Aug shows Bolt.new moved", () => {
  const log = JSON.parse(readFileSync(join(FRONTEND, "data/dataset-changelog.json"), "utf8"));
  const dec2 = log.find((e) => e.date === "2026-12-02");
  assert.deepEqual(dec2.moved, [{ tool: "v0", from: "vercel.com", to: "v0.app" }]);
  assert.ok(!dec2.added.includes("v0") && !dec2.removed.includes("v0"));
  assert.deepEqual(dec2.added, ["Canva Magic Studio", "Descript", "Synthesia"]);
  assert.ok(dec2.verdict_changes.some((v) => v.tool === "v0" && v.from === "shared_domain_unverified" && v.to === "compliant_with_caveats"));
  const aug18 = log.find((e) => e.date === "2026-08-18");
  assert.deepEqual(aug18.moved, [{ tool: "Bolt.new", from: "stackblitz.com", to: "bolt.new" }]);
  assert.ok(!aug18.added.includes("Bolt.new") && !aug18.removed.includes("Bolt.new"));
  const h = readDist("data/index.html").replace(/<[^>]+>/g, "");
  assert.ok(h.includes("v0: moved to v0.app"));
  assert.ok(h.includes("v0: Company-wide policy → Trains by default, you can opt out"));
  assert.ok(h.includes("Bolt.new: moved to bolt.new"));
});

test("/data/ and llms.txt explain the catalogue vs dataset count, from the data", () => {
  const j = latestJson();
  const out = tools.filter((t) => t.compliance_status === "not_ai_tool" || !t.policy_facts);
  assert.equal(tools.length - out.length, j.tools.length);
  const line = `The catalogue lists ${tools.length} entries; the dataset has ${j.tools.length} because ${out.map((t) => t.domain).sort().join(", ")}`;
  const norm = (x) => x.replace(/&quot;|&#34;/g, '"').replace(/&#39;/g, "'");
  const h = norm(readDist("data/index.html").replace(/<[^>]+>/g, ""));
  assert.ok(h.includes(line), "page note");
  assert.ok(h.includes('rated "not an AI tool" and has no data-use facts, so it is excluded by design.'));
  const l = readDist("llms.txt");
  const data = l.slice(l.indexOf("## Data"), l.indexOf("\n## ", l.indexOf("## Data") + 5));
  assert.ok(data.includes(line), "llms.txt Data section note");
  // Counts in the note come from the data, never typed into the page source.
  assert.doesNotMatch(readFileSync(join(FRONTEND, "src/pages/data/index.astro"), "utf8"), /\b7[0-9] entries\b/);
});

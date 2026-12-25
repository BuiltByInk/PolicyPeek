// Local SQLite check of the tier facts chain: schema, migration, waves 1, 2 and 3 (25 Dec 2026).
// Never touches D1 or the network.
import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { evaluateContext } from "../../packages/core/src/index.ts";
import { buildRows } from "../../data-updates/2026-12-25-tier-facts-wave3/generate.mjs";
import { CHECKED } from "../../data-updates/2026-12-25-tier-facts-wave3/sources.mjs";

let DatabaseSync = null;
try {
  ({ DatabaseSync } = await import("node:sqlite"));
} catch {
  // Node builds without unflagged node:sqlite skip the SQLite tests below.
}
const skip = DatabaseSync ? false : "node:sqlite is not available";

const read = (p) => readFileSync(new URL(`../../${p}`, import.meta.url), "utf8");
const WAVE1 = "data-updates/2026-12-24-tier-facts";
const WAVE2 = "data-updates/2026-12-24-tier-facts-wave2";
const WAVE3 = "data-updates/2026-12-25-tier-facts-wave3";
const tools = JSON.parse(read("frontend/data/tools.json"));
const rows = buildRows();

function freshDb({ earlier = [WAVE1, WAVE2], without } = {}) {
  const db = new DatabaseSync(":memory:");
  db.exec("PRAGMA foreign_keys = ON");
  db.exec(read("backend/schema.sql"));
  db.exec(read("backend/migrations/2026-12-24-add-tool-tier-facts.sql"));
  const insert = db.prepare("INSERT INTO tools (domain, name, compliance_status, shared_domain) VALUES (?, ?, ?, ?)");
  for (const t of tools) if (t.domain !== without) insert.run(t.domain, t.name, t.compliance_status, t.shared_domain ? 1 : 0);
  for (const pkg of earlier) db.exec(read(`${pkg}/apply.sql`));
  return db;
}
const count = (db) => db.prepare("SELECT COUNT(*) n FROM tool_tier_facts").get().n;
const toolRows = (db) => JSON.stringify(db.prepare("SELECT * FROM tools ORDER BY id").all());
// updated_at is the only column a second apply may change.
const factRows = (db) =>
  JSON.stringify(db.prepare("SELECT * FROM tool_tier_facts ORDER BY tool_id, tier").all().map(({ updated_at: _, ...r }) => r));
function assertVerifies(db, pkg) {
  const checks = read(`${pkg}/verify.sql`).split(/;\s*\n/).filter((s) => /\bSELECT\b/.test(s)).map((s) => db.prepare(s).get());
  assert.equal(checks.length, 6);
  for (const c of checks) assert.equal(c.result, "ok", `${pkg}: ${JSON.stringify(c)}`);
}

test("wave 3 applies on top of waves 1 and 2, is idempotent, and rolls back exactly", { skip }, () => {
  const db = freshDb();
  const earlierFacts = factRows(db);
  const earlierCount = count(db);
  const toolsBefore = toolRows(db);

  db.exec(read(`${WAVE3}/apply.sql`));
  const once = factRows(db);
  assert.equal(count(db), earlierCount + rows.length);
  assertVerifies(db, WAVE3);

  db.exec(read(`${WAVE3}/apply.sql`));
  assert.equal(factRows(db), once);
  for (const pkg of [WAVE1, WAVE2, WAVE3]) assertVerifies(db, pkg);
  assert.equal(toolRows(db), toolsBefore);

  db.exec(read(`${WAVE3}/rollback.sql`));
  assert.equal(factRows(db), earlierFacts);
  for (const pkg of [WAVE1, WAVE2]) assertVerifies(db, pkg);
  db.exec(read(`${WAVE3}/rollback.sql`));
  assert.equal(factRows(db), earlierFacts);
  assert.equal(toolRows(db), toolsBefore);
});

test("rolling back waves 1 and 2 leaves wave 3 rows alone", { skip }, () => {
  const db = freshDb();
  db.exec(read(`${WAVE3}/apply.sql`));
  db.exec(read(`${WAVE2}/rollback.sql`));
  db.exec(read(`${WAVE1}/rollback.sql`));
  assert.equal(count(db), rows.length);
  assertVerifies(db, WAVE3);
});

test("guards stop wave 3 on a missing tool or a row another package owns", { skip }, () => {
  const { domain, tier } = rows[0];
  const missing = freshDb({ earlier: [], without: domain });
  assert.throws(() => missing.exec(read(`${WAVE3}/apply.sql`)), /malformed JSON/);
  assert.equal(count(missing), 0);

  const taken = freshDb({ earlier: [] });
  taken.prepare("INSERT INTO tool_tier_facts (tool_id, tier, source_url, last_verified_at) SELECT id, ?, 'https://example.com/', '2026-12-24' FROM tools WHERE domain = ?").run(tier, domain);
  assert.throws(() => taken.exec(read(`${WAVE3}/apply.sql`)), /malformed JSON/);
  assert.equal(count(taken), 1);
});

test("generated files match sources.mjs", () => {
  execFileSync(process.execPath, [new URL(`../../${WAVE3}/generate.mjs`, import.meta.url).pathname, "--check"], { stdio: "pipe" });
});

test("rows carry the real read date, skip shared domains, and never change a published verdict by default", () => {
  for (const r of rows) {
    const tool = tools.find((t) => t.domain === r.domain);
    assert.equal(r.last_verified_at, CHECKED);
    for (const e of Object.values(r.evidence)) assert.equal(e.checked, CHECKED);
    assert.ok(!tool.shared_domain);
    assert.notEqual(tool.compliance_status, "not_ai_tool");
    if (r.tier !== "consumer_free") continue;
    const ev = evaluateContext({ ...tool, matched_domain: tool.domain, tier_facts: { [r.tier]: r } }, r.tier);
    assert.equal(ev.effective_status, tool.compliance_status, r.domain);
  }
});

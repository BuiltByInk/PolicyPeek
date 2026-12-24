// Local SQLite check of the tier facts chain: schema, migration, wave 1, wave 2 (24 Dec 2026).
// Never touches D1 or the network.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { buildRows } from "../../data-updates/2026-12-24-tier-facts-wave2/generate.mjs";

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
const tools = JSON.parse(read("frontend/data/tools.json"));
const rows = buildRows();

function freshDb({ wave1 = true, without } = {}) {
  const db = new DatabaseSync(":memory:");
  db.exec("PRAGMA foreign_keys = ON");
  db.exec(read("backend/schema.sql"));
  db.exec(read("backend/migrations/2026-12-24-add-tool-tier-facts.sql"));
  const insert = db.prepare("INSERT INTO tools (domain, name, compliance_status, shared_domain) VALUES (?, ?, ?, ?)");
  for (const t of tools) if (t.domain !== without) insert.run(t.domain, t.name, t.compliance_status, t.shared_domain ? 1 : 0);
  if (wave1) db.exec(read(`${WAVE1}/apply.sql`));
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

test("wave 2 applies on top of wave 1, is idempotent, and rolls back exactly", { skip }, () => {
  const db = freshDb();
  const wave1Facts = factRows(db);
  const wave1Count = count(db);
  const toolsBefore = toolRows(db);

  db.exec(read(`${WAVE2}/apply.sql`));
  const once = factRows(db);
  assert.equal(count(db), wave1Count + rows.length);
  assertVerifies(db, WAVE2);

  db.exec(read(`${WAVE2}/apply.sql`));
  assert.equal(factRows(db), once);
  assertVerifies(db, WAVE2);
  assertVerifies(db, WAVE1);
  assert.equal(toolRows(db), toolsBefore);

  db.exec(read(`${WAVE2}/rollback.sql`));
  assert.equal(factRows(db), wave1Facts);
  assertVerifies(db, WAVE1);
  db.exec(read(`${WAVE2}/rollback.sql`));
  assert.equal(factRows(db), wave1Facts);
  assert.equal(toolRows(db), toolsBefore);
});

test("wave 1 rollback leaves wave 2 rows alone", { skip }, () => {
  const db = freshDb();
  db.exec(read(`${WAVE2}/apply.sql`));
  db.exec(read(`${WAVE1}/rollback.sql`));
  assert.equal(count(db), rows.length);
  assertVerifies(db, WAVE2);
});

test("guards stop wave 2 on a missing tool or a row another package owns", { skip }, () => {
  const { domain, tier } = rows[0];
  const missing = freshDb({ wave1: false, without: domain });
  assert.throws(() => missing.exec(read(`${WAVE2}/apply.sql`)), /malformed JSON/);
  assert.equal(count(missing), 0);

  const taken = freshDb({ wave1: false });
  taken.prepare("INSERT INTO tool_tier_facts (tool_id, tier, source_url, last_verified_at) SELECT id, ?, 'https://example.com/', '2026-12-24' FROM tools WHERE domain = ?").run(tier, domain);
  assert.throws(() => taken.exec(read(`${WAVE2}/apply.sql`)), /malformed JSON/);
  assert.equal(count(taken), 1);
});

test("rows are read on 24 December 2026 and never target a shared domain", () => {
  for (const r of rows) {
    assert.equal(r.last_verified_at, "2026-12-24");
    assert.ok(!tools.find((t) => t.domain === r.domain).shared_domain);
    for (const e of Object.values(r.evidence)) assert.equal(e.checked, "2026-12-24");
  }
});

// data-updates/2026-12-24-supabase-cohere-verdicts/: rules, apply, verify, guard and rollback, on local SQLite only.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { FILES, ROWS } from "../../data-updates/2026-12-24-supabase-cohere-verdicts/generate.mjs";
import { expectedVerdict } from "../lib/catalogue-consistency.mjs";

const read = (p) => readFileSync(new URL(`../../${p}`, import.meta.url), "utf8");
const sql = (name) => read(`data-updates/2026-12-24-supabase-cohere-verdicts/${name}`);
const ENRICH = read("data-updates/2026-12-23-wave1-facts-enrichment/apply.sql");
const bind = (o) => Object.values(o).map((v) => (typeof v === "boolean" ? Number(v) : Array.isArray(v) ? JSON.stringify(v) : v));

/** The two cards as reviewed, plus one that must never change. */
function seed() {
  const db = new DatabaseSync(":memory:");
  db.exec(read("backend/schema.sql"));
  const rows = { ...ROWS.before, "other.example": ROWS.before["supabase.com"] };
  for (const [domain, r] of Object.entries(rows)) {
    const c = Object.keys(r.card);
    const { lastInsertRowid } = db.prepare(`INSERT INTO tools (name, domain, ${c.join(", ")}) VALUES (?, ?, ${c.map(() => "?").join(", ")})`).run(domain, domain, ...bind(r.card));
    const f = Object.keys(r.facts);
    db.prepare(`INSERT INTO tool_policy_facts (tool_id, evidence, ${f.join(", ")}) VALUES (?, ?, ${f.map(() => "?").join(", ")})`).run(lastInsertRowid, JSON.stringify(r.evidence), ...bind(r.facts));
  }
  return db;
}
const run = (db, body) => {
  db.exec("BEGIN");
  try {
    db.exec(body);
    db.exec("COMMIT");
  } catch (e) {
    db.exec("ROLLBACK");
    throw e;
  }
};
const dump = (db) =>
  db.prepare("SELECT t.*, f.*, t.source_urls AS urls FROM tools t JOIN tool_policy_facts f ON f.tool_id = t.id ORDER BY t.id").all()
    .map(({ updated_at: _, evidence, source_urls: __, urls, ...r }) => ({ ...r, urls: JSON.parse(urls), evidence: JSON.parse(evidence) }));
const results = (db) => db.prepare(sql("verify.sql")).all().map((r) => r.result);

test("SQL files match rows.json, and the new verdicts are what rules.ts gives", () => {
  for (const [name, body] of Object.entries(FILES)) assert.equal(sql(name), body, name);
  for (const { card } of Object.values(ROWS.after)) assert.equal(card.compliance_status, expectedVerdict(card));
});

test("apply, verify, refuse a second run, roll back", () => {
  const db = seed();
  const before = dump(db);
  run(db, sql("apply.sql"));
  const after = dump(db);
  assert.deepEqual(results(db), ["ok", "ok", "ok"]);
  for (const r of after.slice(0, 2)) assert.deepEqual(r.evidence, ROWS.after[r.domain].evidence);
  assert.deepEqual(after[2], before[2]);

  assert.throws(() => run(db, sql("apply.sql")), /malformed JSON/);
  assert.deepEqual(dump(db), after);
  for (let i = 0; i < 2; i++) {
    run(db, sql("rollback.sql"));
    assert.deepEqual(dump(db), before);
  }
});

test("stops if either card changed since the review", () => {
  for (const domain of Object.keys(ROWS.before)) {
    const db = seed();
    db.prepare("UPDATE tools SET last_checked_at = '2026-12-25T00:00:00.000Z' WHERE domain = ?").run(domain);
    const changed = dump(db);
    assert.throws(() => run(db, sql("apply.sql")), /malformed JSON/);
    assert.deepEqual(dump(db), changed);
  }
});

test("keeps the retention period if the 23 December enrichment package ran first", () => {
  const db = seed();
  const update = ENRICH.split(";\n").find((s) => s.includes("UPDATE") && s.includes("domain = 'supabase.com'"));
  db.exec(update);
  const enriched = dump(db);
  run(db, sql("apply.sql"));
  const row = dump(db).find((r) => r.domain === "supabase.com");
  assert.equal(row.retention_days, 60);
  assert.ok(row.evidence.retention_period.quote);
  assert.deepEqual(results(db), ["ok", "ok", "ok"]);
  run(db, sql("rollback.sql"));
  assert.deepEqual(dump(db), enriched);
});

/** Local-only check: node --test data-updates/2026-12-24-tier-facts/package.test.mjs */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { test } from "node:test";
import { buildRows } from "./generate.mjs";

const root = new URL("../../", import.meta.url);
const read = (p) => readFileSync(new URL(p, root), "utf8");
const sql = (n) => readFileSync(new URL(n, import.meta.url), "utf8");
const tools = JSON.parse(read("frontend/data/tools.json"));
const rows = buildRows();

function freshDb({ skip } = {}) {
  const db = new DatabaseSync(":memory:");
  db.exec("PRAGMA foreign_keys = ON");
  db.exec(read("backend/schema.sql"));
  const insert = db.prepare("INSERT INTO tools (domain, name, compliance_status, shared_domain) VALUES (?, ?, ?, ?)");
  for (const t of tools) if (t.domain !== skip) insert.run(t.domain, t.name, t.compliance_status, t.shared_domain ? 1 : 0);
  return db;
}
const count = (db) => db.prepare("SELECT COUNT(*) n FROM tool_tier_facts").get().n;
const snapshot = (db) => JSON.stringify(db.prepare("SELECT * FROM tools ORDER BY id").all());
const verify = (db) =>
  sql("verify.sql").split(/;\s*\n/).filter((s) => /\bSELECT\b/.test(s)).map((s) => db.prepare(s).get());

test("apply is idempotent, verify passes, tools are untouched, rollback is exact", () => {
  const db = freshDb();
  const before = snapshot(db);
  db.exec(sql("apply.sql"));
  const once = JSON.stringify(db.prepare("SELECT tool_id, tier, evidence, trains_by_default FROM tool_tier_facts ORDER BY 1, 2").all());
  db.exec(sql("apply.sql"));
  assert.equal(JSON.stringify(db.prepare("SELECT tool_id, tier, evidence, trains_by_default FROM tool_tier_facts ORDER BY 1, 2").all()), once);
  assert.equal(count(db), rows.length);
  const checks = verify(db);
  assert.equal(checks.length, 6);
  for (const c of checks) assert.equal(c.result, "ok", JSON.stringify(c));

  // A row from elsewhere must survive the rollback.
  db.exec(`INSERT INTO tool_tier_facts (tool_id, tier, source_url, last_verified_at) SELECT id, 'api_sdk', 'https://example.com/', '2026-12-24' FROM tools WHERE domain = 'n8n.io'`);
  db.exec(sql("rollback.sql"));
  assert.equal(count(db), 1);
  assert.equal(snapshot(db), before);
});

test("guards stop the package on a missing tool or a row owned by someone else", () => {
  const missing = freshDb({ skip: "openai.com" });
  assert.throws(() => missing.exec(sql("apply.sql")), /malformed JSON/);
  assert.equal(count(missing), 0);

  const taken = freshDb();
  taken.exec(`INSERT INTO tool_tier_facts (tool_id, tier, source_url, last_verified_at) SELECT id, 'api_sdk', 'https://example.com/', '2026-12-24' FROM tools WHERE domain = 'openai.com'`);
  assert.throws(() => taken.exec(sql("apply.sql")), /malformed JSON/);
  assert.equal(count(taken), 1);
});

test("verify catches a claim whose evidence was removed", () => {
  const db = freshDb();
  db.exec(sql("apply.sql"));
  db.exec("UPDATE tool_tier_facts SET evidence = json_remove(evidence, '$.trains_by_default') WHERE tier = 'api_sdk'");
  assert.equal(verify(db).find((c) => c.check_name === "unsourced_claims").result, "FAIL");
});

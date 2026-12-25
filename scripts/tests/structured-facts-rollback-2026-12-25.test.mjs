// data-updates/2026-11-30-structured-facts/: apply on a database like live D1 (14 cards without a facts row),
// then roll back. Local SQLite only.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";

const read = (p) => readFileSync(new URL(`../../${p}`, import.meta.url), "utf8");
const sql = (name) => read(`data-updates/2026-11-30-structured-facts/${name}.sql`);
const MISSING = ["apollo.io", "asana.com", "cohere.com", "dust.tt", "harvey.ai", "raycast.com", "read.ai", "recraft.ai", "retool.com", "rev.com", "spellbook.com", "supabase.com", "tealhq.com", "wordtune.com"];
const rows = (db) => db.prepare("SELECT t.domain, f.* FROM tool_policy_facts f JOIN tools t ON t.id = f.tool_id ORDER BY 1").all().map(({ updated_at: _, ...r }) => ({ ...r }));

test("rollback removes only the rows apply adds, and never one edited since", () => {
  const db = new DatabaseSync(":memory:");
  db.exec(read("backend/schema.sql"));
  const tools = JSON.parse(read("frontend/data/tools.json"));
  const add = db.prepare("INSERT INTO tools (name, domain, compliance_status, source_urls) VALUES (?, ?, ?, ?)");
  for (const t of tools) add.run(t.name, t.domain, t.compliance_status, JSON.stringify(t.source_urls));
  db.exec(sql("apply"));
  const applied = rows(db);
  assert.equal(applied.length, tools.length);

  const gone = MISSING.map(() => "?").join(", ");
  db.prepare(`DELETE FROM tool_policy_facts WHERE tool_id IN (SELECT id FROM tools WHERE domain IN (${gone}))`).run(...MISSING);
  const live = rows(db);
  assert.equal(live.length, tools.length - MISSING.length);

  const strip = (list) => list.map(({ id: _, ...r }) => r);
  db.exec(sql("apply"));
  assert.deepEqual(strip(rows(db)), strip(applied));
  db.exec(sql("rollback"));
  db.exec(sql("rollback"));
  assert.deepEqual(strip(rows(db)), strip(live));

  db.exec(sql("apply"));
  db.exec("UPDATE tool_policy_facts SET opt_out_method = 'edited later' WHERE tool_id = (SELECT id FROM tools WHERE domain = 'rev.com')");
  db.exec(sql("rollback"));
  assert.deepEqual(rows(db).filter((r) => MISSING.includes(r.domain)).map((r) => r.domain), ["rev.com"]);
});

// data-updates/2026-12-29-canva-watcher-manual-check/: apply, verify, second run and rollback. Local SQLite only.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";

const read = (p) => readFileSync(new URL(`../../${p}`, import.meta.url), "utf8");
const sql = (name) => read(`data-updates/2026-12-29-canva-watcher-manual-check/${name}`);
const MIGRATIONS = "workers/policy-watcher/migrations";

/** Every watcher migration, then the package that added Canva, and Canva's live failure count and queue row. */
function freshDb() {
  const db = new DatabaseSync(":memory:");
  for (const f of readdirSync(new URL(`../../${MIGRATIONS}`, import.meta.url)).filter((f) => f.endsWith(".sql")).sort()) db.exec(read(`${MIGRATIONS}/${f}`));
  db.exec(read("data-updates/2026-12-01-new-tools-batch1/watch-targets.sql"));
  db.exec(`UPDATE watch_targets SET consecutive_failures = 27 WHERE tool_slug = 'canva.com';
    INSERT INTO elliot_queue (created_at, tool_slug, policy_url, failed_reason) VALUES ('2026-12-05T02:01:56.816Z', 'canva.com', 'https://www.canva.com/trust/privacy/', 'fetch_failed_3x')`);
  return db;
}
const all = (db, table) => db.prepare(`SELECT * FROM ${table} ORDER BY id`).all().map((r) => ({ ...r }));
const verify = (db) => sql("verify.sql").split(/;\s*(?:\n|$)/).filter((s) => /^SELECT/m.test(s)).map((s) => db.prepare(s).get().result);

test("apply switches off Canva's two pages and nothing else, and rollback restores them", () => {
  const db = freshDb();
  const before = all(db, "watch_targets");
  const queue = all(db, "elliot_queue");
  assert.equal(before.filter((r) => r.tool_slug === "canva.com" && r.active === 1).length, 2);
  assert.ok(before.some((r) => r.tool_slug !== "canva.com" && r.active === 1));
  assert.deepEqual(verify(db), ["FAIL", "FAIL"]);

  const expected = before.map((r) => (r.tool_slug === "canva.com" ? { ...r, active: 0 } : r));
  for (let i = 0; i < 2; i++) {
    db.exec(sql("apply.sql"));
    assert.deepEqual(all(db, "watch_targets"), expected);
    assert.deepEqual(verify(db), ["ok", "ok"]);
  }
  assert.deepEqual(all(db, "elliot_queue"), queue);

  for (let i = 0; i < 2; i++) {
    db.exec(sql("rollback.sql"));
    assert.deepEqual(all(db, "watch_targets"), before);
  }
});

test("it covers every page the Canva card cites", () => {
  const data = JSON.parse(read("frontend/data/tools.generated.json"));
  const card = (Array.isArray(data) ? data : data.tools).find((t) => t.domain === "canva.com");
  for (const url of card.source_urls) for (const f of ["apply.sql", "verify.sql", "rollback.sql"]) assert.ok(sql(f).includes(`'${url}'`), `${f}: ${url}`);
});

test("it can't run on policypeek-db", () => {
  const db = new DatabaseSync(":memory:");
  db.exec(read("backend/schema.sql"));
  for (const f of ["apply.sql", "rollback.sql"]) assert.throws(() => db.exec(sql(f)), /no such table: watch_targets/);
});

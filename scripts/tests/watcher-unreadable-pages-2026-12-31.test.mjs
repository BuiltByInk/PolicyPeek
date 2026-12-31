// data-updates/2026-12-31-watcher-unreadable-pages/: apply, verify, second run and rollback. Local SQLite only.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";

const read = (p) => readFileSync(new URL(`../../${p}`, import.meta.url), "utf8");
const sql = (name) => read(`data-updates/2026-12-31-watcher-unreadable-pages/${name}`);
const MIGRATIONS = "workers/policy-watcher/migrations";
const URLS = [...sql("apply.sql").matchAll(/tool_slug = '([^']+)' AND policy_url = '([^']+)'/g)].map((m) => [m[1], m[2]]);

test("apply switches off the six pages and nothing else, and rollback restores them", () => {
  const db = new DatabaseSync(":memory:");
  for (const f of readdirSync(new URL(`../../${MIGRATIONS}`, import.meta.url)).filter((f) => f.endsWith(".sql")).sort()) db.exec(read(`${MIGRATIONS}/${f}`));
  db.exec(read("data-updates/2026-12-29-watcher-sync-wave8-wave9/apply.sql"));
  const add = db.prepare("INSERT INTO watch_targets (tool_slug, policy_url, pinned_host, card_status, tool_name, active) VALUES (?, ?, ?, 'unclear', ?, 1)");
  for (const [slug, url] of URLS.filter(([s]) => s === "zendesk.com")) add.run(slug, url, new URL(url).hostname, slug);
  const rows = () => db.prepare("SELECT * FROM watch_targets ORDER BY id").all().map((r) => ({ ...r }));
  const verify = () => db.prepare(sql("verify.sql")).get().result;
  const before = rows();
  const urls = new Set(URLS.map(([, u]) => u));
  assert.equal(before.filter((r) => urls.has(r.policy_url) && r.active === 1).length, 6);
  assert.equal(verify(), "FAIL");
  for (let i = 0; i < 2; i++) {
    db.exec(sql("apply.sql"));
    assert.deepEqual(rows(), before.map((r) => (urls.has(r.policy_url) ? { ...r, active: 0 } : r)));
    assert.equal(verify(), "ok");
  }
  for (let i = 0; i < 2; i++) {
    db.exec(sql("rollback.sql"));
    assert.deepEqual(rows(), before);
  }
});

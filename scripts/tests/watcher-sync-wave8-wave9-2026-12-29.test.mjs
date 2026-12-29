// data-updates/2026-12-29-watcher-sync-wave8-wave9/: watcher migrations, apply, verify, second run and rollback. Local SQLite only.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { FILES, OTHER_PAGE, PACKAGES, SWITCHED_OFF, TARGETS } from "../../data-updates/2026-12-29-watcher-sync-wave8-wave9/generate.mjs";

const read = (p) => readFileSync(new URL(`../../${p}`, import.meta.url), "utf8");
const DIR = "data-updates/2026-12-29-watcher-sync-wave8-wave9";
const sql = (name) => read(`${DIR}/${name}`);
const MIGRATIONS = "workers/policy-watcher/migrations";

/** Every watcher migration, then rows like the live ones: another tool, and the vercel.com page v0 used to have. */
function freshDb() {
  const db = new DatabaseSync(":memory:");
  for (const f of readdirSync(new URL(`../../${MIGRATIONS}`, import.meta.url)).filter((f) => f.endsWith(".sql")).sort()) db.exec(read(`${MIGRATIONS}/${f}`));
  db.exec(`INSERT INTO watch_targets (tool_slug, policy_url, pinned_host, card_status, tool_name, active) VALUES
    ('windsurf.com', 'https://docs.devin.ai/admin/security', 'docs.devin.ai', 'compliant_with_caveats', 'Windsurf', 1),
    ('vercel.com', 'https://vercel.com/legal/privacy-notice', 'vercel.com', 'compliant_with_caveats', 'v0', 0)`);
  return db;
}
/** One file is all or nothing, as on D1. */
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
const rows = (db) => db.prepare("SELECT * FROM watch_targets ORDER BY id").all().map((r) => ({ ...r }));
const verify = (db) => sql("verify.sql").split(/;\s*(?:\n|$)/).filter((s) => /^SELECT/m.test(s)).map((s) => db.prepare(s).get().result);

test("the SQL files are current", () => {
  for (const [name, body] of Object.entries(FILES)) assert.equal(sql(name), body, `${name}: run generate.mjs`);
});

test("one https page per vendor, cited by its card and pinned to its own host", () => {
  const cards = Object.values(PACKAGES).flat().map((r) => r.card);
  assert.equal(TARGETS.length, 91);
  assert.deepEqual(TARGETS.map((t) => t.row.tool_slug), cards.map((c) => c.domain));
  assert.equal(new Set(cards.map((c) => c.domain)).size, 91);
  for (const [i, { row }] of TARGETS.entries()) {
    const cited = [cards[i].source_urls].flat().flatMap((u) => (u.startsWith("[") ? JSON.parse(u) : u));
    assert.ok(cited.includes(row.policy_url), row.tool_slug);
    assert.equal(row.policy_url === cited[0], !(row.tool_slug in OTHER_PAGE), row.tool_slug);
    assert.ok(row.policy_url.startsWith(`https://${row.pinned_host}/`), row.tool_slug);
    assert.equal(row.card_status, cards[i].compliance_status);
  }
});

test("apply, verify, apply again, roll back", () => {
  const db = freshDb();
  const before = rows(db);
  assert.deepEqual(verify(db), ["FAIL", "FAIL"]);

  run(db, sql("apply.sql"));
  assert.deepEqual(verify(db), ["ok", "ok"]);
  const after = rows(db);
  assert.deepEqual(after.slice(0, before.length), before);
  assert.deepEqual(
    after.slice(before.length).map(({ id: _, ...r }) => r),
    TARGETS.map(({ row }) => ({ ...row, consecutive_failures: 0, extra_hosts: null })),
  );

  run(db, sql("apply.sql"));
  assert.deepEqual(rows(db), after);
  assert.deepEqual(verify(db), ["ok", "ok"]);

  run(db, sql("rollback.sql"));
  assert.deepEqual(rows(db), before);
  run(db, sql("rollback.sql"));
  assert.deepEqual(rows(db), before);
});

test("the guard stops everything if a page is already watched with different details", () => {
  for (const change of ["pinned_host = 'example.com'", "extra_hosts = '[\"example.com\"]'", "card_status = 'unrated'", "card_status = NULL", "tool_name = 'Other'"]) {
    const db = freshDb();
    run(db, sql("apply.sql"));
    db.exec(`DELETE FROM watch_targets WHERE tool_slug = 'mintlify.com'; UPDATE watch_targets SET ${change} WHERE tool_slug = 'netlify.com'`);
    const before = rows(db);
    assert.throws(() => run(db, sql("apply.sql")), /malformed JSON/, change);
    assert.deepEqual(rows(db), before, change);
  }
});

test("a second run keeps a switched-off page off, and rollback keeps a row whose hosts were edited", () => {
  const db = freshDb();
  const before = rows(db);
  run(db, sql("apply.sql"));
  db.exec("UPDATE watch_targets SET active = 0 WHERE tool_slug = 'greenhouse.io'");
  run(db, sql("apply.sql"));
  assert.equal(rows(db).find((r) => r.tool_slug === "greenhouse.io").active, 0);
  db.exec("UPDATE watch_targets SET extra_hosts = '[\"example.org\"]' WHERE tool_slug = 'mintlify.com'");
  run(db, sql("rollback.sql"));
  assert.deepEqual(rows(db).slice(before.length).map((r) => r.tool_slug), ["mintlify.com"]);
});

test("it can't run on policypeek-db", () => {
  const db = new DatabaseSync(":memory:");
  db.exec(read("backend/schema.sql"));
  for (const f of ["apply.sql", "rollback.sql"]) assert.throws(() => run(db, sql(f)), /no such table: watch_targets/);
});

test("every row matches the published card", () => {
  const cards = new Map(JSON.parse(read("frontend/data/tools.json")).map((t) => [t.domain, t]));
  for (const { row } of TARGETS) {
    const card = cards.get(row.tool_slug);
    assert.equal(card?.name, row.tool_name, row.tool_slug);
    assert.equal(card.compliance_status, row.card_status, row.tool_slug);
    assert.ok(card.source_urls.includes(row.policy_url), row.tool_slug);
  }
});

test("only Freshworks is added switched off, and a second run leaves later switches alone", () => {
  assert.deepEqual(SWITCHED_OFF, ["freshworks.com"]);
  const db = freshDb();
  run(db, sql("apply.sql"));
  const off = () => db.prepare("SELECT tool_slug FROM watch_targets WHERE active = 0 AND tool_name <> 'v0' ORDER BY 1").all().map((r) => r.tool_slug);
  assert.deepEqual(off(), ["freshworks.com"]);
  db.exec("UPDATE watch_targets SET active = 0 WHERE tool_slug = 'greenhouse.io'");
  run(db, sql("apply.sql"));
  assert.deepEqual(off(), ["freshworks.com", "greenhouse.io"]);
  assert.deepEqual(verify(db), ["ok", "FAIL"]);
});

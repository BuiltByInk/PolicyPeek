// data-updates/2026-12-30-quote-source-fixes/: rules, apply, verify, guards and rollback.
// Local SQLite only. Never touches D1 or the network.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { computeVerdict } from "../../backend/src/rules.ts";
import { AFTER, BEFORE, DOMAINS, FILES } from "../../data-updates/2026-12-30-quote-source-fixes/generate.mjs";
import { BEFORE as CONSISTENCY } from "../../data-updates/2026-12-30-consistency-and-unrated-audit/generate.mjs";
import { DOMAINS as FLAGSHIP } from "../../data-updates/2026-12-30-flagship-freshness-refresh/generate.mjs";
import { FACTS_OPTIONAL, LAST_CHECKED_AT } from "../../data-updates/2026-12-30-quote-source-fixes/sources.mjs";

const read = (p) => readFileSync(new URL(`../../${p}`, import.meta.url), "utf8");
const sql = (name) => read(`data-updates/2026-12-30-quote-source-fixes/${name}`);
const OK = Array(5).fill("ok");

const bind = (o) => Object.values(o).map((v) => (typeof v === "boolean" ? Number(v) : Array.isArray(v) ? JSON.stringify(v) : v));
const insert = (db, table, row) =>
  db.prepare(`INSERT INTO ${table} (${Object.keys(row).join(", ")}) VALUES (${Object.keys(row).map(() => "?").join(", ")})`).run(...bind(row)).lastInsertRowid;

/** Schema, facts table, the cards as reviewed, and every other catalogue card with its facts. `noFacts`: cards with no facts row, as live D1 may be. */
function seed(noFacts = []) {
  const db = new DatabaseSync(":memory:");
  db.exec("PRAGMA foreign_keys = ON");
  db.exec(read("backend/schema.sql"));
  db.exec(read("backend/migrations/2026-11-30-add-tool-policy-facts.sql"));
  for (const t of JSON.parse(read("frontend/data/tools.json"))) {
    const reviewed = BEFORE[t.domain];
    const { compliance_status, trains_on_user_data, opt_out_available, source_urls, last_checked_at, summary, data_retention } = t;
    const card = reviewed?.card ?? { compliance_status, trains_on_user_data, opt_out_available, source_urls, last_checked_at, summary, data_retention };
    const tool_id = insert(db, "tools", { name: t.name, domain: t.domain, shared_domain: t.shared_domain, ...card });
    const facts = reviewed?.facts ?? t.policy_facts;
    if (facts && !noFacts.includes(t.domain)) insert(db, "tool_policy_facts", { tool_id, ...facts, evidence: JSON.stringify(reviewed?.evidence ?? {}) });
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
/** Everything the package could touch, except updated_at. JSON is parsed, so key order and spacing never matter. */
const dump = (db) =>
  Object.fromEntries(["tools", "tool_policy_facts", "compliance_changelog"].map((table) => [
    table,
    db.prepare(`SELECT * FROM ${table} ORDER BY 1`).all().map(({ updated_at: _, ...r }) => ({
      ...r,
      ...(r.evidence ? { evidence: JSON.parse(r.evidence) } : {}),
      ...(r.source_urls ? { source_urls: JSON.parse(r.source_urls) } : {}),
    })),
  ]));
const statements = (name) => sql(name).split(/;\n/).filter((s) => s.trim());
const results = (db) => statements("verify.sql").map((s) => db.prepare(s).get().result);
const idOf = (db, d) => db.prepare("SELECT id FROM tools WHERE domain = ?").get(d).id;

test("SQL files are current, 4 cards, no verdict changes", () => {
  for (const [name, body] of Object.entries(FILES)) assert.equal(sql(name), body, name);
  assert.deepEqual(DOMAINS, ["n8n.io", "raycast.com", "kagi.com", "retool.com"]);
  for (const d of DOMAINS) {
    const { card, facts } = AFTER[d];
    assert.equal(card.compliance_status, BEFORE[d].card.compliance_status, d);
    assert.equal(card.compliance_status, computeVerdict({ ...card, data_retention: null, gdpr_mentioned: null, relevant_clauses: [card.summary] }), d);
    assert.equal(card.last_checked_at, LAST_CHECKED_AT, d);
    assert.ok(card.source_urls.includes(facts.source_url), `${d}: facts cite a page the card doesn't`);
  }
});

test("every statement is under D1's 100 kB limit and under 100 expression levels", () => {
  for (const name of Object.keys(FILES)) {
    for (const s of statements(name)) {
      assert.ok(Buffer.byteLength(s) < 100_000, `${name}: ${s.slice(0, 80)}`);
      // D1 may refuse deeper than 100 levels, and node:sqlite can't set that limit. Each AND or OR adds one level, so counting them is a safe upper bound.
      assert.ok((s.match(/\n\s+(AND|OR) /g) ?? []).length < 80, `${name}: ${s.slice(0, 80)}`);
    }
  }
});

test("no card is shared with the other held packages of 30 December", () => {
  for (const d of [...FLAGSHIP, ...Object.keys(CONSISTENCY)]) assert.ok(!DOMAINS.includes(d), d);
});

for (const noFacts of [[], FACTS_OPTIONAL]) test(`apply, verify, refuse a second run, roll back exactly (no facts row: ${noFacts.join(", ") || "none"})`, () => {
  const db = seed(noFacts);
  const before = dump(db);
  assert.ok(results(db).includes("FAIL"));

  run(db, sql("apply.sql"));
  const after = dump(db);
  assert.deepEqual(results(db), OK);
  assert.deepEqual(after.compliance_changelog, before.compliance_changelog);
  for (const [i, row] of after.tools.entries()) {
    if (!DOMAINS.includes(row.domain)) assert.deepEqual(row, before.tools[i], row.domain);
  }
  const ours = new Set(DOMAINS.map((d) => idOf(db, d)));
  for (const [i, row] of after.tool_policy_facts.entries()) {
    if (!ours.has(row.tool_id)) assert.deepEqual(row, before.tool_policy_facts[i]);
  }
  for (const d of DOMAINS.filter((x) => !noFacts.includes(x))) assert.deepEqual(after.tool_policy_facts.find((f) => f.tool_id === idOf(db, d)).evidence, AFTER[d].evidence, d);

  assert.throws(() => run(db, sql("apply.sql")), /malformed JSON/);
  assert.deepEqual(dump(db), after);

  for (let i = 0; i < 2; i++) {
    run(db, sql("rollback.sql"));
    assert.deepEqual(dump(db), before);
  }
  run(db, sql("apply.sql"));
  assert.deepEqual(dump(db), after);
});

test("refuses to run if a card that must have facts has none", () => {
  for (const d of DOMAINS.filter((x) => !FACTS_OPTIONAL.includes(x))) assert.throws(() => run(seed([d]), sql("apply.sql")), /malformed JSON/, d);
});

test("writes nothing if any card or its facts changed since the review", () => {
  const db = seed();
  const facts = (d) => `WHERE tool_id = (SELECT id FROM tools WHERE domain = '${d}')`;
  for (const d of DOMAINS) {
    for (const edit of [
      `UPDATE tools SET summary = 'Edited' WHERE domain = '${d}'`,
      `UPDATE tools SET last_checked_at = '2026-12-31T00:00:00.000Z' WHERE domain = '${d}'`,
      `UPDATE tool_policy_facts SET last_verified_at = '2026-12-31' ${facts(d)}`,
      `UPDATE tool_policy_facts SET evidence = json_set(evidence, '$.trains_by_default', json('{"quote":"Edited"}')) ${facts(d)}`,
    ]) {
      db.exec("SAVEPOINT s");
      db.exec(edit);
      const changed = dump(db);
      assert.throws(() => db.exec(sql("apply.sql")), /malformed JSON/, edit);
      assert.deepEqual(dump(db), changed, edit);
      db.exec("ROLLBACK TO s; RELEASE s");
    }
  }
});

test("rollback leaves a card alone if it or its facts were edited after apply", () => {
  for (const edit of [
    "UPDATE tools SET summary = 'Edited later' WHERE domain = 'kagi.com'",
    "UPDATE tool_policy_facts SET retention_days = 2 WHERE tool_id = (SELECT id FROM tools WHERE domain = 'kagi.com')",
  ]) {
    const db = seed();
    const before = dump(db);
    run(db, sql("apply.sql"));
    db.exec(edit);
    const edited = dump(db);
    run(db, sql("rollback.sql"));
    const now = dump(db);
    const id = idOf(db, "kagi.com");
    assert.deepEqual(now.tools.find((t) => t.id === id), edited.tools.find((t) => t.id === id));
    assert.deepEqual(now.tool_policy_facts.find((f) => f.tool_id === id), edited.tool_policy_facts.find((f) => f.tool_id === id));
    assert.deepEqual(now.tools.filter((t) => t.id !== id), before.tools.filter((t) => t.id !== id));
  }
});

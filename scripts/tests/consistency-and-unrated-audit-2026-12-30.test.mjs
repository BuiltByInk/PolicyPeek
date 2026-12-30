// data-updates/2026-12-30-consistency-and-unrated-audit/: rules, apply, verify, guards and rollback.
// Local SQLite only. Never touches D1 or the network.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { computeVerdict } from "../../backend/src/rules.ts";
import { evaluateContext } from "../../packages/core/src/index.ts";
import { checkCatalogue } from "../lib/catalogue-consistency.mjs";
import { AFTER, BEFORE, FILES } from "../../data-updates/2026-12-30-consistency-and-unrated-audit/generate.mjs";

const read = (p) => readFileSync(new URL(`../../${p}`, import.meta.url), "utf8");
const sql = (name) => read(`data-updates/2026-12-30-consistency-and-unrated-audit/${name}`);
const DOMAINS = Object.keys(BEFORE);
/** The catalogue as reviewed. A later refresh of tools.json must not change what is tested here. */
const catalogue = () => JSON.parse(read("frontend/data/tools.json")).map((t) => {
  const b = BEFORE[t.domain];
  return b ? { ...t, ...b.card, policy_facts: { ...t.policy_facts, ...b.facts } } : t;
});

const bind = (o) => Object.values(o).map((v) => (typeof v === "boolean" ? Number(v) : Array.isArray(v) ? JSON.stringify(v) : v));
const insert = (db, table, row) =>
  db.prepare(`INSERT INTO ${table} (${Object.keys(row).join(", ")}) VALUES (${Object.keys(row).map(() => "?").join(", ")})`).run(...bind(row)).lastInsertRowid;

/** Schema, migrations, the cards as reviewed, and every other catalogue card. */
function seed() {
  const db = new DatabaseSync(":memory:");
  db.exec("PRAGMA foreign_keys = ON");
  db.exec(read("backend/schema.sql"));
  for (const m of ["2026-11-30-add-tool-policy-facts", "2026-12-24-add-tool-tier-facts"]) db.exec(read(`backend/migrations/${m}.sql`));
  for (const d of DOMAINS) {
    const { card, facts, evidence } = BEFORE[d];
    const tool_id = insert(db, "tools", { name: d, domain: d, manual_override: d === "cursor.com", ...card });
    insert(db, "tool_policy_facts", { tool_id, ...facts, evidence: JSON.stringify(evidence) });
  }
  for (const t of catalogue()) {
    if (!DOMAINS.includes(t.domain)) insert(db, "tools", { name: t.name, domain: t.domain, compliance_status: t.compliance_status, shared_domain: t.shared_domain, summary: t.summary });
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
  Object.fromEntries(["tools", "tool_policy_facts", "tool_tier_facts"].map((table) => [
    table,
    db.prepare(`SELECT * FROM ${table} ORDER BY 1, 2`).all().map(({ updated_at: _, ...r }) => ({
      ...r,
      ...(r.evidence ? { evidence: JSON.parse(r.evidence) } : {}),
      ...(r.source_urls ? { source_urls: JSON.parse(r.source_urls) } : {}),
    })),
  ]));
const results = (db) => db.prepare(sql("verify.sql")).all().map((r) => r.result);
const OK = Array(4).fill("ok");
/** The plan row the held 29 December package adds. The row's text is read from that package's SQL. */
const BATCH1_ROW = read("data-updates/2026-12-29-deepening-batch1-dev/apply.sql").match(/-- New: cursor\.com \/ paid_personal\n([\s\S]*?WHERE domain = 'cursor\.com';)/)[1];

test("SQL files are current, and only Cursor's verdict changes", () => {
  for (const [name, body] of Object.entries(FILES)) assert.equal(sql(name), body, name);
  for (const [d, { card, evidence }] of Object.entries(AFTER)) {
    assert.equal(card.compliance_status, computeVerdict({ ...card, data_retention: null, gdpr_mentioned: null, relevant_clauses: [evidence.trains_by_default.quote] }), d);
    assert.equal(card.compliance_status, d === "cursor.com" ? "compliant" : BEFORE[d].card.compliance_status, d);
  }
});

test("before.json is the reviewed catalogue, and six of its twelve warnings go away", () => {
  const warned = (tools) => checkCatalogue(tools).map((f) => f.domain).sort();
  const before = catalogue();
  const after = before.map((t) => (AFTER[t.domain] ? { ...t, ...AFTER[t.domain].card, policy_facts: { ...t.policy_facts, ...AFTER[t.domain].facts } } : t));
  const fixed = DOMAINS.filter((d) => d !== "cursor.com");
  assert.deepEqual(warned(after), warned(before).filter((d) => !fixed.includes(d)));
  assert.ok(fixed.every((d) => warned(before).includes(d)));
});

test("apply, verify, refuse a second run, roll back exactly", () => {
  const db = seed();
  const before = dump(db);
  assert.ok(results(db).includes("FAIL"));

  run(db, sql("apply.sql"));
  const after = dump(db);
  assert.deepEqual(results(db), OK);
  assert.deepEqual(after.tools.slice(DOMAINS.length), before.tools.slice(DOMAINS.length));
  assert.equal(after.tool_tier_facts.length, 0);
  DOMAINS.forEach((d, i) => assert.deepEqual(after.tool_policy_facts[i].evidence, AFTER[d].evidence, d));
  assert.equal(db.prepare("SELECT COUNT(*) AS n FROM compliance_changelog WHERE old_status IS NOT NULL").get().n, 1);

  assert.throws(() => run(db, sql("apply.sql")), /malformed JSON/);
  assert.deepEqual(dump(db), after);

  for (let i = 0; i < 2; i++) {
    run(db, sql("rollback.sql"));
    assert.deepEqual(dump(db), before);
  }
  run(db, sql("apply.sql"));
  assert.deepEqual(dump(db), after);
});

test("writes nothing if any card or its facts changed, or Cursor is no longer pinned", () => {
  const edits = DOMAINS.flatMap((d) => [
    `UPDATE tools SET summary = 'Edited' WHERE domain = '${d}'`,
    `UPDATE tools SET last_checked_at = '2026-12-31T00:00:00.000Z' WHERE domain = '${d}'`,
    `UPDATE tool_policy_facts SET last_verified_at = '2026-12-31' WHERE tool_id = (SELECT id FROM tools WHERE domain = '${d}')`,
    `UPDATE tool_policy_facts SET evidence = json_set(evidence, '$.opt_out_method', json('{"quote":"Edited"}')) WHERE tool_id = (SELECT id FROM tools WHERE domain = '${d}')`,
  ]);
  edits.push("UPDATE tools SET manual_override = 0 WHERE domain = 'cursor.com'");
  for (const edit of edits) {
    const db = seed();
    db.exec(edit);
    const changed = dump(db);
    assert.throws(() => run(db, sql("apply.sql")), /malformed JSON/, edit);
    assert.deepEqual(dump(db), changed);
  }
});

test("rollback leaves a card alone if it or its facts were edited after apply", () => {
  for (const edit of [
    "UPDATE tools SET summary = 'Edited later' WHERE domain = 'heygen.com'",
    "UPDATE tool_policy_facts SET opt_out_available_on = 'free' WHERE tool_id = (SELECT id FROM tools WHERE domain = 'heygen.com')",
  ]) {
    const db = seed();
    run(db, sql("apply.sql"));
    db.exec(edit);
    const edited = dump(db);
    run(db, sql("rollback.sql"));
    const now = dump(db);
    const i = DOMAINS.indexOf("heygen.com");
    assert.deepEqual(now.tools[i], edited.tools[i]);
    assert.deepEqual(now.tool_policy_facts[i], edited.tool_policy_facts[i]);
    assert.equal(now.tools[0].compliance_status, "unrated");
  }
});

test("after the 29 December package, Cursor's paid plan row agrees with the card, and rolls back", () => {
  const db = seed();
  db.exec(BATCH1_ROW);
  const before = dump(db);
  run(db, sql("apply.sql"));
  assert.deepEqual(results(db), OK);
  const [row] = dump(db).tool_tier_facts;
  assert.deepEqual(row.evidence.dpa_available, before.tool_tier_facts[0].evidence.dpa_available);
  const tool = { name: "Cursor", domain: "cursor.com", shared_domain: false, ...AFTER["cursor.com"].card, tier_facts: { paid_personal: row } };
  assert.equal(evaluateContext(tool, "paid_personal").effective_status, "compliant");
  run(db, sql("rollback.sql"));
  assert.deepEqual(dump(db), before);
});

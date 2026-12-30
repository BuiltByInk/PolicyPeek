// data-updates/2026-12-30-smartsheet-verdict-unrated/: verdict, order after batch 4, guards and rollback.
// Local SQLite only. Never touches D1 or the network.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { evaluateContext } from "../../packages/core/src/index.ts";
import { checkCatalogue } from "../lib/catalogue-consistency.mjs";
import { CARDS, SHARED, TIERS_BEFORE } from "../../data-updates/2026-12-30-deepening-batch4-saas-and-rechecks/generate.mjs";
import { AFTER, BEFORE, FILES } from "../../data-updates/2026-12-30-smartsheet-verdict-unrated/generate.mjs";

const read = (p) => readFileSync(new URL(`../../${p}`, import.meta.url), "utf8");
const sql = (name) => read(`data-updates/2026-12-30-smartsheet-verdict-unrated/${name}`);
const batch4 = (name) => read(`data-updates/2026-12-30-deepening-batch4-saas-and-rechecks/${name}`);
const D = "smartsheet.com";
const ID = `(SELECT id FROM tools WHERE domain = '${D}')`;
const OK = Array(4).fill("ok");

const insert = (db, table, row) =>
  db.prepare(`INSERT INTO ${table} (${Object.keys(row).join(", ")}) VALUES (${Object.keys(row).map(() => "?").join(", ")})`)
    .run(...Object.values(row).map((v) => (typeof v === "boolean" ? Number(v) : v !== null && typeof v === "object" ? JSON.stringify(v) : v))).lastInsertRowid;

/** The batch 4 tools as they were before batch 4, with Smartsheet's full card and facts, plus Tabnine. */
function seed() {
  const db = new DatabaseSync(":memory:");
  db.exec("PRAGMA foreign_keys = ON");
  db.exec(read("backend/schema.sql"));
  for (const m of ["2026-11-30-add-tool-policy-facts", "2026-12-24-add-tool-tier-facts"]) db.exec(read(`backend/migrations/${m}.sql`));
  const ids = {};
  for (const [domain, compliance_status] of Object.entries({ ...CARDS, "tabnine.com": "compliant" })) {
    const card = domain === D ? BEFORE.card : { compliance_status, shared_domain: SHARED.includes(domain) };
    ids[domain] = insert(db, "tools", { name: domain, domain, gdpr_mentioned: true, ...card });
  }
  insert(db, "tool_policy_facts", { tool_id: ids[D], ...BEFORE.facts, evidence: BEFORE.facts_evidence });
  for (const { domain, ...row } of TIERS_BEFORE) {
    const evidence = domain === D ? { ...BEFORE.tier_evidence, eu_data_residency: { quote: "Smartsheet Regions" } } : {};
    insert(db, "tool_tier_facts", { tool_id: ids[domain], ...row, evidence });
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
const ready = () => {
  const db = seed();
  run(db, batch4("apply.sql"));
  return db;
};
/** Every row, except updated_at. JSON is parsed, so key order and spacing never matter. */
const dump = (db) =>
  Object.fromEntries(["tools", "tool_policy_facts", "tool_tier_facts"].map((t) => [
    t,
    db.prepare(`SELECT * FROM ${t} ORDER BY 1, 2`).all().map(({ updated_at: _, ...r }) => ({
      ...r,
      ...(r.evidence && { evidence: JSON.parse(r.evidence) }),
      ...(r.source_urls && { source_urls: JSON.parse(r.source_urls) }),
    })),
  ]));
const others = (db) => {
  const { id } = db.prepare(`SELECT ${ID} AS id`).get();
  return Object.values(dump(db)).flat().filter((r) => (r.domain ? r.domain !== D : r.tool_id !== id));
};
const results = (db, body = sql("verify.sql")) => db.prepare(body).all().map((r) => r.result);

test("SQL files are current, and the verdict goes from compliant to unrated", () => {
  for (const [name, body] of Object.entries(FILES)) assert.equal(sql(name), body, name);
  assert.equal(BEFORE.card.compliance_status, "compliant");
  assert.equal(AFTER.card.compliance_status, "unrated");
});

test("the new card, facts and business plan agree with each other", () => {
  const tool = { domain: D, name: "Smartsheet", ...AFTER.card, policy_facts: AFTER.facts };
  assert.deepEqual(checkCatalogue([tool]), []);
  const row = { tier: "business_team", ...AFTER.tier, evidence: {} };
  assert.equal(evaluateContext({ ...tool, matched_domain: D, tier_facts: { business_team: row } }, "business_team").effective_status, "unrated");
});

test("after batch 4: apply, verify, refuse a second run, roll back exactly", () => {
  const db = ready();
  const before = dump(db);
  const rest = others(db);
  assert.ok(results(db).includes("FAIL"));

  run(db, sql("apply.sql"));
  const after = dump(db);
  assert.deepEqual(results(db), OK);
  assert.deepEqual(others(db), rest);
  const row = db.prepare(`SELECT * FROM tool_tier_facts WHERE tool_id = ${ID}`).get();
  assert.deepEqual([row.trains_by_default, row.dpa_available, row.eu_data_residency], ["unclear", "yes", "yes"]);
  assert.deepEqual(Object.keys(JSON.parse(row.evidence)).sort(), ["dpa_available", "dpa_url", "eu_data_residency", "retention_note"]);

  assert.throws(() => run(db, sql("apply.sql")), /malformed JSON/);
  assert.deepEqual(dump(db), after);
  for (let i = 0; i < 2; i++) {
    run(db, sql("rollback.sql"));
    assert.deepEqual(dump(db), before);
  }
  assert.deepEqual(results(db, batch4("verify.sql")), OK);
});

test("before batch 4 it stops and writes nothing", () => {
  const db = seed();
  const before = dump(db);
  assert.throws(() => run(db, sql("apply.sql")), /malformed JSON/);
  assert.deepEqual(dump(db), before);
});

test("both packages undo cleanly, this one first", () => {
  const db = seed();
  const before = dump(db);
  for (const body of [batch4("apply.sql"), sql("apply.sql"), sql("rollback.sql"), batch4("rollback.sql")]) run(db, body);
  assert.deepEqual(dump(db), before);
});

const EDITS = [
  `UPDATE tools SET summary = 'Edited' WHERE domain = '${D}'`,
  `UPDATE tools SET shared_domain = 1 WHERE domain = '${D}'`,
  `UPDATE tool_policy_facts SET retention_days = 5 WHERE tool_id = ${ID}`,
  `UPDATE tool_policy_facts SET evidence = json_set(evidence, '$.trains_by_default', json('{"quote":"New"}')) WHERE tool_id = ${ID}`,
  `UPDATE tool_tier_facts SET zero_data_retention = 'yes' WHERE tool_id = ${ID}`,
  `UPDATE tool_tier_facts SET evidence = json_set(evidence, '$.trains_by_default', json('{"quote":"New"}')) WHERE tool_id = ${ID}`,
];
test("writes nothing if the card, its facts or its plan row changed", () => {
  for (const edit of EDITS) {
    const db = ready();
    db.exec(edit);
    const edited = dump(db);
    assert.throws(() => run(db, sql("apply.sql")), /malformed JSON/, edit);
    assert.deepEqual(dump(db), edited);
  }
});

test("rollback changes nothing if any of the three was edited after apply", () => {
  for (const edit of EDITS) {
    const db = ready();
    run(db, sql("apply.sql"));
    db.exec(edit);
    const edited = dump(db);
    run(db, sql("rollback.sql"));
    assert.deepEqual(dump(db), edited, edit);
  }
});

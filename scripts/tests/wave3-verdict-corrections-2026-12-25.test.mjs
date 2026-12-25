// data-updates/2026-12-25-wave3-verdict-corrections/: rules, apply, verify, guards and rollback.
// Local SQLite only. Never touches D1 or the network.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { computeVerdict } from "../../backend/src/rules.ts";
import { evaluateContext } from "../../packages/core/src/index.ts";
import { AFTER, BEFORE, FILES, TIER_ROWS } from "../../data-updates/2026-12-25-wave3-verdict-corrections/generate.mjs";

const read = (p) => readFileSync(new URL(`../../${p}`, import.meta.url), "utf8");
const PKG = "data-updates/2026-12-25-wave3-verdict-corrections";
const WAVE3 = "data-updates/2026-12-25-tier-facts-wave3";
const sql = (name) => read(`${PKG}/${name}`);
const DOMAINS = Object.keys(BEFORE);

const bind = (o) => Object.values(o).map((v) => (typeof v === "boolean" ? Number(v) : Array.isArray(v) ? JSON.stringify(v) : v));
const insert = (db, table, row) =>
  db.prepare(`INSERT INTO ${table} (${Object.keys(row).join(", ")}) VALUES (${Object.keys(row).map(() => "?").join(", ")})`).run(...bind(row)).lastInsertRowid;

/** Schema, migrations, the five cards as reviewed, and every other catalogue card. */
function seed() {
  const db = new DatabaseSync(":memory:");
  db.exec("PRAGMA foreign_keys = ON");
  db.exec(read("backend/schema.sql"));
  for (const m of ["2026-11-30-add-tool-policy-facts", "2026-12-24-add-tool-tier-facts"]) db.exec(read(`backend/migrations/${m}.sql`));
  for (const d of DOMAINS) {
    const { card, facts, evidence } = BEFORE[d];
    const tool_id = insert(db, "tools", { name: d, domain: d, ...card });
    insert(db, "tool_policy_facts", { tool_id, ...facts, evidence: JSON.stringify(evidence) });
  }
  for (const t of JSON.parse(read("frontend/data/tools.json"))) {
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
const OK = Array(5).fill("ok");
const results = (db) => db.prepare(sql("verify.sql")).all().map((r) => r.result);

test("SQL files are current, and every verdict is what computeVerdict() gives", () => {
  for (const [name, body] of Object.entries(FILES)) assert.equal(sql(name), body, name);
  const got = {};
  for (const [d, { card, evidence }] of Object.entries(AFTER)) {
    got[d] = card.compliance_status;
    assert.equal(card.compliance_status, computeVerdict({ ...card, data_retention: null, gdpr_mentioned: null, relevant_clauses: [evidence.trains_by_default.quote] }), d);
  }
  assert.deepEqual(got, {
    "rev.com": "not_compliant",
    "harvey.ai": "compliant",
    "invideo.io": "compliant_with_caveats",
    "synthesia.io": "compliant",
    "dust.tt": "compliant",
  });
});

test("each tier row gives the same verdict as its corrected card", () => {
  for (const row of TIER_ROWS) {
    const tool = { domain: row.domain, name: row.domain, matched_domain: row.domain, shared_domain: false, ...AFTER[row.domain].card, tier_facts: { [row.tier]: row } };
    assert.equal(evaluateContext(tool, row.tier).effective_status, tool.compliance_status, `${row.domain}/${row.tier}`);
  }
});

test("apply, verify, refuse a second run, roll back exactly", () => {
  const db = seed();
  const before = dump(db);
  assert.ok(results(db).includes("FAIL"));

  run(db, sql("apply.sql"));
  const after = dump(db);
  assert.deepEqual(results(db), OK);
  assert.equal(after.tool_tier_facts.length, TIER_ROWS.length);
  assert.deepEqual(after.tools.slice(DOMAINS.length), before.tools.slice(DOMAINS.length));
  assert.deepEqual(after.tool_policy_facts[0].evidence.retention_period, BEFORE["rev.com"].evidence.retention_period);

  assert.throws(() => run(db, sql("apply.sql")), /malformed JSON/);
  assert.deepEqual(dump(db), after);

  for (let i = 0; i < 2; i++) {
    run(db, sql("rollback.sql"));
    assert.deepEqual(dump(db), before);
  }
  run(db, sql("apply.sql"));
  assert.deepEqual(dump(db), after);
});

test("writes nothing if any card, its facts or a target tier row changed", () => {
  const edits = DOMAINS.flatMap((d) => [
    `UPDATE tools SET last_checked_at = '2026-12-26T00:00:00.000Z' WHERE domain = '${d}'`,
    `UPDATE tool_policy_facts SET last_verified_at = '2026-12-26' WHERE tool_id = (SELECT id FROM tools WHERE domain = '${d}')`,
  ]);
  for (const { domain, tier } of TIER_ROWS) {
    edits.push(`INSERT INTO tool_tier_facts (tool_id, tier, source_url, last_verified_at) SELECT id, '${tier}', 'https://example.com/', '2026-12-26' FROM tools WHERE domain = '${domain}'`);
  }
  for (const edit of edits) {
    const db = seed();
    db.exec(edit);
    const changed = dump(db);
    assert.throws(() => run(db, sql("apply.sql")), /malformed JSON/, edit);
    assert.deepEqual(dump(db), changed);
  }
});

test("rollback leaves a card that was edited after apply", () => {
  const db = seed();
  run(db, sql("apply.sql"));
  db.exec("UPDATE tools SET summary = 'Edited later' WHERE domain = 'dust.tt'");
  const edited = dump(db);
  run(db, sql("rollback.sql"));
  const now = dump(db);
  const i = DOMAINS.indexOf("dust.tt");
  assert.deepEqual(now.tools[i], edited.tools[i]);
  assert.deepEqual(now.tool_policy_facts[i], edited.tool_policy_facts[i]);
  assert.equal(now.tools[0].compliance_status, BEFORE["rev.com"].card.compliance_status);
});

test("works before or after the wave 3 tier facts package, and each rolls back alone", () => {
  const wave3 = { apply: read(`${WAVE3}/apply.sql`), rollback: read(`${WAVE3}/rollback.sql`) };
  const ours = { apply: sql("apply.sql"), rollback: sql("rollback.sql") };
  for (const [first, second] of [[wave3, ours], [ours, wave3]]) {
    const db = seed();
    run(db, first.apply);
    const one = dump(db);
    run(db, second.apply);
    assert.deepEqual(results(db), OK);
    run(db, second.rollback);
    assert.deepEqual(dump(db), one);
  }
});

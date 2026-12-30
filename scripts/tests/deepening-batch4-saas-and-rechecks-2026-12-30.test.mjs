// data-updates/2026-12-30-deepening-batch4-saas-and-rechecks/: apply, verify, guards, second run and rollback.
// Local SQLite only. Never touches D1 or the network.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { evaluateContext } from "../../packages/core/src/index.ts";
import { CARDS, DOMAINS, FILES, SHARED, TIERS_BEFORE, TIER_COLUMNS, TIER_FILLS, TIER_ROWS } from "../../data-updates/2026-12-30-deepening-batch4-saas-and-rechecks/generate.mjs";
import { PACKAGE_ID, TARGETS } from "../../data-updates/2026-12-30-deepening-batch4-saas-and-rechecks/sources.mjs";

const read = (p) => readFileSync(new URL(`../../${p}`, import.meta.url), "utf8");
const sql = (name) => read(`data-updates/2026-12-30-deepening-batch4-saas-and-rechecks/${name}`);
const TOOLS = JSON.parse(read("frontend/data/tools.json"));
const PLANS = JSON.parse(read("packages/cli/src/data/catalog-snapshot.json")).tools;
const key = (r) => `${r.domain}/${r.tier}`;

const insert = (db, table, row) =>
  db.prepare(`INSERT INTO ${table} (${Object.keys(row).join(", ")}) VALUES (${Object.keys(row).map(() => "?").join(", ")})`)
    .run(...Object.values(row).map((v) => (typeof v === "boolean" ? Number(v) : v !== null && typeof v === "object" ? JSON.stringify(v) : v))).lastInsertRowid;

/** Every card, and every plan row as it was before this package, even once the snapshot includes it. */
function seed() {
  const db = new DatabaseSync(":memory:");
  db.exec("PRAGMA foreign_keys = ON");
  db.exec(read("backend/schema.sql"));
  for (const m of ["2026-11-30-add-tool-policy-facts", "2026-12-24-add-tool-tier-facts"]) db.exec(read(`backend/migrations/${m}.sql`));
  const ids = {};
  for (const t of TOOLS) {
    ids[t.domain] = insert(db, "tools", { name: t.name, domain: t.domain, compliance_status: CARDS[t.domain] ?? t.compliance_status, summary: t.summary, shared_domain: t.shared_domain, last_checked_at: t.last_checked_at });
  }
  const added = new Set(TIER_ROWS.map(key));
  for (const { domain, tier_facts } of PLANS) {
    for (const row of Object.values(tier_facts)) {
      if (added.has(key({ domain, tier: row.tier }))) continue;
      const { domain: _, ...fields } = TIERS_BEFORE.find((r) => r.domain === domain && r.tier === row.tier) ?? row;
      const evidence = Object.fromEntries(Object.entries(row.evidence).filter(([, e]) => !e.origin.startsWith(PACKAGE_ID)));
      insert(db, "tool_tier_facts", { tool_id: ids[domain], ...fields, evidence });
    }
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
/** Every row of a table. JSON is parsed, so key order never matters. updated_at of plan rows is left out. */
const cards = (db) => db.prepare("SELECT * FROM tools ORDER BY id").all();
const plans = (db) =>
  db.prepare("SELECT t.domain, f.* FROM tool_tier_facts f JOIN tools t ON t.id = f.tool_id ORDER BY f.tool_id, f.tier").all()
    .map(({ updated_at: _, ...r }) => ({ ...r, evidence: JSON.parse(r.evidence) }));
const results = (db) => db.prepare(sql("verify.sql")).all().map((r) => r.result);
const OK = Array(4).fill("ok");
const toolId = (d) => `(SELECT id FROM tools WHERE domain = '${d}')`;

test("SQL files are current and write to tool_tier_facts only", () => {
  for (const [name, body] of Object.entries(FILES)) {
    assert.equal(sql(name), body, name);
    const writes = [...body.matchAll(/^(?:INSERT INTO|UPDATE|DELETE FROM|REPLACE INTO|DROP TABLE|ALTER TABLE) (\w+)/gm)].map((m) => m[1]);
    assert.deepEqual([...new Set(writes)], name === "verify.sql" ? [] : ["tool_tier_facts"], name);
  }
  assert.equal(TARGETS.length, 30);
  assert.ok(DOMAINS.every((d) => TARGETS.includes(d)));
  assert.ok(TARGETS.every((d) => TOOLS.some((t) => t.domain === d)));
});

test("every value has a quote, and every DPA address is a page that was read", () => {
  for (const row of [...TIER_ROWS, ...TIER_FILLS.map((r) => ({ domain: r.domain, tier: r.tier, ...r.set, evidence: r.evidence }))]) {
    for (const f of TIER_COLUMNS) {
      const v = row[f];
      if (v === undefined || v === null || v === "unclear") continue;
      assert.ok(row.evidence[f]?.quote, `${key(row)}: ${f}`);
      assert.equal(row.evidence[f].checked, "2026-12-30");
      assert.ok(row.evidence[f].url.every((u) => u.startsWith("https://")), `${key(row)}: ${f}`);
    }
    if (row.dpa_url) assert.ok(row.evidence.dpa_url.url.includes(row.dpa_url), key(row));
  }
});

test("apply, verify, refuse a second run, roll back exactly", () => {
  const db = seed();
  const before = { cards: cards(db), plans: plans(db) };
  assert.ok(results(db).includes("FAIL"));

  run(db, sql("apply.sql"));
  const after = plans(db);
  assert.deepEqual(results(db), OK);
  assert.deepEqual(cards(db), before.cards);
  assert.equal(after.length, before.plans.length + TIER_ROWS.length);
  const touched = new Set([...TIER_ROWS, ...TIER_FILLS].map(key));
  const others = (rows) => rows.filter((r) => !touched.has(key(r)));
  assert.deepEqual(others(after), others(before.plans));
  for (const r of TIER_FILLS) {
    const was = before.plans.find((x) => key(x) === key(r));
    assert.deepEqual(after.find((x) => key(x) === key(r)), { ...was, ...r.set, evidence: { ...was.evidence, ...r.evidence } }, key(r));
  }

  // Idempotent: a second run stops at the guard and changes nothing.
  assert.throws(() => run(db, sql("apply.sql")), /malformed JSON/);
  assert.deepEqual(plans(db), after);

  for (let i = 0; i < 2; i++) {
    run(db, sql("rollback.sql"));
    assert.deepEqual({ cards: cards(db), plans: plans(db) }, before);
  }
  run(db, sql("apply.sql"));
  assert.deepEqual(plans(db), after);
});

test("no plan shows a different verdict than before", () => {
  const db = seed();
  const verdicts = () => {
    const rows = plans(db);
    return Object.fromEntries(DOMAINS.flatMap((domain) => {
      const tier_facts = Object.fromEntries(rows.filter((r) => r.domain === domain).map((r) => [r.tier, r]));
      const card = { domain, name: domain, matched_domain: domain, shared_domain: SHARED.includes(domain), compliance_status: CARDS[domain], source_urls: [], last_checked_at: null, tier_facts };
      return ["consumer_free", "paid_personal", "business_team", "api_sdk"].map((tier) => [`${domain}/${tier}`, evaluateContext(card, tier).effective_status]);
    }));
  };
  const before = verdicts();
  run(db, sql("apply.sql"));
  assert.deepEqual(verdicts(), before);
});

test("a company-wide card gets no plan verdict, and its new rows claim nothing about training", () => {
  assert.deepEqual(SHARED, TOOLS.filter((t) => DOMAINS.includes(t.domain) && t.shared_domain).map((t) => t.domain).sort((a, b) => TARGETS.indexOf(a) - TARGETS.indexOf(b)));
  for (const r of TIER_ROWS.filter((r) => SHARED.includes(r.domain))) assert.equal(r.trains_by_default, "unclear", key(r));
});

test("writes nothing if a card's verdict or a plan row changed", () => {
  const edits = [
    ...DOMAINS.map((d) => `UPDATE tools SET compliance_status = 'not_ai_tool' WHERE domain = '${d}'`),
    ...DOMAINS.map((d) => `UPDATE tools SET shared_domain = 1 - shared_domain WHERE domain = '${d}'`),
    ...TIER_ROWS.map((r) => `INSERT INTO tool_tier_facts (tool_id, tier, source_url, last_verified_at) VALUES (${toolId(r.domain)}, '${r.tier}', 'https://example.com/', '2026-12-31')`),
    ...TIER_FILLS.flatMap((r) => [
      `UPDATE tool_tier_facts SET last_verified_at = '2026-12-31' WHERE tier = '${r.tier}' AND tool_id = ${toolId(r.domain)}`,
      `DELETE FROM tool_tier_facts WHERE tier = '${r.tier}' AND tool_id = ${toolId(r.domain)}`,
    ]),
  ];
  const db = seed();
  for (const edit of edits) {
    db.exec("SAVEPOINT edit");
    assert.equal(db.prepare(edit).run().changes, 1, edit);
    const changed = { cards: cards(db), plans: plans(db) };
    assert.throws(() => db.exec(sql("apply.sql")), /malformed JSON/, edit);
    assert.deepEqual({ cards: cards(db), plans: plans(db) }, changed, edit);
    db.exec("ROLLBACK TO edit; RELEASE edit");
  }
});

test("rollback leaves a plan row that was edited after apply", () => {
  const db = seed();
  run(db, sql("apply.sql"));
  const edited = ["mailchimp.com/business_team", "coda.io/business_team"];
  for (const k of edited) {
    const [d, tier] = k.split("/");
    db.exec(`UPDATE tool_tier_facts SET last_verified_at = '2027-01-01' WHERE tier = '${tier}' AND tool_id = ${toolId(d)}`);
  }
  const kept = plans(db).filter((r) => edited.includes(key(r)));
  run(db, sql("rollback.sql"));
  const now = plans(db);
  assert.deepEqual(now.filter((r) => edited.includes(key(r))), kept);
  assert.ok(!now.some((r) => key(r) === "typeform.com/business_team"));
});

test("no plan row is shared with batches 1 to 3, so the packages can run in any order", async () => {
  const mine = new Set([...TIER_ROWS, ...TIER_FILLS].map(key));
  for (const d of ["2026-12-29-deepening-batch1-dev", "2026-12-30-deepening-batch2-business", "2026-12-30-deepening-batch3-cloud-and-ai"]) {
    const other = await import(`../../data-updates/${d}/generate.mjs`);
    const rows = [...other.TIER_ROWS, ...other.TIER_FILLS].map(key);
    assert.ok(rows.length > 0, d);
    assert.deepEqual(rows.filter((k) => mine.has(k)), [], d);
  }
  assert.ok(!DOMAINS.includes("tabnine.com"), "batch 1 already writes Tabnine's plan row");
});

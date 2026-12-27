// data-updates/2026-12-27-dev-catalog-deepening/: verdicts, apply, verify, guards and rollback.
// Local SQLite only. Never touches D1 or the network.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { computeVerdict } from "../../backend/src/rules.ts";
import { evaluateContext } from "../../packages/core/src/index.ts";
import { AFTER, BEFORE, FILES, TIERS_BEFORE, TIER_COLUMNS, TIER_FILLS, TIER_ROWS, snapshot } from "../../data-updates/2026-12-27-dev-catalog-deepening/generate.mjs";
import { CORRECTIONS, PACKAGE_ID } from "../../data-updates/2026-12-27-dev-catalog-deepening/sources.mjs";

const read = (p) => readFileSync(new URL(`../../${p}`, import.meta.url), "utf8");
const PKG = "data-updates/2026-12-27-dev-catalog-deepening";
const OLD = ["data-updates/2026-12-24-supabase-cohere-verdicts", "data-updates/2026-12-25-wave3-verdict-corrections"];
const sql = (name) => read(`${PKG}/${name}`);
const DOMAINS = Object.keys(BEFORE);
/** The five of these cards whose facts row is missing from the live D1 (DECISIONS_NEEDED.md). */
const MISSING_LIVE = ["cohere.com", "dust.tt", "harvey.ai", "rev.com", "supabase.com"];

const bind = (o) => Object.values(o).map((v) => (typeof v === "boolean" ? Number(v) : v !== null && typeof v === "object" ? JSON.stringify(v) : v));
const insert = (db, table, row) =>
  db.prepare(`INSERT INTO ${table} (${Object.keys(row).join(", ")}) VALUES (${Object.keys(row).map(() => "?").join(", ")})`).run(...bind(row)).lastInsertRowid;

const TOOLS = JSON.parse(read("frontend/data/tools.json"));
const PLANS = JSON.parse(read("packages/cli/src/data/catalog-snapshot.json")).tools;

/** Cards last reviewed by hand. tools.json doesn't carry this, so the package must cope with either value. */
const MANUAL = ["invideo.io", "synthesia.io", "databricks.com"];

/** The catalogue as it is live: all cards and plan rows, with this package's own cards from before.json. */
function seed({ missing = [], manual = MANUAL } = {}) {
  const db = new DatabaseSync(":memory:");
  db.exec("PRAGMA foreign_keys = ON");
  db.exec(read("backend/schema.sql"));
  for (const m of ["2026-11-30-add-tool-policy-facts", "2026-12-24-add-tool-tier-facts"]) db.exec(read(`backend/migrations/${m}.sql`));
  const ids = {};
  for (const t of TOOLS) {
    const card = BEFORE[t.domain]?.card ?? { compliance_status: t.compliance_status, summary: t.summary, shared_domain: t.shared_domain, last_checked_at: t.last_checked_at };
    ids[t.domain] = insert(db, "tools", { name: t.name, domain: t.domain, ...card, manual_override: manual.includes(t.domain) });
    const facts = BEFORE[t.domain];
    if (facts && !missing.includes(t.domain)) insert(db, "tool_policy_facts", { tool_id: ids[t.domain], ...facts.facts, evidence: facts.evidence });
  }
  // Plan rows this package adds are left out, so the test still holds once the snapshot includes them.
  const added = new Set(TIER_ROWS.map((r) => `${r.domain}/${r.tier}`));
  for (const { domain, tier_facts } of PLANS) {
    for (const [tier, row] of Object.entries(tier_facts)) {
      if (added.has(`${domain}/${tier}`)) continue;
      const before = TIERS_BEFORE.find((r) => r.domain === domain && r.tier === tier);
      const { domain: _, ...fields } = before ?? row;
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
/** Every row of the three tables, except updated_at. JSON is parsed, so key order never matters. */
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
const OK = Array(5).fill("ok");
const tool = (d) => `(SELECT id FROM tools WHERE domain = '${d}')`;

/** The three shapes the live facts table could have. */
const SHAPES = { "all facts rows present": [], "the five live gaps": MISSING_LIVE, "no facts rows": DOMAINS };

test("SQL files are current, and every verdict is what computeVerdict() gives", () => {
  for (const [name, body] of Object.entries(FILES)) assert.equal(sql(name), body, name);
  const got = {};
  for (const [d, { card, evidence }] of Object.entries(AFTER)) {
    got[d] = card.compliance_status;
    const { trains_on_user_data, opt_out_available } = CORRECTIONS[d].facts;
    assert.equal(card.compliance_status, computeVerdict({ trains_on_user_data, opt_out_available, data_retention: null, gdpr_mentioned: null, relevant_clauses: [evidence.trains_by_default.quote] }), d);
  }
  assert.deepEqual(got, {
    "rev.com": "not_compliant",
    "harvey.ai": "compliant",
    "invideo.io": "compliant_with_caveats",
    "synthesia.io": "compliant",
    "dust.tt": "compliant",
    "supabase.com": "compliant",
    "cohere.com": "not_compliant",
    "databricks.com": "not_compliant",
    "replit.com": "not_compliant",
  });
});

test("before.json is the catalogue snapshot, until a card is refreshed", () => {
  const now = snapshot();
  for (const d of DOMAINS) {
    if (now.cards[d].card.last_checked_at === BEFORE[d].card.last_checked_at) assert.deepEqual(now.cards[d], BEFORE[d], d);
  }
});

test("every plan value has a quote, and a free plan gives the same verdict as its card", () => {
  for (const row of TIER_ROWS) {
    for (const f of TIER_COLUMNS) {
      if (row[f] !== undefined && row[f] !== null && row[f] !== "unclear") assert.ok(row.evidence[f]?.quote, `${row.domain}/${row.tier}: ${f}`);
    }
    if (!AFTER[row.domain] || row.tier !== "consumer_free") continue;
    const card = { domain: row.domain, name: row.domain, matched_domain: row.domain, shared_domain: false, ...AFTER[row.domain].card, tier_facts: { [row.tier]: row } };
    assert.equal(evaluateContext(card, row.tier).effective_status, card.compliance_status, row.domain);
  }
  for (const r of TIER_FILLS) assert.deepEqual(Object.keys(r.evidence), Object.keys(r.set));
});

for (const [name, missing] of Object.entries(SHAPES)) for (const manual of [MANUAL, DOMAINS]) {
  test(`apply, verify, refuse a second run, roll back exactly: ${name}, ${manual.length} cards set by hand`, () => {
    const db = seed({ missing, manual });
    const before = dump(db);
    assert.ok(results(db).includes("FAIL"));

    run(db, sql("apply.sql"));
    const after = dump(db);
    assert.deepEqual(results(db), OK);
    assert.equal(after.tool_policy_facts.length, DOMAINS.length);
    assert.equal(after.tool_tier_facts.length, before.tool_tier_facts.length + TIER_ROWS.length);
    const others = (d) => d.tools.filter((t) => !DOMAINS.includes(t.domain));
    assert.deepEqual(others(after), others(before));
    const rev = after.tool_policy_facts.find((f) => f.tool_id === after.tools.find((t) => t.domain === "rev.com").id);
    assert.deepEqual(rev.evidence.retention_period, BEFORE["rev.com"].evidence.retention_period);
    assert.equal(rev.retention_days, BEFORE["rev.com"].facts.retention_days);

    // Idempotent: a second run stops at the guard and changes nothing.
    assert.throws(() => run(db, sql("apply.sql")), /malformed JSON/);
    assert.deepEqual(dump(db), after);

    for (let i = 0; i < 2; i++) {
      run(db, sql("rollback.sql"));
      assert.deepEqual(dump(db), before);
    }
    run(db, sql("apply.sql"));
    assert.deepEqual(dump(db), after);
  });
}

test("writes nothing if a card, its facts or a plan row changed", () => {
  const edits = DOMAINS.flatMap((d) => [
    `UPDATE tools SET last_checked_at = '2026-12-28T00:00:00.000Z' WHERE domain = '${d}'`,
    `UPDATE tools SET summary = summary || ' ' WHERE domain = '${d}'`,
    `UPDATE tool_policy_facts SET last_verified_at = '2026-12-28' WHERE tool_id = ${tool(d)}`,
    `UPDATE tool_policy_facts SET retention_days = 9999 WHERE tool_id = ${tool(d)}`,
  ]);
  for (const { domain, tier } of TIER_ROWS) {
    edits.push(`INSERT INTO tool_tier_facts (tool_id, tier, source_url, last_verified_at) VALUES (${tool(domain)}, '${tier}', 'https://example.com/', '2026-12-28')`);
  }
  for (const { domain, tier } of TIER_FILLS) {
    edits.push(`UPDATE tool_tier_facts SET last_verified_at = '2026-12-28' WHERE tier = '${tier}' AND tool_id = ${tool(domain)}`);
    edits.push(`DELETE FROM tool_tier_facts WHERE tier = '${tier}' AND tool_id = ${tool(domain)}`);
  }
  edits.push(`UPDATE tools SET domain = 'portkey.example' WHERE domain = 'portkey.ai'`);
  const db = seed();
  const clean = dump(db);
  for (const edit of edits) {
    db.exec("SAVEPOINT edit");
    db.exec(edit);
    const changed = dump(db);
    assert.notDeepEqual(changed, clean, edit);
    assert.throws(() => db.exec(sql("apply.sql")), /malformed JSON/, edit);
    assert.deepEqual(dump(db), changed, edit);
    db.exec("ROLLBACK TO edit; RELEASE edit");
  }
  assert.deepEqual(dump(db), clean);
});

test("rollback leaves a card or plan row that was edited after apply", () => {
  const db = seed({ missing: MISSING_LIVE });
  run(db, sql("apply.sql"));
  db.exec("UPDATE tools SET summary = 'Edited later' WHERE domain = 'dust.tt'");
  db.exec(`UPDATE tool_tier_facts SET last_verified_at = '2027-01-01' WHERE tier = 'api_sdk' AND tool_id = ${tool("firecrawl.dev")}`);
  const edited = dump(db);
  run(db, sql("rollback.sql"));
  const now = dump(db);
  const of = (d, table, domain, tier) => {
    const id = d.tools.find((t) => t.domain === domain).id;
    return d[table].find((r) => (r.tool_id ?? r.id) === id && (!tier || r.tier === tier));
  };
  assert.deepEqual(of(now, "tools", "dust.tt"), of(edited, "tools", "dust.tt"));
  assert.deepEqual(of(now, "tool_policy_facts", "dust.tt"), of(edited, "tool_policy_facts", "dust.tt"));
  assert.deepEqual(of(now, "tool_tier_facts", "firecrawl.dev", "api_sdk"), of(edited, "tool_tier_facts", "firecrawl.dev", "api_sdk"));
  assert.equal(of(now, "tools", "rev.com").compliance_status, BEFORE["rev.com"].card.compliance_status);
});

test("the two packages it replaces refuse to run after it, and change nothing", () => {
  const db = seed({ missing: MISSING_LIVE });
  run(db, sql("apply.sql"));
  const after = dump(db);
  for (const p of OLD) {
    assert.throws(() => run(db, read(`${p}/apply.sql`)), /malformed JSON/, p);
    run(db, read(`${p}/rollback.sql`));
    assert.deepEqual(dump(db), after, p);
  }
});

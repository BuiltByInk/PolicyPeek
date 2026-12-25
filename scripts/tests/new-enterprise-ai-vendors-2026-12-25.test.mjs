// data-updates/2026-12-25-new-enterprise-ai-vendors/: verdicts, quotes, apply, verify, guard and rollback, on local SQLite only.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { FILES, ROWS } from "../../data-updates/2026-12-25-new-enterprise-ai-vendors/generate.mjs";
import { LEFT_OUT, TOOLS } from "../../data-updates/2026-12-25-new-enterprise-ai-vendors/sources.mjs";
import { isKnownSharedDomain } from "../../backend/src/sharedDomains.ts";
import { checkCatalogue } from "../lib/catalogue-consistency.mjs";

const read = (p) => readFileSync(new URL(`../../${p}`, import.meta.url), "utf8");
const sql = (name) => read(`data-updates/2026-12-25-new-enterprise-ai-vendors/${name}`);

/** The real schema, with one unrelated card that must never change. */
function seed() {
  const db = new DatabaseSync(":memory:");
  db.exec("PRAGMA foreign_keys = ON");
  db.exec(read("backend/schema.sql"));
  db.exec("INSERT INTO tools (name, domain, compliance_status) VALUES ('Other', 'other.example', 'compliant')");
  db.exec("INSERT INTO tool_policy_facts (tool_id, source_url, last_verified_at) SELECT id, 'https://other.example/', '2026-12-01' FROM tools");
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
const dump = (db) =>
  Object.fromEntries(["tools", "tool_policy_facts", "tool_tier_facts", "compliance_changelog"].map((t) => [t, db.prepare(`SELECT * FROM ${t} ORDER BY 1, 2`).all()]));
const results = (db) => sql("verify.sql").split(/;\n/).filter((s) => /SELECT/.test(s)).map((s) => db.prepare(s).get().result);

test("the SQL files match sources.mjs", () => {
  for (const [name, body] of Object.entries(FILES)) assert.equal(sql(name), body, name);
});

test("verdicts from computeVerdict() are the reviewed ones", () => {
  assert.deepEqual(Object.fromEntries(ROWS.map((r) => [r.card.domain, r.card.compliance_status])), {
    "linear.app": "compliant",
    "vercel.com": "shared_domain_unverified",
    "databricks.com": "unrated",
    "snowflake.com": "compliant",
    "posthog.com": "compliant_with_caveats",
    "sentry.io": "not_compliant",
    "datadoghq.com": "unrated",
    "vapi.ai": "not_compliant",
    "retellai.com": "not_compliant",
    "glean.com": "unrated",
    "qodo.ai": "unrated",
    "hebbia.ai": "compliant",
  });
  for (const { card } of ROWS) assert.equal(card.shared_domain, isKnownSharedDomain(card.domain), card.domain);
  for (const domain of Object.keys(LEFT_OUT)) assert.ok(!ROWS.some((r) => r.card.domain === domain), domain);
});

test("every quote in a summary or fact is a recorded quote from a page the card cites", () => {
  TOOLS.forEach((t, i) => {
    const { card, facts, evidence } = ROWS[i];
    const recorded = [...t.quotes, ...(t.extraQuotes ?? [])];
    for (const { quote, url } of recorded) {
      assert.ok(t.urls.includes(url), `${t.domain}: ${url} is not cited`);
      assert.doesNotMatch(quote, /"/, t.domain);
    }
    const quoted = card.summary.split('"');
    assert.equal(quoted.length % 2, 1, `${t.domain}: unbalanced quote marks`);
    for (const s of quoted.filter((_, n) => n % 2)) assert.ok(recorded.some((q) => q.quote === s), `${t.domain}: "${s}"`);
    assert.doesNotMatch(card.summary, /[{}]|undefined/, t.domain);
    for (const [field, e] of Object.entries(evidence)) {
      assert.ok(field in facts, `${t.domain}.${field}`);
      assert.ok(recorded.some((q) => q.quote === e.quote && q.url === e.url[0]), `${t.domain}.${field}`);
    }
  });
});

test("the catalogue consistency check finds only PostHog's unstated opt-out plans", () => {
  const cards = ROWS.map(({ card, facts }) => ({ ...card, policy_facts: facts }));
  assert.deepEqual(checkCatalogue(cards).map((f) => [f.domain, f.check]), [["posthog.com", "opt_out_listed_but_availability_unclear"]]);
});

test("apply, verify, refuse a second run, roll back", () => {
  const db = seed();
  const before = dump(db);
  assert.ok(results(db).every((r) => r === "FAIL"));

  run(db, sql("apply.sql"));
  const after = dump(db);
  assert.equal(after.tools.length, before.tools.length + ROWS.length);
  assert.equal(after.tool_policy_facts.length, before.tool_policy_facts.length + ROWS.length);
  assert.deepEqual(results(db), Array(ROWS.length + 1).fill("ok"));

  assert.throws(() => run(db, sql("apply.sql")), /malformed JSON/);
  assert.deepEqual(dump(db), after);

  for (let i = 0; i < 2; i++) {
    run(db, sql("rollback.sql"));
    assert.deepEqual(dump(db), before);
  }
});

test("writes nothing if any of the domains is already in the catalogue", () => {
  for (const { card } of ROWS) {
    const db = seed();
    db.prepare("INSERT INTO tools (name, domain) VALUES ('Existing', ?)").run(card.domain);
    const before = dump(db);
    assert.throws(() => run(db, sql("apply.sql")), /malformed JSON/, card.domain);
    assert.deepEqual(dump(db), before);
  }
});

test("rollback keeps a card, or facts, edited after the package ran", () => {
  const db = seed();
  run(db, sql("apply.sql"));
  db.exec("UPDATE tools SET compliance_status = 'compliant' WHERE domain = 'qodo.ai'");
  db.exec("UPDATE tool_policy_facts SET retention_days = 90 WHERE tool_id = (SELECT id FROM tools WHERE domain = 'linear.app')");
  run(db, sql("rollback.sql"));
  assert.deepEqual(db.prepare("SELECT domain FROM tools ORDER BY domain").all().map((r) => r.domain), ["linear.app", "other.example", "qodo.ai"]);
  assert.equal(db.prepare("SELECT COUNT(*) AS n FROM tool_policy_facts").get().n, 3);
});

// data-updates/2026-12-25-new-dev-ai-vendors/: schema, migrations, apply, verify, rollback. Local SQLite only.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { buildTools, render } from "../../data-updates/2026-12-25-new-dev-ai-vendors/generate.mjs";
import { checkCatalogue } from "../lib/catalogue-consistency.mjs";

const read = (p) => readFileSync(new URL(`../../${p}`, import.meta.url), "utf8");
const sql = (name) => read(`data-updates/2026-12-25-new-dev-ai-vendors/${name}`);
const tools = buildTools();
const domains = tools.map((t) => t.card.domain);
const catalogue = JSON.parse(read("frontend/data/tools.json")).filter((t) => !domains.includes(t.domain));

/** Schema, then the two migrations the package needs, then today's catalogue. */
function freshDb() {
  const db = new DatabaseSync(":memory:");
  db.exec("PRAGMA foreign_keys = ON");
  db.exec(read("backend/schema.sql"));
  db.exec("DROP TABLE tool_tier_facts; DROP TABLE tool_policy_facts;");
  db.exec(read("backend/migrations/2026-11-30-add-tool-policy-facts.sql"));
  db.exec(read("backend/migrations/2026-12-24-add-tool-tier-facts.sql"));
  const insert = db.prepare("INSERT INTO tools (domain, name, compliance_status, shared_domain) VALUES (?, ?, ?, ?)");
  for (const t of catalogue) insert.run(t.domain, t.name, t.compliance_status, t.shared_domain ? 1 : 0);
  return db;
}
const dump = (db) =>
  JSON.stringify(["tools", "tool_policy_facts", "tool_tier_facts", "compliance_changelog"].map((t) => db.prepare(`SELECT * FROM ${t} ORDER BY 1, 2`).all()));
const verify = (db) => sql("verify.sql").split(/;\n/).filter((s) => /\bSELECT\b/.test(s)).map((s) => db.prepare(s).get());
const failed = (db) => verify(db).filter((r) => r.result !== "ok").map((r) => r.check_name);

test("the SQL and README match sources.mjs", () => {
  for (const [name, body] of Object.entries(render(tools))) assert.equal(sql(name), body, name);
});

test("applies, verifies, is safe to run twice, and rolls back exactly", () => {
  const db = freshDb();
  const before = dump(db);
  assert.ok(failed(db).length > 0, "verify must fail before apply");

  db.exec(sql("apply.sql"));
  const applied = dump(db);
  const tierRows = tools.reduce((n, t) => n + t.tiers.length, 0);
  assert.equal(verify(db).length, tools.length * 2 + tierRows + 2);
  assert.deepEqual(failed(db), []);
  assert.equal(db.prepare("SELECT COUNT(*) n FROM tools").get().n, catalogue.length + tools.length);
  assert.equal(db.prepare("SELECT COUNT(*) n FROM tool_tier_facts").get().n, tierRows);

  db.exec(sql("apply.sql"));
  assert.equal(dump(db), applied);

  for (let i = 0; i < 2; i++) {
    db.exec(sql("rollback.sql"));
    assert.equal(dump(db), before);
  }
});

test("never touches a domain that is already in the catalogue", () => {
  for (const existing of [domains[0], `www.${domains[0]}`]) {
    const db = freshDb();
    db.prepare("INSERT INTO tools (domain, name, compliance_status) VALUES (?, 'Existing', 'unrated')").run(existing);
    const rows = () => JSON.stringify(db.prepare("SELECT t.*, (SELECT COUNT(*) FROM tool_policy_facts f WHERE f.tool_id = t.id) facts, (SELECT COUNT(*) FROM tool_tier_facts f WHERE f.tool_id = t.id) tiers FROM tools t WHERE name = 'Existing'").all());
    const before = rows();
    db.exec(sql("apply.sql"));
    assert.equal(rows(), before);
    assert.ok(failed(db).includes(`${domains[0]} card`), "verify reports the skipped vendor");
    db.exec(sql("rollback.sql"));
    assert.equal(rows(), before);
  }
});

test("rollback leaves a card that was rechecked later, with its facts", () => {
  const db = freshDb();
  db.exec(sql("apply.sql"));
  db.prepare("UPDATE tools SET last_checked_at = '2027-01-15T00:00:00.000Z' WHERE domain = ?").run(domains[0]);
  db.exec(sql("rollback.sql"));
  const left = db.prepare(`SELECT t.domain, (SELECT COUNT(*) FROM tool_policy_facts f WHERE f.tool_id = t.id) facts, (SELECT COUNT(*) FROM tool_tier_facts f WHERE f.tool_id = t.id) tiers FROM tools t WHERE domain IN (${domains.map(() => "?").join(", ")})`).all(...domains);
  assert.deepEqual(left.map((r) => ({ ...r })), [{ domain: domains[0], facts: 1, tiers: tools[0].tiers.length }]);
});

test("the new cards pass the catalogue consistency checks", () => {
  const cards = tools.map(({ card, facts }) => ({ ...card, source_urls: JSON.parse(card.source_urls), policy_facts: facts }));
  assert.deepEqual(checkCatalogue(cards), []);
  for (const { card } of tools) assert.ok(card.summary.length <= 500, `${card.domain} summary is ${card.summary.length} characters`);
});

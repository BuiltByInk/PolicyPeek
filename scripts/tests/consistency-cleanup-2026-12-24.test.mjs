// data-updates/2026-12-24-consistency-cleanup/: quotes, apply, verify, guard and rollback, on local SQLite only.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { locate } from "../build-policy-facts.mjs";
import { checkCatalogue } from "../lib/catalogue-consistency.mjs";

const read = (p) => readFileSync(new URL(`../../${p}`, import.meta.url), "utf8");
const sql = (name) => read(`data-updates/2026-12-24-consistency-cleanup/${name}.sql`);
const TARGETS = ["figma.com", "meshy.ai"];
const tools = JSON.parse(read("frontend/data/tools.json"));
const evidence = JSON.parse(read("frontend/data/policy-facts-evidence.json"));

// The catalogue moves on after this package is applied, so the rows start from the state it was written for.
// The 22 December package, live since then, set the same field on ten cards.
const PRE_22_DEC = ["openai.com", "figma.com", "granola.ai", "meshy.ai", "jetbrains.com", "claude.com", "kimi.com", "mistral.ai", "kling.ai", "photoroom.com", "elevenlabs.io", "freshdesk.com", "heygen.com", "hubspot.com", "intercom.com"];
const facts = (t) => {
  if (!t.policy_facts) return t.policy_facts;
  const f = PRE_22_DEC.includes(t.domain) ? { ...t.policy_facts, opt_out_available_on: "unclear" } : { ...t.policy_facts };
  if (t.domain === "figma.com") f.last_verified_at = "2026-11-04";
  return f;
};
const bit = (v) => (v === true ? 1 : v === false ? 0 : null);

function seed() {
  const db = new DatabaseSync(":memory:");
  db.exec(read("backend/schema.sql"));
  const tool = db.prepare("INSERT INTO tools (id, name, domain, compliance_status, trains_on_user_data, opt_out_available, source_urls, verified, summary) VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?)");
  const fact = db.prepare("INSERT INTO tool_policy_facts (tool_id, trains_by_default, opt_out_method, opt_out_available_on, source_url, last_verified_at, evidence) VALUES (?, ?, ?, ?, ?, ?, ?)");
  tools.forEach((t, i) => {
    tool.run(i + 1, t.name, t.domain, t.compliance_status, bit(t.trains_on_user_data), bit(t.opt_out_available), JSON.stringify(t.source_urls), t.summary);
    const f = facts(t);
    if (!f) return;
    const { opt_out_available_on: _, ...ev } = evidence[t.domain] ?? {};
    fact.run(i + 1, f.trains_by_default, f.opt_out_method, f.opt_out_available_on, f.source_url, f.last_verified_at, JSON.stringify(PRE_22_DEC.includes(t.domain) ? ev : (evidence[t.domain] ?? {})));
  });
  return db;
}
const run = (db, name) => {
  db.exec("BEGIN");
  try {
    db.exec(sql(name));
    db.exec("COMMIT");
  } catch (e) {
    db.exec("ROLLBACK");
    throw e;
  }
};
const dump = (db) => db.prepare("SELECT t.domain, f.opt_out_available_on AS plan, f.evidence FROM tool_policy_facts f JOIN tools t ON t.id = f.tool_id ORDER BY 1").all().map((r) => ({ ...r }));
const verdicts = (db) => JSON.stringify(db.prepare("SELECT * FROM tools ORDER BY id").all());

test("apply, verify, refuse a second run, roll back", () => {
  const db = seed();
  const before = dump(db);
  const toolsBefore = verdicts(db);
  run(db, "apply");
  const after = dump(db);
  assert.deepEqual(after.filter((r, i) => r.plan !== before[i].plan || r.evidence !== before[i].evidence).map((r) => r.domain), TARGETS);
  assert.deepEqual(db.prepare(sql("verify")).all().map((r) => r.result), ["ok", "ok", "ok"]);
  assert.equal(verdicts(db), toolsBefore);

  const plan = Object.fromEntries(after.map((r) => [r.domain, r.plan]));
  const count = (planOf) => checkCatalogue(tools.map((t) => ({ ...t, policy_facts: t.policy_facts && { ...t.policy_facts, opt_out_available_on: planOf(t) } }))).length;
  assert.equal(count((t) => facts(t).opt_out_available_on) - count((t) => plan[t.domain]), 2);

  assert.throws(() => run(db, "apply"), /malformed JSON/);
  assert.deepEqual(dump(db), after);
  run(db, "rollback");
  assert.deepEqual(dump(db), before);
  run(db, "rollback");
  assert.deepEqual(dump(db), before);
});

test("stops, and rolls back nothing, if the 22 December package already ran", () => {
  const db = seed();
  run({ exec: (s) => db.exec(s === sql("apply") ? read("data-updates/2026-12-22-optout-availability-triage/apply.sql") : s) }, "apply");
  const old = dump(db);
  assert.throws(() => run(db, "apply"), /malformed JSON/);
  run(db, "rollback");
  assert.deepEqual(dump(db), old);
});

test("every quote is word for word in the approved card, on a page the card cites", () => {
  const db = seed();
  run(db, "apply");
  for (const domain of TARGETS) {
    const ev = JSON.parse(dump(db).find((r) => r.domain === domain).evidence).opt_out_available_on;
    const tool = tools.find((t) => t.domain === domain);
    const pin = tool.source_urls.indexOf(ev.url[0]);
    const hit = locate(ev.quote, tool, { tools, d1: [], web: [], qa: [] }, pin);
    assert.ok(hit, domain);
    assert.deepEqual([hit.quote, hit.url], [ev.quote, ev.url]);
  }
});

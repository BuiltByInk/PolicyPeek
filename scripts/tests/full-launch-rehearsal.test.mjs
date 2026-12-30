// Full launch rehearsal (25 Dec 2026): every migration and every held package from 24-25 December,
// in the order of DEPLOY_RUNBOOK_2026-12-24_PRIVACY_AS_CODE.md, then all the rollbacks in reverse.
// Local in-memory SQLite only. Never touches D1 or the network.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { computeVerdict } from "../../backend/src/rules.ts";
import { evaluateContext } from "../../packages/core/src/index.ts";
import { AFTER as CORRECTED, BEFORE as REVIEWED } from "../../data-updates/2026-12-25-wave3-verdict-corrections/generate.mjs";
import { ROWS as SUPABASE_COHERE } from "../../data-updates/2026-12-24-supabase-cohere-verdicts/generate.mjs";
import { buildTools } from "../../data-updates/2026-12-25-new-dev-ai-vendors/generate.mjs";
import { ROWS as ENTERPRISE } from "../../data-updates/2026-12-25-new-enterprise-ai-vendors/generate.mjs";
import { ROWS as WAVE6 } from "../../data-updates/2026-12-25-new-wave6-vendors/generate.mjs";
import { ROWS as WAVE7 } from "../../data-updates/2026-12-25-new-wave7-vendors/generate.mjs";

const url = (p) => new URL(`../../${p}`, import.meta.url);
const read = (p) => readFileSync(url(p), "utf8");
const RUNBOOK = "DEPLOY_RUNBOOK_2026-12-24_PRIVACY_AS_CODE.md";

// Live before this launch: runbook step 0 checks for them.
const EARLIER_MIGRATIONS = [
  "2026-09-13-add-opt-out-available",
  "2026-09-18-add-not-ai-tool-status",
  "2026-09-19-add-last-checked",
  "2026-10-15-add-manual-override",
  "2026-11-30-add-tool-policy-facts",
  "2026-12-02-add-challenge-log",
  "2026-12-22-add-billing-and-watchlists", // creates watchlists, which alert_deliveries references
  "2026-12-22-add-alert-deliveries",
];
const TIER_FACTS = "2026-12-24-add-tool-tier-facts";
const migration = (name) => ({ name, apply: `backend/migrations/${name}.sql`, rollback: `backend/rollbacks/${name}.rollback.sql` });
const pkg = (name, checks) => ({
  name, checks,
  apply: `data-updates/${name}/apply.sql`,
  verify: `data-updates/${name}/verify.sql`,
  rollback: `data-updates/${name}/rollback.sql`,
});
/** The launch order. `checks` is how many results verify.sql must give. */
const LAUNCH = [
  migration(TIER_FACTS),
  migration("2026-12-24-link-api-keys-to-users"),
  migration("2026-12-25-add-watchlist-webhooks"),
  pkg("2026-12-24-tier-facts", 6),
  pkg("2026-12-24-tier-facts-wave2", 6),
  pkg("2026-12-25-tier-facts-wave3", 6),
  pkg("2026-12-24-consistency-cleanup", 3),
  pkg("2026-12-24-supabase-cohere-verdicts", 3),
  pkg("2026-12-25-wave3-verdict-corrections", 5),
  pkg("2026-12-25-new-dev-ai-vendors", 78),
  pkg("2026-12-25-new-enterprise-ai-vendors", 13),
  pkg("2026-12-25-new-wave6-vendors", 19),
  pkg("2026-12-25-new-wave7-vendors", 11),
  migration("2026-12-24-add-unknown-tool-demand"),
];
/** Cards the 22 December opt-out package set to "free". The launch was reviewed against them as "unclear". */
const OPT_OUT_22_DEC = ["openai.com", "figma.com", "granola.ai", "meshy.ai", "jetbrains.com", "claude.com", "kimi.com", "mistral.ai", "kling.ai", "photoroom.com", "elevenlabs.io", "freshdesk.com", "heygen.com", "hubspot.com", "intercom.com"];
const NEW_CARDS = [...buildTools(), ...ENTERPRISE, ...WAVE6, ...WAVE7].map((r) => r.card);

const TABLES = ["tools", "tool_policy_facts", "tool_tier_facts", "compliance_changelog", "api_keys", "users", "watchlists", "alert_deliveries", "webhook_deliveries", "unknown_tool_demand"];
const bit = (v) => (v === null || v === undefined ? null : Number(v));
const bind = (o) => Object.values(o).map((v) => (typeof v === "boolean" ? Number(v) : Array.isArray(v) ? JSON.stringify(v) : v));
const insert = (db, table, row) =>
  db.prepare(`INSERT INTO ${table} (${Object.keys(row).join(", ")}) VALUES (${Object.keys(row).map(() => "?").join(", ")})`).run(...bind(row)).lastInsertRowid;

/** One file is all or nothing, as on D1. */
function run(db, file) {
  db.exec("BEGIN");
  try {
    db.exec(read(file));
    db.exec("COMMIT");
  } catch (e) {
    db.exec("ROLLBACK");
    throw new Error(`${file}: ${e.message}`);
  }
}

/** Table and index shapes. Column order is ignored: ALTER TABLE adds columns at the end. */
function shape(db) {
  const names = db.prepare("SELECT type, name FROM sqlite_master WHERE name NOT LIKE 'sqlite_%' ORDER BY type, name").all().map((r) => `${r.type} ${r.name}`);
  const columns = db.prepare("SELECT m.name AS tbl, c.name, c.type, c.\"notnull\" AS required, c.dflt_value, c.pk FROM sqlite_master m, pragma_table_info(m.name) c WHERE m.type = 'table' AND m.name NOT LIKE 'sqlite_%' ORDER BY 1, 2").all().map((r) => ({ ...r }));
  return { names, columns };
}

/** Everything a step could change. updated_at is left out, and JSON is parsed so spacing never matters. */
function dump(db) {
  const exists = new Set(db.prepare("SELECT name FROM sqlite_master WHERE type = 'table'").all().map((r) => r.name));
  return Object.fromEntries(TABLES.filter((t) => exists.has(t)).map((table) => [
    table,
    db.prepare(`SELECT * FROM ${table} ORDER BY 1, 2`).all().map(({ updated_at: _, ...r }) => ({
      ...r,
      ...(r.evidence ? { evidence: JSON.parse(r.evidence) } : {}),
      ...(r.source_urls ? { source_urls: JSON.parse(r.source_urls) } : {}),
    })),
  ]));
}

/** Every result in verify.sql, whichever statement it comes from. */
function verify(db, file) {
  return read(file).split(/;\s*(?:\n|$)/).filter((s) => /^\s*(SELECT|WITH)\b/m.test(s)).flatMap((s) => db.prepare(s).all());
}
const failures = (db, file) => verify(db, file).filter((r) => r.result !== "ok");

/**
 * The database as it is before launch: schema.sql, taken back by every rollback and rebuilt by the
 * earlier migrations, then filled from tools.json. Once the launch is live and tools.json holds the
 * new data, the cards this launch changes go back to their reviewed state, so the test keeps working.
 */
function preLaunchDb() {
  const db = new DatabaseSync(":memory:");
  db.exec("PRAGMA foreign_keys = ON");
  db.exec(read("backend/schema.sql"));
  const later = LAUNCH.filter((s) => !s.verify);
  for (const m of [...EARLIER_MIGRATIONS.map(migration), ...later].reverse()) run(db, m.rollback);
  for (const m of EARLIER_MIGRATIONS) run(db, migration(m).apply);

  const facts = JSON.parse(read("frontend/data/policy-facts-evidence.json"));
  const added = new Set(NEW_CARDS.map((c) => c.domain));
  const reviewed = { ...REVIEWED, ...SUPABASE_COHERE.before };
  const corrected = { ...CORRECTED, ...SUPABASE_COHERE.after };
  // tools.json doesn't carry manual_override. These cards have it set, as recorded in the packages.
  for (const t of JSON.parse(read("frontend/data/tools.json"))) {
    if (added.has(t.domain)) continue;
    const before = reviewed[t.domain];
    const released = before && t.compliance_status === corrected[t.domain].card.compliance_status;
    const card = {
      name: t.name, domain: t.domain, compliance_status: t.compliance_status, summary: t.summary, data_retention: t.data_retention,
      trains_on_user_data: bit(t.trains_on_user_data), gdpr_mentioned: bit(t.gdpr_mentioned), opt_out_available: bit(t.opt_out_available),
      source_urls: t.source_urls, verified: t.verified, auto_published: t.auto_published, shared_domain: t.shared_domain,
      last_checked_at: t.last_checked_at, manual_override: before ? before.card.manual_override : false,
      ...(released ? before.card : {}),
      // Live, Dust's summary has double quotes where the reviewed one has single. The corrections package's guard
      // compares it exactly, so it stops on live data until its before.json is refreshed.
      ...(t.domain === "dust.tt" ? { summary: before.card.summary } : {}),
    };
    const tool_id = insert(db, "tools", card);
    if (!t.policy_facts) continue;
    const row = released ? { ...t.policy_facts, ...before.facts } : { ...t.policy_facts };
    const evidence = { ...(released ? before.evidence : facts[t.domain]) };
    if (OPT_OUT_22_DEC.includes(t.domain)) {
      row.opt_out_available_on = "unclear";
      delete evidence.opt_out_available_on;
    }
    if (t.domain === "figma.com") row.last_verified_at = "2026-11-04";
    insert(db, "tool_policy_facts", { tool_id, ...row, evidence: JSON.stringify(evidence) });
  }
  insert(db, "api_keys", { key_hash: "a".repeat(64), tier: "paid", label: "added by hand" });
  // A customer whose Slack alerts already work. Every step and every rollback must leave this alone.
  const user_id = insert(db, "users", { email: "customer@example.com", plan: "starter", subscription_status: "active" });
  const watchlist_id = insert(db, "watchlists", { user_id, name: "Main", slack_webhook_url: ["https://hooks.slack.com", "services", "test"].join("/") });
  insert(db, "alert_deliveries", { watchlist_id, alert_type: "change_alert", ref_key: "changelog:1", channel: "slack", status: "sent" });
  return db;
}

function assertHealthy(db, step) {
  assert.deepEqual(db.prepare("PRAGMA foreign_key_check").all(), [], `${step}: foreign keys`);
  assert.equal(db.prepare("PRAGMA integrity_check").get().integrity_check, "ok", `${step}: integrity, including CHECK constraints`);
  const none = (what, sql) => assert.deepEqual(db.prepare(sql).all().map((r) => ({ ...r })), [], `${step}: ${what}`);
  none("one card per domain", "SELECT lower(CASE WHEN domain LIKE 'www.%' THEN substr(domain, 5) ELSE domain END) AS d FROM tools GROUP BY d HAVING COUNT(*) > 1");
  none("one card per name", "SELECT lower(name) AS n FROM tools GROUP BY n HAVING COUNT(*) > 1");
  none("one facts row per card", "SELECT tool_id FROM tool_policy_facts GROUP BY tool_id HAVING COUNT(*) > 1");
  none("one row per card and plan", "SELECT tool_id, tier FROM tool_tier_facts GROUP BY tool_id, tier HAVING COUNT(*) > 1");
}

/** Every published verdict must be what rules.ts gives for the stored facts, and the free plan must agree with it. */
function assertVerdicts(db, step) {
  const bool = (v) => (v === null ? null : Boolean(v));
  const cards = db.prepare("SELECT * FROM tools").all();
  const tiers = db.prepare("SELECT * FROM tool_tier_facts").all();
  const facts = new Map(db.prepare("SELECT tool_id, trains_by_default FROM tool_policy_facts").all().map((r) => [r.tool_id, r.trains_by_default]));
  for (const c of cards) {
    const flags = { trains_on_user_data: bool(c.trains_on_user_data), opt_out_available: bool(c.opt_out_available), shared_domain: Boolean(c.shared_domain) };
    // not_ai_tool is decided from the policy text, which isn't stored here. It must still be an "unknown training" card.
    const got = computeVerdict({ ...flags, data_retention: null, gdpr_mentioned: null, relevant_clauses: [c.summary ?? ""] }, { sharedDomain: flags.shared_domain });
    if (c.compliance_status === "not_ai_tool") assert.equal(c.trains_on_user_data, null, `${step}: ${c.domain} verdict`);
    else assert.equal(c.compliance_status, got, `${step}: ${c.domain} verdict`);
    if (facts.has(c.id) && !c.shared_domain) {
      const word = { true: "yes", false: "no", null: "unclear" }[flags.trains_on_user_data];
      assert.equal(facts.get(c.id), word, `${step}: ${c.domain} card and facts disagree on training`);
    }
    for (const row of tiers.filter((r) => r.tool_id === c.id && r.tier === "consumer_free")) {
      const tool = { ...c, ...flags, matched_domain: c.domain, source_urls: JSON.parse(c.source_urls), policy_facts: null, tier_facts: { [row.tier]: row } };
      assert.equal(evaluateContext(tool, "consumer_free").effective_status, c.compliance_status, `${step}: ${c.domain} free plan row and card disagree`);
    }
  }
}

function rehearse(steps) {
  const db = preLaunchDb();
  const start = { shape: shape(db), rows: dump(db) };
  const undo = [];
  const applied = [];
  for (const step of steps) {
    undo.push({ step, before: dump(db), shape: shape(db) });
    if (step.verify) assert.ok(failures(db, step.verify).length > 0, `${step.name}: verify.sql must fail before apply`);
    run(db, step.apply);
    if (step.verify) applied.push(step);
    for (const p of applied) {
      const results = verify(db, p.verify);
      assert.equal(results.length, p.checks, `${p.name}: number of checks`);
      assert.deepEqual(results.filter((r) => r.result !== "ok"), [], `${p.name}: verify.sql after ${step.name}`);
    }
    if (db.prepare("SELECT 1 FROM sqlite_master WHERE name = 'tool_tier_facts'").get()) {
      assertHealthy(db, step.name);
      assertVerdicts(db, step.name);
    }
  }
  return { db, start, undo };
}

const changes = (before, after) => {
  const old = new Map(before.tools.map((t) => [t.domain, t.compliance_status]));
  return Object.fromEntries(after.tools.filter((t) => old.get(t.domain) !== t.compliance_status).map((t) => [t.domain, t.compliance_status]));
};
const verdictsOf = (cards) => Object.fromEntries(cards.map((c) => [c.domain, c.compliance_status]));
const verdictsIn = (rows) => Object.fromEntries(Object.entries(rows).map(([d, r]) => [d, r.card.compliance_status]));

test("the launch order covers every migration and held package up to 25 December", () => {
  // Later files belong to later launches.
  const upTo = (dir, from) => readdirSync(url(dir)).filter((f) => f >= from && f < "2026-12-26").map((f) => f.replace(/\.sql$/, "")).sort();
  const names = (steps) => steps.map((s) => s.name).sort();
  assert.deepEqual([...EARLIER_MIGRATIONS, ...names(LAUNCH.filter((s) => !s.verify))].sort(), upTo("backend/migrations", "2026"));
  assert.deepEqual(names(LAUNCH.filter((s) => s.verify)), upTo("data-updates", "2026-12-24"));
});

test("the runbook runs the same files in the same order", () => {
  const commands = [...read(RUNBOOK).matchAll(/--file (?:migrations\/([^\s\/`]+)\.sql|\.\.\/data-updates\/([^\s\/`]+)\/apply\.sql)/g)]
    .map((m) => m[1] ?? m[2])
    .filter((name) => LAUNCH.some((s) => s.name === name));
  assert.deepEqual(commands, LAUNCH.map((s) => s.name));
});

test("the runbook's count table matches the rehearsal", () => {
  const db = preLaunchDb();
  const table = [...read(RUNBOOK).matchAll(/^\| (3[a-j]) \| (\d+) \| (\d+) \|/gm)].map((m) => [m[1], Number(m[2]), Number(m[3])]);
  const cards = db.prepare("SELECT COUNT(*) AS n FROM tools").get().n;
  const counts = [];
  for (const step of LAUNCH) {
    run(db, step.apply);
    if (step.verify) counts.push(Object.values(db.prepare("SELECT (SELECT COUNT(*) FROM tool_tier_facts) AS f, (SELECT COUNT(*) FROM tools) AS t").get()));
  }
  // The runbook starts from 87 tools. Compare growth, so a tool published later doesn't break this.
  assert.deepEqual(table, counts.map(([f, t], i) => [`3${"abcdefghij"[i]}`, f, t - cards + 87]));
});

test("migrations rebuild schema.sql exactly", () => {
  const db = preLaunchDb();
  for (const step of LAUNCH.filter((s) => !s.verify)) run(db, step.apply);
  const fresh = new DatabaseSync(":memory:");
  fresh.exec(read("backend/schema.sql"));
  assert.deepEqual(shape(db), shape(fresh));
});

/** The only packages that may change or add a verdict, and exactly what each one gives. */
const VERDICT_CHANGES = {
  "2026-12-24-supabase-cohere-verdicts": verdictsIn(SUPABASE_COHERE.after),
  "2026-12-25-wave3-verdict-corrections": verdictsIn(CORRECTED),
  "2026-12-25-new-dev-ai-vendors": verdictsOf(buildTools().map((r) => r.card)),
  "2026-12-25-new-enterprise-ai-vendors": verdictsOf(ENTERPRISE.map((r) => r.card)),
  "2026-12-25-new-wave6-vendors": verdictsOf(WAVE6.map((r) => r.card)),
  "2026-12-25-new-wave7-vendors": verdictsOf(WAVE7.map((r) => r.card)),
};

// Every package after the approved first one is Elliot's choice, so skipping any of them must work too.
const CHOICES = LAUNCH.filter((s) => s.verify).slice(1);
for (const [label, steps] of [
  ["everything", LAUNCH],
  ...CHOICES.map((skip) => [`without ${skip.name}`, LAUNCH.filter((s) => s !== skip)]),
  ["with no optional package", LAUNCH.filter((s) => !CHOICES.includes(s))],
]) {
  test(`full launch, ${label}: applies in order, verifies after every step, and rolls back exactly`, () => {
    const { db, start, undo } = rehearse(steps);
    assert.deepEqual(changes(start.rows, dump(db)), Object.assign({}, ...steps.map((s) => VERDICT_CHANGES[s.name] ?? {})));

    for (const { step, before, shape: was } of undo.reverse()) {
      run(db, step.rollback);
      const now = dump(db);
      // Correction packages add changelog rows for the change and the undo. That history is meant to stay.
      if (step.verify) {
        const kept = now.compliance_changelog.filter((r) => before.compliance_changelog.some((b) => b.id === r.id));
        assert.deepEqual(kept, before.compliance_changelog, `${step.name}: changelog history`);
      }
      assert.deepEqual({ ...now, compliance_changelog: null }, { ...before, compliance_changelog: null }, `${step.name}: rollback`);
      assert.deepEqual(shape(db), was, `${step.name}: schema after rollback`);
      assert.deepEqual(db.prepare("PRAGMA foreign_key_check").all(), [], `${step.name}: foreign keys after rollback`);
    }
    assert.deepEqual(shape(db), start.shape);
  });
}

test("running any package a second time never changes or duplicates a row", () => {
  const { db } = rehearse(LAUNCH);
  const after = dump(db);
  for (const step of LAUNCH.filter((s) => s.verify)) {
    try {
      run(db, step.apply);
    } catch (e) {
      assert.match(e.message, /malformed JSON/, step.name); // its guard stopped it
    }
    assert.deepEqual(dump(db), after, step.name);
  }
});

test("holding back Descript: the runbook's DELETE removes only its two rows, and wave 3 still rolls back", () => {
  const sql = read(RUNBOOK).match(/"(DELETE FROM tool_tier_facts [^"]*descript\.com[^"]*)"/)[1];
  const upTo = LAUNCH.slice(0, LAUNCH.findIndex((s) => s.name === "2026-12-25-tier-facts-wave3") + 1);
  const { db, undo } = rehearse(upTo);
  const before = dump(db);
  const descript = before.tools.find((t) => t.domain === "descript.com").id;
  db.exec(sql);
  const after = dump(db);
  assert.equal(before.tool_tier_facts.length - after.tool_tier_facts.length, 2);
  assert.deepEqual(after, { ...before, tool_tier_facts: before.tool_tier_facts.filter((r) => r.tool_id !== descript) });

  const wave3 = upTo.at(-1);
  assert.deepEqual(failures(db, wave3.verify).map((r) => [r.check_name, r.actual]), [["tier_rows", 62], ["tier_tools", 31]]);
  for (const step of LAUNCH.slice(upTo.length)) {
    run(db, step.apply);
    if (step.verify) assert.deepEqual(failures(db, step.verify), [], step.name);
  }
  for (const step of LAUNCH.slice(upTo.length).reverse()) run(db, step.rollback);
  run(db, wave3.rollback);
  assert.deepEqual(dump(db).tool_tier_facts, undo.at(-1).before.tool_tier_facts);
});

test("tier facts can't be added before their table exists", () => {
  const db = preLaunchDb();
  const before = dump(db);
  for (const step of LAUNCH.filter((s) => /tier-facts/.test(s.name) && s.verify)) {
    assert.throws(() => run(db, step.apply), /no such table: tool_tier_facts/);
  }
  assert.deepEqual(dump(db), before);
});

/** Steps 8b and 8c run on the watcher's own database, in this order. */
const WATCHER = "workers/policy-watcher";
const WATCHER_SYNC = "data-updates/2026-12-26-watcher-sync-new-vendors";
const WATCHER_LAUNCH = [
  { apply: `${WATCHER}/migrations/0007_url_health.sql`, rollback: `${WATCHER}/rollbacks/0007_url_health.rollback.sql` },
  { apply: `${WATCHER_SYNC}/apply.sql`, rollback: `${WATCHER_SYNC}/rollback.sql` },
];

test("watcher steps 8b and 8c: the runbook's order, one watched page per new card with its live verdict, and back", () => {
  const files = [...read(RUNBOOK).matchAll(/execute policypeek-watcher [^`]*?--file (\S+)/g)].map((m) => m[1].replace(/^\.\.\//, "").replace(/^policy-watcher/, WATCHER));
  assert.deepEqual(files, [WATCHER_LAUNCH[0].apply, WATCHER_LAUNCH[0].rollback, WATCHER_LAUNCH[1].apply, `${WATCHER_SYNC}/verify.sql`]);

  const db = new DatabaseSync(":memory:");
  const earlier = readdirSync(url(`${WATCHER}/migrations`)).filter((f) => f.endsWith(".sql") && f < "0007").sort();
  for (const f of earlier) run(db, `${WATCHER}/migrations/${f}`);
  const start = shape(db);
  for (const step of WATCHER_LAUNCH) run(db, step.apply);
  assert.deepEqual(verify(db, `${WATCHER_SYNC}/verify.sql`).map((r) => r.result), ["ok", "ok"]);

  // Compare with what the catalogue steps leave in policypeek-db.
  const { db: catalogue } = rehearse(LAUNCH);
  const cards = new Map(catalogue.prepare("SELECT domain, name, compliance_status FROM tools").all().map((t) => [t.domain, [t.name, t.compliance_status]]));
  const watched = db.prepare("SELECT tool_slug, tool_name, card_status FROM watch_targets").all();
  assert.deepEqual(watched.map((w) => w.tool_slug).sort(), NEW_CARDS.map((c) => c.domain).sort());
  for (const w of watched) assert.deepEqual([w.tool_name, w.card_status], cards.get(w.tool_slug), w.tool_slug);

  for (const step of [...WATCHER_LAUNCH].reverse()) run(db, step.rollback);
  assert.equal(db.prepare("SELECT COUNT(*) AS n FROM watch_targets").get().n, 0);
  assert.deepEqual(shape(db), start);
});

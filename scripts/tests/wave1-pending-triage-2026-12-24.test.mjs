import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
let DatabaseSync;
try {
  ({ DatabaseSync } = require("node:sqlite"));
} catch {
  DatabaseSync = null;
}

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "../..");
const PKG = join(ROOT, "data-updates/2026-12-24-wave1-pending-triage");

const TARGET_DOMAINS = [
  "airtable.com",
  "augmentcode.com",
  "calendly.com",
  "clay.com",
  "framer.com",
  "linear.app",
  "superhuman.com",
];

const TARGET_PENDING = [
  [261, "linear.app", null, "https://linear.app/privacy"],
  [275, "superhuman.com", "Superhuman", "https://superhuman.com/legal/privacy-policy"],
  [284, "airtable.com", "Airtable AI", "https://www.airtable.com/company/privacy"],
  [288, "augmentcode.com", "Augment Code", "https://www.augmentcode.com/legal/privacy-policy"],
  [289, "calendly.com", "Calendly", "https://calendly.com/legal/privacy-notice"],
  [290, "clay.com", "Clay", "https://www.clay.com/privacy"],
  [297, "framer.com", "Framer AI", "https://www.framer.com/legal/privacy-statement"],
];

function splitStatements(sql) {
  const stmts = [];
  let cur = "";
  let inSingle = false;
  for (let i = 0; i < sql.length; i++) {
    const ch = sql[i];
    if (ch === "'" && !inSingle) {
      inSingle = true;
      cur += ch;
    } else if (ch === "'" && inSingle) {
      cur += ch;
      if (sql[i + 1] === "'") {
        cur += "'";
        i++;
      } else {
        inSingle = false;
      }
    } else if (!inSingle && ch === "-" && sql[i + 1] === "-") {
      while (i < sql.length && sql[i] !== "\n") i++;
    } else if (!inSingle && ch === ";") {
      if (cur.trim()) stmts.push(cur.trim());
      cur = "";
    } else {
      cur += ch;
    }
  }
  if (cur.trim()) stmts.push(cur.trim());
  return stmts;
}

function runSqlFile(db, path) {
  const sql = readFileSync(path, "utf8");
  const rows = [];
  for (const stmt of splitStatements(sql)) {
    const prepared = db.prepare(stmt);
    if (prepared.columns().length > 0) rows.push(...prepared.all());
    else prepared.run();
  }
  return rows;
}

function seedMemoryDb() {
  const db = new DatabaseSync(":memory:");
  db.exec(readFileSync(join(ROOT, "backend/schema.sql"), "utf8"));

  const tools = JSON.parse(readFileSync(join(ROOT, "frontend/data/tools.json"), "utf8"));
  const insertTool = db.prepare(`
    INSERT INTO tools (
      id, name, domain, compliance_status, data_retention, trains_on_user_data,
      gdpr_mentioned, opt_out_available, source_urls, verified, shared_domain,
      auto_published, sourced_from_archive, summary, last_checked_at, manual_override
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const insertFacts = db.prepare(`
    INSERT INTO tool_policy_facts (
      tool_id, trains_by_default, opt_out_method, opt_out_url, opt_out_available_on,
      retention_period, retention_days, zero_data_retention_offered, business_plan_differs,
      business_plan_note, source_url, last_verified_at, evidence
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  for (const t of tools) {
    insertTool.run(
      t.id ?? null, t.name ?? null, t.domain ?? null, t.compliance_status ?? null, t.data_retention ?? null,
      t.trains_on_user_data === true ? 1 : t.trains_on_user_data === false ? 0 : null,
      t.gdpr_mentioned === true ? 1 : t.gdpr_mentioned === false ? 0 : null,
      t.opt_out_available === true ? 1 : t.opt_out_available === false ? 0 : null,
      JSON.stringify(t.source_urls ?? []), t.verified ? 1 : 0, t.shared_domain ? 1 : 0,
      t.auto_published ? 1 : 0, t.sourced_from_archive ? 1 : 0, t.summary ?? null,
      t.last_checked_at ?? null, t.manual_override ? 1 : 0
    );
    const f = t.policy_facts;
    if (f) {
      insertFacts.run(
        t.id ?? null, f.trains_by_default ?? null, f.opt_out_method ?? null, f.opt_out_url ?? null,
        f.opt_out_available_on ?? null, f.retention_period ?? null, f.retention_days ?? null,
        f.zero_data_retention_offered ?? null, f.business_plan_differs ?? null, f.business_plan_note ?? null,
        f.source_url ?? null, f.last_verified_at ?? null, "{}"
      );
    }
  }

  const insertPending = db.prepare(`
    INSERT INTO pending_checks (id, domain, name, is_recheck, status, source_url, extracted_facts)
    VALUES (?, ?, ?, 0, 'extracted', ?, '{"trains_on_user_data":null}')
  `);
  for (const [id, domain, name, sourceUrl] of TARGET_PENDING) {
    insertPending.run(id, domain, name, sourceUrl);
  }

  return db;
}

test("wave1-pending-triage apply.sql, verify.sql, guard rejection, and rollback.sql execute cleanly in SQLite", { skip: !DatabaseSync }, () => {
  const db = seedMemoryDb();
  const snapshot = () => ({
    tools: db.prepare(`
      SELECT domain, name, compliance_status, trains_on_user_data, opt_out_available, gdpr_mentioned, verified
      FROM tools
      WHERE domain IN (${TARGET_DOMAINS.map(() => "?").join(",")})
      ORDER BY domain
    `).all(...TARGET_DOMAINS),
    pending: db.prepare(`
      SELECT id, domain, status FROM pending_checks WHERE id IN (261,275,284,288,289,290,297) ORDER BY id
    `).all(),
    facts: db.prepare(`
      SELECT t.domain, f.trains_by_default, f.opt_out_available_on, f.retention_days, f.zero_data_retention_offered, f.business_plan_differs, f.last_verified_at
      FROM tool_policy_facts f JOIN tools t ON t.id = f.tool_id
      WHERE t.domain IN (${TARGET_DOMAINS.map(() => "?").join(",")})
      ORDER BY t.domain
    `).all(...TARGET_DOMAINS),
    changelog: db.prepare(`
      SELECT t.domain, c.old_status, c.new_status
      FROM compliance_changelog c JOIN tools t ON t.id = c.tool_id
      WHERE t.domain IN (${TARGET_DOMAINS.map(() => "?").join(",")})
      ORDER BY t.domain
    `).all(...TARGET_DOMAINS),
  });

  const before = snapshot();
  assert.equal(before.tools.length, 0);
  assert.equal(before.pending.length, 7);
  assert.ok(before.pending.every((r) => r.status === "extracted"));

  // 1. Apply + Verify
  const applyRows = runSqlFile(db, join(PKG, "apply.sql"));
  const guardPrecheck = applyRows.find((r) => "guard_precheck" in r);
  assert.match(guardPrecheck.guard_precheck, /^ok:/);

  const afterApply = snapshot();
  assert.equal(afterApply.tools.length, 7);
  assert.equal(afterApply.facts.length, 7);
  assert.equal(afterApply.changelog.length, 7);
  assert.ok(afterApply.pending.every((r) => r.status === "approved"));

  const verifyRows = runSqlFile(db, join(PKG, "verify.sql"));
  for (const r of verifyRows) {
    for (const [k, v] of Object.entries(r)) {
      assert.equal(v, "ok", `verify check ${k} failed: ${v}`);
    }
  }

  // 2. Re-running apply.sql must abort at guard_precheck with zero mutations.
  assert.throws(() => runSqlFile(db, join(PKG, "apply.sql")), /malformed JSON|GUARD FAILED/i);
  assert.deepEqual(snapshot(), afterApply);

  // 3. Rollback restores exact pre-apply state, and a second rollback aborts at guard_rollback.
  const rbRows = runSqlFile(db, join(PKG, "rollback.sql"));
  const guardRb = rbRows.find((r) => "guard_rollback" in r);
  assert.match(guardRb.guard_rollback, /^ok:/);
  assert.deepEqual(snapshot(), before);

  assert.throws(() => runSqlFile(db, join(PKG, "rollback.sql")), /malformed JSON|GUARD FAILED/i);
  assert.deepEqual(snapshot(), before);

  db.close();
});

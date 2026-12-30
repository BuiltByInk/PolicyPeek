// Local SQLite verification for data-updates/2026-12-23-wave1-facts-enrichment/ (23 Dec 2026).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { locate } from "../build-policy-facts.mjs";

let DatabaseSync = null;
try {
  ({ DatabaseSync } = await import("node:sqlite"));
} catch {
  // Node builds without unflagged node:sqlite skip the in-memory SQLite test below.
}

const ROOT = fileURLToPath(new URL("../..", import.meta.url));
const PKG = join(ROOT, "data-updates/2026-12-23-wave1-facts-enrichment");
const TARGETS = ["recraft.ai", "supabase.com", "tealhq.com"];

function splitSqlStatements(sql) {
  const noComments = sql
    .split(/\r?\n/)
    .map((line) => (line.trimStart().startsWith("--") ? "" : line))
    .join("\n");
  const stmts = [];
  let cur = "";
  let inQuote = false;
  for (let i = 0; i < noComments.length; i++) {
    const c = noComments[i];
    if (c === "'") {
      cur += c;
      if (inQuote && noComments[i + 1] === "'") {
        cur += "'";
        i++;
      } else {
        inQuote = !inQuote;
      }
    } else if (c === ";" && !inQuote) {
      if (cur.trim()) stmts.push(cur.trim());
      cur = "";
    } else {
      cur += c;
    }
  }
  if (cur.trim()) stmts.push(cur.trim());
  return stmts;
}

function runSqlFile(db, filePath) {
  const stmts = splitSqlStatements(readFileSync(filePath, "utf8"));
  const rows = [];
  db.exec("BEGIN");
  try {
    for (const stmt of stmts) {
      if (/^\s*SELECT\b/i.test(stmt)) rows.push(...db.prepare(stmt).all());
      else db.exec(stmt);
    }
    db.exec("COMMIT");
  } catch (err) {
    db.exec("ROLLBACK");
    throw err;
  }
  return rows;
}

function seedMemoryDb() {
  const db = new DatabaseSync(":memory:");
  db.exec(readFileSync(join(ROOT, "backend/schema.sql"), "utf8"));
  const tools = JSON.parse(readFileSync(join(ROOT, "frontend/data/tools.json"), "utf8"));
  const evidence = JSON.parse(readFileSync(join(ROOT, "frontend/data/policy-facts-evidence.json"), "utf8"));
  // The catalogue moves on (Supabase was re-rated on 24 Dec 2026), so this row starts from the state the package was written for.
  const supabase = tools.find((t) => t.domain === "supabase.com");
  supabase.compliance_status = "not_compliant";
  Object.assign(supabase.policy_facts, { last_verified_at: "2026-12-21", retention_period: null, retention_days: null });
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
    const id = insertTool.run(
      t.id ?? null, t.name ?? null, t.domain ?? null, t.compliance_status ?? null, t.data_retention ?? null,
      t.trains_on_user_data === true ? 1 : t.trains_on_user_data === false ? 0 : null,
      t.gdpr_mentioned === true ? 1 : t.gdpr_mentioned === false ? 0 : null,
      t.opt_out_available === true ? 1 : t.opt_out_available === false ? 0 : null,
      JSON.stringify(t.source_urls ?? []), t.verified ? 1 : 0, t.shared_domain ? 1 : 0,
      t.auto_published ? 1 : 0, t.sourced_from_archive ? 1 : 0, t.summary ?? null,
      t.last_checked_at ?? null, t.manual_override ? 1 : 0
    ).lastInsertRowid;
    const f = t.policy_facts;
    if (f) {
      insertFacts.run(
        id, f.trains_by_default ?? null, f.opt_out_method ?? null, f.opt_out_url ?? null,
        f.opt_out_available_on ?? null, f.retention_period ?? null, f.retention_days ?? null,
        f.zero_data_retention_offered ?? null, f.business_plan_differs ?? null, f.business_plan_note ?? null,
        f.source_url ?? null, f.last_verified_at ?? null, JSON.stringify(evidence[t.domain] ?? {})
      );
    }
  }
  return db;
}

test("all 3 enrichment quotes match web-evidence.json and resolve against cited tools.json URLs via locate()", () => {
  const tools = JSON.parse(readFileSync(join(ROOT, "frontend/data/tools.json"), "utf8"));
  const web = JSON.parse(readFileSync(join(PKG, "web-evidence.json"), "utf8")).rows;
  const ctx = { d1: [], web, qa: [] };

  const expected = [
    ["recraft.ai", "Content submitted through a Group Workspace subscription, or through our API, is not used to train Recraft's models, and no opt-out is needed for that content."],
    ["supabase.com", "(f) Contact information – if you have an account with us, we retain this for as long as you have an account on our services, and for 60 days after you close your account."],
    ["tealhq.com", "When you delete your account, we delete or anonymize your personal information within 30 days, except where we are required to retain it for legal or legitimate business purposes."],
    ["tealhq.com", "The request goes through OpenRouter, an AI routing service, to Anthropic's Claude model running on Amazon Bedrock, on a route that requires zero data retention."],
  ];

  for (const [domain, quote] of expected) {
    const tool = tools.find((t) => t.domain === domain);
    assert.ok(tool, `${domain} missing from tools.json`);
    const hit = locate(quote, tool, ctx);
    assert.ok(hit, `${domain}: quote failed locate()`);
    assert.equal(hit.origin, "web-fetch-2026-12-23");
    assert.ok(hit.url.every((u) => tool.source_urls.includes(u)), `${domain}: URL not cited on card`);
  }
});

test("apply.sql, verify.sql, guard rejection, and rollback.sql execute cleanly in SQLite", { skip: !DatabaseSync }, () => {
  const db = seedMemoryDb();
  const readState = () =>
    db
      .prepare(`
        SELECT t.domain, f.retention_period, f.retention_days, f.zero_data_retention_offered,
               f.business_plan_differs, f.business_plan_note, f.evidence
        FROM tool_policy_facts f
        JOIN tools t ON t.id = f.tool_id
        WHERE t.domain IN ('recraft.ai', 'supabase.com', 'tealhq.com')
        ORDER BY t.domain
      `)
      .all();

  const before = readState();
  assert.equal(before.length, TARGETS.length);

  // 1. Apply + Verify
  const applyRows = runSqlFile(db, join(PKG, "apply.sql"));
  const guardRow = applyRows.find((r) => "guard_facts" in r);
  assert.match(guardRow.guard_facts, /^ok:/);

  const verifyRows = runSqlFile(db, join(PKG, "verify.sql"));
  for (const r of verifyRows) {
    for (const [k, v] of Object.entries(r)) assert.equal(v, "ok", `verify check ${k} failed: ${v}`);
  }

  // 2. Re-running apply.sql must fail at the guard without mutating anything.
  const afterApply = readState();
  assert.throws(() => runSqlFile(db, join(PKG, "apply.sql")), /malformed JSON|GUARD FAILED/i);
  assert.deepEqual(readState(), afterApply);

  // 3. Rollback restores pre-apply state cleanly, and a second rollback is a safe no-op.
  runSqlFile(db, join(PKG, "rollback.sql"));
  assert.deepEqual(readState(), before);
  runSqlFile(db, join(PKG, "rollback.sql"));
  assert.deepEqual(readState(), before);

  db.close();
});

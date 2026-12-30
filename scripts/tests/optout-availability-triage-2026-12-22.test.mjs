// Local SQLite verification for data-updates/2026-12-22-optout-availability-triage/ (22-23 Dec 2026).
// Verifies that:
//   1. All 10 Group-1 quotes resolve word-for-word in stored vendor text via scripts/build-policy-facts.mjs locate().
//   2. apply.sql updates all 10 rows cleanly in an in-memory SQLite DB built from backend/schema.sql.
//   3. verify.sql returns 'ok' on every check and drops checkCatalogue() findings by 10.
//   4. Re-running apply.sql hits the guard (GUARD FAILED) and changes nothing.
//   5. rollback.sql restores the exact pre-apply state, and a second rollback.sql is a safe no-op.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { locate } from "../build-policy-facts.mjs";
import { checkCatalogue } from "../lib/catalogue-consistency.mjs";

let DatabaseSync = null;
try {
  ({ DatabaseSync } = await import("node:sqlite"));
} catch {
  // Node builds without unflagged node:sqlite skip the in-memory SQLite test below.
}

const ROOT = fileURLToPath(new URL("../..", import.meta.url));
const PKG = join(ROOT, "data-updates/2026-12-22-optout-availability-triage");
const TARGETS = [
  "openai.com",
  "figma.com",
  "granola.ai",
  "meshy.ai",
  "jetbrains.com",
  "claude.com",
  "kimi.com",
  "mistral.ai",
  "kling.ai",
  "photoroom.com",
];

function splitSqlStatements(sql) {
  // Strip -- line comments, then split on semicolons outside single-quoted literals.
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
      if (/^\s*SELECT\b/i.test(stmt)) {
        rows.push(...db.prepare(stmt).all());
      } else {
        db.exec(stmt);
      }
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
  // The package is live, so the catalogue already holds its result (and Dec 30 updates). Start from the state it was written for.
  const PRE_DEC_30_VERIFIED = {
    "openai.com": "2026-10-28", "figma.com": "2026-11-04", "granola.ai": "2026-12-02",
    "meshy.ai": "2026-11-10", "jetbrains.com": "2026-10-28", "claude.com": "2026-10-28",
    "kimi.com": "2026-10-24", "mistral.ai": "2026-10-24", "kling.ai": "2026-11-10",
    "photoroom.com": "2026-10-24",
  };
  const PRE_DEC_30_UNCLEAR = new Set([...TARGETS, "elevenlabs.io", "freshdesk.com", "heygen.com", "hubspot.com", "intercom.com"]);
  for (const t of tools.filter((x) => PRE_DEC_30_UNCLEAR.has(x.domain) && x.policy_facts)) {
    t.policy_facts.opt_out_available_on = "unclear";
    if (PRE_DEC_30_VERIFIED[t.domain]) t.policy_facts.last_verified_at = PRE_DEC_30_VERIFIED[t.domain];
    if (evidence[t.domain]) delete evidence[t.domain].opt_out_available_on;
  }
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
  return { db, tools, evidence };
}

test("all 10 Group-1 quotes resolve word-for-word in stored vendor text", () => {
  const baseDir = join(ROOT, "data-updates/2026-11-30-structured-facts");
  const ctx = {
    tools: JSON.parse(readFileSync(join(ROOT, "frontend/data/tools.json"), "utf8")),
    d1: JSON.parse(readFileSync(join(baseDir, "d1-evidence.json"), "utf8")).rows,
    web: [
      ...JSON.parse(readFileSync(join(baseDir, "web-evidence.json"), "utf8")).rows,
      ...JSON.parse(readFileSync(join(PKG, "web-evidence.json"), "utf8")).rows,
    ],
    qa: [],
  };
  const expected = {
    "openai.com": {
      quote: "When you use our services for individuals (Free, Plus, Pro), we may use your content to train our models.",
      pin: 0,
      checked: "2026-10-28",
      origin: "catalog-summary-quote",
    },
    "figma.com": {
      quote: "By default, content training is turned on for Starter teams. Admins of a Starter team can toggle off content training at any time in the team's settings.",
      pin: 0,
      checked: "2026-12-30",
      origin: "flagship-freshness-refresh-2026-12-30:live-page-2026-12-30", // re-read 30 Dec 2026, same words
    },
    "granola.ai": {
      quote: "By default on Basic and Business plans, Granola may use anonymized data to improve our services.",
      pin: undefined,
      checked: "2026-12-02",
      origin: "web-fetch-2026-12-02",
    },
    "meshy.ai": {
      quote: 'Meshy may use Customer Inputs and Customer Outputs (collectively, "User Content") from non-Enterprise Customers to train, validate, test, or improve Services unless otherwise agreed to in the Order.',
      pin: undefined,
      checked: "2026-11-10",
      origin: "catalog-summary-quote",
    },
    "jetbrains.com": {
      quote: "We may collect analytics as specified above by default based on our legitimate interest. You may opt out in the product settings.",
      pin: 1,
      checked: "2026-12-30",
      origin: "flagship-freshness-refresh-2026-12-30:live-page-2026-12-30", // re-read 30 Dec 2026, same words
    },
    "claude.com": {
      quote: "This Privacy Policy explains how we collect, use, disclose, and process your personal data when you use our website, Claude.ai, or other Anthropic products and services (the “Services”). This Privacy Policy does not apply to content that we process on behalf of customers of our business offerings, such as our Enterprise accounts.",
      pin: undefined,
      checked: "2026-12-30",
      origin: "flagship-freshness-refresh-2026-12-30:live-page-2026-12-30", // re-read 30 Dec 2026, same words
    },
    "kimi.com": {
      quote: "A core commitment of Kimi Business (the enterprise plan) is that enterprise data does not enter the model training pipeline, and personal and enterprise workspaces are fully isolated.",
      pin: undefined,
      checked: "2026-12-23",
      origin: "web-fetch-2026-12-23", // re-read 23 Dec 2026, same words
    },
    "mistral.ai": {
      quote: "Vibe: users are not opted out by default and can opt out at any time in their settings.",
      pin: undefined,
      checked: "2026-12-30",
      origin: "flagship-freshness-refresh-2026-12-30:live-page-2026-12-30", // re-read 30 Dec 2026, same words
    },
    "kling.ai": {
      quote: "7.1 The Services we provide to you could be free or paid services. Specific details shall be subject to the information displayed on Kling AI.",
      pin: undefined,
      checked: "2026-12-23",
      origin: "web-fetch-2026-12-23",
    },
    "photoroom.com": {
      quote: "We grant Free Accounts a non-exclusive, non-transferable license to access and use the Services, in accordance with the Terms, for your own personal, non commercial purposes.",
      pin: undefined,
      checked: "2026-12-23",
      origin: "web-fetch-2026-12-23",
    },
  };
  for (const [domain, spec] of Object.entries(expected)) {
    const tool = ctx.tools.find((t) => t.domain === domain);
    const hit = locate(spec.quote, tool, ctx, spec.pin);
    assert.ok(hit, `${domain}: quote not found`);
    assert.equal(hit.quote, spec.quote, `${domain}: quote exact match`);
    assert.equal(hit.checked, spec.checked, `${domain}: checked date`);
    assert.equal(hit.origin, spec.origin, `${domain}: origin`);
  }
});

test(
  "apply.sql -> verify.sql -> guard blocks re-run -> rollback.sql restores exact pre-apply state",
  { skip: !DatabaseSync && "node:sqlite unavailable in this Node build" },
  () => {
  const { db, tools, evidence } = seedMemoryDb();
  const snapshotMap = () => {
    const rows = db.prepare(`
      SELECT t.domain, f.opt_out_available_on, f.evidence
      FROM tool_policy_facts f JOIN tools t ON t.id = f.tool_id
      ORDER BY t.domain
    `).all();
    return Object.fromEntries(rows.map((r) => [r.domain, { on: r.opt_out_available_on, ev: JSON.parse(r.evidence) }]));
  };

  const before = snapshotMap();
  const beforeFindings = checkCatalogue(tools);
  for (const d of TARGETS) {
    assert.equal(before[d].on, "unclear", `${d} starts unclear`);
    assert.equal(before[d].ev.opt_out_available_on, undefined, `${d} starts without opt_out_available_on evidence`);
  }

  // 1. Apply succeeds and verify checks all pass.
  runSqlFile(db, join(PKG, "apply.sql"));
  const verifyRows = runSqlFile(db, join(PKG, "verify.sql"));
  const assertRow = verifyRows.find((r) => "ten_tools_updated_with_evidence" in r);
  assert.equal(assertRow.ten_tools_updated_with_evidence, "ok");
  assert.equal(verifyRows.find((r) => "tools_verdicts_unchanged" in r).tools_verdicts_unchanged, "ok");
  assert.equal(verifyRows.find((r) => "audited_unclear_tools_kept_unclear" in r).audited_unclear_tools_kept_unclear, "ok");
  assert.equal(verifyRows.find((r) => "no_target_tools_remain_unclear" in r).no_target_tools_remain_unclear, "ok");

  // Simulated tools.json consistency check drops by the 10 triaged target tools.
  const after = snapshotMap();
  const simulatedTools = tools.map((t) => ({
    ...t,
    policy_facts: t.policy_facts ? { ...t.policy_facts, opt_out_available_on: after[t.domain].on } : null,
  }));
  const findings = checkCatalogue(simulatedTools);
  assert.equal(findings.length, beforeFindings.length - 10);
  for (const d of TARGETS) {
    assert.ok(!findings.some((f) => f.domain === d), `${d} has zero consistency findings post-apply`);
  }

  // 2. Second apply.sql stops at the guard and rolls back.
  assert.throws(() => runSqlFile(db, join(PKG, "apply.sql")), /malformed JSON|GUARD FAILED/i);
  assert.deepEqual(snapshotMap(), after);

  // 3. Rollback restores exact pre-apply state (including evidence keys).
  runSqlFile(db, join(PKG, "rollback.sql"));
  const rolledBack = snapshotMap();
  assert.deepEqual(rolledBack, before);
  for (const d of TARGETS) assert.deepEqual(rolledBack[d].ev, evidence[d], `${d} evidence restored`);

  // 4. Second rollback is a safe no-op.
  runSqlFile(db, join(PKG, "rollback.sql"));
  assert.deepEqual(snapshotMap(), before);
  db.close();
});

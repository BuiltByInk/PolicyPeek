// Local SQLite verification for backend/migrations/2026-12-23-add-two-tier-tables-and-views.sql
// and data-updates/2026-12-23-two-tier-pilot/.
// Verifies that:
//   1. The additive migration applies cleanly and its rollback drops all 3 views + 2 tables.
//   2. apply.sql + verify.sql pass, and re-running apply.sql hits the guard.
//   3. Running scripts/tiers-json-rows.mjs TIERS_SELECT_SQL + rowsToTierCards() against
//      the migrated SQLite DB reproduces frontend/tests/fixtures/tiers-preview.json exactly.
//   4. Unapproved ('proposed') or partially-approved tools stay layout = 'single' and are
//      excluded from TIERS_SELECT_SQL.
//   5. wayback_quotes_match = 1 + wayback_url switches proof_label to 'Verified snapshot'.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { TIERS_SELECT_SQL, rowsToTierCards } from "../tiers-json-rows.mjs";

let DatabaseSync = null;
try {
  ({ DatabaseSync } = await import("node:sqlite"));
} catch {
  // Node builds without unflagged node:sqlite skip the in-memory SQLite tests below.
}

const ROOT = fileURLToPath(new URL("../..", import.meta.url));
const MIGRATION = join(ROOT, "backend/migrations/2026-12-23-add-two-tier-tables-and-views.sql");
const ROLLBACK = join(ROOT, "backend/rollbacks/2026-12-23-add-two-tier-tables-and-views.rollback.sql");
const PKG = join(ROOT, "data-updates/2026-12-23-two-tier-pilot");
const PREVIEW_FIXTURE = JSON.parse(readFileSync(join(ROOT, "frontend/tests/fixtures/tiers-preview.json"), "utf8"));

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

function seedBaseDb() {
  const db = new DatabaseSync(":memory:");
  db.exec(readFileSync(join(ROOT, "backend/schema.sql"), "utf8"));
  // Drop the two-tier objects first so we explicitly test applying the migration file.
  db.exec(readFileSync(ROLLBACK, "utf8"));
  const tools = JSON.parse(readFileSync(join(ROOT, "frontend/data/tools.json"), "utf8"));
  const insertTool = db.prepare(`
    INSERT INTO tools (
      id, name, domain, compliance_status, data_retention, trains_on_user_data,
      gdpr_mentioned, opt_out_available, source_urls, verified, shared_domain,
      auto_published, sourced_from_archive, summary, last_checked_at, manual_override
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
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
  }
  return db;
}

test(
  "two-tier migration + pilot apply -> TIERS_SELECT_SQL matches tiers-preview.json -> rollback cleanly",
  { skip: !DatabaseSync && "node:sqlite unavailable in this Node build" },
  () => {
    const db = seedBaseDb();

    // 1. Apply migration and verify pilot apply + verify.
    db.exec(readFileSync(MIGRATION, "utf8"));
    runSqlFile(db, join(PKG, "apply.sql"));
    const verifyRows = runSqlFile(db, join(PKG, "verify.sql"));
    assert.equal(verifyRows.find((r) => "three_split_cards" in r).three_split_cards, "ok");
    assert.equal(verifyRows.find((r) => "v0_semicolon_and_varies" in r).v0_semicolon_and_varies, "ok");
    assert.equal(verifyRows.find((r) => "tools_verdicts_unchanged" in r).tools_verdicts_unchanged, "ok");

    // 2. Exporter SELECT + row mapper reproduces tiers-preview.json exactly.
    const exported = rowsToTierCards(db.prepare(TIERS_SELECT_SQL).all());
    assert.deepEqual(exported, PREVIEW_FIXTURE);

    // 3. Guard blocks re-running apply.sql.
    assert.throws(() => runSqlFile(db, join(PKG, "apply.sql")), /malformed JSON|GUARD FAILED/i);

    // 4. Pilot rollback removes the 3 pilot cards cleanly and is idempotent.
    runSqlFile(db, join(PKG, "rollback.sql"));
    assert.deepEqual(db.prepare(TIERS_SELECT_SQL).all(), []);
    runSqlFile(db, join(PKG, "rollback.sql"));

    // 5. Migration rollback drops all 3 views + 2 tables without harming tools.
    const toolCountBefore = db.prepare("SELECT COUNT(*) AS n FROM tools").get().n;
    db.exec(readFileSync(ROLLBACK, "utf8"));
    const remaining = db.prepare(`
      SELECT name FROM sqlite_master
      WHERE name IN ('tool_plan_facts', 'tool_tier_metadata', 'v_tool_tiers', 'v_card_ui', 'v_dataset_additions')
    `).all();
    assert.deepEqual(remaining, []);
    assert.equal(db.prepare("SELECT COUNT(*) AS n FROM tools").get().n, toolCountBefore);
    db.close();
  }
);

test(
  "two-tier views enforce approval gate and wayback_quotes_match proof label",
  { skip: !DatabaseSync && "node:sqlite unavailable in this Node build" },
  () => {
    const db = seedBaseDb();
    db.exec(readFileSync(MIGRATION, "utf8"));
    const claude = db.prepare("SELECT id FROM tools WHERE domain = 'claude.com'").get();
    assert.ok(claude);

    // Metadata with wayback_url present, but wayback_quotes_match = 0 -> still 'Vendor policy'.
    db.prepare(`
      INSERT INTO tool_tier_metadata (tool_id, tier_relation, verdict_checked_at, policy_url, wayback_url, wayback_quotes_match)
      VALUES (?, 'different', '2026-12-23', 'https://www.anthropic.com/legal/privacy', 'https://web.archive.org/web/20261223000000/https://www.anthropic.com/legal/privacy', 0)
    `).run(claude.id);

    // Only consumer approved, business still proposed -> layout must stay 'single'.
    db.prepare(`
      INSERT INTO tool_plan_facts (tool_id, tier, plans, trains_by_default, opt_out, quote, policy_url, status, verdict_checked_at)
      VALUES (?, 'consumer', 'Free, Pro, Max', 'yes', 'yes', 'consumer quote', 'https://www.anthropic.com/legal/privacy', 'approved', '2026-12-23'),
             (?, 'business', 'Team, Enterprise, API', 'no', 'not_applicable', 'business quote', 'https://www.anthropic.com/legal/commercial-terms', 'proposed', '2026-12-23')
    `).run(claude.id, claude.id);

    let ui = db.prepare("SELECT layout, proof_label, proof_url FROM v_card_ui WHERE tool_id = ?").get(claude.id);
    assert.equal(ui.layout, "single");
    assert.equal(ui.proof_label, "Vendor policy");
    assert.equal(ui.proof_url, "https://www.anthropic.com/legal/privacy");
    assert.deepEqual(db.prepare(TIERS_SELECT_SQL).all(), []);

    // Approving business + setting wayback_quotes_match = 1 promotes to split + Verified snapshot.
    db.prepare("UPDATE tool_plan_facts SET status = 'approved' WHERE tool_id = ? AND tier = 'business'").run(claude.id);
    db.prepare("UPDATE tool_tier_metadata SET wayback_quotes_match = 1 WHERE tool_id = ?").run(claude.id);

    ui = db.prepare("SELECT layout, proof_label, proof_url FROM v_card_ui WHERE tool_id = ?").get(claude.id);
    assert.equal(ui.layout, "split");
    assert.equal(ui.proof_label, "Verified snapshot");
    assert.equal(ui.proof_url, "https://web.archive.org/web/20261223000000/https://www.anthropic.com/legal/privacy");

    const cards = rowsToTierCards(db.prepare(TIERS_SELECT_SQL).all());
    assert.equal(cards.length, 1);
    assert.equal(cards[0].domain, "claude.com");
    assert.equal(cards[0].proof_label, "Verified snapshot");
    db.close();
  }
);

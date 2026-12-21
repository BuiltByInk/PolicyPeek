#!/usr/bin/env node
// Cheap, zero-LLM triage trigger for PolicyPeek (intended for ProDesk cron / systemd timer).
//
// 1. Runs read-only SELECTs against `policypeek-watcher` and `policypeek-db` via Wrangler D1.
// 2. Compares against a local watermark file (scripts/.prodesk-triage-state.json by default).
// 3. If nothing new needs attention, exits silently with code 0 (zero LLM calls).
// 4. Only when new watcher diffs/queue items or pending_checks exist does it invoke
//    headless `agy -p` with the `policypeek-triage` skill to draft a guarded
//    `data-updates/` SQL package (apply/verify/rollback/README) on a new branch and
//    open a draft PR. Never mutates live D1 or deploys.
//
// Usage:
//   node scripts/prodesk-triage-trigger.mjs                 # normal cron/timer run
//   node scripts/prodesk-triage-trigger.mjs --dry-run       # inspect new items, do not run agy or update state
//   node scripts/prodesk-triage-trigger.mjs --init-state    # record current high-water marks and exit 0
//   node scripts/prodesk-triage-trigger.mjs --verbose       # log even when nothing is new
//   node scripts/prodesk-triage-trigger.mjs --lookback-hours 24
//   node scripts/prodesk-triage-trigger.mjs --state-file /path/to/state.json
//
// Environment variables:
//   AGY_BIN               Path/name of the Antigravity CLI binary (default: "agy")
//   AGY_MODEL             Optional --model value passed to `agy -p`
//   AGY_PRINT_TIMEOUT     Timeout passed to `--print-timeout` (default: "15m")
//   PRODESK_TRIAGE_STATE  Override default watermark file path

import { existsSync, readFileSync, writeFileSync, unlinkSync, mkdirSync } from "node:fs";
import { execFileSync, spawnSync } from "node:child_process";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";

const REPO = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const BACKEND_DIR = join(REPO, "backend");
const DEFAULT_STATE_PATH = process.env.PRODESK_TRIAGE_STATE
  ? resolve(process.env.PRODESK_TRIAGE_STATE)
  : join(REPO, "scripts", ".prodesk-triage-state.json");
const LOCK_PATH = join(REPO, "scripts", ".prodesk-triage.lock");

const { values: opts } = parseArgs({
  options: {
    "dry-run": { type: "boolean", default: false },
    "init-state": { type: "boolean", default: false },
    verbose: { type: "boolean", default: false },
    "lookback-hours": { type: "string", default: "24" },
    "state-file": { type: "string" },
  },
});

const DRY_RUN = opts["dry-run"];
const INIT_STATE = opts["init-state"];
const VERBOSE = opts.verbose;
const LOOKBACK_HOURS = Math.max(1, Number.parseInt(opts["lookback-hours"], 10) || 24);
const STATE_PATH = opts["state-file"] ? resolve(opts["state-file"]) : DEFAULT_STATE_PATH;

const AGY_BIN = process.env.AGY_BIN || "agy";
const AGY_MODEL = process.env.AGY_MODEL || "";
const AGY_PRINT_TIMEOUT = process.env.AGY_PRINT_TIMEOUT || "15m";

function log(msg) {
  if (VERBOSE || DRY_RUN || INIT_STATE) {
    process.stdout.write(`${msg}\n`);
  }
}

function readState(path) {
  if (!existsSync(path)) {
    return null;
  }
  const parsed = JSON.parse(readFileSync(path, "utf8"));
  return {
    last_elliot_queue_id: Number(parsed.last_elliot_queue_id || 0),
    last_proposed_publish_id: Number(parsed.last_proposed_publish_id || 0),
    last_change_id: Number(parsed.last_change_id || 0),
    last_pending_check_id: Number(parsed.last_pending_check_id || 0),
    updated_at: parsed.updated_at || null,
  };
}

function writeState(path, state) {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(
    path,
    JSON.stringify({ ...state, updated_at: new Date().toISOString() }, null, 2) + "\n",
    "utf8"
  );
}

// Strict read-only D1 query helper (matches scripts/export-policy-changes.mjs).
function queryD1(database, sql) {
  const trimmed = sql.trim();
  if (!/^SELECT\b/i.test(trimmed)) {
    throw new Error(`Refusing non-SELECT SQL against ${database}`);
  }
  const cmd = process.platform === "win32" ? "npx.cmd" : "npx";
  const raw = execFileSync(
    cmd,
    ["wrangler", "d1", "execute", database, "--remote", "--json", "--command", trimmed],
    {
      cwd: BACKEND_DIR,
      encoding: "utf8",
      maxBuffer: 20_000_000,
      stdio: ["ignore", "pipe", "pipe"],
    }
  );
  const parsed = JSON.parse(raw);
  return Array.isArray(parsed) && parsed[0] && Array.isArray(parsed[0].results)
    ? parsed[0].results
    : [];
}

function safeInt(n) {
  const v = Number(n);
  if (!Number.isInteger(v) || v < 0) {
    throw new Error(`Invalid integer watermark: ${n}`);
  }
  return v;
}

function maxId(rows, current) {
  let max = current;
  for (const r of rows) {
    const id = Number(r.id || 0);
    if (id > max) max = id;
  }
  return max;
}

function acquireLock() {
  if (existsSync(LOCK_PATH)) {
    const pid = Number(readFileSync(LOCK_PATH, "utf8").trim());
    if (pid && pid !== process.pid) {
      try {
        process.kill(pid, 0);
        // Another triage run is still active; exit quietly so cron does not overlap.
        log(`Another triage run is active (PID ${pid}); exiting.`);
        process.exit(0);
      } catch {
        // Stale lockfile from an exited process; safe to replace.
      }
    }
  }
  writeFileSync(LOCK_PATH, String(process.pid), "utf8");
}

function releaseLock() {
  try {
    if (existsSync(LOCK_PATH)) unlinkSync(LOCK_PATH);
  } catch {
    // Ignore cleanup errors.
  }
}

function fetchCurrentHighWaterMarks() {
  const [eq] = queryD1("policypeek-watcher", "SELECT COALESCE(MAX(id), 0) AS max_id FROM elliot_queue");
  const [pp] = queryD1("policypeek-watcher", "SELECT COALESCE(MAX(id), 0) AS max_id FROM proposed_publishes");
  const [ch] = queryD1("policypeek-watcher", "SELECT COALESCE(MAX(id), 0) AS max_id FROM changes");
  const [pc] = queryD1("policypeek-db", "SELECT COALESCE(MAX(id), 0) AS max_id FROM pending_checks");
  return {
    last_elliot_queue_id: Number(eq?.max_id || 0),
    last_proposed_publish_id: Number(pp?.max_id || 0),
    last_change_id: Number(ch?.max_id || 0),
    last_pending_check_id: Number(pc?.max_id || 0),
  };
}

function fetchNewItems(state) {
  const firstRun = state === null;
  const eqMin = safeInt(state?.last_elliot_queue_id ?? 0);
  const ppMin = safeInt(state?.last_proposed_publish_id ?? 0);
  const chMin = safeInt(state?.last_change_id ?? 0);
  const pcMin = safeInt(state?.last_pending_check_id ?? 0);

  // On a brand-new machine with no state file yet, bound historical `changes` and
  // `proposed_publishes` to the lookback window so we do not dump months of old diffs.
  const lookbackClause = firstRun
    ? `AND datetime(detected_at) >= datetime('now', '-${LOOKBACK_HOURS} hours')`
    : "";
  const ppLookbackClause = firstRun
    ? `AND datetime(created_at) >= datetime('now', '-${LOOKBACK_HOURS} hours')`
    : "";

  const elliotQueue = queryD1(
    "policypeek-watcher",
    `SELECT id, created_at, tool_slug, policy_url, suggested_verdict, failed_reason, status
     FROM elliot_queue
     WHERE status = 'open' AND id > ${eqMin}
     ORDER BY id ASC
     LIMIT 25`
  );

  const proposedPublishes = queryD1(
    "policypeek-watcher",
    `SELECT id, created_at, tool_slug, policy_url, old_direction, new_direction, change_id
     FROM proposed_publishes
     WHERE id > ${ppMin} ${ppLookbackClause}
     ORDER BY id ASC
     LIMIT 25`
  );

  const watcherChanges = queryD1(
    "policypeek-watcher",
    `SELECT id, run_id, tool_slug, policy_url, detected_at, diff_r2_key, diff_truncated, lines_added, lines_removed
     FROM changes
     WHERE id > ${chMin} ${lookbackClause}
     ORDER BY id ASC
     LIMIT 25`
  );

  const pendingChecks = queryD1(
    "policypeek-db",
    `SELECT id, domain, name, is_recheck, status, source_url, extraction_error, shared_domain, sourced_from_archive, created_at, updated_at
     FROM pending_checks
     WHERE status IN ('pending', 'extracted') AND id > ${pcMin}
     ORDER BY id ASC
     LIMIT 25`
  );

  return { elliotQueue, proposedPublishes, watcherChanges, pendingChecks };
}

function buildPrompt(payload) {
  return [
    "Read and strictly follow `.agents/skills/policypeek-triage/SKILL.md` and `.agent/rules/policypeek-core.md`.",
    "",
    "New PolicyPeek triage items were detected by `scripts/prodesk-triage-trigger.mjs`:",
    "```json",
    JSON.stringify(payload, null, 2),
    "```",
    "",
    "Task:",
    "1. Inspect the triggering items and verify current live D1 state (read-only SELECTs only) plus vendor policy wording.",
    "2. If any item is actionable or needs a HELD review package, create a new branch off `origin/main`, draft a guarded `data-updates/YYYY-MM-DD-<short-slug>/` SQL package (`apply.sql`, `verify.sql`, `rollback.sql`, `README.md`), test it locally against a throwaway SQLite DB built from `backend/schema.sql`, and open a draft PR (`gh pr create --draft`).",
    "3. If all items are noise/false positives, do not create a branch or PR; output a concise summary explaining why.",
    "",
    "HARD CONSTRAINTS: Never mutate live D1 (`--remote` writes are strictly forbidden), never deploy to Cloudflare Pages or Workers, never merge a PR, and never modify `backend/src/rules.ts` or `backend/src/autoPublish.ts`.",
  ].join("\n");
}

function main() {
  if (INIT_STATE) {
    const marks = fetchCurrentHighWaterMarks();
    writeState(STATE_PATH, marks);
    log(`Initialized triage state at ${STATE_PATH}: ${JSON.stringify(marks)}`);
    process.exit(0);
  }

  const state = readState(STATE_PATH);
  const items = fetchNewItems(state);
  const total =
    items.elliotQueue.length +
    items.proposedPublishes.length +
    items.watcherChanges.length +
    items.pendingChecks.length;

  // Cheap zero-LLM exit path: nothing new -> exit silently with code 0.
  if (total === 0) {
    log("No new policy-watcher diffs or pending_checks items.");
    process.exit(0);
  }

  const payload = {
    detected_at: new Date().toISOString(),
    counts: {
      elliot_queue: items.elliotQueue.length,
      proposed_publishes: items.proposedPublishes.length,
      watcher_changes: items.watcherChanges.length,
      pending_checks: items.pendingChecks.length,
    },
    elliot_queue: items.elliotQueue,
    proposed_publishes: items.proposedPublishes,
    watcher_changes: items.watcherChanges,
    pending_checks: items.pendingChecks,
  };

  const prompt = buildPrompt(payload);
  const agyArgs = ["-p", prompt, "--print-timeout", AGY_PRINT_TIMEOUT];
  if (AGY_MODEL) {
    agyArgs.push("--model", AGY_MODEL);
  }

  if (DRY_RUN) {
    console.log(JSON.stringify(payload, null, 2));
    console.log(`\n[dry-run] Would invoke: ${AGY_BIN} -p <prompt> --print-timeout ${AGY_PRINT_TIMEOUT}${AGY_MODEL ? ` --model ${AGY_MODEL}` : ""}`);
    process.exit(0);
  }

  // Ensure git working tree is clean before invoking headless agy to branch & PR.
  const dirty = execFileSync("git", ["status", "--porcelain"], {
    cwd: REPO,
    encoding: "utf8",
  }).trim();
  if (dirty) {
    console.error("Refusing to invoke headless agy: git working tree is not clean.");
    process.exit(1);
  }

  acquireLock();
  try {
    const res = spawnSync(AGY_BIN, agyArgs, {
      cwd: REPO,
      stdio: "inherit",
    });

    if (res.error) {
      console.error(`Failed to launch ${AGY_BIN}: ${res.error.message}`);
      process.exit(1);
    }
    if (res.status !== 0) {
      console.error(`${AGY_BIN} exited with code ${res.status}; state watermark not advanced.`);
      process.exit(res.status ?? 1);
    }

    // Advance watermarks only after a successful headless triage run.
    const nextState = {
      last_elliot_queue_id: maxId(items.elliotQueue, state?.last_elliot_queue_id ?? 0),
      last_proposed_publish_id: maxId(items.proposedPublishes, state?.last_proposed_publish_id ?? 0),
      last_change_id: maxId(items.watcherChanges, state?.last_change_id ?? 0),
      last_pending_check_id: maxId(items.pendingChecks, state?.last_pending_check_id ?? 0),
    };
    writeState(STATE_PATH, nextState);
  } finally {
    releaseLock();
  }
}

main();

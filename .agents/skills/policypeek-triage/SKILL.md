---
name: policypeek-triage
description: >-
  Use this skill whenever triaging new policy-watcher diffs, elliot_queue rows,
  proposed_publishes, or pending_checks items (including headless runs via
  `agy -p` from `scripts/prodesk-triage-trigger.mjs`). Verifies evidence,
  drafts a guarded `data-updates/` SQL package (`apply.sql`, `verify.sql`,
  `rollback.sql`, `README.md`) on a new branch, tests it locally against a
  throwaway SQLite DB, and opens a draft PR—never mutating live D1 or deploying.
---

# PolicyPeek Policy-Change & Pending-Check Triage Workflow

Follow this four-phase workflow in order. It enforces `.agent/rules/policypeek-core.md` — this skill is **PR-only**. Never mutate live Cloudflare D1 databases, never deploy to Cloudflare Pages or Workers, and never merge a PR.

## Hard Guardrails (Non-Negotiable)

- **Read-only on live Cloudflare:** You may run read-only `SELECT` queries against `policypeek-db` and `policypeek-watcher` (via `npx wrangler d1 execute ... --remote --json --command "SELECT ..."` from `backend/`) and fetch public vendor policy URLs to verify exact wording. You must **NEVER** run `INSERT`, `UPDATE`, `DELETE`, `ALTER`, or `DROP` against `--remote`, and must **NEVER** run `wrangler deploy`, `wrangler pages deploy`, `wrangler secret`, or `node scripts/refresh-site.mjs --deploy`.
- **Facts vs. verdicts:** `computeVerdict()` in `backend/src/rules.ts` is the sole verdict authority. Never modify `backend/src/rules.ts` or `backend/src/autoPublish.ts`, and never invent a verdict that contradicts `rules.ts`.
- **D1 is authoritative:** Never treat `frontend/data/tools.json` as an independent write target. Catalog refreshes happen via `node scripts/refresh-site.mjs` only after Elliot approves and applies the SQL to D1.
- **No secrets or PII:** Never read, print, stage, or commit `.env`, `.dev.vars`, `backups/`, `api_keys`, or `anonymous_check_log`.

---

## 1. Inspect Triage Inputs & Verify Evidence

1. **Review the triggering payload:**
   - Inputs come from `scripts/prodesk-triage-trigger.mjs` (or Elliot directly) and reference new rows in:
     - `policypeek-watcher`: `elliot_queue` (`status = 'open'`), `proposed_publishes`, or `changes`
     - `policypeek-db`: `pending_checks` (`status IN ('pending', 'extracted')`)
2. **Fetch current live context (read-only `SELECT`s only):**
   - For each affected tool/domain, inspect the current row in `policypeek-db` (`tools` and `tool_policy_facts`), plus the full `pending_checks` row (if applicable) or watcher `changes` / `elliot_queue` / `proposed_publishes` row.
   - Re-read the cited vendor policy URL(s) directly (and/or inspect the watcher diff) to confirm exact verbatim quotes and dates.
3. **Classify every item:**
   - **Actionable update:** Verified policy/fact/source change or verified new tool submission ready for a guarded `data-updates/` SQL package.
   - **Held for Elliot's decision:** Verdict-direction change, `manual_override = 1` card, ambiguous default-training wording, or blocked/paywalled source. Still draft the guarded SQL package (if the proposed target state is clear) and mark it **`HELD`** in the SQL header, `README.md`, and PR body—or document the open question in `README.md` without guessing.
   - **Noise / false positive:** Cosmetic HTML/formatting diff or transient fetch blip that requires no D1 change. Note why it was skipped in the PR body.
   - If **zero** items are actionable or need a held package, exit cleanly without creating a branch or PR and summarize why each item was noise.

---

## 2. Branch & Draft Guarded `data-updates/` Package

1. **Create a clean branch from `main`:**
   - Ensure the working tree is clean, run `git fetch origin main`, and branch off `origin/main`:
     `git checkout -b triage/YYYY-MM-DD-<short-slug> origin/main`
   - Never commit directly to `main`.
2. **Create `data-updates/YYYY-MM-DD-<short-slug>/` with four files:**
   - **`apply.sql`** (target `policypeek-db`; if `policypeek-watcher` also needs updates such as `watch_targets`, put them in a separate `watcher-apply.sql`—never mix two D1 databases in one file):
     - Header comments stating date, target DB, `HELD` status, triggering IDs, rationale, and verified source URLs.
     - Read-only `before_snapshot` `SELECT` statements.
     - Strict pre-write guards using `SELECT CASE WHEN (...) = 1 THEN 'ok: ...' ELSE json('GUARD FAILED: ...') END AS guard_...;` so Wrangler D1 aborts the entire batch if the live row drifted.
     - Guarded `UPDATE`/`INSERT` statements repeating the guard predicates in their `WHERE` clauses.
     - Keep `tool_policy_facts` synchronized with `tools` (and follow `scripts/build-policy-facts.mjs` rules: `unrated` / `shared_domain_unverified` / `not_ai_tool` cards keep `trains_by_default = 'unclear'` and `evidence = '{}'`).
     - Do **not** manually `INSERT` into `compliance_changelog`—`trg_tools_changelog_on_insert` and `trg_tools_changelog_on_update` write it automatically.
     - Read-only `after` snapshot `SELECT` statements.
   - **`verify.sql`** (read-only):
     - `SELECT CASE WHEN ... THEN 'ok' ELSE 'FAIL' END` checks for every modified/inserted `tools` row, its `tool_policy_facts` row, `compliance_changelog` trigger row, and global invariants (every tool has a facts row; unclear badges have `trains_by_default = 'unclear'`).
   - **`rollback.sql`**:
     - Guarded on the exact post-apply row state (`json('GUARD FAILED: ...')`), restoring the exact pre-apply values cleanly and idempotently.
   - **`README.md`**:
     - Triggering watcher / `pending_checks` IDs and timestamps.
     - Exact verbatim policy quotes and source URLs with dates read.
     - Before/after table of every changed column and whether the verdict direction changes.
     - Local throwaway SQLite test results.
     - Exact post-approval execution order for Elliot (remote D1 backup → `apply.sql` → `verify.sql` → `node scripts/refresh-site.mjs`).

---

## 3. Verify Locally (Throwaway SQLite Only)

1. **Exercise the SQL locally (never `--remote`):**
   - Build a throwaway local SQLite database from `backend/schema.sql`, seed it with the exact live `before_snapshot` rows, and verify:
     1. `apply.sql` succeeds and `verify.sql` returns `'ok'` on every check.
     2. Re-running `apply.sql` fails immediately at the guard with zero rows modified.
     3. `rollback.sql` restores the pre-apply state cleanly, and re-running `rollback.sql` fails at the guard.
   - Delete any temporary scratch SQLite file before committing so it is never staged.
2. **Run safety checks:**
   - Run `git status` and `git diff origin/main...HEAD` to confirm only the intended `data-updates/YYYY-MM-DD-<short-slug>/` files are present.
   - Confirm no `.env`, `.dev.vars`, `backups/`, secrets, or `anonymous_check_log` data are staged.

---

## 4. Open Draft PR & Stop

1. **Commit and push the branch:**
   - Stage only `data-updates/YYYY-MM-DD-<short-slug>/`, commit with a clear message (e.g., `triage: draft data-updates/YYYY-MM-DD-<short-slug>`), and push with `git push -u origin <branch>`.
2. **Open a draft PR (`gh pr create --draft`):**
   - Include in the PR description:
     - Triggering IDs (`elliot_queue`, `proposed_publishes`, `changes`, and/or `pending_checks`).
     - Concise summary of each tool, exact policy quotes, and whether any verdict direction changes (flagging `HELD` items prominently).
     - Local scratch SQLite verification results.
     - Exact commands for Elliot to run **only after** human review and approval:
       1. Remote D1 backup (`npx wrangler d1 export policypeek-db --remote -c backend/wrangler.toml --output=backups/policypeek-pre-triage-YYYYMMDD.sql`)
       2. `npx wrangler d1 execute policypeek-db --remote --file data-updates/YYYY-MM-DD-<short-slug>/apply.sql`
       3. `npx wrangler d1 execute policypeek-db --remote --file data-updates/YYYY-MM-DD-<short-slug>/verify.sql`
       4. `node scripts/refresh-site.mjs` (then `--deploy` only when approved)
3. **STOP.** Do not merge the PR, do not run `--remote` writes, and do not deploy.

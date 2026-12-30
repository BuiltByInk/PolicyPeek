---
name: policypeek-ship
description: >-
  Use this skill whenever the user asks to build, fix, and ship a PolicyPeek
  change end-to-end—from planning and implementing on a new branch through
  local testing, pre-deploy checks, PR preparation, and optional Cloudflare
  release. Enforces policypeek-core.md guardrails and a hard approval gate
  before any live D1 SQL, PR merge, or Cloudflare deploy.
---

# PolicyPeek End-to-End Dev & Ship Workflow

Follow this five-phase workflow in order. It enforces `.agent/rules/policypeek-core.md` — keep all development local on a feature branch and never mutate production Cloudflare resources, D1 data, or verdicts without explicit approval in Phase 4.

## 1. Plan the Change

1. **Inspect scope and architecture rules:**
   - Read the affected files across `backend/`, `frontend/`, `workers/`, `extension/`, or `scripts/`.
   - Confirm the plan respects non-negotiable boundaries:
     - **Facts vs. verdicts:** LLM extraction (`backend/src/extraction.ts`) emits structured facts only; `computeVerdict()` in `backend/src/rules.ts` is the sole verdict authority. Do not alter verdict logic in `rules.ts` or bypass `backend/src/autoPublish.ts` without explicit approval.
     - **D1 is authoritative:** Never treat `frontend/data/tools.json` as an independent write target.
2. **Plan data/schema changes (if any):**
   - D1 data updates must be a dated guarded SQL package in `data-updates/` containing **apply**, **verify**, and **rollback** SQL.
   - Schema migrations in `backend/migrations/` must be paired with a rollback in `backend/rollbacks/`.
3. **Outline the plan concisely:** State the target files, tests to run, and whether any live D1 or Cloudflare deploy steps will be needed after approval.

## 2. Implement on a New Branch

1. **Branch from clean `main`:**
   - Ensure `main` is up to date (`git fetch origin main`) and create a descriptive branch (e.g., `git checkout -b feat/<short-name>` or `fix/<short-name>`). Never commit work-in-progress directly to `main`.
2. **Build locally:**
   - Implement the planned changes cleanly and add/update unit or regression tests alongside code changes.
   - Use `--local` only for any D1 migrations/queries and local `wrangler dev` / `npm run build` checks.
   - Never stage or commit `.env`, `.dev.vars`, secrets, `backups/`, or `anonymous_check_log` IP dumps.

## 3. Verify Locally

1. **Run test suites (as applicable to changed areas):**
   - Backend (`vitest`): `cd backend && npm test`
   - Workers (`vitest`): `cd workers && npm test`
   - Frontend: `cd frontend && npm test`
2. **Run the pre-deploy gate:**
   - `node scripts/predeploy-check.mjs` (checks backend tests/tsc, frontend build, `npm audit`, secret patterns, and client-IP leak checks).
3. **Check catalog & SQL packages (if D1 changed):**
   - Confirm `data-updates/` has guarded apply/verify/rollback SQL (and `backend/migrations/` has paired `backend/rollbacks/`).
   - Check `frontend/data/tools.json` sync via `node scripts/refresh-site.mjs` **without** `--deploy`.
4. **Review the full diff:** Run `git status` and `git diff main...HEAD` to confirm only intended files are modified.

## 4. Report & Hard Approval Gate

Present a concise summary containing:
- Branch name and key diff highlights.
- Test and `node scripts/predeploy-check.mjs` results.
- The **exact** production actions required (PR to open/merge, exact `--remote` SQL files/commands, and exact Cloudflare Pages/Workers targets).

**STOP and wait for explicit user approval** before doing any of the following:
- Merging any PR into `main`
- Running any `--remote` D1 SQL (`wrangler d1 execute --remote`)
- Changing any verdict, badge, or tier
- Deploying to Cloudflare Pages or Workers (`wrangler deploy`, `wrangler pages deploy`, `node scripts/refresh-site.mjs --deploy`, or `wrangler secret`)

## 5. Ship & Verify Live (Post-Approval Only)

Only after receiving explicit approval for the listed actions:

1. **Merge the PR** into `main` and pull the merged state locally.
2. **Database changes (if approved):**
   - Take a remote D1 backup first, running from `backend/` or with `-c backend/wrangler.toml` so Wrangler resolves the `PolicyPeek` D1 binding cleanly (e.g., `npx wrangler d1 export PolicyPeek --remote -c backend/wrangler.toml --output=backups/policypeek-pre-release-$(date -u +%Y%m%d-%H%M%S).sql`). Never stage or commit this dump—it includes `api_keys` and `anonymous_check_log`.
   - Run **only** the approved apply SQL via `wrangler d1 execute ... --remote`, then run its paired verify SQL. Keep the rollback SQL ready if verification fails.
3. **Deploy approved Cloudflare targets:**
   - Backend Worker (`policypeek-backend`): `cd backend && npx wrangler deploy`
   - Policy Watcher Worker (`policypeek-policy-watcher`): `cd workers && npx wrangler deploy --env production -c policy-watcher/wrangler.jsonc` (without `--env production` this deploys the dev watcher)
   - Frontend Pages (`policypeek-frontend`): `node scripts/refresh-site.mjs --deploy` (or `wrangler pages deploy` from `frontend/` if no D1 catalog refresh is needed)
4. **Verify live before marking done:**
   - Confirm `https://getpolicypeek.com` serves updated pages cleanly (HTTP 200, expected content/tools).
   - Confirm `https://api.getpolicypeek.com` responds cleanly on lookup/health endpoints (no 5xx errors).
   - Report the live verification results and commit/deploy references back to the user.

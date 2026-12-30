---
name: policypeek-release
description: >-
  Use this skill whenever the user asks to verify a PR, prepare a PolicyPeek
  release, run pre-deploy checks, sync the D1 catalog to the static site, or
  deploy PolicyPeek to Cloudflare Pages or Workers. Enforces local verification,
  a hard human approval gate before any production mutation, and post-deploy
  live checks.
---

# PolicyPeek Release, PR Verification & Deploy Workflow

Follow this three-phase workflow in order. It aligns with `.agent/rules/policypeek-core.md` — never mutate production Cloudflare resources, D1 data, or verdicts without explicit approval in Phase 2.

## 1. Verify Locally First

1. **Sync and inspect the diff:**
   - Fetch and check out the latest branch or PR (`git fetch`, `git diff main...HEAD`).
   - Confirm no protected boundaries are violated: no unapproved changes to `backend/src/rules.ts` or `backend/src/autoPublish.ts`, and no `.env`, `.dev.vars`, secrets, or `anonymous_check_log` IP dumps in the diff.
2. **Run tests and the pre-deploy gate:**
   - Backend tests (`vitest`): `cd backend && npm test`
   - Worker tests (`vitest`): `cd workers && npm test`
   - Pre-deploy gate: `node scripts/predeploy-check.mjs` (runs backend tests/tsc, frontend build, `npm audit`, secret scan, and client-IP leak checks).
3. **If D1 data or schema changed:**
   - Verify `data-updates/` contains a guarded SQL package with **apply**, **verify**, and **rollback** SQL files (and that any schema migration in `backend/migrations/` has a paired rollback in `backend/rollbacks/`).
   - Check `frontend/data/tools.json` sync against D1 using `node scripts/refresh-site.mjs` **without** `--deploy`.

## 2. Report & Hard Approval Gate

Present a concise release summary containing:
- Test and `predeploy-check.mjs` results (pass/fail, warnings, or audit items).
- Key diff highlights (files changed, any D1/catalog/verdict impact).
- The **exact** production actions to be executed (PR to merge, exact SQL files/commands, and exact Cloudflare Pages/Workers targets).

**STOP and wait for explicit user approval** before doing any of the following:
- Merging any PR
- Running any `--remote` D1 SQL (`wrangler d1 execute --remote`)
- Changing any verdict, badge, or tier
- Deploying to Cloudflare Pages or Workers (`wrangler deploy`, `wrangler pages deploy`, `node scripts/refresh-site.mjs --deploy`, or `wrangler secret`)

## 3. Execute & Verify Live

Only after receiving explicit approval for the listed actions:

1. **Merge the PR** into `main` and pull the merged state locally.
2. **Database changes (if approved):**
   - Take a remote D1 backup first, running from `backend/` or passing `-c backend/wrangler.toml` so Wrangler resolves the `PolicyPeek` D1 binding cleanly (e.g., `npx wrangler d1 export PolicyPeek --remote -c backend/wrangler.toml --output=backups/policypeek-pre-release-$(date -u +%Y%m%d-%H%M%S).sql`). Never stage or commit this dump—it includes `api_keys` and `anonymous_check_log`.
   - Run **only** the approved apply SQL via `wrangler d1 execute ... --remote`, then run its paired verify SQL. Keep the rollback SQL ready if verification fails.
3. **Deploy to Cloudflare (only approved targets):**
   - Backend Worker (`policypeek-backend`): `cd backend && npx wrangler deploy`
   - Policy Watcher Worker (`policypeek-policy-watcher`): `cd workers && npx wrangler deploy --env production -c policy-watcher/wrangler.jsonc` (without `--env production` this deploys the dev watcher)
   - Frontend Pages (`policypeek-frontend`): `node scripts/refresh-site.mjs --deploy` (or `wrangler pages deploy` from `frontend/` if no D1 catalog refresh is needed)
4. **Verify live before marking done:**
   - Confirm `https://getpolicypeek.com` serves updated pages cleanly (HTTP 200, expected content/tools).
   - Confirm `https://api.getpolicypeek.com` responds cleanly on lookup/health endpoints (no 5xx errors).
   - Report the live verification results and commit/deploy references back to the user.

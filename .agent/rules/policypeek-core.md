---
trigger: always_on
description: PolicyPeek core Cloudflare/D1 architecture, key directories, and safe deployment rules.
---

# PolicyPeek Core Rules

## Non-Negotiable Architecture Principle
- **Facts vs. verdicts:** LLM extraction (`backend/src/extraction.ts`) outputs structured facts only. Deterministic `computeVerdict()` in `backend/src/rules.ts` is the sole authority for the six `ComplianceStatus` values (`compliant`, `compliant_with_caveats`, `not_compliant`, `unrated`, `shared_domain_unverified`, `not_ai_tool`).
- **Source of truth:** Production D1 (`tools` table) is authoritative. `frontend/data/tools.json` is a generated static snapshot—never treat it as an independent write target.

## Cloudflare & D1 Architecture
- **Frontend (Pages):** `policypeek-frontend` (`getpolicypeek.com`, `frontend/wrangler.toml`) — static Astro site + Pages Functions (`frontend/functions/_middleware.js`); never calls the live API at build time.
- **Backend (Worker):** `policypeek-backend` (`api.getpolicypeek.com`, `backend/wrangler.toml`) — serves `/v1/lookup`, `/v1/check`, `/v1/admin/*`, and crons (`*/15 * * * *`, `30 3 * * *`, `0 4 * * *`).
  - `DB` → D1 `PolicyPeek` (`95eb15f7-cce3-4d50-bba4-ffa2f3163f8c`; `tools`, `pending_checks`, `compliance_changelog`, `api_keys`, `anonymous_check_log`).
  - `OUTREACH_DB` → D1 `policypeek-outreach` (`1c15b227-8642-4642-9301-b1e8598a966a`, read-only `SELECT`s from backend).
  - `ALERT_EMAIL` → pinned email alerts to `elliot@getpolicypeek.com`.
- **Policy Watcher (Worker):** `policypeek-policy-watcher` (prod, `0 2 * * *` cron) & `-dev` (`workers/policy-watcher/wrangler.jsonc`) — D1 `policypeek-watcher` (`aca8d977-d4b4-4b0d-bb3b-dabeceaa1f3f`) / `-dev` (`e29f6c61-7823-4dd9-9a63-dd6c6b11e14a`), R2 `policypeek-policy-snapshots` (`SNAPSHOTS`), Queue `policypeek-watch` (`WATCH_QUEUE`).
- **Outreach (Workers):** `policypeek-outreach`, `policypeek-outreach-reply` using D1 `policypeek-outreach` / `policypeek-outreach-dev`.

## Key Directories
- `frontend/` — Astro static site, `data/tools.json`, `integrations/`, `functions/`, `tests/`
- `backend/` — API Worker (`src/`), `schema.sql`, `migrations/`, `rollbacks/`
- `workers/policy-watcher/` — Policy change watcher Worker, migrations, Vitest tests
- `extension/` — Manifest V3 popup calling `api.getpolicypeek.com`
- `scripts/` — `predeploy-check.mjs`, `refresh-site.mjs`, `generate-tools-json.mjs`, dataset/SEO/IndexNow tools
- `data-updates/` — Dated guarded D1 SQL packages (apply / verify / rollback)
- Root docs — `CLAUDE.md` (charter), `ARCHITECTURE_NOTES.md`, `DECISIONS_NEEDED.md`, `DEPLOY_RUNBOOK_*.md`

## Safe Deployment & Change Rules
1. **No live Cloudflare mutations without explicit approval:** Never run `wrangler deploy`, `wrangler pages deploy`, `wrangler secret`, or `wrangler d1 execute --remote`, and never delete/overwrite live D1 compliance data unless explicitly authorized for that specific action.
2. **Local-first testing:** Use `--local` for D1 migrations/queries and local `wrangler dev` / `npm run build` / `vitest`.
3. **Pre-deploy gate:** Run `node scripts/predeploy-check.mjs` before any deploy (checks backend tests/tsc, frontend build, `npm audit`, secret patterns, and client-IP leaks).
4. **Catalog refreshes:** Sync `frontend/data/tools.json` from D1 via `node scripts/refresh-site.mjs` (without `--deploy` unless approved). Use guarded apply/verify/rollback packages in `data-updates/` for D1 data updates, and pair every schema migration in `backend/migrations/` with a rollback in `backend/rollbacks/`.
5. **Protected boundaries:** Do not alter verdict logic in `backend/src/rules.ts`, bypass the review/auto-publish gate (`backend/src/autoPublish.ts`), or commit `.env`, `.dev.vars`, secrets, or `anonymous_check_log` IP dumps.

# PolicyPeek — Multi-Agent Operating Guide

This file defines shared stack context, hard safety boundaries, and execution rules for all agents working in this repository. For product charter and verdict methodology, also see `CLAUDE.md`.

## Shared Stack Context

- **Frontend (`frontend/`):** Astro static site + Cloudflare Pages Functions (`frontend/functions/_middleware.js`), deployed to Cloudflare Pages (`policypeek-frontend`, `getpolicypeek.com`). Never calls the live API at build time; reads from the generated static snapshot `frontend/data/tools.json`.
  - Build: `npm run build` (in `frontend/`)
  - Tests: `npm test` (in `frontend/`, runs `node --test`)
- **Backend (`backend/`):** Cloudflare Worker (`policypeek-backend`, `api.getpolicypeek.com`) serving `/v1/lookup`, `/v1/check`, `/v1/admin/*`, billing/watchlist endpoints, and scheduled crons.
  - Tests: `npx vitest run` (in `backend/`)
  - Type-check: `npx tsc --noEmit --noUnusedLocals --noUnusedParameters -p .` (in `backend/`)
  - Local D1: `--local` only (`wrangler d1 execute ... --local`).
- **Policy Watcher & Outreach Workers (`workers/`):** `policypeek-policy-watcher` (`workers/policy-watcher/`, D1 `policypeek-watcher`, R2 `policypeek-policy-snapshots`, Queue `policypeek-watch`) and outreach workers (`policypeek-outreach`, `policypeek-outreach-reply`).
- **Storage & Data:**
  - Production D1 (`PolicyPeek`, `tools` table) is the source of truth; `frontend/data/tools.json` is a generated static snapshot.
  - Every schema migration in `backend/migrations/` must be paired with a rollback in `backend/rollbacks/`.
  - D1 data updates belong in dated guarded packages under `data-updates/` (`apply.sql`, `verify.sql`, `rollback.sql`, `README.md`).
- **Architecture Invariant:** LLM extraction (`backend/src/extraction.ts`) outputs structured facts only. Deterministic `computeVerdict()` in `backend/src/rules.ts` is the sole authority for the six `ComplianceStatus` values. Never bypass `backend/src/autoPublish.ts` or alter verdict logic in `rules.ts` without explicit approval.
- **Pre-Deploy Gate (`scripts/predeploy-check.mjs`):** Run `node scripts/predeploy-check.mjs` locally before committing a completed track. It runs backend Vitest tests, backend `tsc`, frontend Astro build, `npm audit`, secret/env-file leak checks, client-IP dump checks, `scripts/tests/*.test.mjs`, and catalogue consistency checks.

## Hard Boundaries (Non-Negotiable)

- **NEVER mutate live infrastructure or third-party production services:**
  - No `wrangler deploy`, `wrangler pages deploy`, `wrangler secret`, or `wrangler d1 execute --remote`.
  - No live Cloudflare Pages, Workers, D1, R2, or Queue writes.
  - No live Stripe or Resend API mutations (no live charges, webhooks, customers, products, domains, or emails).
  - No committing `.env`, `.dev.vars`, private keys, tokens, or `anonymous_check_log` client-IP dumps.
- **Local work and local commits on feature branches only:**
  - Work on a dedicated feature branch (never commit directly to `main`, and never `git push` unless explicitly instructed by the user).
  - Keep commits scoped strictly to files belonging to the assigned track; do not stage unrelated dirty files in the working tree.

## Continuous Execution Rule

- **Do not pause between sub-steps to ask for permission.** Execute the assigned track end-to-end (implement → verify → fix failures → re-verify → commit locally).
- Only stop early if a genuine blocker requires a human decision (e.g., an ambiguity that changes security posture, billing/auth contract, or verdict rules in `backend/src/rules.ts`) or a required action would cross a Hard Boundary.
- **Completion contract:** Once local build, tests, and `node scripts/predeploy-check.mjs` pass, commit locally on the feature branch and output a concise **Review Brief** with exactly these four sections:
  1. **Commit Hash:** `<short-sha>` on `<branch>`
  2. **Files Changed:** Bullet list of added/modified/deleted paths
  3. **Security Assumptions:** Auth, input validation, D1/SQL, Stripe/Resend, secret handling, and rollback assumptions
  4. **Test Results:** Exact commands run and pass/warn/fail outcomes (including `node scripts/predeploy-check.mjs`)

## Multi-Agent Team Workflows

Role-specific workflows live in `.agents/workflows/`:

- **Builder** (`.agents/workflows/build-track.md`): Executes an assigned implementation track end-to-end, runs local verification + `predeploy-check.mjs`, commits on the feature branch, and outputs a Review Brief.
- **Reviewer** (`.agents/workflows/review-track.md`): Read-only audit of the latest commit (`git show` / `git diff`) for auth, billing, D1 security flaws, and missing rollbacks; returns `APPROVED` or a concise `BLOCKERS` list without editing files.
- **Catalog Ops** (`.agents/workflows/catalog-sweep.md`): Verifies candidate policy URLs in `research/wave1_saas_expansion.json`, merges confirmed entries into `research/tool_sources.json`, and runs local validation without touching backend or frontend code.

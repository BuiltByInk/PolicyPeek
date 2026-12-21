---
description: Builder agent workflow — execute an assigned feature track end-to-end, verify locally, commit on the feature branch, and output a Review Brief.
---

# Workflow: Build Track (Builder Agent)

You are the **Builder Agent**. Follow `AGENTS.md` strictly. Execute the assigned track end-to-end without pausing between sub-steps to ask for permission.

## 1. Preflight
1. Read `AGENTS.md` (and relevant sections of `CLAUDE.md` if touching compliance/verdict surfaces).
2. Confirm you are on a feature branch (`git branch --show-current`). Never commit directly to `main`.
3. Inspect `git status -sb` so you know which files are already dirty in the workspace and avoid accidentally staging unrelated changes.

## 2. Implement Continuously
1. Implement all requirements of the assigned track in full without stopping for intermediate approvals.
2. Enforce all PolicyPeek invariants:
   - Never mutate live Cloudflare Pages, Workers, live D1 (`--remote`), or live Stripe/Resend.
   - Keep LLM extraction (`backend/src/extraction.ts`) strictly fact-only and deterministic verdicts in `backend/src/rules.ts` untouched unless explicitly authorized.
   - Pair every new D1 migration in `backend/migrations/` with a matching rollback script in `backend/rollbacks/`.
   - Use parameterized D1 queries, timing-safe token comparisons, SSRF-safe fetches, and sanitized HTML rendering.
   - Add or update unit/integration tests covering the new behavior and edge cases.

## 3. Local Verification
Run all applicable local checks and fix any failures before committing:
1. **Backend** (if `backend/` touched):
   - `npx vitest run` (in `backend/`)
   - `npx tsc --noEmit --noUnusedLocals --noUnusedParameters -p .` (in `backend/`)
   - If migrations were added, apply and test them against `--local` D1 only.
2. **Frontend** (if `frontend/` touched):
   - `npm run build` (in `frontend/`)
   - `npm test` (in `frontend/`)
3. **Workers / Scripts** (if touched):
   - Run the relevant Vitest or `node --test` suite locally.
4. **Pre-deploy gate** (always required):
   - `node scripts/predeploy-check.mjs`

## 4. Local Commit
1. Stage **only** the files changed for this track (`git add <explicit paths>`).
2. Commit locally on the feature branch with a clear, scoped commit message.
3. Do **not** push, deploy, or run any remote Cloudflare/Stripe/Resend commands.

## 5. Output: Review Brief
End your turn with a concise **Review Brief** containing:
- **Commit Hash:** `<short-sha>` (`<branch>`)
- **Files Changed:** List of added/modified/deleted files in the commit
- **Security Assumptions:** Key auth, billing, D1/SQL, rollback, and data-handling assumptions
- **Test Results:** Summary of backend tests/type-check, frontend build/tests, and `node scripts/predeploy-check.mjs`

# Operations handbook

How to run PolicyPeek week to week, and what to do when something breaks. Written for Elliot and for AI subagents.

Checked against `main` at commit `d20a61a` (26 December 2026). If the code disagrees with a page here, the code is right:
fix the page.

## Which page do I need?

| Situation | Open | Who acts |
|---|---|---|
| "What talks to what?" or "where does this data live?" | [SYSTEM_MAP.md](SYSTEM_MAP.md) | Anyone |
| Something is broken, or an alert email arrived | [INCIDENT_PLAYBOOKS.md](INCIDENT_PLAYBOOKS.md) | Elliot, with an agent reading along |
| The weekly check | [WEEKLY_OPERATIONS_SOP.md](WEEKLY_OPERATIONS_SOP.md) | Elliot 15 minutes, then the Triage Agent |
| Add a vendor, change a rating, add plan facts, ship a package or extension | [CATALOG_AND_RELEASE_SOP.md](CATALOG_AND_RELEASE_SOP.md) | Agent prepares, Elliot applies and publishes |
| Hand work to an AI agent | [SUBAGENT_ROLES.md](SUBAGENT_ROLES.md) | Elliot starts it, the agent stops at its gates |

**Agents:** read your role in `SUBAGENT_ROLES.md`, then only the pages it names.

## Two labels used on every command

| Label | Meaning |
|---|---|
| **[LOCAL]** | Reads or writes this repo only. Elliot or an agent may run it. |
| **[PROD]** | Touches a live service, even if it only reads. **Elliot only.** An agent prints the command and stops. |

Several scripts look local but read live D1. They are **[PROD]**: `scripts/refresh-site.mjs`, `scripts/generate-tools-json.mjs`,
`scripts/generate-tiers-json.mjs`, `scripts/export-policy-changes.mjs`, `scripts/change-stats.mjs`, `scripts/prodesk-triage-trigger.mjs`,
`scripts/build-policy-facts.mjs` with `--verify-d1`, and `scripts/batch-outcomes.mjs` (live admin API).
`scripts/batch-submit.mjs --go` writes to the live API.

## Rules that never bend

1. **Facts and verdicts stay apart.** Models and people record facts. Only `computeVerdict()` in `backend/src/rules.ts` gives a verdict.
2. **Agents never change `backend/src/rules.ts` or `backend/src/autoPublish.ts`.** Those need Elliot's explicit decision first.
3. **Live D1 is the catalogue.** `frontend/data/tools.json` is a copy of it. Never edit the copy to change a rating.
4. **Every quote is word for word** from the vendor's own page, with its URL and the date it was read. No quote found means `unclear`.
5. **Every live data change is a package** in `data-updates/` with `apply.sql`, `verify.sql`, `rollback.sql` and `README.md`.
6. **This repo is public.** No secrets, customer data, database exports, admin output or private notes in a commit, PR or issue.

## Before you run anything

- Bash (Git Bash on Windows) and Node 22.18 or newer.
- Every code block starts from the top of the repo unless it says otherwise.
- Install once per checkout: **[LOCAL]**

  ```bash
  (cd backend && npm ci) && (cd frontend && npm ci) && (cd workers && npm ci)
  (cd packages/mcp && npm ci) && (cd workers/mcp-server && npm ci)
  ```

- The gate before any PR or deploy: **[LOCAL]**

  ```bash
  node scripts/predeploy-check.mjs --warn
  node scripts/security-pr-check.mjs --base origin/main
  ```

## Where other things are written down

| Topic | File |
|---|---|
| Agent charter, the six verdicts, permissions | `CLAUDE.md` |
| Core rules for every agent | `.agent/rules/policypeek-core.md` |
| Security policy and PR review checklist | `SECURITY.md` |
| First launch of the developer tools, step by step | `DEPLOY_RUNBOOK_2026-12-24_PRIVACY_AS_CODE.md` |
| How the code works in detail | `ARCHITECTURE_NOTES.md` (its first part dates from September 2026, see the note in `SYSTEM_MAP.md`) |
| What shipped | `changelog.md` |
| Questions waiting for Elliot | `DECISIONS_NEEDED.md` |

## Keeping this handbook true

Update the matching page in the same PR when you change a cron, a binding, a D1 table, a script name, a release step or a
rate limit. After any real incident, add what the playbook was missing.

# System map

What runs, where it is configured, and how data moves. Resource IDs are in the Wrangler configs and are not repeated here.

## The whole thing on one screen

```text
 People and agents                      Cloudflare                                       Outside services
 -----------------                      ----------                                       ----------------
 Browser ----------------------------> getpolicypeek.com (Pages, static)
    |  /stack, /pricing, /watchlist        built from frontend/data/*.json
    |  and the submit form                         ^
    |                                              | refresh-site.mjs (Elliot, by hand)
    v                                              |
 CLI, Action, extension -------------> api.getpolicypeek.com -----> D1 policypeek-db
                                       (Worker policypeek-backend)     ^
                                         |  |  |  |                    | data-updates/ packages (Elliot, by hand)
 MCP clients -> mcp.getpolicypeek.com ---+  |  |  +--> Gemini or Anthropic (extracts facts)
                (Service Binding)           |  +-----> Stripe (checkout, portal, webhook back in)
                                            +--------> Resend (customer email), customer webhooks
                                                       Cloudflare email (alerts to Elliot)

 Cron 02:00 UTC -> policypeek-policy-watcher -> Queue policypeek-watch -> vendor policy pages
                      |-> D1 policypeek-watcher (runs, changes, elliot_queue, url_health_alert)
                      |-> R2 policypeek-policy-snapshots (page copies, diffs, daily report)
                      +-> Cloudflare email (failure alerts to Elliot)
```

The watcher never writes to `policypeek-db`. A person turns what it finds into a `data-updates/` package.

## Live services

| Component | Cloudflare name | Config | Code |
|---|---|---|---|
| Website `getpolicypeek.com` | Pages project `policypeek-frontend` | `frontend/wrangler.toml` | `frontend/`, `frontend/functions/_middleware.js` |
| API `api.getpolicypeek.com` | Worker `policypeek-backend` | `backend/wrangler.toml` | `backend/src/index.ts`, `backend/src/v2/routes.ts` |
| Remote MCP `mcp.getpolicypeek.com` | Worker `policypeek-mcp-server` | `workers/mcp-server/wrangler.jsonc`, `env.production` | `workers/mcp-server/src/index.ts`, tools in `packages/mcp/` |
| Policy watcher (no public pages) | Worker `policypeek-policy-watcher` | `workers/policy-watcher/wrangler.jsonc`, `env.production` | `workers/policy-watcher/src/index.ts` |

**Always pass `--env production` for the watcher and the MCP server.** Without it, Wrangler targets the `-dev` Worker.

The outreach Workers and their database `policypeek-outreach` are not in this repo. The backend only reads that database
(binding `OUTREACH_DB`) to add reply status to held-check alerts.

### Health checks

| Service | Check **[PROD]** | Healthy answer |
|---|---|---|
| API | `curl -s https://api.getpolicypeek.com/health` | `{"ok":true,"service":"policypeek-backend"}` |
| MCP | `curl -s https://mcp.getpolicypeek.com/health` | `{"ok":true,"service":"policypeek-mcp-server"}` |
| Website | Open `https://getpolicypeek.com/tools/` | The tool list loads |
| Watcher | No failure email, and the newest row in `runs` has a `finished_at` | See playbook 4 |

`/health` does not read D1. To test the API and the database together, use
`curl -s "https://api.getpolicypeek.com/v1/lookup?domain=claude.com"`.

## API routes

| Group | Routes | Access |
|---|---|---|
| Public v1 | `GET /v1/lookup`, `POST /v1/check` | Open. `/v1/check` has a daily limit. |
| Public v2 | `GET /v2/lookup`, `POST /v2/audit`, `GET /v2/registry`, `GET /v2/changes`, `GET /v2/badge/<domain>.svg`, `GET /.well-known/policypeek-jwks.json` | Open |
| Signing | `POST /v2/attestations/sign` | Active Pro key |
| Account | `/v1/auth/*`, `/v1/billing/checkout`, `/v1/billing/portal`, `/v1/account/api-keys`, `/v1/watchlist` | Customer session, from our own site only. Checkout and sign-in requests need no session. |
| Stripe | `POST /v1/billing/webhook` | Stripe signature |
| Admin | `/v1/admin/*` | Admin token |

## Scheduled jobs (UTC)

| When | Worker | What runs |
|---|---|---|
| Every 15 minutes | Backend | Finds checks stuck in `pending` for over 30 minutes and emails Elliot once |
| 02:00 daily | Watcher | Queues one job per host and fetches every active `watch_targets` page |
| 03:30 daily | Backend | Deletes earlier days' IP rows from `anonymous_check_log`, and prunes `unknown_tool_demand` |
| 04:00 daily | Backend | Rechecks up to 5 due tools, emails the held-review digest, sends customer change alerts. On Mondays it also lists tools not confirmed for 60 days |
| 08:00 on the 1st | Backend | Sends the Monthly Verdict-Change Summary to paid watchlists |

Schedules are in `backend/wrangler.toml` and `workers/policy-watcher/wrangler.jsonc`. The backend also matches each one by
exact text in `cronJobFor()` (`backend/src/index.ts`), so change both together.

## Data stores

### D1 `policypeek-db` (binding `DB`)

| Tables | Purpose |
|---|---|
| `tools` | Published cards and verdicts. **The source of truth.** |
| `tool_policy_facts` | Structured facts and quotes for each card |
| `tool_tier_facts` | Facts per plan: `consumer_free`, `paid_personal`, `business_team`, `api_sdk` |
| `compliance_changelog` | Verdict history, written by triggers and by the publish code |
| `pending_checks` | Submissions and rechecks, including those held for review |
| `unknown_tool_demand` | Domains asked about that we don't have. Domain, count and dates only |
| `users`, `sessions`, `magic_link_tokens`, `api_keys` | Accounts and keys. Tokens and keys are stored as hashes |
| `watchlists`, `watchlist_items`, `alert_deliveries`, `webhook_deliveries` | Customer watchlists and what was sent |
| `stripe_webhook_events` | Stripe event ids already received |
| `anonymous_check_log` | One free check a day per IP address. Kept for about a day |
| `challenge_log` | Elliot's private log of questions sent to vendors |

Schema: `backend/schema.sql`. Changes: `backend/migrations/`, each with a file in `backend/rollbacks/`.
An export of this database contains customer data. It belongs in `backups/` (ignored by git) and nowhere else.

### D1 `policypeek-watcher` (binding `DB` in the watcher)

| Tables | Purpose |
|---|---|
| `watch_targets` | The only pages the watcher fetches |
| `runs`, `results` | Each night's run, and one result per page |
| `snapshots`, `changes`, `verdict_evals` | Page versions, wording changes, and which changes were evaluated |
| `elliot_queue` | Items waiting for a person |
| `proposed_publishes`, `change_log` | Changes that passed the gate, and the public history once approved |
| `url_health`, `url_health_alert` | Pages that moved, vanished or have DNS or TLS trouble |

Migrations and rollbacks: `workers/policy-watcher/migrations/` and `workers/policy-watcher/rollbacks/`.

### R2 and Queue (watcher only)

- **R2 `policypeek-policy-snapshots`:** `snapshots/<tool>/...` holds page text and raw copies, `diffs/<date>/...` the wording diffs,
  and `reports/<date>/changed-tools.md` the nightly report.
- **Queue `policypeek-watch`:** one message per host, two attempts each. There is no dead-letter queue. A host that fails twice is
  written to `results` as `failed`.

### Not connected yet

`WATCHER_DB` is commented out in `backend/wrangler.toml`. So `/v2/changes` shows verdict changes only, not wording changes.
Turning it on needs a security review.

## How data flows

**A new submission**

1. The site form, the extension or the MCP server calls `POST /v1/check`.
2. The backend fetches the policy page through `backend/src/ssrf.ts` and stores a `pending_checks` row.
3. Gemini extracts facts if `GEMINI_API_KEY` is set. Otherwise Anthropic does (`backend/src/extraction.ts`).
4. `computeVerdict()` gives the verdict. `evaluateAutoPublish()` publishes it or holds it for Elliot.

**A reviewed catalogue change**

1. An agent drafts a `data-updates/` package. Elliot applies it to live D1.
2. The API, the remote MCP server and online CLI or Action runs see it within about 5 minutes. Badges can take an hour.
3. The website sees it after `scripts/refresh-site.mjs` and a deploy.
4. Offline copies see it at their next release. See the table below.

**A vendor changes its policy**

1. The nightly watcher stores a new snapshot and a diff.
2. Two separate model calls and a gate look at the change. It becomes a `proposed_publishes` row or an `elliot_queue` row.
3. A person decides. A rating change becomes a `data-updates/` package. A public history entry goes through
   `scripts/approve-policy-change.mjs` and `scripts/export-policy-changes.mjs`.

**A purchase**

1. `/pricing/` calls `/v1/billing/checkout`, which opens Stripe Checkout.
2. Stripe calls `/v1/billing/webhook`. The backend updates `users.plan` and `users.subscription_status`.
3. The customer signs in with an emailed link (Resend). Limits and API keys follow the subscription on every request.

## Where each product gets its catalogue

| Product | Source | Updates when |
|---|---|---|
| Website | `frontend/data/tools.json` and its sibling files | Site refresh and deploy |
| API and remote MCP | Live D1 | At once, plus caching |
| CLI, local MCP, Action (online) | API | At once |
| CLI, local MCP, Action (offline) | `packages/cli/src/data/catalog-snapshot.json`, built into each release | npm or Action release |
| Editor extension | The same snapshot. Optional daily update from `/data/policypeek.json`, off by default | Editor release, or daily if turned on |
| Browser extension | `extension/catalog-domains.json`, plus a daily update of tools it already knows | Store release for new tools, daily for known ones |

## Published packages and extensions

"Checked" means seen in public on 26 December 2026.

| Product | Name | Source | State |
|---|---|---|---|
| npm shared library | `@policypeek/core` | `packages/core/` | `0.1.0` on npm. Checked |
| npm CLI | `policypeek` | `packages/cli/` | `0.1.0` on npm. Checked |
| npm MCP server | `@policypeek/mcp` | `packages/mcp/` | `0.1.0` on npm. Checked |
| GitHub Action | `BuiltByInk/policypeek-action` | `action/`, copied by `docs/action-repo-template/sync-from-monorepo.mjs` | Tags `v1.0.0` and `v1`. Checked. Marketplace listing **not verified** |
| Browser extension | PolicyPeek `0.3.0` | `extension/` | Store status is not recorded in the repo. Look in the store dashboards |
| Editor extension | `policypeek.policypeek-vscode` `0.2.0` | `packages/vscode-extension/` | `DECISIONS_NEEDED.md` lists it as not published. Look in the publisher dashboards |

## Outside services

| Service | Used for | Where in the code | Settings (names only) |
|---|---|---|---|
| Stripe | Checkout, billing portal, subscription events | `backend/src/billing.ts` | `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `STRIPE_PRICE_STARTER_MONTHLY`, `STRIPE_PRICE_STARTER_ANNUAL`, `STRIPE_PRICE_PRO_MONTHLY`, `STRIPE_PRICE_PRO_ANNUAL` |
| Resend | Sign-in links, customer alerts, monthly summary | `backend/src/customerAuth.ts`, `backend/src/watchlistAlerts.ts` | `RESEND_API_KEY`, optional `EMAIL_FROM` and `APP_BASE_URL` |
| Cloudflare email | Alerts to Elliot | `backend/src/alert.ts`, `workers/policy-watcher/src/alert.ts` | Binding `ALERT_EMAIL`. The watcher also needs the secret `ALERT_EMAIL_TO` |
| Gemini, Anthropic | Fact extraction, and the watcher's second look at changes | `backend/src/extraction.ts`, `workers/policy-watcher/src/model.ts` | `GEMINI_API_KEY`, `ANTHROPIC_API_KEY`, optional `GEMINI_MODEL` |
| Cloudflare WAF | One flood rule in front of the Workers | Dashboard only. `DEPLOY_RUNBOOK_2026-12-24_PRIVACY_AS_CODE.md`, step 5 | None |
| IndexNow | Tells search engines about changed pages after a deploy | `scripts/indexnow-ping.mjs` | None |

Other secrets: `ADMIN_TOKEN`, `INTERNAL_MCP_SECRET` (same value on the backend and the MCP server), the three `PBOM_SIGNING_*` values,
and `WATCHER_ADMIN_TOKEN`. Values live in Cloudflare only. List the names with **[PROD]**:

```bash
(cd backend && npx wrangler secret list)
(cd workers/mcp-server && npx wrangler secret list --env production)
(cd workers && npx wrangler secret list --env production -c policy-watcher/wrangler.jsonc)
```

## Request limits

Limits inside the Workers, per IP address and minute: `/v2/lookup` and badges share 120, `/v2/audit` 60, `/v2/attestations/sign` 20,
and `/mcp` 60. `/v1/check` allows one free check a day per client, with a daily ceiling for everyone
(`GLOBAL_DAILY_CHECK_CAP` in `backend/src/rateLimit.ts`). Pro keys skip the daily check limits. Playbook 6 explains how to tell them apart.

## Older documents that differ from this page

- `ARCHITECTURE_NOTES.md`, first part: written in September 2026. It predates v2, billing, the MCP server and the watcher, and
  describes Telegram alerts. Alerts are email now.
- The README files in `workers/policy-watcher/` and `workers/mcp-server/` still say "not deployed".
- `.agents/skills/policypeek-release/SKILL.md` and `.agents/skills/policypeek-ship/SKILL.md` deploy the watcher without
  `--env production`, which targets the dev Worker. Use the command in `INCIDENT_PLAYBOOKS.md`.

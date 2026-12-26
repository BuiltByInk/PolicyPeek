# Weekly operations: 15 minutes

**When:** Monday, any time after 04:30 UTC. The nightly watcher, the daily recheck and Monday's overdue list have all run by then.

**Goal:** know the system is healthy, make the few decisions only Elliot can make, and hand the rest to agents.
Research and drafting happen after the 15 minutes, without you.

| Minutes | Step | You finish with |
|---|---|---|
| 0 to 2 | 1. Is everything up? | A yes, or a playbook to open |
| 2 to 5 | 2. Export and build the brief | One Markdown page to read |
| 5 to 9 | 3. Queues | Each item marked: agent, noise or decide |
| 9 to 11 | 4. Policy pages that moved | Yes or no on each suggested URL |
| 11 to 13 | 5. Unknown domains | A short list for the Catalog Researcher |
| 13 to 15 | 6. Website refresh | A refresh started, or "not this week" |

If something is broken, stop here and open [INCIDENT_PLAYBOOKS.md](INCIDENT_PLAYBOOKS.md). The routine can wait a day.

## 1. Is everything up? (2 minutes) **[PROD]**

```bash
curl -s https://api.getpolicypeek.com/health; echo
curl -s https://mcp.getpolicypeek.com/health; echo
curl -s -o /dev/null -w "%{http_code}\n" "https://api.getpolicypeek.com/v1/lookup?domain=claude.com"
curl -s -o /dev/null -w "%{http_code}\n" https://getpolicypeek.com/tools/
```

Two `"ok":true` answers and two `200`s. Then glance at the inbox for alerts from the last week, and at Stripe > Webhooks for failed deliveries.

## 2. Export and build the brief (3 minutes) **[PROD]**, read-only

Run it all in **one terminal**. The files go outside the repo on purpose, because the repo is public.

```bash
WEEK="$HOME/policypeek-weekly/$(date -u +%F)" && mkdir -p "$WEEK"

# Domains people asked about that we don't have
(cd backend && npx wrangler d1 execute policypeek-db --remote --json \
  --command "SELECT domain, hit_count, first_seen_at, last_seen_at FROM unknown_tool_demand WHERE domain NOT IN (SELECT domain FROM tools) ORDER BY hit_count DESC, last_seen_at DESC, domain LIMIT 100") > "$WEEK/demand.json"

# Policy pages that moved, vanished or have DNS or TLS trouble
(cd workers && npx wrangler d1 execute policypeek-watcher --remote --json --env production -c policy-watcher/wrangler.jsonc \
  --command "$(node --experimental-strip-types --no-warnings policy-watcher/scripts/url-health.ts --sql)") > "$WEEK/url-health.json"

node scripts/weekly-triage-report.mjs --demand "$WEEK/demand.json" --url-health "$WEEK/url-health.json" > "$WEEK/brief.md"
```

Open `brief.md`.

- **"Not available. This is not an all-clear"** means an export failed. Open the JSON file to see why, and run it again.
- To see what a full brief looks like, run `node scripts/weekly-triage-report.mjs --fixture` **[LOCAL]**. It uses made-up data.
- The admin API gives the same demand list at `GET /v1/admin/unknown-demand?limit=100`.

## 3. Queues (4 minutes)

### Watcher queue: `elliot_queue` **[PROD]**, read-only

```bash
(cd workers && npx wrangler d1 execute policypeek-watcher --remote --json --env production -c policy-watcher/wrangler.jsonc \
  --command "SELECT id, substr(created_at, 1, 10) AS day, tool_slug, failed_reason, suggested_verdict, policy_url, old_quote, new_quote FROM elliot_queue WHERE status = 'open' ORDER BY failed_reason, created_at") > "$WEEK/elliot-queue.json"
```

One row can have several reasons, separated by commas. Use the first match, from the top:

| `failed_reason` contains | What happened | Mark it |
|---|---|---|
| `direction_changed` | The new wording may change the rating | **Decide.** Agent drafts a HELD package first |
| `no_card_snapshot` | We watch a page with no card behind it | **Agent**: fix or switch off the target |
| `fetch_failed_3x` | The page failed three nights in a row | **Agent**: playbook 4 |
| `quote_not_verbatim`, `no_quotes`, `second_opinion_disagree`, `verdict_failed`, `second_opinion_unparseable` | The model's reading couldn't be trusted | **Agent**: read the page by hand |
| `held`, `recheck`, `medium_flag` | The tool is on a list that always goes to a person (`workers/policy-watcher/src/heldLists.ts`) | **Agent**: read the diff. Often noise |
| `pdf_changed_no_text`, `snapshot_missing`, `verdict_budget_exceeded` | It changed, but wasn't evaluated | **Agent**: read the page by hand |
| `no_model_configured` | The watcher has no model key | **You**: set the key (`SYSTEM_MAP.md`, outside services) |

`suggested_verdict` is a hint from a model. It is never a reason to publish.

### Checks held for review **[PROD]**, read-only

```bash
(cd backend && npx wrangler d1 execute policypeek-db --remote --json \
  --command "SELECT id, domain, is_recheck, status, source_url, extraction_error, created_at FROM pending_checks WHERE status IN ('pending', 'extracted') ORDER BY created_at DESC LIMIT 50") > "$WEEK/pending.json"
```

The daily digest email explains each one. For a clear case, answer it now **[PROD]**:

```bash
read -rs ADMIN   # paste the admin token, press Enter; nothing is shown
printf 'X-Admin-Token: %s' "$ADMIN" | curl -s -X POST https://api.getpolicypeek.com/v1/admin/pending/CHECK_ID/reject -H @-
unset ADMIN
```

Use `/approve` instead of `/reject` only after you have read the policy page yourself. Approving publishes the rating **straight away**.
It rebuilds the card from the extracted facts, so on a card with hand-written text use a package instead.

### Hand over and clear

1. Give the files in `$WEEK` to the Triage Agent ([SUBAGENT_ROLES.md](SUBAGENT_ROLES.md)). It opens one draft PR, or explains why nothing is needed.
2. Clear a queue row once a PR covers it, or you agree it is noise **[PROD]**. Name the ids, never "all":

   ```bash
   cd workers
   npx wrangler d1 execute policypeek-watcher --remote --env production -c policy-watcher/wrangler.jsonc \
     --command "UPDATE elliot_queue SET status = 'cleared' WHERE status = 'open' AND id IN (12, 15)"
   ```

## 4. Policy pages that moved (2 minutes)

Read "Policy URLs to verify" in the brief. Open each candidate URL and answer:

1. Is it on the vendor's own domain?
2. Is it the same policy, not a home page or a cookie notice?
3. Is the sentence our card quotes still there?

| Answer | Do this |
|---|---|
| Three yeses | Tell the Triage Agent "approved, move it". It drafts the change for both databases |
| 1 or 2 is no | Dismiss it, below. Ask the agent to find the right page |
| Only 3 is no | Treat it as a policy change. The agent drafts a HELD package |
| "Page gone" or "DNS or TLS failure" | Ask the agent to look for the new page. Until then the card keeps its last checked date |

Dismiss a wrong suggestion **[PROD]**. The alert ids are in `$WEEK/url-health.json`:

```bash
cd workers
npx wrangler d1 execute policypeek-watcher --remote --env production -c policy-watcher/wrangler.jsonc \
  --command "UPDATE url_health_alert SET status = 'dismissed', updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now') WHERE status = 'open' AND id IN (3)"
```

## 5. Unknown domains (2 minutes)

The brief lists the top 15 and a ready-made research prompt.

1. Strike out anything that isn't an AI or SaaS tool, or that looks like junk. Anyone can send a domain to the API, so a high count
   isn't proof of real interest.
2. **Pick at most 8.** A small batch gets a proper review.
3. Give the shortened prompt to the Catalog Researcher. It returns facts and quotes, never ratings.

Nothing worth adding this week is a fine answer.

## 6. Website refresh (2 minutes to start)

Needed if a data package was applied, a check was approved, or site code was merged since the last deploy.

**Before you start:** never deploy when CI on `main` is red.

### If the catalogue changed

1. Pull the live data onto a branch **[PROD]**, read-only. It shows the differences and asks before it changes a file:

   ```bash
   git checkout main && git pull
   git checkout -b "data/refresh-$(date -u +%F)"
   node scripts/refresh-site.mjs
   ```

2. **Read the list before you answer yes.** Answer no if you see:
   - `REMOVED` on a tool you didn't remove
   - a status change you didn't approve
   - `policy_facts` changing on a card nobody touched. The repo can hold facts that live D1 doesn't have yet, and a refresh would blank
     them. Check `DECISIONS_NEEDED.md` first.
3. Hand the branch to the Release Prep Agent to finish ([CATALOG_AND_RELEASE_SOP.md](CATALOG_AND_RELEASE_SOP.md), part B). Merge its PR when CI is green.

### Deploy **[PROD]**

```bash
git checkout main && git pull
node scripts/refresh-site.mjs --deploy
```

If it says **"No differences"** it stops without deploying, which is normal after part B was merged. Then deploy the same build yourself:

```bash
(cd frontend && npm ci && npm run build && npx wrangler pages deploy dist --project-name=policypeek-frontend)
node scripts/indexnow-ping.mjs --fail-open
```

Open one changed tool page and `/changes/` on the live site. To undo, use the Pages rollback in playbook 1.

### Public change history (only when you approved a wording change)

`scripts/approve-policy-change.mjs` prints the SQL for one `change_log` row, with both quotes, and runs nothing. Run that SQL on
`policypeek-watcher`, then **[PROD]**, read-only:

```bash
node scripts/export-policy-changes.mjs --dry-run
```

Without `--dry-run` it writes `frontend/data/policy-changes.json`. Commit it in the refresh PR.

## Wrap up

- [ ] Every open queue row is with an agent, cleared as noise, or waiting for a named decision.
- [ ] Anything only Elliot can decide is a line in `DECISIONS_NEEDED.md`.
- [ ] Old folders in `~/policypeek-weekly/` are deleted after a month.

## Once a month, add five minutes

- [ ] After the 1st at 08:00 UTC: did the Monthly Verdict-Change Summary go out? Query in playbook 3.
- [ ] Check spend and limits at Cloudflare, the model provider and Resend.
- [ ] Back up D1 (playbook 5, the export command).
- [ ] `node scripts/check-catalogue-consistency.mjs --warn` **[LOCAL]**: any new contradictions?
- [ ] Is a package or extension release due? Offline copies of the catalogue only update when you ship one.

## Optional: a daily helper

`scripts/prodesk-triage-trigger.mjs` runs read-only queries, and starts a headless triage agent only when something new appears. It runs on
Elliot's own machine, under his Cloudflare login. Look before you automate **[PROD]**:

```bash
node scripts/prodesk-triage-trigger.mjs --dry-run
```

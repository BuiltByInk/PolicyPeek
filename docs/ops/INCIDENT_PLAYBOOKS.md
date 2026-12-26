# Incident playbooks

**[PROD]** steps are Elliot's, including those that only read. An agent can explain, compare output and draft fixes, but never
runs them. Every code block starts from the top of the repo.

## First five minutes

1. **Write down the time (UTC) and the first symptom.** You need both for logs and for a rollback.
2. **Find the row that matches** and open that playbook.

   | What you see | Playbook |
   |---|---|
   | API or MCP returns 5xx, or broke right after a deploy | [1](#1-api-or-worker-5xx-or-a-bad-deploy) |
   | Checkout won't open, or someone paid and has no plan | [2](#2-stripe-checkout-or-webhook-failures) |
   | Sign-in link or alert email didn't arrive | [3](#3-sign-in-links-and-alert-emails) |
   | "PolicyPeek watcher:" email, or a policy page moved | [4](#4-policy-watcher-failures-and-moved-policy-pages) |
   | A wrong rating is live, or a data change went wrong | [5](#5-wrong-verdict-published-or-d1-data-rollback) |
   | Real users get 429, 403 or a block page | [6](#6-rate-limit-or-waf-false-positives) |

3. **Did something change just before?** A deploy, a D1 package or a secret is the most likely cause. Undo that first, then look
   for the reason.
4. **Stop other changes** until it is fixed.

### Reading the logs

Cloudflare dashboard > Workers & Pages > the Worker > Observability. Filter by the time you wrote down.

The backend and MCP Workers store **only their own log lines**, not one line per request (`invocation_logs = false`, a privacy
choice). So "no log line" doesn't mean "no request". Use the Worker's Metrics tab for error counts. To watch requests live,
run one of these, then repeat the failing action **[PROD]**:

```bash
(cd backend && npx wrangler tail --status error)
(cd workers/mcp-server && npx wrangler tail --status error --env production)
(cd workers && npx wrangler tail --env production -c policy-watcher/wrangler.jsonc)
```

Tail output can include visitors' IP addresses. Don't paste it into an issue, a PR or a chat.

---

## 1. API or Worker 5xx, or a bad deploy

**Confirm** **[PROD]**

```bash
curl -s -o /dev/null -w "%{http_code}\n" https://api.getpolicypeek.com/health
curl -s -o /dev/null -w "%{http_code}\n" "https://api.getpolicypeek.com/v1/lookup?domain=claude.com"
curl -s -o /dev/null -w "%{http_code}\n" https://mcp.getpolicypeek.com/health
```

| Result | Likely cause |
|---|---|
| `/health` fails | The Worker itself. Roll back. |
| `/health` works, lookup fails | D1: an outage, or code that expects a migration nobody applied |
| Only `/v2/attestations/sign` gives 503 `signing_not_configured` | A `PBOM_SIGNING_*` secret is missing. Runbook step 4 |
| API works, MCP tools fail | The MCP Worker, or its `BACKEND` binding |
| Everything on Cloudflare fails | Check <https://www.cloudflarestatus.com> and wait |

**Roll back** **[PROD]**

See which version is live and which came before:

```bash
(cd backend && npx wrangler deployments list)
```

Then roll back the Worker that broke. Without a version id, Wrangler offers the previous one:

```bash
(cd backend && npx wrangler rollback)
(cd workers/mcp-server && npx wrangler rollback --env production)
(cd workers && npx wrangler rollback --env production -c policy-watcher/wrangler.jsonc)
```

**Website:** Cloudflare dashboard > Workers & Pages > `policypeek-frontend` > Deployments > the last good one > roll back.

**Know before you roll back**

- It changes code only. D1 data, R2 files and queued messages stay as they are.
- If the bad release came with a migration, **roll back the code first, then the migration**, using its file in
  `backend/rollbacks/`. Read the file first: some delete customer settings.
- Each Worker rolls back alone. The MCP server needs a backend that has `/v2/*`.

**Verify:** run the three checks again, then
`curl -s "https://api.getpolicypeek.com/v2/lookup?domain=claude.com&context=api_sdk"`.

**Then:** fix on a branch, with a test that fails without the fix. Deploy commands, for Elliot **[PROD]**:

```bash
(cd backend && npx wrangler deploy)
(cd workers/mcp-server && npx wrangler deploy --env production)
(cd workers && npx wrangler deploy --env production -c policy-watcher/wrangler.jsonc)
```

---

## 2. Stripe Checkout or webhook failures

Billing code writes almost nothing to the logs. **Start in the Stripe Dashboard, in live mode**, and use Cloudflare second.

### Checkout won't open

Open `/pricing/` with the browser's network tab and read the answer from `/v1/billing/checkout`.

| Status and `error` | Meaning | Fix |
|---|---|---|
| 503 `stripe_not_configured` | `STRIPE_SECRET_KEY` is missing | Set it again |
| 503 `price_not_configured` | The price id for that plan and period is missing | Set the matching `STRIPE_PRICE_*` value |
| 502 `stripe_checkout_failed` | Stripe refused the request | Stripe Dashboard > Developers > Logs shows why |
| 400 `invalid_plan_or_interval` | The page sent something unexpected | Fix the site code |
| 403 `forbidden_origin` | The call didn't come from our site | Usually a preview URL. Test on the live site |

Common reasons for `stripe_checkout_failed`:

- The price id is from test mode and the key is live, or the other way round.
- The price is archived, or isn't a recurring price.
- Stripe Tax isn't set up. The code always asks for `automatic_tax`.

**Check the price ids:** Stripe > Product catalogue > the product > the price. There must be four active recurring prices, one for each
`STRIPE_PRICE_*` name. Then check that the names exist **[PROD]**:

```bash
(cd backend && npx wrangler secret list)
```

Set one like this **[PROD]**. It asks for the value, so nothing lands in your shell history:

```bash
(cd backend && npx wrangler secret put STRIPE_PRICE_PRO_MONTHLY)
```

Use `secret put` for price ids too, not plain dashboard variables. `backend/wrangler.toml` doesn't declare those variables or set
`keep_vars`, so don't rely on them surviving the next deploy.

### Someone paid, but has no plan

1. **Ask Stripe what happened.** Developers > Webhooks > the endpoint for `https://api.getpolicypeek.com/v1/billing/webhook` >
   Event deliveries. Find the customer's `checkout.session.completed`.

   | Answer | Meaning | Fix |
   |---|---|---|
   | No event listed | The endpoint isn't subscribed to it | Add the five events below |
   | 503 `webhook_not_configured` | `STRIPE_WEBHOOK_SECRET` is missing | Set it, then resend |
   | 400 `invalid_signature` | The secret belongs to another endpoint or mode, or was rolled | Copy the endpoint's current signing secret, set it, then resend |
   | 5xx or timeout | The Worker or D1 failed | Playbook 1, then resend |
   | 200 `ignored: true` | An event we don't use, an unpaid session, or a customer id that doesn't match | Step 3 |
   | 200 `duplicate: true` | We already have this event id | Step 3 |

   The endpoint needs snapshot events for exactly these: `checkout.session.completed`, `customer.subscription.created`,
   `customer.subscription.updated`, `customer.subscription.deleted`, `invoice.payment_failed`.

2. **Resend** the event from that page once the cause is fixed. Stripe retries failed live events for up to three days by itself. The
   Resend button works for 15 days after the event.

3. **Check our side** **[PROD]**. Use the Stripe customer id, not the email:

   ```bash
   cd backend
   npx wrangler d1 execute policypeek-db --remote \
     --command "SELECT id, plan, subscription_status, current_period_end, updated_at FROM users WHERE stripe_customer_id = 'cus_REPLACE_ME'"
   ```

   - **No row, and the event is `ignored`:** look in Observability for `[billing] Ignoring checkout.session.completed`. The email
     is already linked to another Stripe customer. Decide which subscription is right in Stripe.
   - **The row is wrong and the event answers `duplicate`:** resending won't help. In Stripe, make a harmless change to the
     subscription, such as adding a metadata note. That sends a new `customer.subscription.updated`, which sets the plan
     and status again.
   - **No row, and the event answers `duplicate`:** the event was received but not applied. Forget that one event id, then
     press Resend in Stripe. Back up first (playbook 5), and check the id twice:

     ```bash
     cd backend
     npx wrangler d1 execute policypeek-db --remote \
       --command "DELETE FROM stripe_webhook_events WHERE event_id = 'evt_REPLACE_ME' AND event_type = 'checkout.session.completed'"
     ```

4. **Verify:** the row shows the right plan and `active`, and the customer sees it after signing in at `/watchlist/`.

**Never put customer names, emails or Stripe ids in this repo, a PR or an issue.**

---

## 3. Sign-in links and alert emails

Three separate email paths. Find out which one failed first.

| Email | Sent by | Sent to |
|---|---|---|
| Sign-in link, customer change alert, monthly summary | Resend | Customers |
| Held checks, stuck checks, overdue rechecks | Backend, binding `ALERT_EMAIL` | Elliot |
| Watcher failures | Watcher, binding `ALERT_EMAIL` | Elliot (secret `ALERT_EMAIL_TO`) |

### Sign-in link didn't arrive

Read the answer from `/v1/auth/magic-link` in the browser's network tab.

| Status and `error` | Meaning | Fix |
|---|---|---|
| 200, but no email | Resend accepted it | Resend > Emails: look for bounced, delayed or suppressed. Ask them to check spam |
| 502 `email_delivery_failed` | Resend refused it | Resend > Logs. Usually a revoked key, an unverified sending domain, or a quota |
| 503 `email_not_configured` | `RESEND_API_KEY` is missing | Set it again |
| 429 `rate_limited` | Too many requests for that address or network | Wait 15 minutes. Don't raise the limit |
| 401 `token_invalid_or_expired` on opening the link | Used already, or over 15 minutes old | Ask for a new link. Some mail scanners open links first |

**Sending domain:** Resend > Domains must show `mail.getpolicypeek.com` as verified. If not, compare its SPF, DKIM and MX records with
Cloudflare > DNS, and fix the DNS record.

**New key** **[PROD]**: create it in Resend with sending access only, set it, test a sign-in, then delete the old key.

```bash
(cd backend && npx wrangler secret put RESEND_API_KEY)
```

### A customer's alert didn't arrive

Alerts go out in the 04:00 UTC run, for changes in the last 48 hours. Check what was recorded **[PROD]**:

```bash
cd backend
npx wrangler d1 execute policypeek-db --remote \
  --command "SELECT watchlist_id, alert_type, ref_key, channel, status, error_note, sent_at FROM alert_deliveries ORDER BY id DESC LIMIT 20"
npx wrangler d1 execute policypeek-db --remote \
  --command "SELECT watchlist_id, alert_type, ref_key, channel, status, error_note, sent_at FROM webhook_deliveries ORDER BY id DESC LIMIT 20"
```

- **`failed`:** `error_note` says why. The next run tries again while the change is under 48 hours old.
- **`sent` with the note `in_progress`:** the run stopped halfway, and it won't retry by itself. Check Resend before you do anything.
- **No row:** the customer's plan isn't active, the tool isn't on their watchlist, or no verdict changed.

To run the change alerts now instead of waiting **[PROD]**. Alerts already sent aren't sent again:

```bash
read -rs ADMIN   # paste the admin token, press Enter; nothing is shown
printf 'X-Admin-Token: %s' "$ADMIN" | curl -s -X POST https://api.getpolicypeek.com/v1/admin/watchlist-alerts/run -H @-
unset ADMIN
```

### Alerts to Elliot stopped

1. Send the fixed test message **[PROD]**:

   ```bash
   read -rs ADMIN
   printf 'X-Admin-Token: %s' "$ADMIN" | curl -s -X POST https://api.getpolicypeek.com/v1/admin/alerts/test -H @-
   unset ADMIN
   ```

   `{"ok":true,"sent":true}` means Cloudflare accepted it. If it still doesn't arrive, look in spam and in Email Routing's activity log.
2. `sent: false`: open Cloudflare > getpolicypeek.com > Email. The destination in `backend/wrangler.toml` must be a **verified**
   Email Routing address, and the sender domain must be allowed to send.
3. For the watcher, look for `alert_not_sent` (binding or `ALERT_EMAIL_TO` missing) or `alert_send_failed` in its logs.

**No email can be good news.** Both Workers stay silent when nothing needs you. The weekly check proves they still run.

---

## 4. Policy Watcher failures and moved policy pages

The watcher runs at 02:00 UTC and sends one email if a page failed, the run crashed, or nothing was checked. It also emails if no run has
succeeded in 26 hours. **It can't change a live rating, so this is rarely urgent.**

### Read the email first

| Subject says | Do this |
|---|---|
| "N targets failed" | Normal in small numbers. Handle it in the weekly check |
| "run threw" or "zero targets checked" | Same day. See "The run itself failed" below |
| "no successful run in the last 26 hours" | Same day. The cron, the queue or D1 has a problem |

List the problems from the latest run **[PROD]**:

```bash
cd workers
npx wrangler d1 execute policypeek-watcher --remote --env production -c policy-watcher/wrangler.jsonc \
  --command "SELECT tool_slug, status, reason, policy_url FROM results WHERE run_id = (SELECT run_id FROM runs ORDER BY started_at DESC LIMIT 1) AND status IN ('failed', 'blocked_robots', 'flagged_redirect', 'skipped') ORDER BY status, tool_slug"
```

| `status` and `reason` | Meaning | Action |
|---|---|---|
| `failed`, `http_5xx` or a timeout | The vendor's site had a bad night | Wait. Three failures in a row put it in `elliot_queue` |
| `failed`, `http_403` | The vendor blocks automated readers | Check that page by hand from now on, and switch the target off |
| `failed`, `http_404` or `http_410` | The page is gone | Find the new page |
| `failed`, `thin_content_after_normalise` | The page needs JavaScript | Find a static version on the vendor's own site, or switch it off |
| `flagged_redirect` | It now redirects to another host | Check that the vendor owns that host, then update the target |
| `blocked_robots` | robots.txt forbids us, or couldn't be read | If it is forbidden, respect it and switch the target off |

**Never** get around a block with another user agent, a proxy or a copy on someone else's site.

### Fix a moved or dead page

1. **[PROD]** Export the open URL alerts and build the brief, as in `WEEKLY_OPERATIONS_SOP.md` step 2.
2. Open the suggested URL yourself. It must be on the vendor's own domain, be the same policy, and still contain the quote on our card.
   Vendors often redirect a deleted page to their home page.
3. Ask the Triage Agent for a package. Two databases are involved, so it needs two folders:

   | Folder targets | Change |
   |---|---|
   | `policypeek-watcher` | `watch_targets`: `policy_url`, and `pinned_host` if the host changed. `url_health_alert.status` becomes `approved` |
   | `policypeek-db` | `tools.source_urls`, and the fact rows that cite the old URL |

   Fix both. A later re-seed of the watcher copies URLs from the catalogue and would bring the old one back.
4. If the quote is gone or says something else, stop. That is a rating question, not a URL fix: treat it as a policy change.
5. Elliot applies each package and runs its `verify.sql`. Example for the watcher **[PROD]**:

   ```bash
   cd workers
   npx wrangler d1 execute policypeek-watcher --remote --env production -c policy-watcher/wrangler.jsonc \
     --file ../data-updates/YYYY-MM-DD-your-package/apply.sql
   ```

`workers/policy-watcher/README.md` explains `extra_hosts`, `dismissed` alerts and how alerts close themselves.

### The run itself failed

1. **[PROD]** Look at the last few runs:

   ```bash
   cd workers
   npx wrangler d1 execute policypeek-watcher --remote --env production -c policy-watcher/wrangler.jsonc \
     --command "SELECT r.run_id, r.source, r.started_at, r.finished_at, r.targets, (SELECT COUNT(*) FROM results x WHERE x.run_id = r.run_id) AS checked, r.errors FROM runs r ORDER BY r.started_at DESC LIMIT 5"
   ```

2. Match what you see:

   | You see | Likely cause | Fix |
   |---|---|---|
   | No row for last night | The cron didn't run, or D1 refused the insert | Look for `enqueue_failed` in the logs. Check the Worker's Cron Triggers |
   | A row, `checked` stuck at 0 | The queue isn't delivering | Dashboard > Queues > `policypeek-watch`: is the consumer attached and not paused? |
   | `checked` below `targets` | Some hosts still running, or stuck | Wait an hour, then check the queue backlog |
   | `errors` mentions a missing table or column | Code was deployed before its migration | Apply the migration, or roll the Worker back (playbook 1) |

3. **Run it again by hand** **[PROD]** when the cause is fixed. The address is the Worker's `workers.dev` URL, shown in the dashboard:

   ```bash
   read -rs WTOKEN   # the WATCHER_ADMIN_TOKEN value; nothing is shown
   printf 'X-Admin-Token: %s' "$WTOKEN" | curl -s -X POST "https://YOUR-WATCHER-ADDRESS/admin/run" -H @-
   unset WTOKEN
   ```

   Manual runs send no completion email. Check the `runs` table.

---

## 5. Wrong verdict published, or D1 data rollback

### Contain it (minutes)

1. **[PROD]** Read the card, and note its `id`:

   ```bash
   cd backend
   npx wrangler d1 execute policypeek-db --remote \
     --command "SELECT id, domain, compliance_status, trains_on_user_data, opt_out_available, auto_published, manual_override, source_urls, updated_at FROM tools WHERE domain = 'example.com'"
   ```

2. **Open the vendor's page** and find the sentence that decides it. Save the URL, the date and the exact words.
3. **If the card is wrong, or you can't tell, set it to "policy unclear"** with the demote endpoint **[PROD]**. It keeps the old
   values in the change note:

   ```bash
   read -rs ADMIN
   printf 'X-Admin-Token: %s' "$ADMIN" | curl -s -X POST "https://api.getpolicypeek.com/v1/admin/tools/TOOL_ID/demote" \
     -H @- -H "Content-Type: application/json" -d '{"reason": "Source page does not support the published verdict"}'
   unset ADMIN
   ```

   Keep the reason neutral and factual.

**What demoting does and doesn't do**

| Place | Effect |
|---|---|
| `/v1/lookup`, and `/v2/lookup` for plans with no facts of their own | Changes within about 5 minutes |
| `/v2/lookup` for plans with rows in `tool_tier_facts` | **Doesn't change.** Those rows need a correction package |
| Website | Changes only after a refresh and deploy |
| Offline CLI, Action and extensions | Change with their next release or daily update |
| Paid watchlists | An alert goes out at the next 04:00 UTC run. A later correction sends another |

### Correct it (same day)

Pick the **first** row that fits:

| Situation | Way back |
|---|---|
| A `data-updates/` package caused it | Run that package's `rollback.sql`, newest package first |
| One card is wrong | A new correction package, as in `CATALOG_AND_RELEASE_SOP.md` part A. Example: `data-updates/2026-12-25-wave3-verdict-corrections/` |
| A schema migration caused it | Roll the Worker back, then run the matching file in `backend/rollbacks/` |
| Many rows are damaged and no rollback fits | D1 Time Travel, below. **Last resort** |

Back up first, every time **[PROD]**:

```bash
cd backend
npx wrangler d1 export policypeek-db --remote --output "../backups/policypeek-db-$(date -u +%Y%m%d-%H%M%S).sql"
npx wrangler d1 execute policypeek-db --remote --file ../data-updates/YYYY-MM-DD-your-package/rollback.sql
```

Check that the backup isn't empty, and never commit it. **`malformed JSON`** means a safety check stopped the package and nothing was
written. Don't edit the SQL: the live row has changed, so ask an agent to update the package.

### D1 Time Travel (last resort) **[PROD]**

It puts the **whole database** back to one moment. Every sign-up, payment, key, watchlist and check since then is lost. On Workers Paid it
reaches back 30 days.

1. Export the database as above.
2. Find the moment just before the damage, and note the bookmark it prints:

   ```bash
   (cd backend && npx wrangler d1 time-travel info policypeek-db --timestamp="2026-01-31T12:00:00Z")
   ```

3. Restore. Wrangler prints the previous bookmark: **save it**, because it undoes the restore:

   ```bash
   (cd backend && npx wrangler d1 time-travel restore policypeek-db --timestamp="2026-01-31T12:00:00Z")
   ```

4. In Stripe, resend every event since that moment. Compare active subscriptions in Stripe with `users`.

### Finish

1. Refresh and deploy the website (`WEEKLY_OPERATIONS_SOP.md` step 6). Check the tool's page.
2. If the wrong rating shipped in a package or extension, plan a release (`CATALOG_AND_RELEASE_SOP.md` part C).
3. **Never fix this by editing `backend/src/rules.ts`, `backend/src/autoPublish.ts` or `frontend/data/tools.json`.** If the rules gave the wrong
   answer to the right facts, add the question to `DECISIONS_NEEDED.md` for Elliot.

---

## 6. Rate limit or WAF false positives

**Find out who said no.** The answer itself tells you:

| Answer | Who | Meaning |
|---|---|---|
| 429, JSON `rate_limited`, `Retry-After: 60` | Backend, v2 routes | Too many calls in a minute from one address |
| 429, JSON-RPC error "Too many requests" | MCP server | Same, on `/mcp` |
| 429 `daily_check_limit_reached` | Backend, `/v1/check` | That client has used today's free check. Resets at 00:00 UTC |
| 429 `daily_capacity_reached` | Backend, `/v1/check` | The daily ceiling for everyone was reached |
| 429 `rate_limited` on `/v1/auth/magic-link` | Backend | Playbook 3 |
| 429 or 403 with a Cloudflare page or `error code: 1015` | WAF, before the Worker | Look it up below |

### It came from the WAF

1. Ask the user for the **Ray ID** on the page and the time.
2. Cloudflare > getpolicypeek.com > Security > Events. Filter by the Ray ID. The event names the rule.
3. Fix the narrowest thing:

   | Rule | Fix |
   |---|---|
   | Our flood guard rate limiting rule | Compare it with runbook step 5. Change its path list or rate, not the whole rule |
   | A managed or bot rule | Add an exception for that one path |
   | A block on AI training crawlers | Intended. Leave it unless Elliot changes the policy |

4. **To test a theory,** switch the one rule to Log for a few minutes, then back. Never turn the WAF off.
5. Check that Stripe still gets through: Stripe > Webhooks > recent deliveries.

### It came from a Worker

- **One office or CI provider behind one address:** the limit is working. Suggest `offline: true` in the Action, or fewer calls.
  `/v2/audit` takes up to 100 domains in one call.
- **Every MCP user is limited together:** the shared secret differs between the two Workers, or is missing. Set both again with the commands in
  runbook step 5, "First: one shared secret for the MCP server".
- **`daily_capacity_reached` on a normal day:** look at Metrics for `/v1/check`. If the traffic is real, raising
  `GLOBAL_DAILY_CHECK_CAP` in `backend/src/rateLimit.ts` needs Elliot's sign-off, because each check costs a model call.
- **A limit is really too low:** change it in `backend/wrangler.toml` or `workers/mcp-server/wrangler.jsonc` through a PR. `SECURITY.md`
  requires Elliot's approval for both.

**Verify:** the same request from the same network works, and Security Events shows no new blocks for it.

---

## After any incident

- [ ] Health checks pass, and the user who reported it has an answer.
- [ ] `changelog.md` has a dated entry: what broke, for how long, what fixed it. No customer details.
- [ ] A test or check now catches it, or `DECISIONS_NEEDED.md` says why not.
- [ ] Any secret that was seen on screen, in a log or in a chat has been replaced.
- [ ] This page has whatever you wished it had said.

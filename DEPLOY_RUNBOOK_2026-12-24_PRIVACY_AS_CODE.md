# Deploy runbook: Privacy-as-Code (24 December 2026)

For Elliot to run by hand, in order. Agents never run these. Nothing here has been
run on production. **(prod)** marks a step that changes something live.

Use Bash (Git Bash on Windows) and Node 22.18 or newer. Each block starts from the
repo root. If a check fails, stop there and use that step's way back.

What ships: API v2, the per-plan facts, any held catalogue packages you approve, the remote MCP server, the new website
pages, the unknown-domain counter, the policy watcher update, then the npm packages. Audit: `security/2026-12-24-privacy-as-code-audit.md`.

## The whole launch in order

Do the rows from top to bottom. **You must** means the launch needs it. **Your choice** means you can skip it,
or run it another day, without affecting any other row.

| # | Step | What runs | Do you need it? | Look at this first |
|---|---|---|---|---|
| 1 | 0, 1 | Checks and backup | You must | |
| 2 | 2 | Migration: `2026-12-24-add-tool-tier-facts` | You must | |
| 3 | 2b | Migration: `2026-12-24-link-api-keys-to-users` | You must | |
| 4 | 2c | Migration: `2026-12-25-add-watchlist-webhooks` | You must | |
| 5 | 3a | `2026-12-24-tier-facts` | You must (already approved) | Nothing |
| 6 | 3b | `2026-12-24-tier-facts-wave2` | Your choice | Skim "Worth a second look" in its README |
| 7 | 3c | `2026-12-25-tier-facts-wave3` | Your choice | **Descript**: who can opt out of training |
| 8 | 3d | `2026-12-24-consistency-cleanup` | Your choice | **A database check**: must say `unclear` for all ten tools |
| 9 | 3e | `2026-12-24-supabase-cohere-verdicts` | Your choice | **Cohere**: it turns red |
| 10 | 3f | `2026-12-25-wave3-verdict-corrections` | Your choice, best **before 31 December** | **Dust** and **Synthesia** |
| 11 | 3g | `2026-12-25-new-dev-ai-vendors` | Your choice | **AssemblyAI** and **Black Forest Labs** |
| 12 | 3h | `2026-12-25-new-enterprise-ai-vendors` | Your choice | **Retell section 11**, then Sentry and Vapi |
| 13 | 3i | `2026-12-25-new-wave6-vendors` | Your choice | **Exa** and **Tavily**, then Atlassian |
| 14 | 3j | `2026-12-25-new-wave7-vendors` | Your choice | **Dropbox**, then Docusign and Coda |
| 15 | 3k | Catalogue pull request | You must, if you ran any of 3d to 3j | |
| 16 | 4, 5 | Signing key and rate limits | You must | |
| 17 | 6, 7 | Deploy the backend, then the MCP server | You must | |
| 18 | 8 | Deploy the website | You must | |
| 19 | 8a | Migration: `2026-12-24-add-unknown-tool-demand` | You must, **only after step 8** | The live privacy page |
| 20 | 8b | Policy watcher (its own database) | You must | |
| 21 | 8c | `2026-12-26-watcher-sync-new-vendors` (the watcher's database) | Your choice, if you ran any of 3g to 3j | |
| 22 | 9, 10 | Publish to npm, then remove the notice | You must | |
| 23 | 11 | Extension | When you are ready | |

**Don't run these two older packages:** `2026-12-22-optout-availability-triage` (3d replaces it) and
`2026-12-23-wave1-facts-enrichment` (not part of this launch. After 3e it can't run any more).

**If 3e and 3f stopped with `malformed JSON`** (as on 25 December), don't try them again. Section 12 replaces both.

`scripts/tests/full-launch-rehearsal.test.mjs` runs this exact order, and every way back, on a local copy.

## 0. Before you start

1. Review and merge the pull request, then:

   ```bash
   git checkout main && git pull
   (cd backend && npm ci) && (cd frontend && npm ci)
   (cd packages/mcp && npm ci) && (cd workers/mcp-server && npm ci)
   node scripts/predeploy-check.mjs --warn      # must end with "No failures"
   ```

2. Check that earlier migrations are live. The backend deploy in step 6 also ships
   everything already merged on `main` (billing, watchlists). Read-only:

   ```bash
   cd backend
   npx wrangler d1 execute policypeek-db --remote \
     --command "SELECT name FROM sqlite_master WHERE type='table' ORDER BY name"
   ```

   The list must include `alert_deliveries`, `api_keys`, `challenge_log`, `magic_link_tokens`,
   `sessions`, `stripe_webhook_events`, `tool_policy_facts`, `users`, `watchlist_items` and
   `watchlists`. If one is missing, stop and finish row 1 of `DECISIONS_NEEDED.md` first.

3. Create the free npm organisation `policypeek`, which gives you the `@policypeek`
   scope. The unscoped name `policypeek` is only yours once step 9 publishes it.

## 1. Back up the database

```bash
cd backend
npx wrangler d1 export policypeek-db --remote --output ../backups/policypeek-db-pre-tier-facts-2026-12-24.sql
```

Check that the file is not empty. Do not commit it.

## 2. Add the tier facts table (prod)

```bash
cd backend
npx wrangler d1 execute policypeek-db --remote --file migrations/2026-12-24-add-tool-tier-facts.sql
```

It only adds a table. The backend that is live now ignores it.

**Way back** (first undo everything you ran in step 3, last one first):
`npx wrangler d1 execute policypeek-db --remote --file rollbacks/2026-12-24-add-tool-tier-facts.rollback.sql`

### 2b. Link API keys to customers (prod)

Needed once the Pro API keys change is on `main`, and **before step 6**. The new backend reads
these columns, so without them every request that sends an API key fails. The `users` table
from step 0 must exist first. Run it once: a second run stops with "duplicate column name" and changes
nothing.

```bash
cd backend
npx wrangler d1 execute policypeek-db --remote --file migrations/2026-12-24-link-api-keys-to-users.sql
npx wrangler d1 execute policypeek-db --remote \
  --command "SELECT name FROM pragma_table_info('api_keys')"      # includes user_id, key_prefix, last_used_at, revoked_at
```

**Way back:** roll the backend back first (step 6), then run
`npx wrangler d1 execute policypeek-db --remote --file rollbacks/2026-12-24-link-api-keys-to-users.rollback.sql`.
It switches off every key customers made. Keys added by hand keep working.

### 2c. Teams, Discord and webhook alerts (prod)

Run this **before step 6**. The new backend reads these columns, so without them the watchlist page and all watchlist
alerts fail. The backend that is live now ignores them, and saved Slack addresses don't change. Run it once: a second run
stops with "duplicate column name" and changes nothing.

```bash
cd backend
npx wrangler d1 execute policypeek-db --remote --file migrations/2026-12-25-add-watchlist-webhooks.sql
npx wrangler d1 execute policypeek-db --remote \
  --command "SELECT name FROM pragma_table_info('watchlists')"    # includes webhook_type, webhook_url, webhook_secret, webhook_tested_at
```

The database, and so its backups, then holds customers' webhook addresses and signing secrets. Never commit or share an export.

**Way back:** roll the backend back first (step 6), then run
`npx wrangler d1 execute policypeek-db --remote --file rollbacks/2026-12-25-add-watchlist-webhooks.rollback.sql`.
It deletes every saved Teams, Discord and generic webhook. Those customers must add them again. Email and Slack alerts keep working.

## 3. Add the catalogue packages (prod)

Run the ones you want in this order, a to j. Running a package is your approval of it. "HELD" inside a file is only a
comment and doesn't stop it.

**What visitors see:** 3a to 3c show nothing until step 6. 3e to 3j change ratings in the live API **straight away**, but
the website only follows at step 8. So run 3e to 3j on a day when you can also finish 3k and step 8.

**After each package**, the matching `verify.sql` must say `ok` on every row. For a remote file, Wrangler may print only a
summary. Then run this instead and compare it with the table:

```bash
npx wrangler d1 execute policypeek-db --remote \
  --command "SELECT (SELECT COUNT(*) FROM tool_tier_facts) AS plan_facts, (SELECT COUNT(*) FROM tools) AS tools, (SELECT group_concat(domain || ' ' || compliance_status, ', ') FROM tools WHERE domain IN ('supabase.com','cohere.com','rev.com','harvey.ai','invideo.io','synthesia.io','dust.tt')) AS verdicts"
```

| After | plan_facts | tools | Also check |
|---|---|---|---|
| 3a | 24 | 87 | |
| 3b | 62 | 87 | |
| 3c | 126 | 87 | |
| 3d | 126 | 87 | The check in 3d now says `free` for figma.com and meshy.ai |
| 3e | 126 | 87 | supabase.com `compliant`, cohere.com `not_compliant` |
| 3f | 130 | 87 | rev.com `not_compliant`, invideo.io `compliant_with_caveats`; harvey.ai, synthesia.io and dust.tt `compliant` |
| 3g | 168 | 106 | |
| 3h | 168 | 118 | |
| 3i | 183 | 135 | |
| 3j | 191 | 144 | |

The counts assume you ran every row above. Take off what you skipped: 3b is 38 plan facts, 3c 64, 3f 4, 3g 38 plus
19 tools, 3h 12 tools, 3i 15 plus 17 tools, and 3j 8 plus 9 tools. If you removed Descript in 3c, take off 2 more. `tools` is also higher if a new tool was published since 23 December.

**`malformed JSON`** means a package's safety check stopped it, because something in the database has changed. Nothing was
written. Don't edit the SQL: skip that package and ask an agent to update it.

**Way back for any package:** the same command with `rollback.sql` instead of `apply.sql`. To undo several, start with the
last one you ran. For 3g to 3j, a card that was edited or rechecked since is kept on purpose. 3g to 3j need the table
from step 2, so undo them before you undo step 2.

### 3a. First 24 plan facts (approved)

```bash
cd backend
npx wrangler d1 execute policypeek-db --remote --file ../data-updates/2026-12-24-tier-facts/apply.sql
npx wrangler d1 execute policypeek-db --remote --file ../data-updates/2026-12-24-tier-facts/verify.sql
```

### 3b. 38 more plan facts (your choice)

No published rating changes.

```bash
cd backend
npx wrangler d1 execute policypeek-db --remote --file ../data-updates/2026-12-24-tier-facts-wave2/apply.sql
npx wrangler d1 execute policypeek-db --remote --file ../data-updates/2026-12-24-tier-facts-wave2/verify.sql
```

### 3c. 64 more plan facts (your choice; check Descript first)

No published rating changes.

**Look first: Descript.** Two rows say paid and business users can opt out of training with the "Share Data with Descript"
setting. But <https://www.descript.com/pricing> lists "opt-out of training" under Enterprise. Open Descript's help article on
that setting (`help.descript.com`; agents can't reach it).

- **It says the setting stops AI training, on plans below Enterprise:** keep both rows.
- **It says anything else, or you can't tell:** remove both rows with the extra command below. This is the safe choice.

```bash
cd backend
npx wrangler d1 execute policypeek-db --remote --file ../data-updates/2026-12-25-tier-facts-wave3/apply.sql
npx wrangler d1 execute policypeek-db --remote --file ../data-updates/2026-12-25-tier-facts-wave3/verify.sql
```

Only to remove Descript, after `verify.sql` said `ok`:

```bash
npx wrangler d1 execute policypeek-db --remote \
  --command "DELETE FROM tool_tier_facts WHERE tool_id = (SELECT id FROM tools WHERE domain = 'descript.com') AND tier IN ('paid_personal', 'business_team')"
```

From then on `verify.sql` for 3c says `FAIL` for `tier_rows` (62) and `tier_tools` (31). That is expected. Do this before
step 6, so the rows are never shown. Running 3c again puts them back.

### 3d. Opt-out plan for Figma and Meshy (your choice; check the database first)

No rating changes.

**Look first.** This only reads:

```bash
cd backend
npx wrangler d1 execute policypeek-db --remote --command "SELECT t.domain, f.opt_out_available_on FROM tool_policy_facts f JOIN tools t ON t.id = f.tool_id WHERE t.domain IN ('openai.com','figma.com','jetbrains.com','meshy.ai','granola.ai','claude.com','kimi.com','mistral.ai','kling.ai','photoroom.com') ORDER BY t.domain"
```

- **All ten say `unclear`:** run the package. This is what the 23 December copy of the database shows.
- **All ten say `free`:** skip it. The older 22 December package is already live. Its README explains what to decide.
- **Anything else:** skip it and ask.

```bash
npx wrangler d1 execute policypeek-db --remote --file ../data-updates/2026-12-24-consistency-cleanup/apply.sql
npx wrangler d1 execute policypeek-db --remote --file ../data-updates/2026-12-24-consistency-cleanup/verify.sql
```

### 3e. Supabase turns green, Cohere turns red (your choice)

**Look first: Cohere.** Open <https://cohere.com/privacy>, sections 2.3 and 10.2. They say trial inputs are used to "improve
the performance and safety of our AI models". If you read that as training, run it. If you would rather rate Cohere's paid
platform, skip it: the answer would then be `compliant_with_caveats`, and the package needs changing.

```bash
cd backend
npx wrangler d1 execute policypeek-db --remote --file ../data-updates/2026-12-24-supabase-cohere-verdicts/apply.sql
npx wrangler d1 execute policypeek-db --remote --file ../data-updates/2026-12-24-supabase-cohere-verdicts/verify.sql
```

### 3f. Five rating corrections (your choice; best before 31 December)

Rev turns red. InVideo goes from red to "trains, but you can opt out". Harvey, Synthesia and Dust turn green.

**Why the date:** the package stops if any of the five cards was rechecked since the review. The live daily recheck picks up
cards older than 30 days, and Synthesia reaches that on 31 December.

**Look first:**

- **Dust** (least certain): <https://dust.tt/home/security> must still say "Your data is never used to train models." If you can
  open Dust's contract terms, check that they don't say otherwise.
- **Synthesia:** <https://www.synthesia.io/ai-governance> says "pre-train", not "train". Are you happy to call that "doesn't train"?

If either answer is no, skip the whole package and ask an agent to take that tool out. It can't be left out by hand.

```bash
cd backend
npx wrangler d1 execute policypeek-db --remote --file ../data-updates/2026-12-25-wave3-verdict-corrections/apply.sql
npx wrangler d1 execute policypeek-db --remote --file ../data-updates/2026-12-25-wave3-verdict-corrections/verify.sql
```

### 3g. 19 new developer AI vendors (your choice)

**Look first** (the README has the smaller points):

- **AssemblyAI** is red because its free accounts can't opt out. Paid accounts can.
- **Black Forest Labs** is rated on its Playground terms, which have an opt-out. Its API terms mention none.

If you disagree with one, skip the package and ask an agent to change it.

```bash
cd backend
npx wrangler d1 execute policypeek-db --remote --file ../data-updates/2026-12-25-new-dev-ai-vendors/apply.sql
npx wrangler d1 execute policypeek-db --remote --file ../data-updates/2026-12-25-new-dev-ai-vendors/verify.sql
```

This package has no `malformed JSON` stop. If a vendor is already in the catalogue it is left alone, and `verify.sql` says
`FAIL` for it.

### 3h. 12 new enterprise AI vendors (your choice; check Retell section 11 first)

**Look first.** Three of these cards are red, so check their quotes on the live pages:

- **Retell AI:** open <https://www.retellai.com/legal/terms-of-service> and read **section 11, "Call Recording and Third-Party
  Vendors"**. It starts "If you do not opt-out of recording, you give Retell AI permission to record calls" and includes
  training AI models. The card says red, because the section doesn't say how to opt out, or offer a separate opt-out from
  training. If you think opting out of recording counts as a training opt-out, the card should be
  `compliant_with_caveats`: skip the package and ask an agent to change it.
- **Sentry:** it trains only on data that doesn't identify anyone. Is red fair? The rules have no middle answer.
- **Vapi:** the training sentence must still be in its privacy policy. You settled this one as red on 25 December.

The quotes are in `data-updates/2026-12-25-new-enterprise-ai-vendors/sources.mjs`.

```bash
cd backend
npx wrangler d1 execute policypeek-db --remote --file ../data-updates/2026-12-25-new-enterprise-ai-vendors/apply.sql
npx wrangler d1 execute policypeek-db --remote --file ../data-updates/2026-12-25-new-enterprise-ai-vendors/verify.sql
```

### 3i. 17 more vendors: AI agents and workplace tools (your choice)

**Look first** (the README has the smaller points):

- **Exa** is red. Its public privacy policy covers its search API and says search queries train its models. Business contracts
  may differ, and the card says so.
- **Tavily** is red. Its terms allow training on what you send to its AI features, but don't say if a plain search counts.
- **Cognition (Devin)** is red because only paid plans can opt out, like Windsurf.
- **Atlassian** gets "Company-wide policy", because Jira, Loom and Bitbucket follow different rules.

If you disagree with one, skip the package and ask an agent to change it.

```bash
cd backend
npx wrangler d1 execute policypeek-db --remote --file ../data-updates/2026-12-25-new-wave6-vendors/apply.sql
npx wrangler d1 execute policypeek-db --remote --file ../data-updates/2026-12-25-new-wave6-vendors/verify.sql
```

### 3j. 9 more vendors: workplace and sales tools (your choice)

**Look first** (the README has the smaller points):

- **Dropbox** is red. Open <https://help.dropbox.com/security/privacy-policy-faq>: it says some models "may be trained on your
  documents and metadata", and describes no opt-out. Dropbox rules out generative AI training without consent, and the card says so.
- **Docusign** is rated on plans bought online since 8 July 2026, which train by default with an opt-out.
- **Coda** is now Superhuman Docs. Its policy names a training control. Check that a free Coda account has it.
- **Continue** has closed and joined Cursor. Do you still want a card for it?

If you disagree with one, skip the package and ask an agent to change it.

```bash
cd backend
npx wrangler d1 execute policypeek-db --remote --file ../data-updates/2026-12-25-new-wave7-vendors/apply.sql
npx wrangler d1 execute policypeek-db --remote --file ../data-updates/2026-12-25-new-wave7-vendors/verify.sql
```

### 3k. Catalogue pull request (only if you ran any of 3d to 3j)

Merge this **before step 8**. `refresh-site.mjs` won't warn you if you forget. The site would build, but Rev's page, for
example, would show the new red rating next to the old "we do not permit" quote.

1. Copy the live data into the repo. This reads the database and doesn't deploy:

   ```bash
   git checkout -b data/launch-catalogue
   node scripts/refresh-site.mjs
   git add frontend/data/tools.json frontend/data/tools.generated.json && git commit -m "data: refresh the catalogue after the launch packages"
   git push -u origin data/launch-catalogue
   ```

2. Ask an agent to finish that branch. Tell it which packages you ran, and to do these:

   | If you ran | The agent must |
   |---|---|
   | Any of 3d to 3j | Update `facts.source.mjs` in `data-updates/2026-11-30-structured-facts/`, run `build-policy-facts.mjs --write`, and update tests that pin the catalogue |
   | 3e | Apply `after-apply-frontend.patch` from that package |
   | 3f | Check the HeyGen guide in `frontend/src/guides.ts`, which compares Synthesia |
   | 3g, 3h, 3i or 3j | Add the new vendors to `packages/core/src/registry/catalog-fingerprints.json` |
   | 3h | Remove the two `/tools/vercel.com` lines from `frontend/public/_redirects`, or the new Vercel page can't be opened |
   | 3b | Refresh the coding assistants guide, `frontend/src/guides/ai-coding-assistants-privacy-comparison.md`. In its table, GitHub Copilot's paid personal plan and Replit AI's business plan both become "Trains by default, you can opt out". Update the text to match. Also update `frontend/tests/stack-samples.browser.test.mjs`, which expects Supabase's business plan to be unchecked |
   | Any of 3b to 3j | Mark waves 2 and 3 approved, add the new plan facts to `generate-registry-snapshot.mjs` (without Descript, if you removed it), and rebuild the bundled data |

3. Merge it when CI is green, then `git checkout main && git pull`.

If you ran only 3b or 3c, their table rows can wait, but do them together: the API has the new facts, and the CLI, MCP server, extension and
website get them with the next release.

## 4. Create the signing key (prod)

Run all of this in one terminal. The private key goes straight to Cloudflare. It is never
shown, saved to a file or added to your shell history.

```bash
KEYS="$(node scripts/pbom-signing-keys.mjs new)"
cd backend
for name in PBOM_SIGNING_PRIVATE_JWK PBOM_SIGNING_KID PBOM_SIGNING_PUBLIC_JWKS; do
  printf '%s' "$KEYS" | node ../scripts/pbom-signing-keys.mjs pick "$name" | npx wrangler secret put "$name"
done
printf '%s' "$KEYS" | node ../scripts/pbom-signing-keys.mjs pick PBOM_SIGNING_PUBLIC_JWKS; echo
unset KEYS
```

- Each `secret put` redeploys the backend code that is already live. That code ignores these
  names, so nothing changes for visitors.
- Save the last line it prints (the public key) in your password manager. It is not a secret.
  You need it when you change keys: put the new public key first and keep the old one after
  it, so documents signed earlier still verify.
- There is no copy of the private key. If it is lost, make a new pair the same way.

**Way back:** `npx wrangler secret delete PBOM_SIGNING_PRIVATE_JWK`. Signing then answers 503.

## 5. Rate limits (prod)

Your setup is **Workers Paid ($5 a month) with the zone on the Free plan**. Workers Paid doesn't add WAF rules: those
depend on the zone's plan. So there are two layers.

### First: one shared secret for the MCP server

The MCP server calls the backend directly (a Service Binding) and passes on each user's IP address, so every MCP user gets
their own count. The backend believes that address only together with this secret. Run it in one terminal:

```bash
SHARED="$(openssl rand -hex 32)"
(cd backend && printf '%s' "$SHARED" | npx wrangler secret put INTERNAL_MCP_SECRET)
(cd workers/mcp-server && printf '%s' "$SHARED" | npx wrangler secret put INTERNAL_MCP_SECRET --env production)
unset SHARED
```

- The second command says there is no Worker called `policypeek-mcp-server` yet and creates an empty one. That is expected.
  If it asks, answer yes. The address `mcp.getpolicypeek.com` is only added in step 7.
- The backend code that is live now ignores the name, so nothing changes for visitors.
- If the MCP server doesn't have the secret, step 7 stops with an error. If the two values differ, or the backend has none,
  everything still works but all MCP users share one count. Setting both again fixes that. No copy is needed.

**Way back:** `npx wrangler secret delete INTERNAL_MCP_SECRET` in `backend/`. MCP users then share one count.

### Main limit: inside the Workers (nothing to do here)

These are in the Wrangler config and go live with steps 6 and 7. There is nothing to create in the dashboard.

| Path | Limit per IP address | Goes live in |
|---|---|---|
| `/v2/lookup` | 120 a minute | step 6 |
| `/v2/audit` | 60 a minute | step 6 |
| `/v2/attestations/sign` | 20 a minute | step 6 |
| `/mcp` | 60 a minute | step 7 |

- Over the limit, callers get a `429` with `Retry-After: 60`. IPv6 addresses count per /64 network.
- Cloudflare counts separately in each of its locations, and only approximately. This stops floods; it is not an exact quota.
- If the limiter itself fails, requests are let through.
- **Before step 6**, check that no other Worker in the account uses a `namespace_id` from 2401 to 2405. Workers that
  share a number share a counter. This repo uses each once.

### Second layer: one WAF rule on the Free zone

It blocks floods before they reach a Worker. Free allows **one** rate limiting rule, with a fixed 10-second period and a
10-second block, so one rule has to cover the paths that matter most.

First look for an existing rate limiting rule. If there is one, edit it instead of adding a second.
Cloudflare dashboard > getpolicypeek.com > Security > Security rules > Create rule > Rate limiting rules.

| Setting | Value |
|---|---|
| Name | `API and MCP flood guard` |
| Expression | `(http.request.uri.path in {"/v2/audit" "/v2/attestations/sign" "/mcp" "/v1/check"}) or (starts_with(http.request.uri.path, "/v1/admin/"))` |
| Same characteristics | IP |
| Rate | **10 requests per 10 seconds** |
| Action | Block, for 10 seconds |

- All these paths share one count per IP address.
- This takes the place of the three rules in row 3 of `DECISIONS_NEEDED.md`, but is looser than row 3 for `/v1/admin/` and
  `/v1/check`. The admin token and the daily check limit still protect those.
- `/v2/lookup` is left out because its own limit is higher than this rule.
- **Why `/mcp` is in the rule:** the MCP server reaches the backend through a Service Binding, which never passes the WAF. So
  the rule has to count MCP users where they arrive, at `/mcp`, by their own IP address.

Limits are from Cloudflare's docs, read 24 December 2026.

**Way back:** switch the WAF rule off. For the limits inside the Workers, use the way back in step 6 or 7.

## 6. Deploy the backend (prod)

```bash
cd backend
npx wrangler deploy
```

Check:

```bash
curl -s https://api.getpolicypeek.com/health
curl -s "https://api.getpolicypeek.com/v2/lookup?domain=claude.com&context=api_sdk"   # tier_verified is true
curl -s https://api.getpolicypeek.com/.well-known/policypeek-jwks.json                # your key id, and no "d" field
curl -s -o /dev/null -w "%{http_code}\n" -X POST https://api.getpolicypeek.com/v2/attestations/sign   # 401
curl -s "https://api.getpolicypeek.com/v1/lookup?domain=claude.com"                   # v1 still works
```

Check the rate limit with 200 quick lookups. You should see mostly `200` and then some `429`. The exact number varies. If
there is no `429` at all, the limits are not active:

```bash
seq 200 | xargs -P 10 -I{} curl -s -o /dev/null -w "%{http_code}\n" "https://api.getpolicypeek.com/v2/lookup?domain=claude.com" | sort | uniq -c
```

With a Pro key, this checks the key and the signing setup. `invalid_payload` is the right
answer. `signing_not_configured` means step 4 is incomplete:

```bash
read -rs PP_KEY   # paste the key, press Enter; nothing is shown
printf 'X-Api-Key: %s' "$PP_KEY" | curl -s -X POST https://api.getpolicypeek.com/v2/attestations/sign -H @- -d '{}'
unset PP_KEY
```

Leave `WATCHER_DB` commented out in `backend/wrangler.toml`. Without it, `/v2/changes` shows
only published verdict changes. Switching it on needs its own review.

**Way back:** `npx wrangler rollback`

## 7. Deploy the MCP server (prod)

Only after step 6: the Pro check for `submit_tool_check` lives in the backend. An older
backend would ignore it. It also needs the shared secret from step 5.

```bash
cd workers/mcp-server
npx wrangler deploy --env production
```

Check:

```bash
curl -s https://mcp.getpolicypeek.com/health
curl -s -X POST https://mcp.getpolicypeek.com/mcp \
  -H "Content-Type: application/json" -H "Accept: application/json, text/event-stream" \
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/call","params":{"name":"lookup_tool","arguments":{"tool":"openai","context":"api_sdk"}}}'
curl -s -X POST https://mcp.getpolicypeek.com/mcp \
  -H "Content-Type: application/json" -H "Accept: application/json, text/event-stream" -H "X-Api-Key: made-up" \
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/call","params":{"name":"submit_tool_check","arguments":{"domain":"example.com","policy_url":"https://example.com/privacy"}}}'
```

The second returns a verdict. The third must say the key "is not an active Pro key".

**Way back:** `npx wrangler rollback --env production`, or on a first deploy
`npx wrangler delete --env production`.

## 8. Deploy the website, still marked "Not released yet" (prod)

If you ran any of 3d to 3j, step 3k must be merged first.

```bash
node scripts/refresh-site.mjs --deploy
```

If it says **"No differences"** it stops without deploying, even though the pages are new. Then
run the same build and deploy yourself:

```bash
cd frontend
npm run build
npx wrangler pages deploy dist --project-name=policypeek-frontend
```

Check `/developers/`, `/stack/` and `/privacy/` on the live site.

If `tools.json` changed, refresh the bundled data before you tag, then commit it through a
pull request:

```bash
node scripts/generate-registry-snapshot.mjs        # fails if a new tool has no registry entry yet
node extension/scripts/sync-manifest-matches.mjs
(cd action && npm ci && npm run build)
```

**Way back:** Cloudflare dashboard > Workers & Pages > policypeek-frontend > Deployments > roll back.
If step 8a is done, run its way back first, so nothing is counted without the notice.

### 8a. Start counting unknown domains (prod, only after step 8)

Needs PR 154 (the counter) and PR 157 (the privacy notice) on `main`, and both deployed by steps 6 and 8.

**Don't run this earlier.** The backend from step 6 starts counting as soon as this table exists, and the privacy
notice has to be live first. Until then, the API works as normal and nothing is counted.

1. Open <https://getpolicypeek.com/privacy/> and find "We don't record who asked". If it isn't there, stop.
2. Add the table:

   ```bash
   cd backend
   npx wrangler d1 execute policypeek-db --remote --file migrations/2026-12-24-add-unknown-tool-demand.sql
   ```

3. Check it. The columns must be exactly `domain`, `hit_count`, `first_seen_at` and `last_seen_at`:

   ```bash
   cd backend
   npx wrangler d1 execute policypeek-db --remote \
     --command "SELECT name FROM pragma_table_info('unknown_tool_demand')"
   ```

**Way back:** this deletes the counts and stops counting. It is safe with the backend still deployed:
`npx wrangler d1 execute policypeek-db --remote --file rollbacks/2026-12-24-add-unknown-tool-demand.rollback.sql`

### 8b. Policy watcher: URL health (prod)

Needs PR 155 on `main`. It doesn't depend on the other steps. This is the watcher's **own** database,
`policypeek-watcher`, not `policypeek-db`. Apply the migration before you deploy the code.

1. Check that the earlier watcher migrations are live. This must show `1` and `1`. If not, stop:

   ```bash
   cd workers && npm ci
   npx wrangler d1 execute policypeek-watcher --remote --env production -c policy-watcher/wrangler.jsonc \
     --command "SELECT (SELECT COUNT(*) FROM pragma_table_info('snapshots') WHERE name='raw_r2_key') AS m0005, (SELECT COUNT(*) FROM pragma_table_info('runs') WHERE name='alert_sent_at') AS m0006"
   ```

2. Add the two tables, then deploy the watcher:

   ```bash
   cd workers
   npx wrangler d1 execute policypeek-watcher --remote --env production -c policy-watcher/wrangler.jsonc \
     --file policy-watcher/migrations/0007_url_health.sql
   npx wrangler deploy --env production -c policy-watcher/wrangler.jsonc
   ```

3. After the next nightly run (02:00 UTC), the watcher's logs must not contain `url_health_failed`.

Without `--env production`, these commands use the dev watcher.

**Way back** (from `workers/`): roll the watcher back, then drop the two tables. This deletes the alert history:

```bash
cd workers
npx wrangler rollback --env production -c policy-watcher/wrangler.jsonc
npx wrangler d1 execute policypeek-watcher --remote --env production -c policy-watcher/wrangler.jsonc \
  --file policy-watcher/rollbacks/0007_url_health.rollback.sql
```

### 8c. Watch the new vendors (prod, only if you ran any of 3g to 3j)

Adds one policy page for each of the 57 new vendors to the nightly check. This is the watcher's database again, so the
commands run from `workers/`:

```bash
cd workers
npx wrangler d1 execute policypeek-watcher --remote --env production -c policy-watcher/wrangler.jsonc \
  --file ../data-updates/2026-12-26-watcher-sync-new-vendors/apply.sql
npx wrangler d1 execute policypeek-watcher --remote --env production -c policy-watcher/wrangler.jsonc \
  --file ../data-updates/2026-12-26-watcher-sync-new-vendors/verify.sql
```

Both `verify.sql` results must say `ok`. If Wrangler prints only a summary, run this instead. It must show `57`:

```bash
npx wrangler d1 execute policypeek-watcher --remote --env production -c policy-watcher/wrangler.jsonc \
  --command "SELECT COUNT(DISTINCT tool_slug) AS watched FROM watch_targets WHERE active = 1 AND tool_slug IN ('groq.com', 'together.ai', 'fireworks.ai', 'openrouter.ai', 'huggingface.co', 'replicate.com', 'deepgram.com', 'assemblyai.com', 'pinecone.io', 'langchain.com', 'cerebras.ai', 'modal.com', 'cartesia.ai', 'voyageai.com', 'bfl.ai', 'fal.ai', 'wandb.ai', 'langfuse.com', 'helicone.ai', 'linear.app', 'vercel.com', 'databricks.com', 'snowflake.com', 'posthog.com', 'sentry.io', 'datadoghq.com', 'vapi.ai', 'retellai.com', 'glean.com', 'qodo.ai', 'hebbia.com', 'atlassian.com', 'loom.com', 'coderabbit.ai', 'cognition.ai', 'augmentcode.com', 'e2b.dev', 'browserbase.com', 'firecrawl.dev', 'exa.ai', 'tavily.com', 'portkey.ai', 'braintrust.dev', 'arize.com', 'krea.ai', 'framer.com', 'clickup.com', 'airtable.com', 'continue.dev', 'docusign.com', 'dropbox.com', 'box.com', 'gong.io', 'clay.com', 'coda.io', 'webflow.com', 'typeform.com')"
```

**If you skipped any of 3g to 3j**, switch those vendors off now with the matching line in the package's README. Otherwise the
watcher checks vendors that have no card.

After the next nightly run, expect some pages in the failure email: none has been tried with the watcher yet.
The README says how to list them and switch them off.

**Way back** (from `workers/`): the same command with `rollback.sql` instead of `apply.sql`. Recorded history stays.

## 9. Publish to npm (prod, cannot be undone)

A published version number can never be reused.

`publish-packages.yml` uses npm **Trusted Publishing**: GitHub proves to npm which workflow is
running, so no npm token is stored. npm can only trust a package that already exists, so the
first release uses a temporary token once.

### 9a. One-time GitHub setup

In GitHub > Settings > Environments, create an environment called `npm`:

- Make yourself a required reviewer.
- Under "Deployment branches and tags", allow only `main` and tags matching `v*`.

### 9b. First release only (v0.1.0)

1. On npm, create a granular token that can publish new packages, and packages in the
   `policypeek` organisation. Give it the shortest expiry offered. CI can't answer a 2FA prompt, so
   the token must be allowed to skip it.
2. Add it to the `npm` environment as a secret called `NPM_TOKEN`.
3. Do a dry run: GitHub > Actions > `publish-packages` > Run workflow on `main`, with "dry run" on.
4. Run it again on `main` with "dry run" **off** and "first_publish" **on**. Approve the waiting job.
5. **Delete the `NPM_TOKEN` secret, and revoke the token on npm.**
6. Check from an empty folder:

   ```bash
   cd "$(mktemp -d)"
   npx -y policypeek@0.1.0 lookup openai.com
   npx -y @policypeek/mcp@0.1.0 --help
   ```

7. Tag the release: `git tag v0.1.0 && git push origin v0.1.0`. The tag starts the workflow again.
   Reject the waiting job. If you approve it by mistake, it skips versions already on npm.

### 9c. Turn on Trusted Publishing (once, just before the second release)

Don't do this early. npm's website says a new setup expires if nothing is published with it within
2 days (seen in search results on 2026-12-24, not confirmed on the page itself).

You need npm 11.15 or later, two-factor sign-in on your npm account, and `npm login`:

```bash
for package in @policypeek/core policypeek @policypeek/mcp; do
  npx -y npm@^11.15.0 trust github "$package" \
    --file publish-packages.yml --repo BuiltByInk/PolicyPeek --env npm --allow-publish
  sleep 2
done
npx -y npm@^11.15.0 trust list policypeek        # shows the workflow, repo and environment
```

You can do the same on npmjs.com, in each package's settings under "Trusted Publisher". After the
next release works, set each package's publishing access there to disallow tokens.

### 9d. Every later release

1. Set the same new version everywhere it is stated, add it to the three `CHANGELOG.md` files, rebuild
   `action/dist`, and merge it. `packages/mcp/test/server-json.test.ts` lists every place and fails if one
   differs. (Done for v0.2.0.)
2. From an up-to-date `main` with green checks, using the new version:

   ```bash
   git tag v0.2.0
   git push origin v0.2.0
   ```

3. Approve the waiting `npm` job, then check as in 9b.

**If it fails:**

- **It stops part way:** re-run the failed job. Packages already on npm are skipped.
- **`ENEEDAUTH`, 401, 403 or 404 when publishing:** npm didn't accept the workflow. The file name, repo and
  environment in `npm trust list` must match exactly, capitals included.
- **`E422` about provenance:** `repository.url` in that `package.json` must be this repo.

**Way back:** `npm deprecate <package>@<version> "<reason>"`, then publish a fixed version.

### 9e. List the MCP server in the official MCP Registry

Only after `@policypeek/mcp` at the version in `packages/mcp/server.json` is on npm. The registry reads
`mcpName` from the published package and refuses the listing if it is missing or different. A listed
version can't be changed, only followed by a new one.

The name starts with `io.github.BuiltByInk/`. If BuiltByInk is a GitHub organisation, the
registry's docs say the browser login can't publish for it: use a token from an owner of the organisation, or GitHub Actions.

1. Install `mcp-publisher` from the releases of `github.com/modelcontextprotocol/registry`.
2. Check the file, sign in and publish:

   ```bash
   cd packages/mcp
   mcp-publisher validate       # against the registry's real schema
   mcp-publisher login github
   mcp-publisher publish
   ```

3. Search for `policypeek` at `registry.modelcontextprotocol.io`.

## 10. Remove the "Not released yet" notice (prod)

Only after step 9 works, so the site never shows a command that doesn't run. (This puts the tag
before the flag. Doing it the other way round would show those commands too early.)

```bash
git checkout -b release/dev-tools-live
perl -pi -e 's/DEV_TOOLS_RELEASED = false/DEV_TOOLS_RELEASED = true/' frontend/src/devtools.ts
perl -pi -e 's/(status": )"unreleased"/$1"released"/' frontend/public/openapi.json frontend/public/.well-known/mcp.json frontend/public/.well-known/agent.json
(cd frontend && node --test tests/developers.test.mjs)      # 8 pass: every file agrees
git commit -am "feat(site): developer tools are released" && git push -u origin release/dev-tools-live
```

Merge that, pull `main`, and deploy the website as in step 8.

Then submit the directory listings in `docs/launch-kit/`.

## 11. Extension 0.2.0 (when you are ready)

Submit the `extension/` folder to the stores without `tests/`, `scripts/` and `SCOPE.md`. The
install prompt lists 83 sites. In the data disclosure, say that a site's domain is sent only
when someone opens the popup on a site outside the list, or presses "Check this site".
Ready answers for both stores: `docs/launch-kit/extension-privacy.md`. Deploy the website (step 8) first:
Chrome requires the "Limited Use" sentence that is now on `/privacy/`.

## 12. After the launch: developer tools and the 3e/3f corrections (prod, your choice)

`2026-12-27-dev-catalog-deepening` replaces 3e and 3f. It needs 3a to 3c and 3g to 3j, which are already live.
Never run 3e or 3f after it: they stop with `malformed JSON` and change nothing.

**What visitors see:** nine ratings change in the live API **straight away**. The website follows when you deploy it.

| Tool | Now | New |
|---|---|---|
| rev.com | `compliant` | `not_compliant` |
| harvey.ai | `not_compliant` | `compliant` |
| invideo.io | `not_compliant` | `compliant_with_caveats` |
| synthesia.io | `unrated` | `compliant` |
| dust.tt | `not_compliant` | `compliant` |
| supabase.com | `not_compliant` | `compliant` |
| cohere.com | `compliant` | `not_compliant` |
| databricks.com | `unrated` | `not_compliant` |
| replit.com | `unrated` | `not_compliant` |

**Best before 31 December:** the daily recheck can pick up Synthesia from then on, and the package stops if a card has changed.

**Look first** (the README has the smaller points):

- **Databricks** turns red. It is rated on Free Edition, whose terms let Databricks "train and improve AI models" with your
  content. Paid plans are different. Open <https://www.databricks.com/legal/databricks-free-edition>. Are you happy to rate the free plan?
- **Replit** turns red. Open <https://docs.replit.com/legal-and-security-info/model-improvement>: it uses your content to improve its
  models, and only Pro users can opt out. It doesn't mention free accounts by name. Do you read it as covering them?
- **Cohere** turns red. Its policy says trial inputs "improve" its models, not "train". Is that training to you?
- **Dust** turns green. Its security page and help pages both rule out training. Its contract terms could not be read.

If any answer is no, don't run it. Ask an agent to take that tool out.

```bash
cd backend
npx wrangler d1 execute policypeek-db --remote --file ../data-updates/2026-12-27-dev-catalog-deepening/apply.sql
npx wrangler d1 execute policypeek-db --remote --file ../data-updates/2026-12-27-dev-catalog-deepening/verify.sql
```

`verify.sql` must say `ok` on all five rows. If Wrangler prints only a summary, run step 3's count command: `plan_facts` goes up by
21 (from 187 to 208 if nothing else changed). Then do step 3k for this package (its README lists the steps) and deploy the
website as in step 8.

**Way back:** the same command with `rollback.sql`. If you also want to undo a package from step 3, run this rollback first.

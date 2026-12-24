# Deploy runbook: Privacy-as-Code (24 December 2026)

For Elliot to run by hand, in order. Agents never run these. Nothing here has been
run on production. **(prod)** marks a step that changes something live.

Use Bash (Git Bash on Windows) and Node 22.18 or newer. Each block starts from the
repo root. If a check fails, stop there and use that step's way back.

What ships: API v2, 24 approved tier facts, the remote MCP server, the new website
pages, the unknown-domain counter, the policy watcher update, then the npm packages. Audit: `security/2026-12-24-privacy-as-code-audit.md`.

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

**Way back** (after step 3's rollback, if step 3 was run):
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

## 3. Add the 24 tier facts (prod)

```bash
cd backend
npx wrangler d1 execute policypeek-db --remote --file ../data-updates/2026-12-24-tier-facts/apply.sql
npx wrangler d1 execute policypeek-db --remote --file ../data-updates/2026-12-24-tier-facts/verify.sql
```

For a remote file, Wrangler may print only a summary and not each result. If you don't see
the six `ok` rows, run this instead. It must show 24 rows and 18 tools:

```bash
npx wrangler d1 execute policypeek-db --remote \
  --command "SELECT COUNT(*) AS facts, COUNT(DISTINCT tool_id) AS tools FROM tool_tier_facts"
```

`malformed JSON` means a guard stopped the package: a tool is missing, or a row from
somewhere else is already there. Nothing was written. Applying twice is safe.

**Way back:**
`npx wrangler d1 execute policypeek-db --remote --file ../data-updates/2026-12-24-tier-facts/rollback.sql`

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

1. Set the same new version in `package.json` for `packages/core`, `packages/cli` and `packages/mcp`,
   and merge it.
2. From an up-to-date `main` with green checks, using the new version:

   ```bash
   git tag v0.1.1
   git push origin v0.1.1
   ```

3. Approve the waiting `npm` job, then check as in 9b.

**If it fails:**

- **It stops part way:** re-run the failed job. Packages already on npm are skipped.
- **`ENEEDAUTH`, 401, 403 or 404 when publishing:** npm didn't accept the workflow. The file name, repo and
  environment in `npm trust list` must match exactly, capitals included.
- **`E422` about provenance:** `repository.url` in that `package.json` must be this repo.

**Way back:** `npm deprecate <package>@0.1.0 "<reason>"`, then publish a fixed version.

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

# Deploy runbook: Privacy-as-Code (24 December 2026)

For Elliot to run by hand, in order. Agents never run these. Nothing here has been
run on production. **(prod)** marks a step that changes something live.

Use Bash (Git Bash on Windows) and Node 22.18 or newer. Each block starts from the
repo root. If a check fails, stop there and use that step's way back.

What ships: API v2, 24 approved tier facts, the remote MCP server, the new website
pages, then the npm packages. Audit: `security/2026-12-24-privacy-as-code-audit.md`.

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

## 9. Publish to npm (prod, cannot be undone)

A published version number can never be reused. Releases sign in with npm **Trusted Publishing**: GitHub proves
to npm which workflow is running, so no npm token is stored. npm only lets you set this up for a package that
already exists, so the first release uses a token once.

### 9a. First release, 0.1.0 (once)

1. In GitHub > Settings > Environments, create an environment called `npm` and make yourself a required reviewer.
2. On npmjs.com, turn on two-factor authentication. Create a granular access token with the shortest expiry on offer,
   read and write access to all packages (these ones don't exist yet) and to the `policypeek` organisation, and
   "bypass 2FA" on. Save it as the `NPM_TOKEN` secret **in the `npm` environment**, not as a repository secret.
   npm stops accepting these tokens for publishing on 28 February 2027, so do this step before then.
3. Dry run: GitHub > Actions > `publish-packages` > Run workflow on `main`, with "dry run" on.
4. With green checks on `main`, run it again with "dry run" **off** and "use_token" **on**. Approve the waiting `npm` job.

Don't push a `v0.1.0` tag. A tag starts its own publish, which would fail because 0.1.0 is already there.

Then check from an empty folder:

```bash
cd "$(mktemp -d)"
npx -y policypeek@0.1.0 lookup openai.com
npx -y @policypeek/mcp@0.1.0 --help
```

5. Delete the `NPM_TOKEN` secret in GitHub **and** revoke the token on npmjs.com.

### 9b. Set up Trusted Publishing (once, just before the second release)

npm's docs say a new setup expires if it hasn't published anything within 2 days, so do this when 9c is ready to go.

On npmjs.com, for **each** of `@policypeek/core`, `policypeek` and `@policypeek/mcp`: open the package >
Settings > Trusted Publisher > GitHub Actions, and enter exactly this (capitals matter):

| Field | Value |
|---|---|
| Organization or user | `BuiltByInk` |
| Repository | `PolicyPeek` |
| Workflow filename | `publish-packages.yml` (the name only, no folder) |
| Environment name | `npm` |
| Allowed actions | `npm publish` |

Or from a terminal, with npm 11.15 or newer, signed in with `npm login`. It asks for your two-factor code:

```bash
for pkg in @policypeek/core policypeek @policypeek/mcp; do
  npx -y npm@11 trust github "$pkg" --repo BuiltByInk/PolicyPeek --file publish-packages.yml --env npm --allow-publish
done
```

npm doesn't check these values when you save them. A typo only shows up when a release fails to sign in.

After 9c has worked once, open each package's Settings > Publishing access and choose to require two-factor
authentication and disallow tokens. Trusted Publishing keeps working.

### 9c. Every later release

Raise the version in `packages/core`, `packages/cli` and `packages/mcp` to the same number, through a pull request.
Then, from an up-to-date `main` with green checks:

```bash
git tag v0.1.1
git push origin v0.1.1
```

Approve the waiting `npm` job. Each package page on npmjs.com should then show a provenance section that links to the run.

`ENEEDAUTH`, or a 404 on publish, usually means the setup in 9b is missing, has expired, or doesn't match the table.
Fix it, then re-run the job, as long as nothing was published yet.

If a release stops part way, the packages already published stay published. Don't re-run the job: it starts again
with the first one and stops there. Publish the remaining tarballs from the workflow run by hand, after `npm login`:
`npm publish ./<file>.tgz --access public`.

**Way back:** `npm deprecate <package>@<version> "<reason>"`, then publish a fixed version.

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

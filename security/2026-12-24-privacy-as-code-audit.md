# Security and honesty audit: Privacy-as-Code (24 December 2026)

Scope: everything on `claude/eloquent-turing-a9a7u9` compared with `main` (`943a307`): API v2,
tier facts, `packages/*`, the MCP Worker, the GitHub Action, the new website pages and
extension 0.2.0. Code audited at `9c2def1`.

**Result: no open blocker.** Four problems were found and fixed. Six smaller risks remain and
are listed below. All tests ran locally; nothing was deployed.

**Limit of this audit:** the agent that wrote the code also audited it. It is not an
independent review. `SECURITY.md` and the PR gate still ask for a person's sign-off.

## Summary

| Check | Result |
|---|---|
| `rules.ts` and `autoPublish.ts` unchanged | Pass |
| CLI, Action and local MCP never expose secret values | Pass |
| Extension: no `<all_urls>`, no request on navigation | Pass |
| Signing: Pro key only, matches the live catalog, fails on any one-byte change | Pass, after fix 1 |
| `/v2/changes` shows approved changes only | Pass |
| All 24 tier facts have a verbatim quote, `https://` link and date | Pass, against stored evidence |
| `scripts/security-pr-check.mjs --base origin/main` | Pass, after fix 2 |
| `scripts/predeploy-check.mjs --warn` | No failures, one warning |

## Found and fixed

1. **A signature had 16 valid spellings (low).** The last character of an Ed25519 signature in
   base64url has four spare bits. Changing it could leave the signature valid. The signed
   content could not be changed this way. The verifier now accepts one spelling only
   (`packages/core/src/crypto.ts`).
2. **SQL built with template strings (gate blocker).** Three v2 queries added constants or `?`
   lists to the SQL text. No caller input reached it, but `SECURITY.md` requires static SQL.
   Every v2 statement is now static, and lists go in as one JSON parameter.
3. **A made-up key would have been enough for `submit_tool_check` (medium).** Checking only that
   a key was present would have let any text through to the shared free limit. The Worker now
   sends `X-Require-Pro: 1`, and the API refuses anything but an active Pro key before it
   touches that limit (`backend/src/check.ts`).
4. **The planned rate limit could be bypassed (medium).** A rule on `/v2/audit` alone probably
   misses calls that arrive through the MCP Worker, because Cloudflare does not apply custom or
   managed WAF rules to same-zone Worker calls. The runbook's rule also covers `/mcp`.

## Evidence

### Verdict rules

`git rev-parse` gives the same file hash on this branch and on `main`: `rules.ts` `4a1070a`,
`autoPublish.ts` `df8d540`. `frontend/data/tools.json` is also unchanged. v2 issues only
`SELECT` statements. No LLM call was added.

### Secret values

A test repo held a marker value in `.env`, `.env.local`, `.env.production`, `.dev.vars`,
`apps/web/.env`, a `.pem` file, both env templates, `wrangler.toml`, `package.json`, source code
and an MCP config (arguments, headers and URL). The built CLI (`scan`, SARIF and `report`), the
local MCP server and the Action bundle ran against it under `strace`.

- None of the six secret files was opened by any of them. The templates and `wrangler.toml`
  were, as intended, for key names.
- The marker was in no output, no written file and no request.
- The only request was `POST /v2/audit` with four vendor domains and the plan. `report --offline`
  made none.

By design, signing (`sign-pbom`, `issue_pbom_attestation`) sends the AI-PBOM, including file
paths and package names. It is off by default and documented.

### Extension

- Permissions: `activeTab`, `alarms`, `storage`. The only host permission is the PolicyPeek API.
- The content script runs on 83 named domains. There is no `<all_urls>` or `*://*/*`, and tests
  fail if either appears or if the list stops matching the catalog.
- In Chromium, opening a catalog page made one request: the page itself. A site outside the list
  got no pill.
- Once a day it downloads one fixed public file, without cookies or a referrer. Users can turn
  this off. A site's domain is sent only when someone opens the popup on a site outside the
  list, or presses "Check this site". The privacy page says so.

### Signing

- No key gives 401. A free, unknown or revoked key gives 403. Over 128 KB gives 413.
- Every vendor fact, total and result is recalculated from the live catalog. Changed verdicts,
  sources, totals or results give 409.
- A new test changes every byte of a signed document in turn. None still verifies. It passed
  eight runs in a row, each with new keys.
- If the key setup is missing or doesn't match, signing answers 503. The key is never logged.

### `/v2/changes`

The policy watcher is read only through `v_public_change_history`, which requires approval, the
publishable flag and, for a changed verdict, Elliot's sign-off. Tests on the watcher's real
migrations add unapproved, unpublishable and unsigned rows, and none appears. `WATCHER_DB` is
off in this release, so only published verdict changes are served.

### Tier facts

Checked with a separate script that reads what `apply.sql` writes, not the generator's input:

- 24 rows, 18 tools, 60 quoted claims. Every claim has a quote, an `https://` link and a valid
  date, and there is no evidence without a claim.
- The quotes split into 69 parts. 67 match the stored evidence character for character. Two
  (Claude's DPA quote, used twice) match after evening out quote marks and spaces.
- For quotes taken from the catalog files, the search covered only that vendor's own entry.
- On Cloudflare's local D1 engine: applying without the migration fails and writes nothing.
  Then migration, apply twice, verify (six `ok`), data rollback and schema rollback all worked.
  87 tools before and after.

**Not checked: today's vendor pages.** They could not be opened from the build session. The oldest
quotes were last read on 15 October (DeepL) and 24 October (Kimi, Tabnine, Zapier). Every
answer shows its date. Elliot approved the rows on that basis.

Three rows need the most care when they are next re-read:

- **Perplexity and Kimi, business:** the quotes are about the vendors' Enterprise and Kimi
  Business plans.
- **Zapier, business:** "trains by default" is read from "Enterprise customers are automatically
  opted out... All other customers may opt out", not from a direct statement.

### Wording

The pages, CLI, Action, MCP server and extension use the site's badge labels and say "not legal
advice". Plans without their own facts show "not checked separately". `/developers/` and
`llms.txt` say "Not released yet", and a test keeps the manifests in step with that.

## Remaining risks

| # | Risk | Level | Suggested action |
|---|---|---|---|
| 1 | With custom rules, a Pro customer writes the project name and the violation messages, and PolicyPeek signs them. Vendor facts are still checked | Low | Say in the docs that the signature covers vendor facts, not the customer's own text |
| 2 | The docs show the Action as `@main`, so a bad commit there would reach users at once | Low | Use a version tag in the example after `v0.1.0` |
| 3 | `/v2/audit` has no limit in code, so it depends on the dashboard rule | Low | **Fixed 24 December:** the Workers now limit `/v2/*` and `/mcp` themselves. Runbook step 5 |
| 4 | npm names are not claimed yet | Medium until claimed | Runbook steps 0 and 9 |
| 5 | `workers/` has 11 advisories in development tools (1 critical, 7 high, 3 moderate) and none in production dependencies. Already on `main`; the pre-deploy check doesn't cover that folder | Low | Update the tools in a separate change |
| 6 | Two `workers/policy-watcher` tests fail (`noise.test.ts`, `watcher.test.ts`). They already failed before this work | Low | Fix separately. One checks that model calls stay in one file, so don't leave it red |

## Test results

| Suite | Result |
|---|---|
| `packages/core`, `cli`, `mcp`: typecheck, build, `npm pack --dry-run` | Pass: 15, 28 and 17 tests |
| `workers/mcp-server` | 9 pass, plus a run in the local Workers runtime |
| `action` | 16 pass; the committed bundle matches its source |
| `backend` | 397 pass, type-check clean |
| `frontend` | Build, and 264 tests pass |
| `extension` | 15 pass |
| Tier facts package | 3 pass |
| `workers` (existing) | 102 pass, 2 fail (risk 6) |

The pre-deploy warning is 21 catalogue consistency findings that were there before this work.

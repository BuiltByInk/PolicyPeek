# Catalogue and release SOP

| Part | Use it to |
|---|---|
| [A](#a-add-or-change-vendors-and-plan-facts) | Add a vendor, correct a rating, or add plan facts |
| [B](#b-sync-the-repo-after-live-data-changes) | Bring the site, scanner, Action and extensions in line with live D1 |
| [C](#c-publish-a-new-version) | Publish to npm, GitHub Marketplace, Chrome Web Store, Open VSX and VS Code Marketplace |

**The order is always A, then B, then C.** Live D1 changes first, the repo copies it, and releases ship the copy.

---

## A. Add or change vendors and plan facts

### A1. Research (Catalog Researcher)

For every fact, record all four: the **exact words**, the **URL**, the **date read**, and the **plan** it covers.

- Use the vendor's own pages. A search result, a news article or a model's summary is never a source.
- Read the page before quoting it. If it can't be opened (403, needs JavaScript, needs a login), list the vendor as "not read" and move on.
- If the policy doesn't say, record `unclear`. Don't infer it from silence, or from another plan.
- Check that the domain isn't already in the catalogue, an alias (`backend/src/domainAliases.ts`) or a shared domain
  (`backend/src/sharedDomains.ts`).

| Plan (`tier`) | Means |
|---|---|
| `consumer_free` | Free personal account |
| `paid_personal` | Paid account for one person |
| `business_team` | Team, business or enterprise plan |
| `api_sdk` | API or SDK use |

### A2. Draft the package (Triage Agent or Catalog Researcher) **[LOCAL]**

Work on a branch from `origin/main`. Name the folder `data-updates/YYYY-MM-DD-short-name/`.

| File | Must contain |
|---|---|
| `apply.sql` | A guard first, then the change. Each `UPDATE` repeats the expected old values in its `WHERE` |
| `verify.sql` | Read-only checks that return `ok` or `FAIL` |
| `rollback.sql` | Puts back exactly what was there. Leaves alone any row someone edited since |
| `README.md` | **HELD** status, what changes and why, what Elliot should look at first, and the run order |
| `sources.mjs`, `generate.mjs`, `evidence/` | Recommended for more than one tool. The quotes, the generator, and the page text the quotes come from |

CI fails if one of the first four is missing.

**Copy the closest example:**

| Change | Start from |
|---|---|
| New vendors, with plan facts | `data-updates/2026-12-25-new-wave7-vendors/` and `scripts/tests/new-wave7-vendors-2026-12-25.test.mjs` |
| Correct a published rating | `data-updates/2026-12-25-wave3-verdict-corrections/` and `scripts/tests/wave3-verdict-corrections-2026-12-25.test.mjs` |
| Plan facts only | `data-updates/2026-12-25-tier-facts-wave3/` and `scripts/tests/tier-facts-wave3-2026-12-25.test.mjs` |
| Pages to watch (`policypeek-watcher`) | `data-updates/2026-12-26-watcher-sync-new-vendors/` and `scripts/tests/watcher-sync-new-vendors-2026-12-26.test.mjs` |

**Rules for the SQL**

- The verdict comes from `computeVerdict()`, imported by `generate.mjs`. Nobody types one in.
- Guard with `SELECT CASE WHEN (...) THEN 'ok' ELSE json('GUARD FAILED: ...') END`. If live data has moved on, the whole file stops with
  `malformed JSON` and nothing is written.
- A rating change must fit in all three tables: `tools`, `tool_policy_facts` and `tool_tier_facts`. A card with no clear verdict keeps
  `trains_by_default = 'unclear'` and `evidence = '{}'` in `tool_policy_facts`.
- Set `manual_override = 1` on a hand-written card, so the daily recheck can't overwrite its text.
- Don't insert into `compliance_changelog`. Triggers on `tools` do it.
- **One database per folder.** `policypeek-db` and `policypeek-watcher` never share a file.

**Test it.** Add a test in `scripts/tests/` that builds a throwaway SQLite database from `backend/schema.sql` and proves: apply works,
verify says `ok`, a second apply is refused or changes nothing, and rollback restores the start. Then run:

```bash
node data-updates/YYYY-MM-DD-short-name/generate.mjs --check
node --test scripts/tests/your-new-test.test.mjs
node scripts/security-pr-check.mjs --base origin/main
```

Open a **draft PR** and stop. The PR body lists each tool, its quote and URL, before and after, and anything doubtful.

### A3. Review and apply (Elliot) **[PROD]**

1. Read "look at this first" in the README. Open at least every page behind a red card or a changed rating, and find the quote.
2. Merge the PR when CI is green, and pull `main`.
3. Back up, apply, verify:

   ```bash
   cd backend
   npx wrangler d1 export policypeek-db --remote --output "../backups/policypeek-db-$(date -u +%Y%m%d-%H%M%S).sql"
   npx wrangler d1 execute policypeek-db --remote --file ../data-updates/YYYY-MM-DD-short-name/apply.sql
   npx wrangler d1 execute policypeek-db --remote --file ../data-updates/YYYY-MM-DD-short-name/verify.sql
   ```

4. Every check must say `ok`. Wrangler may print only a summary for a remote file. If so, run the count query from the package's README.
5. Any `FAIL`: run `rollback.sql` the same way and hand it back to the agent.

**Ratings change in the live API at once, and paid watchlists get an alert at the next 04:00 UTC run.** Do part B the same day.

### A4. Watch the new pages

New vendors aren't watched until `policypeek-watcher` has their pages. Prepare a second package for that database, and apply it after the first
one **[PROD]**:

```bash
cd workers
npx wrangler d1 execute policypeek-watcher --remote --env production -c policy-watcher/wrangler.jsonc \
  --file ../data-updates/YYYY-MM-DD-watch-short-name/apply.sql
```

After a rating change, `watch_targets.card_status` must change too. Otherwise the watcher compares against the old rating.
`workers/policy-watcher/scripts/seed-watch-targets.ts` can refresh it, but it also adds every cited page of every card, so a small
package is usually better.

---

## B. Sync the repo after live data changes

Elliot runs step 1. An agent can do steps 2 to 6 on the same branch.

**Step 1. Pull live data [PROD], read-only.** Follow `WEEKLY_OPERATIONS_SOP.md` step 6, and commit `frontend/data/tools.json` and
`frontend/data/tools.generated.json`.

**Step 2. Structured facts [LOCAL].** Update `data-updates/2026-11-30-structured-facts/facts.source.mjs`, then:

```bash
node scripts/build-policy-facts.mjs
node scripts/build-policy-facts.mjs --write
```

The first command only checks. It fails if a quote isn't word for word in the stored evidence. Fix the quote, never the check.

**Step 3. New vendors only [LOCAL].**

| Add the vendor to | Why |
|---|---|
| `packages/core/src/registry/catalog-fingerprints.json` | The scanner finds it by package name, key name, host or MCP server. Leave out open-source packages that run without the vendor's service |
| `frontend/src/categories.ts` | It appears on a category page |
| `scripts/generate-registry-snapshot.mjs` | Only if the package has plan facts. It imports each package by name |
| `packages/core/src/aliases.ts`, `backend/src/domainAliases.ts`, `extension/aliases.js` | Only if the product uses a second domain. All three must match |

**Step 4. Regenerate the bundled copies [LOCAL], in this order.**

```bash
node scripts/generate-registry-snapshot.mjs
node extension/scripts/sync-manifest-matches.mjs
(cd action && npm ci && npm run build)
```

| Command | Writes |
|---|---|
| 1 | `packages/cli/src/data/catalog-snapshot.json`, `extension/catalog-domains.json` |
| 2 | The page matches in `extension/manifest.json` |
| 3 | `action/dist/index.js` |

If the number of page matches changed, update it in `docs/launch-kit/extension-privacy.md`. A test compares them.

**Step 5. Public dataset files [LOCAL].** Commit `tools.json` first, because the first two read git history. They need a full clone, not a
shallow one:

```bash
node scripts/first-published.mjs
node scripts/build-dataset-changelog.mjs
node scripts/snapshot-dataset.mjs
```

`snapshot-dataset.mjs` stops if a published snapshot would change. Don't delete or overwrite the old file. Ask Elliot.

**Step 6. Check everything [LOCAL].**

```bash
node scripts/generate-registry-snapshot.mjs --check
node extension/scripts/sync-manifest-matches.mjs --check
(cd action && npm run check && npm test)
node --test extension/tests/*.test.mjs
(cd packages/core && npm install --no-package-lock && npm run typecheck && npm test)
for d in cli mcp vscode-extension; do (cd "packages/$d" && npm ci && npm run typecheck && npm test) || break; done
(cd frontend && npm run build && npm test)
node scripts/predeploy-check.mjs --warn
```

- Also search `frontend/src/guides/` and `frontend/src/comparisons.ts` for each tool whose rating changed. Guides quote ratings in prose.
- Browser tests skip themselves without Playwright. CI runs them.

Open the PR. After the merge, Elliot deploys the site (`WEEKLY_OPERATIONS_SOP.md` step 6).

---

## C. Publish a new version

Every publish is public, and most can't be undone. **An agent prepares the PR. Elliot publishes.**

Before any release: part B is done and merged, CI on `main` is green, and `changelog.md` says what is new.

| Product | Version lives in | Release when |
|---|---|---|
| npm (all three together) | `packages/core`, `packages/cli`, `packages/mcp` | CLI or MCP code changed, or offline data is getting old |
| GitHub Action | Tags in `BuiltByInk/policypeek-action` | `action/dist/index.js` changed |
| Browser extension | `extension/manifest.json` | Code or page matches changed |
| Editor extension | `packages/vscode-extension/package.json` | Code or bundled catalogue changed |

**Tags starting with `v` in this repo publish to npm.** Never use one for the Action or an extension.

### C1. npm, by Trusted Publishing

**Prepare the PR [LOCAL].** Use the same new version everywhere:

| File | Field |
|---|---|
| `packages/core/package.json`, `packages/cli/package.json`, `packages/mcp/package.json` | `version` |
| `packages/cli/package-lock.json`, `packages/mcp/package-lock.json` | Updated by the command below |
| `packages/cli/src/io.ts` | `VERSION` |
| `packages/mcp/src/server.ts` | `SERVER_INFO.version` |
| `workers/mcp-server/src/mcp-card.json`, `frontend/public/.well-known/mcp.json`, `frontend/public/.well-known/agent.json` | `version` |
| `docs/launch-kit/server.json` (two places), `docs/launch-kit/cursor-plugin/plugin.json` | `version` |

```bash
NEW=0.1.1
for d in core cli mcp; do (cd "packages/$d" && npm version "$NEW" --no-git-tag-version); done
```

Change the other files by hand, then check:

```bash
(cd packages/core && npm install --no-package-lock && npm run typecheck && npm test && npm run build && npm pack --dry-run)
for d in cli mcp; do (cd "packages/$d" && npm ci && npm run typecheck && npm test && npm run build && npm pack --dry-run) || break; done
node --test scripts/tests/launch-kit.test.mjs scripts/tests/publish-workflow.test.mjs
(cd frontend && npm run build && node --test tests/developers.test.mjs)
```

`VERSION` in `packages/cli/src/io.ts` ends up in the Action bundle, so rebuild it: `(cd action && npm ci && npm run build)`.

**Check Trusted Publishing before the first release that uses it [PROD].** Version `0.1.0` was published with the workflow's first-release
option. The next one needs a trusted publisher on each package:

```bash
for p in @policypeek/core policypeek @policypeek/mcp; do npx -y npm@^11.15.0 trust list "$p"; done
```

Each must show `publish-packages.yml`, this repo and the environment `npm`. If one doesn't, do step 9c of
`DEPLOY_RUNBOOK_2026-12-24_PRIVACY_AS_CODE.md`. **Never add an npm token to fix a failed release.**

**Publish [PROD].** After the PR is merged:

```bash
git checkout main && git pull
git tag v0.1.1 && git push origin v0.1.1
```

1. `publish-packages.yml` checks that the tag matches all three versions, then tests and packs them.
2. GitHub > Actions > the run > approve the `npm` environment.
3. Check from an empty folder:

   ```bash
   cd "$(mktemp -d)"
   npx -y policypeek@0.1.1 lookup openai.com
   npx -y @policypeek/mcp@0.1.1 --help
   ```

4. If `packages/mcp` changed, deploy the remote MCP server too: `(cd workers/mcp-server && npx wrangler deploy --env production)`.
5. Update the MCP registry entry: `docs/launch-kit/README.md`.

| Problem | Fix |
|---|---|
| Stopped part way | Re-run the failed job. Versions already on npm are skipped |
| `ENEEDAUTH`, 401, 403 or 404 | The trusted publisher doesn't match. Compare the file name, repo and environment, capitals included |
| Bad version is out | `npm deprecate <package>@<version> "<reason>"`, then publish a fix. A version number can't be reused |

### C2. GitHub Marketplace Action

The published Action is its own repo, `BuiltByInk/policypeek-action`. This repo's `action/` is the source.

1. **[LOCAL]** From an up-to-date `main`:

   ```bash
   (cd action && npm ci && npm run check && npm test)
   node --test docs/action-repo-template/test/*.test.mjs
   ```

2. Read `docs/action-repo-template/README.md`. It becomes the public listing, so remove anything out of date.
3. **[PROD]** Follow "Later releases" in `docs/action-repo-template/PUBLISHING.md`: copy the files with `sync-from-monorepo.mjs`, commit, tag
   the new version, move `v1`, then draft a release with the Marketplace box ticked.
4. Open a test PR in another repo with `BuiltByInk/policypeek-action@v1`, and check the result.

**Way back:** move `v1` to the last good version ("Undo" in the same file). Moving `v1` is the one allowed force push, it is in the Action's
repo, and only Elliot does it.

### C3. Chrome Web Store (and Firefox Add-ons)

1. **[LOCAL]** Raise `version` in `extension/manifest.json`. Then update the version in `extension/README.md`, `docs/launch-kit/extension-privacy.md` and
   `scripts/tests/launch-kit.test.mjs`.
2. **[LOCAL]** Check, then try it by hand with "Load unpacked":

   ```bash
   node extension/scripts/sync-manifest-matches.mjs --check
   node --test extension/tests/*.test.mjs
   node --test scripts/tests/launch-kit.test.mjs
   ```

3. **[LOCAL]** Build the upload outside the repo:

   ```bash
   OUT="$(mktemp -d)/policypeek-extension.zip"
   (cd extension && zip -qr "$OUT" . -x 'tests/*' 'scripts/*' README.md SCOPE.md) && echo "$OUT"
   ```

4. **[PROD]** Upload it in each store's developer dashboard. Copy the privacy answers from `docs/launch-kit/extension-privacy.md`, and check
   them against the code first if anything sent or stored has changed.
5. New page matches can make Chrome ask existing users to approve the extension again. Batch them into fewer releases.

**Way back:** stores don't take an older version number. Upload the last good code with a higher version.

### C4. VS Code Marketplace and Open VSX

Full steps: `packages/vscode-extension/PUBLISHING.md`. Cursor and Windsurf install from Open VSX.

1. **[LOCAL]** Raise `version` in `packages/vscode-extension/package.json` and describe it in `packages/vscode-extension/CHANGELOG.md`.
2. **[LOCAL]** Build and check. This never publishes:

   ```bash
   (cd packages/vscode-extension && npm ci && npm run typecheck && npm test && npm run package:dry-run)
   ```

3. **[LOCAL]** Install `packages/vscode-extension/dist/policypeek-vscode-<version>.vsix` in VS Code and Cursor with "Install from VSIX" and
   open a project that uses an AI SDK.
4. **[PROD]** Publish **that same file** to both. Each tool asks for its own login or token. Never put a token in a command or a file:

   ```bash
   cd packages/vscode-extension
   npx vsce publish --packagePath dist/policypeek-vscode-<version>.vsix
   npx ovsx publish dist/policypeek-vscode-<version>.vsix
   ```

5. The first release also needs the `policypeek` publisher on each marketplace. Only Elliot can create those.

**Way back:** publish a fixed higher version.

### After any release

- [ ] Install it from the public listing, not from the repo.
- [ ] `changelog.md` says which version is live, and where.
- [ ] The version table in `SYSTEM_MAP.md` is up to date.

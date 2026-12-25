# Wave 6 vendor cards, 25 December 2026

**HELD, and only 2 of the 20 vendors are here.** Nothing has been run on any D1, and the live site is
unchanged. The other 18 have no card because their sites could not be reached from the session that
built this. No verdict was guessed for them.

| Vendor | Verdict | Why |
|---|---|---|
| Atlassian (atlassian.com) | `shared_domain_unverified` | Jira, Confluence and Rovo contribute data to improve AI. Loom and Bitbucket don't. |
| Loom (loom.com) | `unrated` | No page read says outright whether its videos or transcripts train AI. |

`computeVerdict()` in `backend/src/rules.ts` gives both verdicts from the facts in `sources.mjs`. The
rules are not changed.

**Not read:** coderabbit.ai, cognition.ai, augmentcode.com, continue.dev, e2b.dev, browserbase.com,
firecrawl.dev, exa.ai, tavily.com, portkey.ai, braintrust.dev, arize.com, krea.ai, leonardo.ai, udio.com,
framer.com, clickup.com and airtable.com. Their hosts are now on the PolicyPeek environment's allowlist,
but the session that asked for them could not use them. A new session should be able to.

## Decide before approving

1. **Check the quotes.** An automated reader copied them from the live pages. A second, separate read
   confirmed all the Atlassian ones. The quote from Loom's AI page was read once.
2. **Atlassian as a shared domain.** `atlassian.com` is not in `backend/src/sharedDomains.ts`; this
   package sets the flag on the card itself. `manual_override = 1` protects the card, but add the domain
   to that list so other checks treat it the same way.
3. **Atlassian's plan facts.** They cover the apps in its data contribution settings, not Loom or
   Bitbucket. Free, Standard and Premium always contribute metadata and can't turn that off. Enterprise
   can. In-app data is on by default for Free and Standard, and can be turned off. The evaluator stops at
   the shared-domain verdict, so these facts don't change any result. Rating Jira and Confluence alone
   from the same facts would give `not_compliant`.
4. **Loom.** Atlassian says it doesn't use data from apps without data contribution settings "such as
   Loom", but also that this is only so far. Counting that as a clear "no" would give `compliant`. It is
   `unrated` because Atlassian's privacy policy and product terms could not be read: only menus load.

## Files

| File | What |
|---|---|
| `sources.mjs` | Facts, exact quotes and URLs. The source for the SQL. Add vendors here. |
| `generate.mjs` | Gets the verdicts and writes the three SQL files. `--check` confirms they are current. |
| `apply.sql` | Adds the cards, their policy facts and tier facts. Stops, writing nothing, if a domain already exists. |
| `verify.sql` | Read-only. 4 results, all must say `ok`. |
| `rollback.sql` | Removes the cards. Keeps any that were edited since. Safe to run twice. |

Unclear and shared-domain cards state no structured policy facts, as in `scripts/build-policy-facts.mjs`.
Tested on local SQLite only: `scripts/tests/new-wave6-vendors-2026-12-25.test.mjs`.

## To release (Elliot)

1. Apply `backend/migrations/2026-12-24-add-tool-tier-facts.sql` if it is not applied yet.
2. Run `apply.sql`, then `verify.sql`.
3. `node scripts/refresh-site.mjs`, without the deploy option. Expect 2 new tools.
4. In the same PR as the refresh, add the new domains to the structured facts source and to
   `packages/core/src/registry/catalog-fingerprints.json`, and update tests that pin the catalogue size.
   Names are in `research/2026-12-25-new-wave6-vendors.md`.
5. Build, run the front-end tests, and deploy.

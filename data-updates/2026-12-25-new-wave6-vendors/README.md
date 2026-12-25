# Wave 6 vendor cards, 25 December 2026

**HELD.** 17 of the 20 vendors are here. Nothing has been run on any D1, and the live site is unchanged.
Continue, Leonardo.Ai and Udio have no card, because the pages that could be read say nothing about user data.

| Vendor | Verdict | Why |
|---|---|---|
| Atlassian (atlassian.com) | `shared_domain_unverified` | Jira, Confluence and Rovo contribute data to improve AI. Loom and Bitbucket don't. |
| Loom (loom.com) | `unrated` | No page read says outright whether its videos or transcripts train AI. |
| CodeRabbit (coderabbit.ai) | `unrated` | Terms rule out training. The privacy policy says open-source projects are used for it. |
| Cognition / Devin (cognition.ai) | `not_compliant` | Trains by default. Only paid plans can opt out. |
| Augment Code (augmentcode.com) | `compliant` | All plans on sale exclude training. |
| E2B (e2b.dev) | `unrated` | Training is never mentioned. |
| Browserbase (browserbase.com) | `compliant` | No generative AI training without consent. |
| Firecrawl (firecrawl.dev) | `unrated` | Training is never mentioned. |
| Exa (exa.ai) | `not_compliant` | Trains on search queries, search API included. No opt-out described. Business contracts may differ. |
| Tavily (tavily.com) | `not_compliant` | Trains on input to its AI features. No general opt-out. |
| Portkey (portkey.ai) | `unrated` | Training is never mentioned in the pages read. |
| Braintrust (braintrust.dev) | `compliant` | Its data processing agreement rules out training. |
| Arize AI (arize.com) | `unrated` | Rules out training for AI features only, not for traces and logs. |
| Krea (krea.ai) | `unrated` | Rules it out for Business and Enterprise, silent on Free and individual plans. |
| Framer (framer.com) | `compliant_with_caveats` | Trains by default below Enterprise. Can be turned off in Workspace settings. |
| ClickUp (clickup.com) | `unrated` | Rules out training by its AI partners, silent on its own. |
| Airtable (airtable.com) | `compliant` | No generative AI training on customer data. |

`computeVerdict()` in `backend/src/rules.ts` gives every verdict from the facts in `sources.mjs`. The
rules are not changed.

**No card:**

- **Continue** (continue.dev): its legal pages redirect to `continue.dev`. That host was added to the
  allowlist on 25 December but still failed in the session that asked. A new session may reach it.
- **Leonardo.Ai** (leonardo.ai): its privacy policy and terms return HTTP 403 to automated readers.
- **Udio** (udio.com): its privacy policy and terms load without their text. Its help pages don't cover user data.

## Decide before approving

1. **Check the quotes.** An automated reader copied them from the live pages. Start with the three
   `not_compliant` cards. The training quotes on clear-verdict
   cards were read twice, except Braintrust's, which was read once.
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
5. **CodeRabbit.** `unrated` because its pages conflict, as for Qodo. Rating it on open-source projects
   alone would give `not_compliant`, and on private code alone `compliant`.
6. **Cognition.** Rated on the free tier, as Windsurf is. One Devin Enterprise page says it does not train by
   default. That conflicts with the terms, but fits the Enterprise promise. Its policy pages are now on
   `cognition.com`, so lookups for that domain won't find this card.
7. **Augment Code.** Its Community terms (January 2026) allow training with no opt-out. No such plan is on the
   pricing page. If it still has Community users, rating them would give `not_compliant`.
8. **Exa.** The training sentence is in the public privacy policy, which names the search API as covered, so it is not
   website-only. It excludes data processed for business customers, whose contracts may differ. Exa's DPA and master
   agreement were not read, so there is no `api_sdk` row.
9. **Tavily.** The training clause covers "AI Functionality", and the terms don't say if a plain search
   call counts. GDPR users can object by email. Counting that as an opt-out would give `compliant_with_caveats`.
10. **Browserbase and Airtable.** Both promises cover generative models only. Neither says it trains other
    kinds, so they are `compliant` and the cards say so.
11. **Braintrust.** The promise is in the data processing agreement, which its terms include "where
    applicable". Whether that covers the free Starter plan is not stated.
12. **Framer.** The AI Notice names the setting but not where it is. The one help article found covers turning
    off AI features altogether, on Enterprise only. Check a free account has the training switch.

## Files

| File | What |
|---|---|
| `sources.mjs` | Facts, exact quotes and URLs. The source for the SQL. Add vendors here. |
| `generate.mjs` | Gets the verdicts and writes the three SQL files. `--check` confirms they are current. |
| `apply.sql` | Adds the cards, their policy facts and tier facts. Stops, writing nothing, if a domain already exists. |
| `verify.sql` | Read-only. 19 results, all must say `ok`. |
| `rollback.sql` | Removes the cards. Keeps any that were edited since. Safe to run twice. |

Unclear and shared-domain cards state no structured policy facts, as in `scripts/build-policy-facts.mjs`.
Tested on local SQLite only: `scripts/tests/new-wave6-vendors-2026-12-25.test.mjs`.

## To release (Elliot)

This is step 3i of `DEPLOY_RUNBOOK_2026-12-24_PRIVACY_AS_CODE.md`.

1. Apply `backend/migrations/2026-12-24-add-tool-tier-facts.sql` if it is not applied yet.
2. Run `apply.sql`, then `verify.sql`.
3. `node scripts/refresh-site.mjs`, without the deploy option. Expect 17 new tools.
4. In the same PR as the refresh, add the new domains to the structured facts source and to
   `packages/core/src/registry/catalog-fingerprints.json`, and update tests that pin the catalogue size.
   Names are in `research/2026-12-25-new-wave6-vendors.md`.
5. Build, run the front-end tests, and deploy.

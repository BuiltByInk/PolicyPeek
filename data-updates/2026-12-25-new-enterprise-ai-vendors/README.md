# 12 new enterprise AI vendor cards, 25 December 2026

**HELD. New public ratings, waiting for Elliot.** Nothing here has been run on any D1, and the
live site is unchanged. The brief named 15 vendors. Three have no card because their policies could
not be read.

`computeVerdict()` in `backend/src/rules.ts` gives every verdict from the facts in `sources.mjs`.
The rules are not changed.

| Vendor | Verdict | Why |
|---|---|---|
| Linear | `compliant` | Its AI addendum rules out training on customer data. |
| Hebbia | `compliant` | Documents, prompts and outputs are never used for training. |
| PostHog | `compliant_with_caveats` | US Cloud trains by default, and an admin can opt out. |
| Sentry | `not_compliant` | Trains on non-identifying data by default. No opt-out described. |
| Vapi | `not_compliant` | Call recordings may be kept to train models. No opt-out described. |
| Retell AI | `not_compliant` | De-identified call data is used for training. No opt-out described. |
| Snowflake Cortex AI | `unrated` | Rules out training on Customer Data, silent on typed questions. AI terms not read. |
| Databricks | `unrated` | Rules out one kind of training, silent on its own internal models. |
| Datadog | `unrated` | No page read mentions model training. |
| Glean | `unrated` | Covers OpenAI models only, silent on Glean's own. |
| Qodo | `unrated` | Its terms allow training. Its pricing page says it doesn't train. |
| Vercel | `shared_domain_unverified` | Company-wide policy. v0 has its own card. |

**No card:** Atlassian (its pages load only menus), Loom (points to Atlassian's policy) and Gamma
(refuses automated reads).

## Decide before approving

1. **Check the quotes.** They were copied from the pages by an automated reader. Check each one word
   for word on the live page, starting with the three `not_compliant` cards.
2. **Sentry.** Only non-identifying data is used, and generative AI training needs permission. The
   rules have no middle verdict for that, so it comes out red.
3. **Vapi.** Settled 25 December: stays `not_compliant`. Customers can turn off recordings, logs and
   transcripts, or use Zero Data Retention on some plans, but Vapi describes neither as a training
   opt-out. The card mentions both. The training sentence is in a 2023 privacy policy, and the newer
   terms, which take precedence, don't repeat it.
4. **Retell AI.** The terms put recording and training in one permission, given "if you do not opt-out
   of recording", without saying how to opt out. The card quotes the whole sentence. Counting it as an opt-out gives `compliant_with_caveats`.
5. **Snowflake.** The docs class typed questions as Usage Data, not Customer Data, and the pages read
   don't say how Usage Data is handled. Its AI terms returned HTTP 403. Settled 25 December: `unrated`
   until those terms can be read.
6. **PostHog.** The rating is for US Cloud. EU Cloud is off by default, which would be `compliant`. Its
   terms, privacy policy and DPA could not be read.
7. **Hebbia's domain.** Settled 25 December: the card is on `hebbia.com`, where every policy page is.
   The brief named Hebbia's `.ai` domain, which could not be reached. Lookups for it won't find this card.
8. **Vercel's page.** `frontend/public/_redirects` still sends `/tools/vercel.com/` to the v0 card. Remove
   those two lines when this goes live, or the new page can't be opened. You could also drop this card.

## Files

| File | What |
|---|---|
| `sources.mjs` | Facts, exact quotes and URLs per vendor. The source for the SQL. |
| `generate.mjs` | Gets the verdicts and writes the three SQL files. `--check` confirms they are current. |
| `apply.sql` | Adds the 12 cards and their structured facts. Stops, writing nothing, if any domain already exists. |
| `verify.sql` | Read-only. 13 results, all must say `ok`. |
| `rollback.sql` | Removes the 12 cards. Keeps any that were edited since. Safe to run twice. |

All cards have `manual_override = 1`, so rechecks can't publish over them. Unclear and shared-domain
cards state no structured facts, as in `scripts/build-policy-facts.mjs`.

Tested on local SQLite only: `scripts/tests/new-enterprise-ai-vendors-2026-12-25.test.mjs`.

## To release (Elliot)

1. Apply `backend/migrations/2026-12-24-add-tool-tier-facts.sql` if it is not applied yet.
   `rollback.sql` needs that table.
2. Run `apply.sql`, then `verify.sql`.
3. `node scripts/refresh-site.mjs`, without the deploy option. Expect 12 new tools.
4. In the same PR as the refresh:
   - Add the 12 domains to `data-updates/2026-11-30-structured-facts/facts.source.mjs`, using the quotes in
     `sources.mjs`, then run `node scripts/build-policy-facts.mjs --write`.
   - Add the 12 domains to `packages/core/src/registry/catalog-fingerprints.json`, using the identifiers in
     `research/2026-12-25-new-enterprise-ai-vendors.md`.
   - Remove the two Vercel redirects (point 8).
   - Update the tests that pin the catalogue size.
5. Follow the snapshot and changelog steps in `data-updates/2026-12-24-supabase-cohere-verdicts/README.md`.
6. Build, run the front-end tests, and deploy.

Not included: policy-watcher targets and per-plan facts (`tool_tier_facts`) for these vendors.

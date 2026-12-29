# Wave 8a: developer infrastructure cards, 27 December 2026

> **Update, 27 December 2026: this package is live.** The text below was written before it was applied.

**HELD.** 19 new cards from a brief of 20 vendors. Nothing has been run on any D1, and the live site is unchanged.
None of the 20 was in `frontend/data/tools.json` already.

| Vendor | Verdict | Why |
|---|---|---|
| Netlify (netlify.com) | `compliant` | Doesn't train on your code or content unless you opt in. |
| Fly.io (fly.io) | `compliant` | Doesn't train on customer data. |
| Turso (turso.tech) | `compliant` | Now under Supabase's terms, which rule out training without written consent. |
| LlamaIndex (llamaindex.ai) | `compliant` | Doesn't train on your content unless an administrator accepts separate terms. |
| Apify (apify.com) | `compliant` | No training on AI inputs, or on personal data it handles for customers. See point 3. |
| Composio (composio.dev) | `compliant` | No training on what your tools send or receive. See point 4. |
| Unstructured (unstructured.io) | `not_compliant` | The standard terms let it train its own models on your data. No opt-out described. |
| StackBlitz (stackblitz.com) | `shared_domain_unverified` | One policy, opposite rules for StackBlitz and Bolt. See point 2. |
| Auth0 (auth0.com) | `shared_domain_unverified` | Its current legal documents are on okta.com with every other Okta product. |
| Cloudflare (cloudflare.com) | `shared_domain_unverified` | The firewall may train on traffic samples. Workers AI doesn't train on customer content. |
| Render, Railway, Upstash, LiteLLM, Milvus | `unrated` | Training isn't mentioned in the pages read. |
| Neon (neon.com) | `unrated` | Databricks' agreement allows improvement from usage data, without mentioning training. |
| Clerk (clerk.com) | `unrated` | Rules out training other companies' models, but is silent on its own. |
| Weaviate (weaviate.io) | `unrated` | Only the data processing agreement covers training, and only for personal data. |
| Qdrant (qdrant.tech) | `unrated` | Doesn't say what its own machine learning is based on. |

**No card: CodeSandbox.** Its site never got past its bot check, so no live page could be read. Search results show
wording about using data to "improve and train" its services, so it is worth opening by hand.

`computeVerdict()` in `backend/src/rules.ts` gives every verdict. None is typed in, and the rules are not changed.

## Decide before approving

1. **Unstructured is red.** The licence is permanent, survives closing the account, and the terms say submitted data is not
   confidential. Dedicated instances are different, and the card says so. This is the card most likely to be challenged.
2. **StackBlitz.** The policy says Bolt content trains AI unless you opt out (not in the EEA, UK or Switzerland), and that
   content used only in StackBlitz does not. Bolt has its own card. This follows the brief's rule for conflicting
   policies, and the Vercel and v0 precedent. Rating StackBlitz alone would give `compliant`.
3. **Apify.** Its two promises don't cover everything. Usage data includes information derived from your data, and Apify may use
   it for any lawful purpose. If you think that leaves the question open, it should be `unrated`.
4. **Composio** may train on de-identified records of each call, with no opt-out. They don't include content, so they aren't counted
   as user data here. Counting them would give `not_compliant`.
5. **Weaviate.** Counting the data processing agreement alone would give `compliant`. The public copy is a template to sign, and
   it only covers personal data.
6. **Turso** depends on the Supabase terms. `supabase.com` still shows `not_compliant` on the live site until
   `2026-12-27-dev-catalog-deepening` is run. Run that first, or the two cards will disagree.
7. **Domains that moved.** `railway.app` and `neon.tech` now redirect, so the cards use `railway.com` and `neon.com`. To make lookups on
   the old names work, someone needs to add them to `backend/src/domainAliases.ts` and its two copies. Take care
   with `railway.app`: customers' own apps run under `up.railway.app`, and an alias covers subdomains too.

## How the evidence was collected

- Each quoted page was opened live in a browser on 27 December 2026. The Supabase quote comes from the
  `2026-12-27-dev-catalog-deepening` evidence, read the same morning.
- **Quotes are shorter than in earlier waves:** under 15 words, one per page. The evidence files hold only that fragment and where
  to find it, not the whole paragraph.
- **The quotes were copied from the browser by hand.** The test proves the SQL matches the evidence files. It can't prove the evidence
  files match the live pages, so spot-check a few before approving. Start with Unstructured.
- "Doesn't mention training" means the pages listed in the research file. A few supporting pages were read from copies one day old.

## Files

| File | What |
|---|---|
| `sources.mjs` | Facts, exact quotes and URLs. The source for the SQL. |
| `evidence/` | One file per quoted page: URL, time read, location and quote. |
| `generate.mjs` | Gets the verdicts and writes the three SQL files. `--check` confirms they are current. |
| `apply.sql` | Adds the cards, their policy facts and tier facts. Stops, writing nothing, if a domain already exists. |
| `verify.sql` | Read-only. 21 results, all must say `ok`. |
| `rollback.sql` | Removes the cards. Keeps any that were edited since. Safe to run twice. |

Unclear and shared-domain cards state no structured policy facts, as in `scripts/build-policy-facts.mjs`.

Test, on local SQLite only: `node --test scripts/tests/new-wave8a-dev-infra-2026-12-27.test.mjs`

## To release (Elliot)

1. Check both fact-table migrations are applied: `2026-11-30-add-tool-policy-facts.sql` and `2026-12-24-add-tool-tier-facts.sql`.
2. Run `2026-12-27-dev-catalog-deepening` first (point 6).
3. Run `apply.sql`, then `verify.sql`.
4. `node scripts/refresh-site.mjs`, without the deploy option. Expect 19 new tools.
5. In the same PR as the refresh, add the new domains to the structured facts source and to
   `packages/core/src/registry/catalog-fingerprints.json`, and update tests that pin the catalogue size.
   Names are in `research/2026-12-27-wave8a-dev-infra.md`.
6. Build, run the front-end tests, and deploy.

This package is not in the deploy runbook, because the brief ruled out editing it.

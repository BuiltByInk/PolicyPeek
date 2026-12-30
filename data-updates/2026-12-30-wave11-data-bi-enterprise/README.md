# Wave 11: data, BI and enterprise infrastructure cards, 30 December 2026

**HELD.** 15 new cards from a brief of 20 vendors. Nothing has been run on any D1, and the live site is unchanged.
None of the 20 was in `frontend/data/tools.json` or an earlier package.

| Vendor | Verdict | Why |
|---|---|---|
| Okta (okta.com) | `compliant` | Its model cards say no training on customer data. See point 4. |
| CrowdStrike (crowdstrike.com) | `unrated` | Can use data to develop its products, but doesn't say whether that includes training. |
| Palantir (palantir.com) | `compliant` | Answers no to retraining models on customer data. See point 1. |
| Alteryx (alteryx.com) | `compliant` | Doesn't train on customer data. |
| Tableau (tableau.com) | `compliant` | Tableau's AI help pages rule out training. See point 5. |
| Qlik (qlik.com) | `compliant` | No training outside the customer's own account. |
| ThoughtSpot (thoughtspot.com) | `compliant` | Doesn't allow training on customer data. See point 1. |
| Hex (hex.tech) | `compliant_with_caveats` | Community, Professional and Team plans: on unless you opt out. See point 2. |
| dbt (getdbt.com) | `compliant` | Doesn't train on customer content. Training needs the customer to turn it on. |
| Airbyte (airbyte.com) | `compliant` | Doesn't train general AI models on customer data. |
| Elastic (elastic.co) | `compliant` | Doesn't train generative AI on customer data, inputs or outputs. |
| MongoDB (mongodb.com) | `compliant_with_caveats` | Self-serve embedding API: can train unless you opt out. See point 3. |
| PlanetScale (planetscale.com) | `compliant` | What its AI features send isn't used for training. |
| CockroachDB (cockroachlabs.com) | `compliant` | No training without prior written consent. |
| Temporal (temporal.io) | `unrated` | Training isn't mentioned in the pages read. |

**No card:**

- **ServiceNow, Domo, HashiCorp:** their sites refused automated reads. The blocks were not bypassed.
- **Fivetran, Confluent:** the pages that decide the verdict couldn't be read from this environment. See the research file.

Details are in `research/2026-12-30-wave11-data-bi-enterprise.md`.

`computeVerdict()` in `backend/src/rules.ts` gives every verdict. None is typed in, and the rules are not changed.

## Decide before approving

1. **Palantir and ThoughtSpot are the weakest greens.** Both promises are explicit about outside AI providers, but neither page separately
   covers models the company might train itself. Both cards say so. A stricter reading would give `unrated`.
2. **Hex's terms don't use the word "training".** They let Hex use AI inputs and outputs "to develop, improve, and evaluate the Services" unless
   the customer opts out. The card counts this as training because Hex's docs call that setting the "AI training opt-out".
   Enterprise plans differ: their agreement rules training out.
3. **MongoDB is rated on one product.** Only the self-serve Embedding and Reranking API is affected, not data stored in Atlas databases. A customer with
   no payment method on file can't opt out. The docs describe an opt-out but never state the default setting in so many words. The verdict
   matches the existing Voyage AI card, which covers the same models.
4. **Okta trains some security models on usage events from all customers.** It classes these as non-personal telemetry, not customer data, and the
   card says so. This follows Secureframe in wave 10. Auth0, which Okta owns, has its own card and isn't changed.
5. **Tableau is owned by Salesforce, whose site blocks automated reads.** The card rests on Tableau's own help pages, so it isn't marked as a
   shared domain. Tableau Public has a separate policy that wasn't read. A search result suggests that policy allows AI training on published data, so check it.

## How the evidence was collected

- Every quoted page was opened live on 30 December 2026 and its text saved. Collapsed sections were expanded first where needed. Okta's
  documents are PDFs, read with `pdftotext`. The evidence files were cut from that saved text by a script, and every quote was matched against it exactly.
- The evidence files hold only the passages used, not whole pages. The test proves the SQL matches the evidence files, but can't
  prove they match the live pages. Spot-check Palantir, ThoughtSpot, Hex and MongoDB before approving.
- Search was used only to find pages, never as evidence.
- "Doesn't mention training" was checked by searching the full text of the pages listed in the research file.

## Files

| File | What |
|---|---|
| `sources.mjs` | Facts, exact quotes and URLs. The source for the SQL. |
| `evidence/` | One file per quoted page: URL, time read, the page's own date and the passages used. |
| `generate.mjs` | Gets the verdicts and writes the three SQL files. `--check` confirms they are current. |
| `apply.sql` | Adds the 15 cards, their policy facts and 18 tier rows. Stops, writing nothing, if a domain already exists. |
| `verify.sql` | Read-only. 17 results, all must say `ok`. |
| `rollback.sql` | Removes the cards. Keeps any that were edited since. Safe to run twice. |

Unclear cards state no structured policy facts, as in `scripts/build-policy-facts.mjs`. CrowdStrike and Temporal are `unrated` but have a
tier row, for their DPA and retention only.

Test, on local SQLite only: `node --test scripts/tests/new-wave11-data-bi-enterprise-2026-12-30.test.mjs`

## To release (Elliot)

1. Check both fact-table migrations are applied: `2026-11-30-add-tool-policy-facts.sql` and `2026-12-24-add-tool-tier-facts.sql`.
2. Run `apply.sql`, then `verify.sql`.
3. `node scripts/refresh-site.mjs`, without the deploy option. Expect 15 new tools, plus wave 10's 14 if that package was applied but not yet refreshed.
4. In the same PR as the refresh, add the new domains to the structured facts source and to
   `packages/core/src/registry/catalog-fingerprints.json`, and update tests that pin the catalogue size.
   Package names are in the research file. Environment variables and API hosts still need checking.
5. Build, run the front-end tests, and deploy.
6. The policy watcher won't check these vendors until they are added to its own database.

This package is not in the deploy runbook. It doesn't depend on wave 10.

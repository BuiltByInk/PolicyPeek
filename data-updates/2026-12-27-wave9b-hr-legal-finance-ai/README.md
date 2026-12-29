# Wave 9b vendor cards: HR, legal, finance and sales AI, 27 December 2026

> **Update, 29 December 2026: this package is live.** The text below was written before it was applied.

**HELD.** 18 new cards from a brief of 20 vendors. Nothing has been run on any D1, and the live site is unchanged.

| Vendor | Verdict | Why |
|---|---|---|
| Rippling (rippling.com) | `unrated` | Says "usage data" isn't used for training, without defining it. |
| Deel (deel.com) | `compliant` | Its AI terms rule out training on personal data. |
| Workday (workday.com) | `compliant_with_caveats` | On by default under the current contract. An administrator can turn it off. |
| BambooHR (bamboohr.com) | `compliant` | Says no customer data trains its own or outside models. |
| Greenhouse (greenhouse.io) | `not_compliant` | Trains on anonymised customer data. Turning AI off doesn't stop it. |
| Ashby (ashbyhq.com) | `compliant` | Its AI terms rule out training on customer data. |
| Brex (brex.com) | `unrated` | Rules out outside AI only. |
| Ramp (ramp.com) | `unrated` | Its pages disagree. |
| Xero (xero.com) | `unrated` | Rules out training for the language models behind its assistant only. |
| Intuit (intuit.com) | `shared_domain_unverified` | One policy for QuickBooks, TurboTax, Credit Karma and Mailchimp. |
| Ironclad (ironcladapp.com) | `compliant` | Trains only if the customer opts in. |
| PandaDoc (pandadoc.com) | `compliant_with_caveats` | Trains on anonymised AI output and usage data unless you turn AI off. |
| Outreach (outreach.io) | `unrated` | Trains its own models, but isn't plain about customer data. |
| Salesloft (salesloft.com) | `compliant` | Says your data is never used to train models for other customers. |
| ZoomInfo (zoominfo.com) | `not_compliant` | Lists AI training as a use of the data it collects. No opt-out found. |
| Freshworks (freshworks.com) | `compliant_with_caveats` | On by default, with an opt-out by email. |
| Zoho (zoho.com) | `shared_domain_unverified` | One policy for dozens of products. The Projects page differs from it. |
| Aircall (aircall.io) | `compliant` | Says calls and transcripts train no AI models. |

**No card: Gusto and Clio.** Every page tried on `gusto.com`, `support.gusto.com`, `clio.com` and `help.clio.com` showed a
bot check instead of its text. Search results show relevant wording on both sites, but the brief allows live pages only.
Someone can read them in a normal browser and add the quotes to `sources.mjs`.

## Decide before approving

1. **Greenhouse comes out red.** It trains on anonymised customer data only. As with Docusign and Klaviyo, the rules count
   that as training. Its help page says turning AI off "does not opt them out of training".
2. **ZoomInfo comes out red.** Its policy covers the business contacts in its database as well as its customers' data, and
   doesn't say which it trains on. Its Data Sharing setting limits data that customers contribute, but the policy doesn't
   link it to AI training. Counting it as an opt-out would give `compliant_with_caveats`.
3. **Freshworks overlaps the Freshdesk card.** Both rest on the same terms and get the same verdict. Drop this card if one is
   enough. **The live Freshdesk card is out of date:** it cites terms dated 6 March 2026, and they are now dated 14 December 2026.
4. **Ironclad's pages disagree.** The addendum and product page say opt-in. An older help page answers "Yes" to whether AI Assist
   data trains the model for other customers. The card follows the addendum and mentions the other page.
5. **PandaDoc's opt-out** means giving up its AI features. The policy page says that stops the training, so it counts.
   Its main contract separately allows training on usage data such as logs, and no opt-out is described for that.
6. **Salesloft** rests on one sentence on a product page. Its contract and AI addendum couldn't be read. A stricter reading
   would give `unrated`.
7. **Deel** rests on its AI terms alone, which rule out training on *personal* data. They also let it use anonymised usage data
   to "improve" its AI systems. Counting that as training would give `not_compliant`; calling it unclear would give `unrated`.
8. **Rippling** is a close call. If you accept "usage data" as meaning your data, it gives `compliant`.
9. **BambooHR's principles page is softer** than its help page. It says any use of customer data to improve its own services is
   subject to its contracts. The card follows the help page's plain "No".
10. **Workday's older contract (MSA)** is opt-in. The card is for the current one.
11. **No card cites a blog.** Ramp's own blog also describes shared models trained on "aggregated and masked customer data".
    That fits its `unrated` result, but the card doesn't use it.
12. **Opt-outs are recorded as `business`**, because these are company accounts and no page read says free plans have them.

## Files

| File | What |
|---|---|
| `sources.mjs` | Facts, exact quotes and URLs. The source for the SQL. |
| `evidence/` | The lines of each live page that hold a quote, with the URL and time read. A test checks every quote against them. |
| `generate.mjs` | Gets the verdicts from `computeVerdict()` and writes the three SQL files. `--check` confirms they are current. |
| `apply.sql` | Adds the cards, their policy facts and tier facts. Stops, writing nothing, if a domain already exists. |
| `verify.sql` | Read-only. 20 results, all must say `ok`. |
| `rollback.sql` | Removes the cards. Keeps any that were edited since. Safe to run twice. |

- The guard also looks for `greenhouse.com` and `outreach.ai`, where those two vendors' main sites now live.
- Unclear and shared cards state no structured policy facts, as in `scripts/build-policy-facts.mjs`.
- Plan facts are recorded only where a page supports them. Everything else says `unclear`.
- Tested on local SQLite only: `scripts/tests/new-wave9b-hr-legal-finance-ai-2026-12-27.test.mjs`.

## To release (Elliot)

This package has no step in the deploy runbook yet. The brief ruled out editing it.

1. Apply `backend/migrations/2026-12-24-add-tool-tier-facts.sql` if it is not applied yet.
2. Run `apply.sql`, then `verify.sql`.
3. `node scripts/refresh-site.mjs`, without the deploy option. Expect 18 new tools.
4. In the same PR as the refresh, add the new domains to the structured facts source and to
   `packages/core/src/registry/catalog-fingerprints.json`, and update tests that pin the catalogue size.
   Names are in `research/2026-12-27-wave9b-hr-legal-finance-ai.md`.
5. Build, run the front-end tests, and deploy.
6. The policy watcher won't check these vendors until they are added to its own database.

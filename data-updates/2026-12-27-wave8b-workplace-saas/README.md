# Wave 8b vendor cards: workplace SaaS, 27 December 2026

> **Update, 27 December 2026: this package is live.** The text below was written before it was applied.

**HELD.** 20 new cards from a brief of 20 vendors. Nothing has been run on any D1, and the live site is unchanged.

| Vendor | Verdict | Why |
|---|---|---|
| Fathom (fathom.video) | `compliant_with_caveats` | Trains its own models on de-identified meeting data. You can opt out in account settings. |
| Krisp (krisp.ai) | `compliant` | "customer data is not used for model training" |
| Notta (notta.ai) | `unrated` | May use information to improve the service. Doesn't say whether that includes training. |
| Superhuman (superhuman.com) | `shared_domain_unverified` | One policy for five products. It says it trains, but Superhuman Mail's help page says Mail doesn't. |
| Front (front.com) | `unrated` | Uses AI feature data to improve its services. Doesn't say whether that includes training. |
| Help Scout (helpscout.com) | `compliant_with_caveats` | Trains on de-identified customer data. You can opt out by email. |
| Make (make.com) | `unrated` | Its only clear "no training" statement covers one app. |
| Reclaim.ai (reclaim.ai) | `compliant` | "No AI training on your data" |
| Motion (**usemotion.com**) | `unrated` | Its security page and its contract contradict each other. |
| Obsidian (obsidian.md) | `unrated` | Its privacy policy doesn't mention AI or training. |
| Craft (craft.do) | `compliant` | Its terms rule out training on user content. |
| Pipedrive (pipedrive.com) | `compliant` | No training without your permission. |
| Calendly (calendly.com) | `compliant` | No training, and "This applies to all Calendly AI features." |
| Lucid (lucid.co) | `unrated` | Rules out only training that "breaches the confidentiality" of customer data. |
| Smartsheet (smartsheet.com) | `compliant` | Asked if it trains on customer data: "No, we do not." |
| Braze (braze.com) | `unrated` | The promise covers generative AI only, not its predictive features. |
| Klaviyo (klaviyo.com) | `not_compliant` | Trains its own models on aggregated or de-identified data. No opt-out from that is described. |
| Segment (segment.com) | `shared_domain_unverified` | Its privacy link leads to Twilio's company-wide notice. |
| Amplitude (amplitude.com) | `compliant` | "Amplitude does not use your data to train AI models." |
| Mixpanel (mixpanel.com) | `compliant` | No training on AI inputs or outputs, except for the customer's own benefit. |

None of the 20 was already in `frontend/data/tools.json` or in another package.

## Decide before approving

1. **Motion is on `usemotion.com`, not `motion.com`.** The brief said `motion.com`, which belongs to Motion Industries, an
   industrial parts distributor. A card there would rate the wrong company.
2. **Klaviyo comes out red.** It trains on aggregated or de-identified data only. As with Docusign, the rules count that as
   training. You can decline its generative AI features, but the FAQ doesn't say that stops the training. Counting it as an
   opt-out would give `compliant_with_caveats`.
3. **Help Scout's pages differ.** The contract allows training on de-identified data, with an opt-out by email. Its AI page
   says it doesn't train "a giant" model on your data, but may use samples to tune features. The card follows the contract.
   The email address counts as an opt-out because the contract names it for exactly this. The general privacy addresses at
   Tavily and Dropbox didn't.
4. **Smartsheet.** Its security page gives a plain no. Its Trust Center now rules out only "third-party foundational models".
   Relying on the Trust Center alone would give `unrated`.
5. **Reclaim.** The home page rules out AI training. The privacy policy rules out generative AI training without consent, and
   separately allows de-identified data to improve the service. Counting only the policy would give `unrated`, as for Gong.
6. **Amplitude.** The plain statement is in the FAQ for one feature, Agent Analytics. The AI privacy page says "no-training
   controls" cover every AI feature, but spells that out only for outside models. A stricter reading would give `unrated`.
7. **Krisp.** The plain statement is on its home page and doesn't name a plan. The security page agrees with it, and is less direct.
8. **Mixpanel.** The promise covers what goes into and comes out of its AI features. The terms read don't say the same for
   the event data you send.
9. **Fathom and Help Scout opt-outs** are recorded as available on `free`, because neither page limits them to a plan. Check a free account.
10. **Superhuman overlaps two existing cards.** Grammarly and Coda (Superhuman Docs) are rated under the same company policy.
    This card is for Mail and the company site.
11. **Make and Braze** are close calls. Make's statement, "your data is not used to train the AI", is on the page for its AI
    Toolkit. If you accept that for all of Make, it gives `compliant`.

## Files

| File | What |
|---|---|
| `sources.mjs` | Facts, exact quotes and URLs. The source for the SQL. |
| `evidence/` | The lines of each live page that hold a quote or fact, with the URL and time read. A test checks every quote against them. |
| `generate.mjs` | Gets the verdicts from `computeVerdict()` and writes the three SQL files. `--check` confirms they are current. |
| `apply.sql` | Adds the cards, their policy facts and tier facts. Stops, writing nothing, if a domain already exists. |
| `verify.sql` | Read-only. 22 results, all must say `ok`. |
| `rollback.sql` | Removes the cards. Keeps any that were edited since. Safe to run twice. |

- The guard also looks for `fathom.ai`, where fathom.video now redirects.
- Unclear and shared cards state no structured policy facts, as in `scripts/build-policy-facts.mjs`.
- Plan facts are recorded only where a page supports them. Everything else says `unclear`.
- Tested on local SQLite only: `scripts/tests/new-wave8b-workplace-saas-2026-12-27.test.mjs`.

## To release (Elliot)

This package has no step in the deploy runbook yet. The brief ruled out editing it.

1. Apply `backend/migrations/2026-12-24-add-tool-tier-facts.sql` if it is not applied yet.
2. Run `apply.sql`, then `verify.sql`.
3. `node scripts/refresh-site.mjs`, without the deploy option. Expect 20 new tools.
4. In the same PR as the refresh, add the new domains to the structured facts source and to
   `packages/core/src/registry/catalog-fingerprints.json`, and update tests that pin the catalogue size.
   Names are in `research/2026-12-27-wave8b-workplace-saas.md`.
5. Build, run the front-end tests, and deploy.
6. The policy watcher won't check these vendors until they are added to its own database.

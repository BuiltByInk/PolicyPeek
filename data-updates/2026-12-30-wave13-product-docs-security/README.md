# Wave 13: product, docs and security tool cards, 30 December 2026

**HELD.** 16 new cards from a brief of 20 vendors. Nothing has been run on any D1, and the live site is unchanged.

| Vendor | Verdict | Why |
|---|---|---|
| Dovetail (dovetail.com) | `compliant` | Its AI terms and docs rule out training on customer data. |
| Productboard (productboard.com) | `compliant` | The AI terms rule out training, by Productboard or its AI providers. |
| Fullstory (fullstory.com) | `unrated` | Rules out training by its AI providers, but doesn't say whether it trains its own models. |
| Contentsquare (contentsquare.com) | `not_compliant` | The contract allows machine learning on anonymous or aggregated customer data. See point 1. |
| Optimizely (optimizely.com) | `compliant` | Its product page and docs say no. See point 3. |
| Statsig (statsig.com) | `compliant` | No model building on your data without explicit written consent. |
| Sonar (sonarsource.com) | `not_compliant` | Trains on customer data from the Free and Team plans. See point 2. |
| Veracode (veracode.com) | `compliant` | Its AI fixing tool isn't trained on customer data. See point 4. |
| 1Password (1password.com) | `unrated` | Its privacy policy and a blog post don't agree. See point 6. |
| Tailscale (tailscale.com) | `compliant` | The terms rule out training foundation models on customer data. |
| Postman (postman.com) | `not_compliant` | Trains on de-identified AI inputs and outputs from plans below Enterprise. See point 2. |
| ReadMe (readme.com) | `compliant` | Its AI page and docs say no. |
| Algolia (algolia.com) | `compliant_with_caveats` | Trains its search models by default, with an opt-out in the dashboard. See point 7. |
| Sanity (sanity.io) | `unrated` | Rules out training by its AI providers, but doesn't say whether it trains its own models. |
| Twilio (twilio.com) | `unrated` | Limits training, but allows it for security and abuse prevention. See point 5. |
| Twilio SendGrid (sendgrid.com) | `shared_domain_unverified` | Covered only by Twilio's company-wide terms and privacy notice. |

**No card:**

- **GitBook:** already in `frontend/data/tools.json`.
- **Zendesk, Help Scout, Braze, Calendly:** also already there, so the Zendesk slot went to Kustomer, the next name in the brief.
- **Contentful, Kustomer:** their policy pages refused automated reads. The blocks were not bypassed.
- **Hotjar:** merged into Contentsquare and closed to new accounts. The Contentsquare card says so. See point 8.

Details are in `research/2026-12-30-wave13-product-docs-security.md`.

`computeVerdict()` in `backend/src/rules.ts` gives every verdict. None is typed in, and the rules are not changed.

## Decide before approving

1. **Contentsquare is the closest red.** Its contract allows customer data to be used "in an anonymous or aggregated form" for "machine learning
   purposes", and its privacy policy says that includes training. This follows Klaviyo and Greenhouse, where training on anonymised customer
   data counted. But its guide to Sense says "Your data is never used to train Sense’s AI models". The card quotes both sides. The policy
   also lets you decline having real data used in tests. That isn't described as a training opt-out, so it isn't counted as one.
2. **Sonar and Postman are rated on their lower plans**, as earlier cards were. Both exclude their Enterprise plans, and the cards and policy facts say
   so. Postman's security page says "Your data doesn't train our models" without that limit. Its AI terms are the contract, so they win.
3. **Optimizely's wording is limited.** One sentence rules out "general models" and the other is about the outside AI models it uses. Its
   service description, which may say more about its own models, now leads to a sign-in and was not read. A stricter reading would give `unrated`.
4. **Veracode rests on a 2023 blog post** about one product, Veracode Fix. The current product page says customer code isn't kept, but doesn't
   mention training. A stricter reading would give `unrated`.
5. **Twilio could be green or red.** Its AI terms rule out training other features on your AI content without agreement. They also allow
   "model training to detect, investigate, and prevent" abuse and spam, with no opt-out described. No earlier card settles whether
   training for security counts, so it is `unrated`.
6. **1Password could be read as red.** Its policy uses contact, service and diagnostic data "to develop and train new technology". It doesn't
   say this is AI, and it excludes what customers store in their vaults.
7. **Algolia's training is narrower than the card's colour suggests.** It leaves out personal data, and the blog says only the Elevate plan is
   included for now. "Opt-out available on: paid" comes from that blog post.
8. **Hotjar could have its own `shared_domain_unverified` card instead**, since existing customers still use it. If you want one, remove the
   `hotjar.com` alias from Contentsquare first, or the guard will treat it as a duplicate.
9. **Statsig's contract is now with Amplitude, Inc.**, which has its own card. Statsig still publishes its own terms and AI page, so it is rated
   on those.

## How the evidence was collected

- Every quoted page was opened live in a browser on 30 December 2026 and its text saved. 1Password's DPA is a PDF, read with `pdftotext`.
  The evidence files were cut from that saved text by a script, and every quote was matched against it exactly.
- The evidence files hold only the passages used, not whole pages. The test proves the SQL matches the evidence files, but can't
  prove they match the live pages. Spot-check Contentsquare, Sonar and Postman before approving: they are the red cards.
- Search was used only to find pages, never as evidence.
- "Doesn't say" was checked by searching the full text of the pages listed in the research file.

## Files

| File | What |
|---|---|
| `sources.mjs` | Facts, exact quotes and URLs. The source for the SQL. |
| `evidence/` | One file per quoted page: URL, time read, the page's own date and the passages used. |
| `generate.mjs` | Gets the verdicts and writes the three SQL files. `--check` confirms they are current. |
| `apply.sql` | Adds the 16 cards, their policy facts and 17 tier rows. Stops, writing nothing, if a domain already exists. |
| `verify.sql` | Read-only. 18 results, all must say `ok`. |
| `rollback.sql` | Removes the cards. Keeps any that were edited since. Safe to run twice. |

Unclear and shared-domain cards state no structured policy facts, as in `scripts/build-policy-facts.mjs`. Fullstory, 1Password, Sanity and
Twilio are `unrated` but have a tier row, for their DPA, EU storage or retention only.

Test, on local SQLite only: `node --test scripts/tests/new-wave13-product-docs-security-2026-12-30.test.mjs`

## To release (Elliot)

1. Check both fact-table migrations are applied: `2026-11-30-add-tool-policy-facts.sql` and `2026-12-24-add-tool-tier-facts.sql`.
2. Run `apply.sql`, then `verify.sql`.
3. `node scripts/refresh-site.mjs`, without the deploy option. Expect 16 new tools.
4. In the same PR as the refresh, add the new domains to the structured facts source and to
   `packages/core/src/registry/catalog-fingerprints.json`, and update tests that pin the catalogue size.
   Package names are in the research file. Environment variables and API hosts still need checking.
5. Build, run the front-end tests, and deploy.
6. The policy watcher won't check these vendors until they are added to its own database.

This package is not in the deploy runbook.

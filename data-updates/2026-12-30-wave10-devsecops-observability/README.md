# Wave 10: DevSecOps, compliance and observability cards, 30 December 2026

**HELD.** 14 new cards from a brief of 20 vendors. Nothing has been run on any D1, and the live site is unchanged.
None of the 20 was in `frontend/data/tools.json` or an earlier package.

| Vendor | Verdict | Why |
|---|---|---|
| Snyk (snyk.io) | `compliant` | The terms rule out training on inputs, except training done for that customer alone. |
| Wiz (wiz.io) | `shared_domain_unverified` | Its privacy policy is now a Google Cloud notice that covers several acquired companies. See point 4. |
| Vanta (vanta.com) | `compliant` | The terms rule out training on customer information, by Vanta or third parties. |
| Secureframe (secureframe.com) | `compliant` | Doesn't train on customer data. See point 2. |
| Patronus AI (patronus.ai) | `compliant` | Doesn't train on your data. |
| LaunchDarkly (launchdarkly.com) | `compliant` | Doesn't train on information you provide. See point 5. |
| CircleCI (circleci.com) | `unrated` | Its two AI pages don't agree. See point 3. |
| GitLab (gitlab.com) | `compliant` | Doesn't train generative AI models, and restricts its AI providers from doing so. |
| New Relic (newrelic.com) | `unrated` | Its generative AI terms don't mention training. |
| Grafana (grafana.com) | `compliant` | The AI terms rule out training on customer data, by Grafana Labs or its providers. |
| PagerDuty (pagerduty.com) | `compliant` | No training that may benefit others without explicit permission. AI features are opt-in. |
| Honeycomb (honeycomb.io) | `unrated` | Says it may fine-tune models, but not whose data it uses. |
| LinearB (linearb.io) | `compliant` | Its AI FAQ says no. See point 1. |
| Coder (coder.com) | `unrated` | Training isn't mentioned in the pages read. See point 6. |

**No card:**

- **Drata, Sprinto, Lakera, Galileo:** their policy pages refused automated reads. The blocks were not bypassed.
- **Humanloop, PromptLayer:** both products have shut down.

Details, and a PromptLayer security incident worth acting on, are in `research/2026-12-30-wave10-devsecops-observability.md`.

`computeVerdict()` in `backend/src/rules.ts` gives every verdict. None is typed in, and the rules are not changed.

## Decide before approving

1. **LinearB is the weakest green.** Its FAQ (March 2025) says it doesn't train on customer data. Its newer terms (17 October 2026) let it
   use aggregate or anonymous data to improve "the algorithms and models used by the Solution". They don't say whether that includes
   training, and the card says so. This follows Mintlify in wave 9a. A stricter reading would give `unrated`.
2. **Secureframe may train on usage information.** Its terms allow training on "information related to Customer’s use of the Services",
   but its help center rules out training on customer data. This follows Mastra in wave 9a and Composio in wave 8a.
3. **CircleCI could be green.** Its commitment page says code and data are never used for training without explicit consent. Its AI terms
   let it use customer data to build and improve AI features unless the customer opts out in writing, and those terms win a
   conflict. The card is `unrated` because the terms don't say whether that includes training.
4. **Wiz has its own section in the Google notice**, but the notice as a whole covers several companies. Wiz's own legal site
   (legal.wiz.io) would not load, so its customer terms were not read.
5. **LaunchDarkly's promise may be narrower than the whole product.** It is on the privacy page for AgentControl, its AI product. The card says so.
6. **Coder runs on the customer's own servers**, so there is a case for green, as with LM Studio's local use. No page read says anything
   about training, so it stays `unrated`.
7. **Grafana's EU fact has a limit.** An EU stack stores data and runs the AI Assistant in the EU, but the same docs say exclusive EU processing isn't
   guaranteed, because engineers outside the EU may access data. The tier fact is `yes` and the card doesn't mention the limit.

## How the evidence was collected

- Every quoted page was opened live in a browser on 30 December 2026 and its text saved. LinearB's FAQ is a PDF, read with `pdftotext`.
  The evidence files were cut from that saved text by a script, and every quote was matched against it exactly.
- The evidence files hold only the passages used, not whole pages. The test proves the SQL matches the evidence files, but can't
  prove they match the live pages. Spot-check LinearB, Secureframe and CircleCI before approving.
- Search was used only to find pages, never as evidence.
- "Doesn't mention training" was checked by searching the full text of the pages listed in the research file.

## Files

| File | What |
|---|---|
| `sources.mjs` | Facts, exact quotes and URLs. The source for the SQL. |
| `evidence/` | One file per quoted page: URL, time read, the page's own date and the passages used. |
| `generate.mjs` | Gets the verdicts and writes the three SQL files. `--check` confirms they are current. |
| `apply.sql` | Adds the 14 cards, their policy facts and 11 tier rows. Stops, writing nothing, if a domain already exists. |
| `verify.sql` | Read-only. 16 results, all must say `ok`. |
| `rollback.sql` | Removes the cards. Keeps any that were edited since. Safe to run twice. |

Unclear and shared-domain cards state no structured policy facts, as in `scripts/build-policy-facts.mjs`. New Relic and Honeycomb
are `unrated` but have a tier row, for their DPA only.

Test, on local SQLite only: `node --test scripts/tests/new-wave10-devsecops-observability-2026-12-30.test.mjs`

## To release (Elliot)

1. Check both fact-table migrations are applied: `2026-11-30-add-tool-policy-facts.sql` and `2026-12-24-add-tool-tier-facts.sql`.
2. Run `apply.sql`, then `verify.sql`.
3. `node scripts/refresh-site.mjs`, without the deploy option. Expect 14 new tools.
4. In the same PR as the refresh, add the new domains to the structured facts source and to
   `packages/core/src/registry/catalog-fingerprints.json`, and update tests that pin the catalogue size.
   Package names are in the research file. Environment variables and API hosts still need checking.
5. Build, run the front-end tests, and deploy.
6. The policy watcher won't check these vendors until they are added to its own database.

This package is not in the deploy runbook.

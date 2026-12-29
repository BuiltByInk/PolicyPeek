# Wave 9a: AI agent, inference and developer tool cards, 27 December 2026

> **Update, 29 December 2026: this package is live.** The text below was written before it was applied.

**HELD.** 18 new cards from a brief of 20 vendors. Nothing has been run on any D1, and the live site is unchanged.
None of the 20 was in `frontend/data/tools.json` or an earlier package.

| Vendor | Verdict | Why |
|---|---|---|
| Ollama (ollama.com) | `compliant` | Doesn't train on inputs or outputs. Local models keep everything on the device. |
| LM Studio (lmstudio.ai) | `compliant` | Local use stays on the device. Paid cloud features don't train or keep requests. |
| Greptile (greptile.com) | `compliant_with_caveats` | Trains on anonymized customer data. An organization admin can turn it off. |
| Graphite (**graphite.com**) | `compliant` | Its AI features don't train on your data. |
| Mintlify (mintlify.com) | `compliant` | Doesn't train on customer data. See point 4. |
| GitBook (gitbook.com) | `compliant` | Doesn't train on customer data without written consent. |
| Dify (dify.ai) | `compliant` | Doesn't train models itself, and bars the providers it manages from doing so. |
| CrewAI (crewai.com) | `not_compliant` | The terms allow training on customer data. No opt-out described. |
| Mastra (mastra.ai) | `compliant` | Doesn't train on inputs or outputs unless you opt in. See point 5. |
| Mem0 (mem0.ai) | `compliant_with_caveats` | Trains on Free Plan data, and consent can be withdrawn. Paid plans are excluded. See point 2. |
| Zep (getzep.com) | `not_compliant` | The terms allow training on customer data, permanently. No opt-out described. |
| Baseten (baseten.co) | `compliant` | Doesn't train on customer content. |
| Anyscale (anyscale.com) | `compliant` | Doesn't train on customer code or data. |
| Runpod (runpod.io) | `unrated` | Can use anonymized content to improve its products. Doesn't say whether that includes training. |
| Lambda (**lambda.com**) | `unrated` | Training isn't mentioned in its terms or privacy policy. |
| DeepInfra (deepinfra.com) | `compliant` | No training without consent. Google and Anthropic models follow those companies' policies. |
| Novita AI (novita.ai) | `compliant` | No training by default on models it hosts. See point 3. |
| Lepton AI (lepton.ai) | `shared_domain_unverified` | The address now leads to an NVIDIA product page, under NVIDIA's company-wide policy. |

**No card, because no live policy could be read:**

- **Letta** (letta.com): its site stopped at a bot check, which was not bypassed. Search results show wording about using hosted data
  for "training future models", so it is worth opening by hand.
- **Supermaven** (supermaven.com): every page, including the home page, returns "This deployment is temporarily paused".

`computeVerdict()` in `backend/src/rules.ts` gives every verdict. None is typed in, and the rules are not changed.

## Decide before approving

1. **CrewAI and Zep are red.** These are the cards most likely to be challenged. CrewAI's covers the hosted platform, not the open-source
   library. Neither company's separately negotiated contracts were seen.
2. **Mem0's two documents disagree.** The privacy policy says training on Free Plan data is based on consent, which can be withdrawn at any
   time. The terms take a "perpetual, irrevocable" licence to the same data. The card counts withdrawing consent as an opt-out.
   If you don't accept that, the verdict becomes `not_compliant`.
3. **Novita had an incident that touches this promise.** Its notice of 22 November 2026 says some MiniMax requests between
   28 May and 11 November 2026 went to MiniMax instead of Novita's own servers. The verdict follows the terms, and the card doesn't mention the incident.
4. **Mintlify's exception.** Its promise doesn't cover aggregated, de-identified data, which it can use to improve its products. The terms
   don't say whether that includes training, and the card says so. A stricter reading would give `unrated`. Klaviyo came out red because
   it says outright that it trains on such data.
5. **Mastra may train on de-identified usage data.** Its definition leaves out the content of prompts and outputs, so it isn't counted
   as user data. This is the same call as Composio in wave 8a.
6. **Graphite is now part of Cursor's product line**, judging by its site and package maintainers. Its own pages still set its terms, so it isn't marked as
   shared. Check this again if Cursor's policy replaces them.
7. **Domains that moved.** `graphite.dev` and `lambda.ai` now redirect, so the cards use `graphite.com` and `lambda.com`. To make lookups on
   the old names work, someone needs to add them to `backend/src/domainAliases.ts` and its two copies. `apply.sql` checks for both names.

## How the evidence was collected

- Every quoted page was opened live in a browser on 27 December 2026 and its text saved. The evidence files were cut from
  that saved text by a script, and every quote was matched against it exactly.
- The evidence files hold only the passages used, not whole pages. The test proves the SQL matches the evidence files, but can't
  prove they match the live pages. Spot-check CrewAI, Zep and Mem0 before approving.
- Search was used only to find pages, never as evidence.
- "Doesn't mention training" was checked by searching the full text of the pages listed in the research file.

## Files

| File | What |
|---|---|
| `sources.mjs` | Facts, exact quotes and URLs. The source for the SQL. |
| `evidence/` | One file per quoted page: URL, time read, the page's own date and the passages used. |
| `generate.mjs` | Gets the verdicts and writes the three SQL files. `--check` confirms they are current. |
| `apply.sql` | Adds the cards, their policy facts and tier facts. Stops, writing nothing, if a domain already exists. |
| `verify.sql` | Read-only. 20 results, all must say `ok`. |
| `rollback.sql` | Removes the cards. Keeps any that were edited since. Safe to run twice. |

Unclear and shared-domain cards state no structured policy facts, as in `scripts/build-policy-facts.mjs`.

Test, on local SQLite only: `node --test scripts/tests/new-wave9a-ai-agents-inference-2026-12-27.test.mjs`

## To release (Elliot)

1. Check both fact-table migrations are applied: `2026-11-30-add-tool-policy-facts.sql` and `2026-12-24-add-tool-tier-facts.sql`.
2. Run `apply.sql`, then `verify.sql`.
3. `node scripts/refresh-site.mjs`, without the deploy option. Expect 18 new tools.
4. In the same PR as the refresh, add the new domains to the structured facts source and to
   `packages/core/src/registry/catalog-fingerprints.json`, and update tests that pin the catalogue size.
   Names are in `research/2026-12-27-wave9a-ai-agents-inference.md`.
5. Build, run the front-end tests, and deploy.
6. The policy watcher won't check these vendors until they are added to its own database.

This package is not in the deploy runbook, because the brief ruled out editing it.

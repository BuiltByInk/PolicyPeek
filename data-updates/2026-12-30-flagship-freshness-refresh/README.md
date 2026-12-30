# Flagship freshness refresh, 30 December 2026

**Held. Not applied to any database, and the live site is unchanged.** `apply.sql` re-dates 20 high-traffic cards that were last
checked between 3 September and 18 November, and fixes the wording or sources on the ones that had gone stale. **It changes no verdicts.**

Two cards were left out because a new date would have been misleading. They need your decision, below.

## Decisions for Elliot

### 1. Stability AI: the verdict looks wrong

The card says "Policy unclear" (`unrated`) and cites an old Dream Studio policy (`stability.ai/ds-pp`), which doesn't mention training.
Stability AI's company privacy policy (effective 30 September 2026, https://stability.ai/privacypolicy) says:

> To conduct research and development, including to train, fine-tune, and evaluate machine learning models. When we use your Inputs and Outputs to train our models, you can opt-out of our use of this personal data for these training purposes.

It also says "you can opt-out from your Account Settings". Its terms (effective 31 July 2025) say the same.

- **Proposed:** `unrated` → `compliant_with_caveats` (trains by default, you can opt out), citing the company policy and terms.
- **Why it isn't in `apply.sql`:** the card is named "Stability AI (DreamStudio)". The company policy names Brand Studio, Stable Audio
  and the API, not DreamStudio, and the Dream Studio policy is still online. You need to decide which product the card is about.
- **My recommendation:** rate Stability AI as a company, rename the card, and make the change in its own package.

### 2. remove.bg: the product appears to have moved to Canva

The home page and the terms page now redirect to Canva, with `remove_bg_sunsetting` in the address. The terms redirect goes to a Canva help
page called "removebg-migrated-to-canva". Canva refused our browser, so we couldn't read what it says. The old privacy policy is still online and still has
the quoted training line, so nothing on the card is misquoted.

- **My recommendation:** check the redirect in a normal browser. If it is closed, retire the card or point it at Canva. Don't re-date it.

### 3. JetBrains: no change proposed, but its two pages pull apart

- The AI terms (new version, 15 December 2026) say inputs and outputs won't train language models "unless You expressly agree to it."
- The data collection notice says that on the free Non-commercial licence, collection of code-related data, including full prompts, is on
  "by default based on our legitimate interest", and can be used for "training AI models".

The verdict stays `compliant_with_caveats`, because the notice is the specific page and the card is rated on that licence. The new card text
shows both statements. Asking JetBrains would settle it.

## What `apply.sql` changes

All 20 cards get today's check date, and every stored quote was found again on the live page and re-dated.

| Tool | Last checked | What else changes |
|---|---|---|
| GitHub Copilot | 24 Oct | New text and sources. GitHub's docs now name Copilot Max too, exempt students and teachers, and give the exact opt-out setting. Replaces two blog links we couldn't open |
| Figma | 4 Nov | **Card was incomplete.** Training is also on by default on the paid Professional plan. The old text only mentioned Starter, and labelled Organization and Enterprise "Paid plans" |
| Grammarly | 9 Nov | Setting renamed from "Product Improvement and Training" to "Data Training", and the help page moved. All old quotes were gone. The new page covers training only, and no longer promises that switching it off stops other product improvement. The "no longer than one year" retention claim is not in the current policy, so it is replaced |
| Perplexity | 9 Nov | The old opt-out "quote" was our own paraphrase. Replaced with the page's own steps |
| JetBrains | 28 Oct | New text and sources. The AI terms were replaced and moved |
| Slack | 9 Nov | Only the note about when the pages were read |
| Granola | 15 Oct | Card text unchanged. Two stored opt-out quotes had been reworded, now updated |
| DeepSeek | 24 Oct | Card text unchanged. Adds the missing quote behind "trains by default" |
| Claude | 18 Nov | Dates only. The privacy policy has a new version (10 December 2026), with every quoted line unchanged |
| Notion, Runway, Copy.ai, Ideogram, Lovable, Semrush, Zapier, Poe, Suno, Ahrefs, Mistral | 3 Sep to 4 Nov | Dates only |

## Not included

| Tool | Why |
|---|---|
| OpenAI, Midjourney | Their sites refused the automated browser, so they are **not verified and still stale** |
| Zoom, DeepL | This cloud session's network settings block `zoom.us` and `www.deepl.com`. The vendors may be fine to read |
| Otter | The help page with its opt-out steps refused the browser |
| ElevenLabs, HubSpot, HeyGen | Already refreshed today in `2026-12-30-consistency-and-unrated-audit/`. Two packages can't both update the same card |
| Canva | Last checked 1 December, so under 30 days old |

More detail is in `research/2026-12-30-flagship-freshness-refresh.md`.

## Files

| File | What |
|---|---|
| `before.json` | The 20 cards and their facts as in the catalogue snapshot. Rollback restores this |
| `sources.mjs` | What changes, with the quote behind each fact |
| `evidence/` | The quoted passages with address, read time and page date. `flagged-*` files back the decisions above. `unreadable-pages.json` lists the pages we couldn't use |
| `generate.mjs` | Writes the SQL. Stops if a quote isn't in `evidence/` word for word, or if a verdict would change. `--check` confirms the SQL is current |
| `apply.sql` | Checks all 20 cards first. If any has changed since the review it stops and writes nothing. A second run stops too |
| `verify.sql` | Read-only. 22 results, all must say `ok` |
| `rollback.sql` | Puts everything back. Safe to run twice. Leaves any card edited since |

Test: `node --test scripts/tests/flagship-freshness-refresh-2026-12-30.test.mjs`

## To release (Elliot)

1. Run `apply.sql`, then `verify.sql`, as in section 12 of `DEPLOY_RUNBOOK_2026-12-24_PRIVACY_AS_CODE.md`. It can go before or after the
   other held packages of 29 and 30 December.
2. Ask an agent to refresh the catalogue snapshot. In the same change, update the site pages that still use the old Grammarly setting name,
   JetBrains terms address or GitHub blog links. The research note lists them.
3. Merge that when CI is green, then deploy the site.

# Remaining freshness refresh, 30 December 2026

**Held. Not applied to any database, and the live site is unchanged.** `apply.sql` updates 24 of the oldest cards from the
vendors' live pages. 23 keep their verdict. **One verdict change is proposed: Stability AI, from "Policy unclear" to
`compliant_with_caveats`.**

## Decisions for Elliot

### 1. Stability AI: `unrated` → `compliant_with_caveats` (in `apply.sql`)

Confirmed live. The company privacy policy (effective 30 September 2026, https://stability.ai/privacypolicy) lists this use of your data:

> To conduct research and development, including to train, fine-tune, and evaluate machine learning models. When we use your Inputs and Outputs to train our models, you can opt-out of our use of this personal data for these training purposes.

The terms (also effective 30 September 2026) say the same. The privacy center gives the steps: turn off "Training: Improve the Model for Everyone".

- **The card is renamed** from "Stability AI (DreamStudio)" to "Stability AI", because DreamStudio appears to have become Brand Studio:
  `dreamstudio.ai` and `dreamstudio.stability.ai` both redirect permanently to `brandstudio.com`, and the company policy names Brand Studio.
  The old DreamStudio policy is still online and doesn't mention training. The new card text says both things.
- **"On by default" is our reading.** The pages describe training and how to turn it off. None says "on by default" outright.
- **Plans:** no page says which plans have the opt-out, so that fact stays unclear. It will add one warning to the consistency check.
- **To drop it:** remove `stability.ai` from `CHANGES` and `VERDICT_CHANGES` in `sources.mjs` and from `before.json`. The test expects it,
  so ask an agent.

### 2. remove.bg: keep the card, with a sunset note (not in `apply.sql`)

- The home, pricing, terms, help and blog pages all redirect to Canva with `remove_bg_sunsetting` in the address. The API page redirects
  to Leonardo.Ai, which publishes a guide called "Migrate from the remove.bg API to Leonardo.Ai".
- Canva refused our browser, so **we have not read the official notice**. Third-party reports, not vendor pages, say the standalone
  service closed on 1 December 2026: [AlternativeTo](https://alternativeto.net/news/2026/9/end-of-an-era-remove-bg-shuts-down-standalone-service-and-moves-to-the-canva-ecosystem/), [Photoroom](https://www.photoroom.com/blog/remove-bg-shutting-down).
- The remove.bg privacy policy (16 July 2025) is still online, still has the training line and still offers no training opt-out.

**Recommendation: keep it as `not_compliant` and add a sunset note.** People who already uploaded photos still need the answer, and the
policy is still published. There is also no "inactive" state in the catalogue today, so marking it inactive would need a schema and site change.
Suggested note, once someone has opened the Canva help page in a normal browser:

> remove.bg now sends visitors to Canva. This rating covers remove.bg's own privacy policy, not Canva's. See Canva's card for Canva.

Retire the card if the privacy page goes offline too. The card was not re-dated.

## What `apply.sql` changes

All 24 get today's check date. "Dates only" means the stored quotes were found again word for word.

| Tool | Last checked | What else changes |
|---|---|---|
| Stability AI | 3 Sep | Verdict, name, text and sources, as above |
| Bolt.new | 28 Oct | Policy changed 2 December. **The 30-day deletion promise is gone**, now "a reasonable period". Adds the opt-out steps, which cover every plan, and that Bolt may license de-identified datasets to others unless you opt out |
| Kling AI | 10 Nov | Terms replaced 18 December, same training and opt-out wording. The privacy policy page loaded with no text, so the card no longer cites or describes it |
| Venice AI | 18 Nov | Both policies changed. Adds that outside providers in Anonymous mode "may store, retain, or use" prompts, that audio is stored temporarily too, and caching of up to 24 hours |
| tl;dv, Frase, Writesonic | 24 Oct | Our quotes stopped mid-sentence and dropped a limit. The full sentence is now shown |
| Duck.ai, Mailchimp, VEED | 10 to 18 Nov | Policy or check dates in the text. Mailchimp's terms are new (18 December), with the quoted lines unchanged |
| Base44 | 24 Oct | Both source addresses moved |
| You.com | 22 Nov | Retention note replaced with the policy's own words |
| HancoCyber, Tabnine, Photoroom, Buffer, Moises, Pictory, Pika, Luma, Abacus.AI, Fireflies, Monday.com, Amazon Q | 18 Sep to 21 Nov | Dates only |

## Not included

37 cards were in scope. 24 are above, and remove.bg is covered in decision 2.

| Tool | Why |
|---|---|
| OpenAI, Midjourney, Zendesk, Meshy | Their sites refused the automated browser. **Not verified, still stale** |
| Otter, Miro | The privacy pages load, but the help pages behind the card's opt-out or AI details refused the browser |
| DeepL, Kimi, Zoom, Microsoft Copilot | This cloud session's network settings block their pages. The vendors may be fine to read |
| n8n, Kagi | Already refreshed today in `2026-12-30-quote-source-fixes/` |

`evidence/unreadable-pages.json` lists each page and what happened. No bot check was worked around.

## Noticed, not changed

- **Venice:** its terms promise that outside text-model providers won't train on your content. Its new privacy policy says Anonymous mode
  providers may "use" prompts under their own policies. The verdict rests on the terms. Asking Venice would settle it.
- **HancoCyber:** its policy now also covers a cost calculator that "generates its reports". The daily recheck looks for words like
  "generat", so it could move this card to "Policy unclear".
- **Bolt.new:** accounts managed by an organisation are excluded unless its admin turns training on. The "business plan differs" fact is still unclear.
- **Amazon Q:** the page still says free-tier content may be used for model training, with an opt-out. The card stays "company-wide policy" by rule.

## Files

| File | What |
|---|---|
| `before.json` | The 24 cards and their facts. Matches both `tools.json` on `main` and the live D1 export in PR #227. Rollback restores this |
| `sources.mjs` | What changes, with the quote behind each fact |
| `evidence/` | The quoted passages with address, read time and page date. `flagged-*` files back the decisions above |
| `generate.mjs` | Writes the SQL. Stops if a quote isn't in `evidence/` word for word, or if any verdict but Stability AI's would change. `--check` confirms the SQL is current |
| `apply.sql` | Checks all 24 cards first. If any has changed since the review it stops and writes nothing. A second run stops too |
| `verify.sql` | Read-only. 27 results, all must say `ok` |
| `rollback.sql` | Puts everything back. Safe to run twice. Leaves any card edited since. The changelog keeps a record of the verdict change |

Test: `node --test scripts/tests/remaining-freshness-refresh-2026-12-30.test.mjs`

## To release (Elliot)

1. Run `apply.sql`, then `verify.sql`, as in section 12 of `DEPLOY_RUNBOOK_2026-12-24_PRIVACY_AS_CODE.md`. The live API shows the new
   Stability AI verdict straight away. It can go in any order with the other 29 and 30 December packages.
2. Ask an agent to refresh the catalogue snapshot. In the same change, update `does-runway-train-on-your-data.md` in
   `frontend/src/guides/`, which calls Stability AI "Policy unclear" and links the DreamStudio policy.
3. Merge that when CI is green, then deploy the site.

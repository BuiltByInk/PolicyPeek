# 29 November 2026: add Miro (miro.com), rated on the Free plan

**Held for the steward's wording check, then Elliot's explicit yes.** No merge, deploy or D1 write until both are given.

Ruling (Elliot, 29 Nov 2026): Miro using customer data, including de-identified data, to "improve AI features" **counts as training**. Miro's own wording that this is not training does not override the ruling.

Existing state checked 29 Nov 2026: `miro.com` is not in `frontend/data/tools.json` on `main` (69 tools / 68 rated). `https://getpolicypeek.com/tools/miro.com/` returned a client error to a web fetch, which fits it not existing (it was a 404 on 23 Nov). So this is a new tool, not an update.

Apply `apply.sql` at deploy time (before any `scripts/refresh-site.mjs` run, which regenerates tools.json from D1), then `verify.sql`. It is one guarded INSERT for `miro.com` (`manual_override=1`, `opt_out_available=1`, `auto_published=0`). The tools count goes from 69 to 70 (rated 68 to 69). If another catalog PR lands first, rebase and move the counts in the two seo tests and in `verify.sql`. Validated only on a scratch SQLite built from `backend/schema.sql` plus migrations and seeded from `main`'s tools.json: count 70, row ok, safe to run twice. Not run against D1, local or remote.

## Card

- **Name:** `Miro`. The legal pages title the product "Miro" (with "Miro's Service" and "AI Features"). "Miro AI" only appears on the help pages.
- **Verdict:** `compliant_with_caveats` (**Trains by default, you can opt out**), rated on the Free plan. Added to the business category.
- **`gdpr_mentioned`: true.** The Privacy Policy body cites "article 46(2)(c) GDPR".
- **`data_retention`:** from the Privacy Policy, s.4. No fixed period: Services Data, which includes AI interaction data, is kept "for as long as necessary".

### Quotes in the summary

| Quote | Source | Printed date | How read |
|---|---|---|---|
| "If your use of Miro’s Service is not through a subscription to a Miro enterprise plan (e.g. if you are on a free, starter, business, or equivalent plan), and Miro seeks to use your Input and Output for improving its AI Features, including for training or fine tuning underlying models, Miro will provide you with reasonable means to object to such use." | AI Terms, https://miro.com/legal/ai-features-addendum/ | Effective date: July 17, 2024 | Matches the 23 Nov snapshot text in the brief and the 29 Nov web fetch (curly ’ kept) |
| "Miro will remove direct identifiers when using Input and Output to improve AI Features consistent with industry standards." | AI Terms | July 17, 2024 | Same |
| "Starting February 3, 2025, we will collect AI interaction data from Free Plan users to improve Miro AI features like AI summaries, diagrams and sidekicks." | Help: Miro AI quality improvements | **none printed** | **Undated web-fetch transcription, no local snapshot.** The 29 Nov fetch confirmed the sentence up to "…Miro AI features" and then truncated it. The ending is the steward's 23 Nov transcription. |
| "Admins on a free Plan can disable data collection any time." | Help: Miro AI quality improvements | **none printed** | Undated web-fetch transcription, 29 Nov; matches 23 Nov |

### Notes (our own words in the summary)

Free-plan admin toggle. Starter/Business current practice not stated on any published page. Enterprise is consent first and consent can be withdrawn (tier note, not a second badge). Guests and Visitors on paid and Education plans are excluded. The Trust Center's "opted-in" wording conflicts with the help article's Free-plan default. Miro's help says it doesn't use AI interactions to train or fine-tune models. Improvement with de-identified data still counts as training (29 Nov ruling).

### Wording discrepancy for the steward

On 23 Nov the help lines were transcribed as "Miro doesn't use AI interactions to train or fine-tune models." On 29 Nov the fetch returned "Miro does not use AI interactions to train or fine-tune models." That is either a page edit or fetch normalisation. That is why the card paraphrases this line rather than quoting it.

## Draft answer and FAQ for steward wording (not in `toolOverrides.ts`; not approved)

- **Answer:** "Yes, on the Free plan, unless an admin turns it off. Miro says it collects AI interaction data from Free plan users to improve its AI features, and a Free plan admin can disable that collection. PolicyPeek counts this as training. Enterprise customers are asked for consent first."
- **Q: Can I stop Miro using my data for AI?** "On the Free plan, an admin can disable AI data collection at any time; Miro says data from that point on is not used to improve AI features. Miro's AI Terms say non-enterprise customers will be given reasonable means to object. Enterprise customers must opt in, and can withdraw consent."
- **Q: Does Miro say this is training?** "No. Miro's help pages say it does not use AI interactions to train or fine-tune models, and its Trust Center says only opted-in data is used. PolicyPeek treats using your data, including de-identified data, to improve AI features as training, so the Free plan is rated 'Trains by default, you can opt out'."

## Still needs approval

1. Steward: summary wording, the help-line transcriptions (undated, no snapshot), and the draft answer/FAQ.
2. A browser read and saved snapshot of the two help articles, if the steward wants a string-match.
3. Elliot: an explicit yes before merge or any D1 write.

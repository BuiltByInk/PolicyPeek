# Wave 8c vendor cards: creative, voice and writing AI, 27 December 2026

> **Update, 27 December 2026: this package is live.** The text below was written before it was applied.

**HELD.** 16 new cards from a brief of 20 vendors. Nothing has been run on any D1, and the live site is unchanged.

| Vendor | Verdict | Why |
|---|---|---|
| D-ID (d-id.com) | `compliant` | Doesn't train on customer content. |
| Kapwing (kapwing.com) | `compliant` | Doesn't train on customer content or personal data. |
| Beautiful.ai (beautiful.ai) | `compliant` | What you type in is never used to train the AI models. |
| LanguageTool (languagetool.org) | `compliant` | Doesn't train on user content, on any plan. |
| Gamma (gamma.app) | `compliant_with_caveats` | Individual plans train by default, with an opt-out in settings. Team plans don't. |
| QuillBot (quillbot.com) | `compliant_with_caveats` | Trains by default. The only opt-out is in the browser extension. |
| OpusClip (opus.pro) | `not_compliant` | May train on individual users' data. No opt-out. Enterprise is excluded. |
| Hedra (hedra.com) | `not_compliant` | Trains on de-identified data, and on API content. No opt-out. |
| Murf AI (murf.ai) | `unrated` | Rules out training for Enterprise only. |
| Speechify (speechify.com) | `unrated` | Rules out training by its AI providers, not by itself. |
| Submagic (submagic.co) | `unrated` | Policies don't mention training. |
| Hailuo AI (hailuoai.video) | `unrated` | Policies don't mention training. |
| Civitai (civitai.com) | `unrated` | Policies don't say if Civitai trains on what you post. |
| MiniMax (minimax.io) | `shared_domain_unverified` | Several products, each with its own policy. |
| Magnific (magnific.ai) | `shared_domain_unverified` | Now magnific.com. AI tools and stock have different training rules. |
| Freepik (freepik.com) | `shared_domain_unverified` | Now magnific.com, with the same policy as above. |

**No card:** nothing on these four could be read live, so there is nothing to quote.

- **character.ai:** blocked by the browser used for this work. A person needs to open its privacy policy.
- **clipdrop.co:** its privacy policy and terms are Google Docs that ask for a sign-in.
- **play.ht:** the site did not load. Search results say PlayHT closed at the end of 2025. Not confirmed.
- **tome.app:** the address returns "deployment not found". Search results say Tome closed its slides product in April 2025.
  Not confirmed.

None of the 20 was already in `frontend/data/tools.json` or in an earlier package.

## Decide before approving

1. **Freepik and Magnific.** Both addresses now open magnific.com. Its policy says uploads to the AI tools never train AI, but
   that people shown in stock content may have their image or voice used for training. That is a conflict on one domain, so
   both are shared. You may want one card instead of two. Rating the AI tools alone would give `compliant`, although
   the policy also uses prompts and results, but not uploaded images or audio, to improve its services.
2. **QuillBot.** The opt-out is described only for the browser extension, and only with an account. Nothing is described for
   people who use the website. Rating them alone would give `not_compliant`.
3. **Hedra.** Its privacy policy covers data that has been de-identified or anonymized first. Its API terms (June 2024) are broader
   and cover customer content. Business contracts may differ.
4. **OpusClip.** The help page tells people who want more control to contact sales. That isn't counted as an opt-out.
5. **Murf AI.** Its terms use your content "only for providing the Services". Reading that as ruling out training would give
   `compliant`, but Murf's own no-training promise names Enterprise only.
6. **D-ID.** The clearest promise is on a product page. The privacy policy (September 2024) says stored content isn't used for
   training, but lets D-ID anonymize personal data to improve its services. Its Studio privacy notice and licence were not read.
7. **Beautiful.ai.** The help article is broad. The security page is narrower and says "public LLM models". Its terms and
   privacy policy were not read.
8. **Kapwing.** Recordings used for voice cloning are also kept for research and development. The card says so. Its pages give two
   deletion times, 7 days and 30 days, so no figure is recorded. Its AI providers are only guaranteed not to train for Enterprise.
9. **MiniMax.** The MiniMax Agent policy could not be read. A search result said Hailuo's site once promised not to train without
   consent. That page now redirects elsewhere, so the promise isn't used.

## Files

| File | What |
|---|---|
| `sources.mjs` | Facts, exact quotes and URLs. The source for the SQL. Add vendors here. |
| `evidence/` | The lines of each live page that hold a quote. A test checks every quote against them, word for word. |
| `generate.mjs` | Gets the verdicts from `computeVerdict()` and writes the three SQL files. `--check` confirms they are current. |
| `apply.sql` | Adds the cards, their policy facts and tier facts. Stops, writing nothing, if a domain or its `www.` form exists. |
| `verify.sql` | Read-only. 18 results, all must say `ok`. |
| `rollback.sql` | Removes the cards. Keeps any that were edited since. Safe to run twice. |

Unclear and shared cards state no structured policy facts, as in `scripts/build-policy-facts.mjs`.
Tested on local SQLite only: `scripts/tests/new-wave8c-creative-voice-ai-2026-12-27.test.mjs`.

## To release (Elliot)

This package is not in the deploy runbook yet, because this work was limited to its own folder, `research/` and `scripts/tests/`.

1. Apply `backend/migrations/2026-12-24-add-tool-tier-facts.sql` if it is not applied yet.
2. Run `apply.sql`, then `verify.sql`.
3. `node scripts/refresh-site.mjs`, without the deploy option. Expect 16 new tools.
4. In the same PR as the refresh, add the new domains to the structured facts source, to
   `scripts/generate-registry-snapshot.mjs` and to `packages/core/src/registry/catalog-fingerprints.json`, and update tests
   that pin the catalogue size. Names are in `research/2026-12-27-wave8c-creative-voice-ai.md`.
5. Build, run the front-end tests, and deploy.

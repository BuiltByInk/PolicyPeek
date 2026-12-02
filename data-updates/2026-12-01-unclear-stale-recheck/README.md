# Unclear, company-wide and stale verdicts: recheck (1 Dec 2026)

Status: **candidate list only. No proposal, no SQL yet.** Each proposal needs the
vendor's current page read one at a time with Elliot's approval; the first fetch
(Copy.ai) timed out waiting for approval twice on 1 Dec, so nothing has been read.
Nothing applied to D1.

Source of the list: `frontend/data/tools.json` (synced read-only from live D1 on
29 Nov 2026). Live `last_checked_at` may be newer for some rows. Stale = last
checked before 2026-10-17 (more than 45 days before 1 Dec 2026).

| Tool | Domain | Current verdict | Last checked | Why listed | Page to read |
|---|---|---|---|---|---|
| Copy.ai | copy.ai | Policy unclear | 2026-09-03 | unclear, stale | https://www.copy.ai/privacy-notice |
| Jasper | jasper.ai | Policy unclear | 2026-09-03 | unclear, stale | https://www.jasper.ai/legal/privacy |
| Replit AI | replit.com | Policy unclear | 2026-09-03 | unclear, stale | https://replit.com/privacy-policy |
| Stability AI (DreamStudio) | stability.ai | Policy unclear | 2026-09-03 | unclear, stale | https://stability.ai/ds-pp |
| Buffer | buffer.com | Policy unclear | 2026-10-24 | unclear | https://buffer.com/ai-assistant |
| Mailchimp | mailchimp.com | Policy unclear | 2026-11-10 | unclear | https://mailchimp.com/legal/terms/ |
| DeepL | deepl.com | Trains, no opt-out | 2026-10-15 | stale | https://www.deepl.com/en/privacy |
| ElevenLabs | elevenlabs.io | Trains by default, opt-out | 2026-10-15 | stale | https://elevenlabs.io/privacy-policy |
| Granola | granola.ai | Trains by default, opt-out | 2026-10-15 | stale | https://docs.granola.ai/help-center/policies/privacy-policy |
| Ideogram | ideogram.ai | Trains, no opt-out | 2026-10-15 | stale | https://ideogram.ai/legal/privacy |
| Amazon Q Developer | amazon.com | Company-wide policy | 2026-11-21 | company-wide | see note |
| Gemini | google.com | Company-wide policy | 2026-10-22 | company-wide | see note |
| Microsoft Copilot | microsoft.com | Company-wide policy | 2026-11-29 | company-wide | see note |
| v0 | vercel.com | Company-wide policy | 2026-10-25 | company-wide | see note |

**Company-wide note.** Under `computeVerdict()` a policy on a shared domain is a
hard override, and a product-specific source page on that same domain does not
resolve it (Amazon Q precedent, `DECISIONS_NEEDED.md`). So reading these pages
can't move the verdict under current rules. The only route is a policy on the
product's own domain (e.g. v0 on v0.app, if one exists). Changing the rule itself
is Elliot's decision, not this PR's.

**Elliot's ruling, 1 Dec 2026: option (b), no rule change.** For each of the four,
look for a policy on the product's own domain. If one exists and states the
training practice, propose a verdict from it with the quote and URL. If none
exists, the card stays unchanged. Not yet checked: the fetches are waiting on
approval.

**Method for each proposal** (when pages can be read): the vendor's own current
page; an exact quote; the source URL; the plan the card is rated on; the existing
rules in `backend/src/rules.ts`. If the text still doesn't say, the verdict stays
"Policy unclear". Output: `proposed.sql`, a rollback in `backend/rollbacks/`, and a
table (tool, old verdict, proposed verdict, quote, URL), each row approved by
Elliot before anything goes live.

## Findings (all 14 read 1 Dec 2026)

Only one verdict change is proposed (Jasper). v0 needs a decision. Everything else stays as it is.

| Tool | Old verdict | Proposed | Quote (vendor's words) | URL |
|---|---|---|---|---|
| **Jasper** | Policy unclear | **Trains by default, you can opt out** (Creator/Pro) | §7: "Jasper uses Customer Property, including Input and Output, to provide, maintain, and improve the Services, including for the purpose of developing and enhancing Jasper’s artificial intelligence models." §12: "Upon verification, Jasper will cease using your Customer Property for model training and improvement, subject to applicable law." | https://www.jasper.ai/legal/terms |
| **v0** | Company-wide policy | **Re-key to v0.app → Trains by default, you can opt out** (Hobby) | "Such content may also be used by Vercel's models and learning systems to improve our AI Products and provide more accurate and relevant recommendations to our users." "Users can change their opt out of such use and sharing at any time through their Team Settings or by purchasing the appropriate subscription." | https://v0.app/policy |
| Copy.ai | Policy unclear | No change | Lists "To improve, upgrade or enhance our Services;" with no mention of model training | https://www.copy.ai/privacy-notice |
| Replit AI | Policy unclear | No change | "to improve the accuracy of our machine learning technologies such as code generation" (Personal Data; doesn't say user code or prompts) | https://replit.com/privacy-policy |
| Stability AI | Policy unclear | No change | "the use of information collected through the Services will be limited to the purpose of providing the Services" (no training statement) | https://stability.ai/ds-pp |
| Buffer | Policy unclear | No change | FAQ "Does Buffer scrape my content to train the AI?" answers only that text "will be shared with OpenAI" | https://buffer.com/ai-assistant |
| Mailchimp | Policy unclear | No change (same gap you held on 10 Nov) | "We may use your Inputs and Outputs, including Customer Data, for machine learning purposes"; the only setting is a "data analytics" opt-out that never mentions AI | https://mailchimp.com/legal/terms/ |
| DeepL | No opt-out | No change | Free: "to train and improve our neural networks and algorithms" | https://www.deepl.com/en/privacy |
| ElevenLabs | Opt-out | No change | "You can opt out of our use of your personal information at any time by navigating to the 'Data use' menu" | https://elevenlabs.io/privacy-policy |
| Granola | Opt-out | No change (card source now redirects to the docs URL) | "We only use de-identified data to train AI models, which you can opt-out of" | https://docs.granola.ai/help-center/policies/privacy-policy |
| Ideogram | No opt-out | No change | Uses User Input to "improve and develop our products and technology"; no training opt-out | https://ideogram.ai/legal/privacy |
| Gemini | Company-wide | No change: no own domain (gemini.google redirects to gemini.google.com) | | |
| Microsoft Copilot | Company-wide | No change: copilot.com links only to microsoft.com policies | | https://copilot.com/ |
| Amazon Q Developer | Company-wide | No change: no own domain (docs are on aws.amazon.com) | | |

**Jasper caveat:** the opt-out is a right to object by emailing legal@jasper.ai, for UK and EU users only. Same shape as HeyGen (opt-out on request), which is "you can opt out".

**v0 decision:** v0 has its own AI policy on its own domain (v0.app), and on the Hobby (free) plan it trains by default with an opt-out. But the card is keyed on vercel.com, which is in `sharedDomains.ts`, so the hard override keeps it Company-wide whatever the facts. Moving it needs the card re-keyed to v0.app. Options: (1) re-key to v0.app and rate it "Trains by default, you can opt out"; (2) leave as is. No SQL until you choose.

**Files:** `jasper-card-update.sql` (guarded), `verify.sql`, rollback `backend/rollbacks/data-updates/2026-12-01-jasper-recheck.rollback.sql`. Tested apply → verify → rollback on a local SQLite copy of the schema. Nothing run against D1.

## 2 Dec 2026: approved by Elliot, ready to apply (not applied)

**Jasper:** approved. Quotes re-checked against jasper.ai/legal/terms, fetched as consecutive verbatim chunks and rejoined (the fetch tool won't return a long sentence whole). All three are now the full sentences, with the curly apostrophe as on the page. The guard adds `manual_override=0 AND auto_published=0`: if the live row differs, nothing changes, so the rollback's reset to 0 always matches. (The 29 Nov D1 export only has the 4 restored rows, not Jasper.) `business_plan_differs` is now `unclear`: no vendor quote backs a plan difference, and the facts builder requires one.

**v0:** approved re-key. `v0-rekey.sql` moves the same row (same id, history, facts) from vercel.com to v0.app and rates it from v0.app/policy. vercel.com stays on the shared-domain list; no rule change. The watcher keeps v0.app on its recheck hold list (`heldLists.ts`).

**Facts SQL** for both tools is generated by the facts builder (`scripts/build-policy-facts.mjs`), so the regenerated `tools.json` matches exactly.

### Run order (Elliot)
1. policypeek-db: `jasper-card-update.sql`, then `verify.sql`. Every line should print ok.
2. policypeek-db: `v0-rekey.sql`, then `v0-rekey-verify.sql`.
3. policypeek-watcher: `v0-rekey-watch-targets.sql`.
4. Regenerate `frontend/data/tools.json` from D1. In the same PR: `git apply data-updates/2026-12-01-unclear-stale-recheck/after-apply-frontend.patch`, then `node scripts/build-policy-facts.mjs --write`, `node scripts/first-published.mjs`, `node scripts/build-dataset-changelog.mjs`, `node scripts/snapshot-dataset.mjs` (after PR #91).
5. One deploy. The patch adds the redirect `/tools/vercel.com/` → `/tools/v0.app/` and updates the two coding guides, the Mailchimp guide (Jasper row), the coding category and the facts source.

Rollbacks: `backend/rollbacks/data-updates/2026-12-01-jasper-recheck.rollback.sql`, `backend/rollbacks/data-updates/2026-12-02-v0-rekey.rollback.sql`, `workers/policy-watcher/rollbacks/2026-12-02-v0-rekey-watch-targets.rollback.sql`; then revert the regen PR.

**Tested:** apply → verify → rollback for both on local SQLite copies (foreign keys on). A second run stops at the guard. The v0 rollback restores the row exactly (only `updated_at` differs). Watcher add → rollback. Full frontend suite 167/167 on a simulated regen with the patch applied.

**First-published date:** `first-published.mjs` will date v0.app from the regen, not 17 Aug. If you want the old date kept, that's a one-line edit to `first-published.json`.

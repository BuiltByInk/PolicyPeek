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

## Findings so far

| Tool | Old verdict | Proposed | Quote | URL | Read |
|---|---|---|---|---|---|
| Copy.ai | Policy unclear | **No change: still Policy unclear** | Privacy notice (last updated 27 Nov 2023) lists "To improve, upgrade or enhance our Services;" with no mention of AI/ML training; terms (12 Oct 2023) license User Content for "providing, operating, securing, and improving their services", again with no mention of model training. No training opt-in/opt-out described. | https://www.copy.ai/privacy-notice ; https://www.copy.ai/terms-of-service | 2026-12-01 |

Still to read: Jasper (fetch timed out waiting for approval, 1 Dec), then the other 12.
No SQL: no verdict change proposed yet.

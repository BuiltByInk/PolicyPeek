# 13 Dec 2026: Gemini opt-out restored (the 10 Dec re-check was wrong)

**Elliot's request, 13 Dec 2026. PR #109 only.** `apply.sql` has not been run against `policypeek-db` (local or remote).
No badge change: Gemini stays "Company-wide policy" (`shared_domain_unverified`).

## What happened

- The 10 Dec automatic re-check (`pending_checks` #227, 04:01 UTC, auto-approved) changed the live D1 row:
  - `opt_out_available` went from 1 to 0
  - `last_checked_at` became `2026-12-10T04:01:05.726Z`
- No changelog row was written, because the status didn't change.
- The repo still had the 22 Oct values. I read D1 with SELECT queries only on 13 Dec, and Gemini was the only drift across all 73 cards.
- The re-check's own extracted clauses show the opt-out. They include "If this setting is off: Your future chats won't be used to train generative AI models, unless you provide feedback." and "You can stop your future chats from being reviewed to train generative AI models anytime in your Gemini History settings.". It still returned `opt_out_available: false`, so this was an extraction error, not a policy change.
- `pending_checks.raw_fetch` keeps only the first 20,000 characters, so the stored copy doesn't show those sentences. The extractor did see them, because they appear in its `relevant_clauses`.

## Deciding quote

From https://support.google.com/gemini/answer/13594961 (Gemini Apps Privacy Hub, last updated 2 Dec 2026), read live 13 Dec 2026:

> "If History is off and you don't submit feedback, Google also does not use your future chats to train generative AI models."

Also on the page: "Google uses the content of your chats to train generative AI models." Older wording called the setting
"Gemini Apps Activity" or "Keep Activity"; it is now "History". Both sentences are recorded as a dated row in
`data-updates/2026-11-30-structured-facts/web-evidence.json` (origin `web-fetch-2026-12-13`).

## Files

| File | Target | Status |
|---|---|---|
| `apply.sql` | policypeek-db: `opt_out_available` 0 → 1 for google.com, guarded on the exact 10 Dec row | **Held** |
| `verify.sql` | policypeek-db, read-only | Run after `apply.sql` |
| `backend/rollbacks/data-updates/2026-12-13-gemini-opt-out-restore.rollback.sql` | policypeek-db | Guarded |

## Repo side (PR #109)

- **Not synced:** `opt_out_available` stays `true` in `tools.json` and `tools.generated.json`. The 10 Dec `false` is the error.
- **Synced:** `last_checked_at` is `2026-12-10T04:01:05.726Z` (the re-check did run), so the repo matches D1 after `apply.sql`.
  - `policy_facts.last_verified_at` follows it, to 2026-12-10, through `build-policy-facts.mjs --write`.
  - The unpublished 13 Dec dataset snapshot on this branch was regenerated. Only the Gemini row changed.

## Follow-up (not done here)

The extractor marked a clearly described opt-out as false. It's worth checking `backend/src/extraction.ts`'s
`opt_out_available` rule against "If this setting is off ... unless you provide feedback" wording. That's a Backend Agent
change and needs its own decision.

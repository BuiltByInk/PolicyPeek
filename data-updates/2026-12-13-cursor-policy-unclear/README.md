# 13 Dec 2026: Cursor card → "Policy unclear"

**Elliot's decision, 13 Dec 2026. PR only.** Nothing here has been run against `policypeek-db` (local or remote).
The SQL was exercised only on a throwaway in-memory SQLite built from `backend/schema.sql` and seeded from main's
`tools.generated.json` (see "Tested" below).

## Why

Cursor's current pages:

- https://docs.grok.com/build/agents-window/help/security-and-privacy/privacy (last updated 9 Dec 2026)
- https://cursor.com/data-use (last updated 3 Sep 2026)

Read 13 Dec and again 15 Dec 2026, same wording both days (dated rows in
`data-updates/2026-11-30-structured-facts/web-evidence.json`, origins `web-fetch-2026-12-13` and `web-fetch-2026-12-15`).

1. Privacy Mode stops training: "Privacy Mode ensures your code is never used for training by Grok Build or other AI model providers."
2. With Privacy Mode off, Cursor may train: "If you choose to turn off “Privacy Mode”: we may use and store codebase data, prompts, editor actions, code snippets, and other code data and actions to improve our AI features and train our models."
3. Privacy Mode is on by default for teams and Enterprise: "For teams, Privacy Mode is enabled by default for all team members." / "Privacy Mode is on by default for Enterprise teams." (docs.grok.com; the data-use page doesn't state defaults).

Neither page says whether Privacy Mode starts on or off for individual Free/Pro users, so "Trains by default, you can
opt out" can't be sourced. `rules.ts` gives `unrated` ("Policy unclear", the value the 8 other unclear cards store) when
`trains_on_user_data` is NULL. The opt-out stays: `opt_out_available` remains 1.

## Files

| File | Target | Status |
|---|---|---|
| `apply.sql` | policypeek-db: cursor.com `tools` row + its `tool_policy_facts` row, guarded, one batch | **Held** |
| `verify.sql` | policypeek-db, read-only | Run after `apply.sql` |
| `rollback.sql` | policypeek-db, guarded on the exact post-apply rows | Held |
| `windsurf-summary.sql` | policypeek-db: the pending Windsurf summary line from PR #109, guarded. **Separate and optional.** | Held |

## What changes in D1

| Column | Live now (13 Dec read) | After |
|---|---|---|
| `compliance_status` | `compliant_with_caveats` | `unrated` (Policy unclear) |
| `trains_on_user_data` | 1 | NULL |
| `opt_out_available` | 1 | 1 (unchanged) |
| `summary` | 9 Nov text (names Cursor Settings and cursor.com/help) | New text (PR body) |
| `name` | `Cursor` (rename.sql not run) | `Grok Build desktop app (formerly Cursor)` |
| `source_urls` | help page + data-use (sources.sql not run) | docs.grok.com + data-use |
| `last_checked_at` | 2026-11-09T11:53:00.000Z | 2026-12-15T12:00:00.000Z |
| `manual_override` | 1 | 1 |
| `compliance_changelog` | | one row `compliant_with_caveats → unrated`, written by `trg_tools_changelog_on_update` (no manual INSERT, it would duplicate) |
| `tool_policy_facts` | trains `yes`, Cursor Settings opt-out, help page, 2026-11-09 | trains `unclear`; opt-out method, ZDR and plan fields `unclear`/NULL; source docs.grok.com; 2026-12-15; evidence `{}` |

The facts row follows the existing rule in `scripts/build-policy-facts.mjs`: an unrated card carries all four fields as
"unclear" and no quotes (same as the other 8 unrated cards). That is why the facts row drops the opt-out method. The
opt-out itself stays on the card (`opt_out_available = 1`), in the summary, and on the page ("Opt-out available? Yes").

### Guards

Every UPDATE repeats its guard in its WHERE clause. A failed guard SELECT calls `json('GUARD FAILED ...')`, which errors,
so the whole file rolls back (wrangler D1 runs a file as one batch).

- **tools:** the exact 9 Nov summary, verdict, flags, `manual_override = 1` and `last_checked_at`.
  - Two held packages may or may not have run before this, so for those two columns only, the guard accepts both states:
    - `name`: `Cursor` or the 2 Dec rename.
    - first source: the old help page or docs.grok.com.
  - The UPDATE sets both to their approved values, so this file **supersedes** `2026-12-02-cursor-grok-build-rename/rename.sql`
    and `2026-12-13-cursor-sources/sources.sql` for the tools row. Don't run them afterwards (their guards would stop anyway).
  - The watcher file `2026-12-02-cursor-grok-build-rename/watch-targets.sql` (policypeek-watcher) is separate and still applies.
- **tool_policy_facts:** trains `yes`, opt-out scope `unclear`, and either the 9 Nov row (help page) or the 13 Dec row
  (data-use) if the regenerated structured-facts `apply.sql` was run.

### Rollback

- Restores the verdict, `trains_on_user_data`, summary and `last_checked_at`.
- Keeps the approved name and sources, because the old help URL now 302s.
- Puts the facts row back to main's 13 Dec row.
- The trigger logs the reverse change as a second changelog row.

## Order (each remote step needs Elliot's explicit yes)

1. `apply.sql`, then `verify.sql`. Every check says `ok`.
2. Optional: `windsurf-summary.sql`. The last `verify.sql` line then says `ok`.
3. `node scripts/refresh-site.mjs`. The PR's `tools.json` and `tools.generated.json` already match the result.
   - If step 2 is skipped, the refresh will show the Windsurf summary reverting.

## Repo side (this PR)

- `tools.json`: Cursor is unrated, `trains_on_user_data: null`, has the new summary, and `last_checked_at` is 2026-12-15.
  Windsurf has the PR #109 proposed summary.
- `tools.generated.json` mirrors D1 as it will be after steps 1 and 2. It is main's 13 Dec D1 mirror with only the
  Cursor row and the Windsurf summary changed. The other held items (Gemini, ElevenLabs, Grammarly, Windsurf facts) still
  show their live D1 values.
- Facts were rebuilt with `node scripts/build-policy-facts.mjs --write`.
- New dataset snapshot `policypeek-2026-12-15.{json,csv}`. The 13 Dec snapshot is already live, so it isn't touched,
  and the version moved because the pages were re-read on 15 Dec.
- `dataset-changelog.json` was regenerated.

## Tested (scratch SQLite only)

- Seeded with both possible live states (name `Cursor` + old help source, and renamed + docs.grok.com).
- `apply.sql` succeeded on both, and `verify.sql` printed ok on every check.
  - Counts: 28 / 18 / 14 / 9 unrated / 3 / 1.
  - Facts: 42 yes / 18 no / 13 unclear.
- A second `apply.sql` stopped at the guard.
- A one-character summary drift stopped at the guard with nothing changed.
- `rollback.sql` restored the card, wrote the reverse changelog row, and stopped when run a second time.
- `windsurf-summary.sql` applied once and stopped on a re-run.

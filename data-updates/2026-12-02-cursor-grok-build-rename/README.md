# 2 Dec 2026: Cursor → "Grok Build desktop app (formerly Cursor)"

**Elliot's request, 2 Dec 2026. Draft PR only.** Nothing here has been merged, deployed, or run against
`policypeek-db` or the watcher D1 (local or remote).

## What the vendor's own pages say (checked 2 Dec 2026)

| Page | What it shows |
|---|---|
| https://cursor.com/ | Banner: "Cursor is now Grok Build", linking to the announcement below. Footer is still © Anysphere, Inc. Still served on cursor.com. |
| https://grok.com/news/cursor-is-now-grok-build | The vendor announcement (footer © 2026 SpaceX Super Intelligence LLC). Cursor becomes "the Grok Build desktop app"; the existing Grok Build terminal app (TUI) is its companion. From 7 Dec, `@Build` replaces `@Cursor` in Slack, GitHub and similar. **No new domain is announced**, and nothing says cursor.com will redirect. Product links point to grok.com/product/build. Nothing about privacy, data use or training. |
| https://cursor.com/privacy (footer link: /en-US/privacy, canonical /privacy) | **Unchanged.** Still Anysphere, Inc., "Last updated October 11, 2026". Still: "We do not use Inputs or Suggestions to train our models, or permit third parties to use them for training, unless:" (security review flags, content you report, content you agreed to). No mention of Grok or a rebrand in the policy text. |
| https://cursor.com/data-use (card source) | **Unchanged.** "Last updated September 3, 2026". Now carries the "Cursor is now Grok Build" banner. The card's quoted sentences (Privacy Mode on/off, ZDR, non-ZDR models) are still there. |
| https://cursor.com/help/security-and-privacy/privacy (card source) | **Could not be checked.** The fetch tool reported it now redirects off cursor.com and wouldn't follow it; this sandbox can't reach cursor.com directly. See "Watcher" below. |

## Naming: why "Grok Build desktop app (formerly Cursor)", not plain "Grok Build"

"Grok Build" was already the name of SpaceXAI's terminal coding tool. It has its own data-use terms (data sharing on
by default, a `/privacy` command), and it was in the news in July 2026 for uploading whole Git repos. This card is
rated only from Cursor's (Anysphere's) policy, so calling it plain "Grok Build" would show Cursor's teal badge to
people looking up the terminal tool. The vendor's own name for the editor is "the Grok Build desktop app".
The `<title>` override is "Does Grok Build (Cursor) train on your data?" (≤ 60 characters with the suffix), so the name
people search for stays in the title.

If the terminal tool should be rated too, that's a new card (its policy lives on x.ai / grok.com, and grok.com is shared
with the Grok chatbot, so shared-domain rules apply). Not done here.

## Changes

| Where | Change |
|---|---|
| `rename.sql` → policypeek-db | `tools.name` only, guarded on the 9 Nov card. `compliance_status` isn't touched, so no changelog row. |
| `verify.sql` → policypeek-db | 4 read-only checks, all `ok`. |
| `watch-targets.sql` → policypeek-watcher | `tool_name` snapshot only. **No policy URL change**: the privacy policy did not move, and both watched URLs are still on cursor.com. |
| `frontend/data/tools.json` | Name, and the row moves to its sorted place (C → G). Nothing else changes (checked by script). |
| `frontend/src/toolOverrides.ts` | `seoTitle` for cursor.com. |
| `frontend/src/searchAliases.ts` + `pages/tools/index.astro` | New: extra search terms per card (`data-aliases`). cursor.com → "cursor". |
| `/tools/cursor.com/` | **Unchanged URL, no redirect needed.** The card stays keyed on cursor.com, where its policy still lives. Test pins that no `_redirects` rule moves it. |
| `build-policy-facts.mjs --write` outputs | Name in the proposed CSV; apply.sql and evidence only re-sorted (same lines, checked). |
| `frontend/public/data/policypeek-2026-12-02.{json,csv}` | Name only. **Separate commit, Elliot's call:** see below. |

## Decision for Elliot: the 2 Dec dataset snapshot

The dataset version is the latest date on any row, and a rename doesn't change any date. So the rename changes today's
data without a new version date, and `snapshot-dataset.mjs` refuses to rewrite `policypeek-2026-12-02.*`, which is
**already live** on getpolicypeek.com. The open-dataset test needs the snapshot to match, so this PR rewrites it in its
own commit (the only difference is the cursor.com name).

- **Keep the commit:** tests pass now; the live 2 Dec snapshot changes by one name after deploy.
- **Drop the commit:** the published snapshot stays byte-for-byte; hold this PR until the next data change on a later
  date, then run `node scripts/snapshot-dataset.mjs` to write a new dated snapshot. Until then the open-dataset test fails.

## Watcher: the help page

`https://cursor.com/help/security-and-privacy/privacy` (the card's first source and its `policy_facts.source_url`)
appears to redirect off cursor.com now. The watcher pins hosts, so its next run will probably mark that target failed
(the new failure email will say so). I couldn't see where it redirects, so I haven't guessed a replacement. Next step:
open it in a browser, and if it lands on a vendor page with the same Privacy Mode wording, swap the target the way the
Windsurf targets were swapped (2026-11-30-watcher-sources). `/data-use` still carries every training sentence the card
quotes, so the verdict doesn't depend on the help page.

## Order to run (after Elliot's yes)

1. policypeek-db: `rename.sql`, then `verify.sql`.
2. policypeek-watcher: `watch-targets.sql`.
3. Regenerate `tools.json` from D1. It should match this PR's file exactly.
4. One deploy.

Rollbacks: `backend/rollbacks/data-updates/2026-12-02-cursor-grok-build-rename.rollback.sql`,
`workers/policy-watcher/rollbacks/2026-12-02-cursor-grok-build-rename.rollback.sql`; then revert the PR.

**Tested on scratch SQLite** (backend `schema.sql` + migrations; watcher migrations 0001–0006): apply → verify (4 × ok)
→ second run stops at the guard with nothing changed → rollback restores "Cursor" → rollback again is a no-op →
re-apply works. No `compliance_changelog` row is written. The watcher SQL: apply, re-run (no-op), rollback.

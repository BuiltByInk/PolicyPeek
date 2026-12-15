# 2 Dec 2026: Cursor → "Grok Build desktop app (formerly Cursor)"

> **Superseded for policypeek-db (15 Dec 2026):** `data-updates/2026-12-13-cursor-policy-unclear/apply.sql` sets the name
> together with the Policy unclear change. Don't run `rename.sql` after it. `watch-targets.sql` (policypeek-watcher) still applies.

**Elliot's request, 2 Dec 2026. Draft PR only.** Nothing here has been merged, deployed, or run against
`policypeek-db` or the watcher D1 (local or remote).

## What the vendor's own pages say (checked 2 Dec 2026)

| Page | What it shows |
|---|---|
| https://cursor.com/ | Banner: "Cursor is now Grok Build", linking to the announcement below. Footer is still © Anysphere, Inc. Still served on cursor.com. |
| https://grok.com/news/cursor-is-now-grok-build | The vendor announcement (footer © 2026 SpaceX Super Intelligence LLC). Cursor becomes "the Grok Build desktop app"; the existing Grok Build terminal app (TUI) is its companion. From 7 Dec, `@Build` replaces `@Cursor` in Slack, GitHub and similar. **No new domain is announced**, and nothing says cursor.com will redirect. Product links point to grok.com/product/build. Nothing about privacy, data use or training. |
| https://cursor.com/privacy (footer link: /en-US/privacy, canonical /privacy) | **Unchanged.** Still Anysphere, Inc., "Last updated October 11, 2026". Still: "We do not use Inputs or Suggestions to train our models, or permit third parties to use them for training, unless:" (security review flags, content you report, content you agreed to). No mention of Grok or a rebrand in the policy text. |
| https://cursor.com/data-use (card source) | **Unchanged.** "Last updated September 3, 2026". Now carries the "Cursor is now Grok Build" banner. The card's quoted sentences (Privacy Mode on/off, ZDR, non-ZDR models) are still there. |
| https://cursor.com/help/security-and-privacy/privacy (card source) | **Redirects off cursor.com** (fetch tool wouldn't follow it; this sandbox can't reach cursor.com directly). No longer watched: see "Watcher" below. |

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
| `watch-targets.sql` → policypeek-watcher | `tool_name` snapshot; **adds** https://cursor.com/privacy; **retires** the help page (`active = 0`). /data-use stays. See "Watcher" below. |
| `frontend/data/tools.json` | Name, and the row moves to its sorted place (C → G). Nothing else changes (checked by script). |
| `frontend/src/toolOverrides.ts` | `seoTitle` for cursor.com. |
| `frontend/src/searchAliases.ts` + `pages/tools/index.astro` | New: extra search terms per card (`data-aliases`). cursor.com → "cursor". |
| `/tools/cursor.com/` | **Unchanged URL, no redirect needed.** The card stays keyed on cursor.com, where its policy still lives. Test pins that no `_redirects` rule moves it. |
| `build-policy-facts.mjs --write` outputs | Name in the proposed CSV; apply.sql and evidence only re-sorted (same lines, checked). |
| `frontend/public/data/policypeek-2026-12-02.{json,csv}` | **Not changed** (byte-identical to main). See "Dataset snapshot" below. |
| `frontend/tests/open-dataset.test.mjs` | Latest may differ from this version's snapshot by display name only. See below. |

## Dataset snapshot (Elliot's ruling, 2 Dec 2026)

Published dated snapshots are immutable. `policypeek-2026-12-02.{json,csv}` is already live and stays byte for byte
as published. The dataset version is the latest date on any row, and a rename changes no date, so until the next data
change the latest `/data/policypeek.*` files say "Grok Build desktop app (formerly Cursor)" while the 2 Dec snapshot
says "Cursor". The rename lands in the next dated snapshot (`node scripts/snapshot-dataset.mjs` after the next data
change on a later date).

The open-dataset test now accepts exactly that. It requires the same version date, identical metadata and CSV header,
the same set of domains, and every non-name field equal per domain. The only allowed differences are a renamed tool's
name and the row reordering the new name causes. It also checks that the served snapshot is the committed file. A
unit test pins that a verdict change, a new version date or an added tool still fail.

The first attempt rewrote the snapshot (501fdfc). It's undone by a revert commit, not a force-push (the charter bans
force-pushes).

## Watcher (Elliot's ruling, 2 Dec 2026)

`cursor.com/help/security-and-privacy/privacy` now redirects off cursor.com, so the watcher stops fetching it.
https://cursor.com/data-use carries every sentence the card quotes and stays watched. https://cursor.com/privacy is
**added**: the watcher had never watched it, because targets are seeded from the card's `source_urls`, which list only
the help page and /data-use. After `watch-targets.sql`:

| Target | active |
|---|---|
| https://cursor.com/data-use | 1 (unchanged) |
| https://cursor.com/privacy | 1 (new; pinned_host cursor.com, no extra_hosts) |
| https://cursor.com/help/security-and-privacy/privacy | 0 (retired, history kept, same as Windsurf) |

The help page is retired only if /data-use is an active target, so the card is never left unwatched. Not checked with
the watcher's user agent or robots group from Cloudflare egress; the first watcher run after approval is the real test
for /privacy.

**Not changed (card side):** the card's `source_urls` and `policy_facts.source_url` still name the help page. Changing
public sources is a separate card update. Re-seeding the watcher won't bring the help target back: the seeder's upsert
only refreshes card_status and tool_name, never `active`.

## Order to run (after Elliot's yes)

1. policypeek-db: `rename.sql`, then `verify.sql`.
2. policypeek-watcher: `watch-targets.sql`.
3. Regenerate `tools.json` from D1. It should match this PR's file exactly.
4. One deploy.

Rollbacks: `backend/rollbacks/data-updates/2026-12-02-cursor-grok-build-rename.rollback.sql`,
`workers/policy-watcher/rollbacks/2026-12-02-cursor-grok-build-rename.rollback.sql`; then revert the PR.

**Tested on scratch SQLite** (backend `schema.sql` + migrations; watcher migrations 0001–0006): apply → verify (4 × ok)
→ second run stops at the guard with nothing changed → rollback restores "Cursor" → rollback again is a no-op →
re-apply works. No `compliance_changelog` row is written. Watcher SQL (migrations 0001–0006, seeded like
`seed-watch-targets.ts`): apply gives the table above; re-run is a no-op; rollback restores every row exactly; with no
/data-use row the help page stays active.

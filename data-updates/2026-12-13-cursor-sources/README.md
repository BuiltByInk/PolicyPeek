# 13 Dec 2026: Cursor card sources moved to the page the old help URL redirects to

> **Superseded for the tools row (15 Dec 2026):** `data-updates/2026-12-13-cursor-policy-unclear/apply.sql` sets these sources
> together with the Policy unclear change. Don't run `sources.sql` after it.

**Elliot's request, 13 Dec 2026. PR #109 only.** Nothing here has been run against `policypeek-db` (local or remote).
The badge and verdict are unchanged.

## What changed and why

The card's first source, https://cursor.com/help/security-and-privacy/privacy, returns **302** to
https://docs.grok.com/build/agents-window/help/security-and-privacy/privacy (seen 10, 12 and 13 Dec 2026). The card now cites:

1. https://docs.grok.com/build/agents-window/help/security-and-privacy/privacy (calls the product "Grok Build")
2. https://cursor.com/data-use (unchanged, "Last updated September 3, 2026")

I read both live on 13 Dec 2026 and recorded the wording as dated rows in
`data-updates/2026-11-30-structured-facts/web-evidence.json` (origin `web-fetch-2026-12-13`). I updated the Cursor spec in
`facts.source.mjs`, then ran `node scripts/build-policy-facts.mjs --write`.

| Fact | Before | After |
|---|---|---|
| `source_urls[0]` (tools.json) | cursor.com/help/security-and-privacy/privacy | docs.grok.com/build/agents-window/help/security-and-privacy/privacy |
| `policy_facts.source_url` | cursor.com/help/... | https://cursor.com/data-use (the page with the training sentence) |
| trains_by_default quote | catalog summary, attributed to both URLs | data-use: "If you choose to turn off “Privacy Mode”: we may use and store codebase data, prompts, editor actions, code snippets, and other code data and actions to improve our AI features and train our models." |
| opt_out_method | "Turn Privacy Mode on in Cursor Settings > General" | "Grok Build Settings (Cmd+Shift+J / Ctrl+Shift+J) > General > toggle Privacy Mode on" (quote: "Toggle Privacy Mode on", docs.grok.com) |
| opt_out_url | null | docs.grok.com page |
| ZDR quote | catalog summary | data-use: "Cursor maintains zero data retention (ZDR) agreements with all providers, and AI model providers will not store or train on your data." |
| last_verified_at | 2026-11-09 | 2026-12-13 |
| compliance_status, trains_by_default, opt_out_available_on, last_checked_at | unchanged | unchanged |

Because a dataset row changed, the open dataset moves to version **2026-12-13**: a new snapshot
`frontend/public/data/policypeek-2026-12-13.{json,csv}` was written by `scripts/snapshot-dataset.mjs`.

## Files

| File | Target | Status |
|---|---|---|
| `sources.sql` | policypeek-db: `tools.source_urls` only, guarded | **Held.** Run after the 2 Dec `rename.sql`. |
| `verify.sql` | policypeek-db, read-only | Run after `sources.sql`. |
| `backend/rollbacks/data-updates/2026-12-13-cursor-sources.rollback.sql` | policypeek-db | Restores the old pair, guarded. |
| `../2026-11-30-structured-facts/apply.sql` | policy_facts | Regenerated (Cursor line). Held as before. |

`frontend/data/tools.generated.json` (the D1 mirror) is not edited. It will match after D1 is updated and regenerated.

## Needs Elliot

- On the wording live today, the evidence supports **"Policy unclear"** for individual users, unless a current page confirms Privacy Mode is off by default for individuals.
- Both live pages state that training happens with Privacy Mode off, and that Privacy Mode is the opt-out.
- Neither page states the default for individual Free/Pro users. The Grok page says it is on by default for teams and Enterprise.
- The card's "Trains by default, you can opt out" badge depends on that default, so this PR keeps the badge as it is.

## Not changed (separate card-text decisions)

- The D1 `tools.summary` for cursor.com still says "open Cursor Settings ..." and cites "cursor.com/help/security-and-privacy/privacy (fetched 9 November 2026)".
- The watcher's targets (`policypeek-watcher`) are unchanged: the 2 Dec package already retired the help page and kept /data-use. Watching the docs.grok.com page would need its own watcher change.

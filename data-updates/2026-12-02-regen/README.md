# Regen after #92 and #93 (2 Dec 2026)

`frontend/data/tools.json` regenerated from live policypeek-db (73 tools; read-only SELECT, the same one
`scripts/generate-tools-json.mjs` uses, run through the Cloudflare API). Every row was checked against live by hash:
all 73 match. Changes against the old file: v0 re-keyed vercel.com → v0.app, Jasper, Canva Magic Studio, Descript,
Synthesia, and Granola's card now citing docs.granola.ai.

Applied in this PR: both after-apply-frontend patches (#92, #93); `scripts/build-policy-facts.mjs --write`;
`scripts/first-published.mjs`, with v0.app kept at 2026-08-17 (Elliot). Skipped: `build-dataset-changelog.mjs` and
`snapshot-dataset.mjs` (they arrive with PR #91).

## Granola fix (HELD: needs Elliot's yes)

The live card cites docs.granola.ai, but its `tool_policy_facts` row (and stored evidence) still pointed at
www.granola.ai/privacy, so the builder could no longer verify Granola's quotes. Fixed in the repo:
- `web-evidence.json`: verbatim sentences from the two docs.granola.ai pages the card cites (read 2 Dec 2026).
- `facts.source.mjs`: opt-out quote "You can opt out at any time." and opt-out link
  https://docs.granola.ai/help-center/consent-security-privacy/model-training (names the setting
  "Use my data to improve models for everyone").

`tools.json` now carries those facts. Live D1 still has the 27 Nov row until Elliot runs
`granola-facts-update.sql` (+ `granola-facts-verify.sql`). Rollback:
`backend/rollbacks/data-updates/2026-12-02-granola-facts.rollback.sql`. Tested locally: guard, second run stops, verify, exact rollback.

## After this PR lands on main
Re-run `node scripts/first-published.mjs` so Canva, Descript and Synthesia get their first-published date (the script
dates tools from main's history only; it never guesses).

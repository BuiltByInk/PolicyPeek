<!--
Sample output of `node scripts/change-stats.mjs --from research/change-stats/2026-11-30-sample`.
Real data, read with SELECT only on 30 Nov 2026 via the Cloudflare API:
  - changes.json: policypeek-watcher `changes` (empty: the watcher hasn't run yet).
  - catalog.json: policypeek-db `compliance_changelog` status changes.
  - published.json: absent. v_public_change_history doesn't exist until watcher migration 0004_public_change_history (Phase 2, PR #80) is applied, so B shows "Not run".
Section C is PolicyPeek's OWN verdict history, so it is mostly our corrections and methodology rulings. It is not vendors changing their policies, and it must not be quoted as vendor behaviour.
-->
# PolicyPeek change stats (2026-11-30)

## A. Vendor policy-text changes detected by the watcher (raw, internal)

No changes recorded yet.

## B. Moved to "trains by default": published vendor changes (watcher)

_Not run._

## C. Moved to "trains by default": PolicyPeek verdict history (includes our own corrections, not only vendor changes)

| Quarter | Tools | Which |
|---|---:|---|
| 2026-Q3 | 5 | bolt.new, heygen.com, ideogram.ai, jetbrains.com, lumalabs.ai |
| 2026-Q4 | 7 | claude.com, cursor.com, github.com, granola.ai, midjourney.com, perplexity.ai, runway.com |

| Month | Tools | Which |
|---|---:|---|
| 2026-09 | 5 | bolt.new, heygen.com, ideogram.ai, jetbrains.com, lumalabs.ai |
| 2026-10 | 5 | claude.com, cursor.com, github.com, granola.ai, perplexity.ai |
| 2026-11 | 2 | midjourney.com, runway.com |


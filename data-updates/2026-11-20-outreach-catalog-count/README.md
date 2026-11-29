# outreach catalog_tools_count 69 -> 70 (PREPARED, NOT RUN)

Updated 29 Nov 2026 (originally 66 -> 69, prepared 20 Nov). Target: policypeek-outreach only
(outreach_settings, one row). Held for Jump/Elliot. Do not merge or run without their go-ahead.

- Read-only check on 29 Nov: live `catalog_tools_count` already reads '69' (a successful refresh
  wrote it after 20 Nov), so the old '66'-guarded apply would have changed nothing. Production
  policypeek-db has 70 rows (69 rated + hancocyber not_ai_tool); Miro is live.
- `catalog_tools_count` is read only by `workers/outreach/scripts/refresh-verdicts.ts` (PREV_SQL)
  and passed as `previousCount` to `validateExport` (`workers/outreach/src/loader.ts`), which refuses an
  export shorter than `max(66, previousCount)`. The sender never reads it.
- The refresh writes `tools.length` of its export (all rows of policypeek-db, not_ai_tool included)
  after a successful run. Today that is 70.
- 69 does not block anything: a 70-row export passes `max(66, 69)`. The next successful refresh writes
  70 itself, so this update is optional tidy-up.

Order: apply.sql, then verify.sql. Way back: rollback.sql (guarded on '70').

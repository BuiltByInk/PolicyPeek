-- Rollback for data-updates/2026-12-02-cursor-grok-build-rename/rename.sql. TARGET: policypeek-db.
-- Restores the name "Cursor". Guarded on the renamed row, so it is a no-op if the rename wasn't applied or the row has
-- moved on (e.g. a later re-check). Watcher rollback: workers/policy-watcher/rollbacks/2026-12-02-cursor-grok-build-rename.rollback.sql.
-- Frontend: revert the PR.
UPDATE tools SET
  name='Cursor',
  updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now')
WHERE domain='cursor.com' AND name='Grok Build desktop app (formerly Cursor)' AND last_checked_at='2026-11-09T11:53:00.000Z';
SELECT id, name, domain, compliance_status, last_checked_at FROM tools WHERE domain='cursor.com';

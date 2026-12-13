-- Rollback for data-updates/2026-12-13-gemini-opt-out-restore/apply.sql. TARGET: policypeek-db.
-- Puts back the 10 Dec re-check value (opt_out_available = 0). Guarded on the restored row, so it is a no-op if apply.sql
-- wasn't run or the row has moved on (e.g. a later re-check). Frontend: revert the commit.
UPDATE tools SET
  opt_out_available=0,
  updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now')
WHERE domain='google.com' AND opt_out_available=1 AND last_checked_at='2026-12-10T04:01:05.726Z';
SELECT id, name, domain, compliance_status, opt_out_available, last_checked_at FROM tools WHERE domain='google.com';

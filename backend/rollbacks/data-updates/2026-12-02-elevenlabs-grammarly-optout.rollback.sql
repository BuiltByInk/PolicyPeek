-- Rollback for data-updates/2026-12-02-elevenlabs-grammarly-optout/update.sql. TARGET: policypeek-db.
-- Puts opt_out_available back to NULL on both cards. Guarded on the cards' current dates, so it does nothing if a later
-- re-check has moved them on. Frontend: revert the PR.
UPDATE tools SET
  opt_out_available=NULL,
  updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now')
WHERE opt_out_available=1 AND (
  (domain='elevenlabs.io' AND last_checked_at='2026-10-15T16:02:55.792Z') OR
  (domain='grammarly.com' AND last_checked_at='2026-11-09T11:53:00.000Z'));
SELECT id, name, domain, compliance_status, opt_out_available, last_checked_at FROM tools WHERE domain IN ('elevenlabs.io','grammarly.com') ORDER BY domain;

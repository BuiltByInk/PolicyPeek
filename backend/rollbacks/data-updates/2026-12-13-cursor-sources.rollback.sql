-- Rollback for data-updates/2026-12-13-cursor-sources/sources.sql. TARGET: policypeek-db.
-- Restores the old source pair. Guarded on the new pair and the 9 Nov card, so it is a no-op if sources.sql wasn't
-- applied or the row has moved on (e.g. a later re-check). Frontend: revert the commit.
UPDATE tools SET
  source_urls=json_array('https://cursor.com/help/security-and-privacy/privacy','https://cursor.com/data-use'),
  updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now')
WHERE domain='cursor.com' AND last_checked_at='2026-11-09T11:53:00.000Z' AND json_extract(source_urls,'$[0]')='https://docs.grok.com/build/agents-window/help/security-and-privacy/privacy';
SELECT id, name, domain, compliance_status, last_checked_at, source_urls FROM tools WHERE domain='cursor.com';

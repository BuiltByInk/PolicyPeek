-- 13 Dec 2026: Cursor card source URLs only. Elliot's request, 13 Dec 2026 (PR #109).
-- TARGET: policypeek-db. HELD: do not run until Elliot's explicit yes to run it. Not applied anywhere.
-- WHY: the card's first source, https://cursor.com/help/security-and-privacy/privacy, now returns 302 to
-- https://docs.grok.com/build/agents-window/help/security-and-privacy/privacy (checked 10, 12 and 13 Dec 2026).
-- The card now cites that page first and keeps https://cursor.com/data-use second. Both read live 13 Dec 2026.
-- SOURCES ONLY. Same row, name, verdict, summary, flags and last_checked_at. compliance_status isn't updated, so the
-- changelog trigger doesn't fire. The summary text is NOT changed here (it still names the old help page); that is a
-- separate card-text decision for Elliot.
-- ORDER: run after data-updates/2026-12-02-cursor-grok-build-rename/rename.sql (the guard expects the renamed card).
-- GUARD: the renamed 9 Nov card with the old source pair. If anything differs, the file stops and changes nothing.
-- Rollback: backend/rollbacks/data-updates/2026-12-13-cursor-sources.rollback.sql
SELECT 'before_snapshot' AS snapshot, id, name, domain, compliance_status, last_checked_at, source_urls FROM tools WHERE domain='cursor.com';
SELECT CASE WHEN (SELECT COUNT(*) FROM tools WHERE domain='cursor.com' AND name='Grok Build desktop app (formerly Cursor)' AND compliance_status='compliant_with_caveats' AND trains_on_user_data=1 AND opt_out_available=1 AND shared_domain=0 AND last_checked_at='2026-11-09T11:53:00.000Z' AND json_array_length(source_urls)=2 AND json_extract(source_urls,'$[0]')='https://cursor.com/help/security-and-privacy/privacy' AND json_extract(source_urls,'$[1]')='https://cursor.com/data-use')=1 THEN 'ok: cursor.com is the renamed 9 Nov card with the old sources' ELSE json('GUARD FAILED: cursor.com is not the expected card') END AS guard_row;
UPDATE tools SET
  source_urls=json_array('https://docs.grok.com/build/agents-window/help/security-and-privacy/privacy','https://cursor.com/data-use'),
  updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now')
WHERE domain='cursor.com' AND name='Grok Build desktop app (formerly Cursor)' AND compliance_status='compliant_with_caveats' AND last_checked_at='2026-11-09T11:53:00.000Z' AND json_extract(source_urls,'$[0]')='https://cursor.com/help/security-and-privacy/privacy';
SELECT 'after' AS snapshot, id, name, domain, compliance_status, last_checked_at, source_urls FROM tools WHERE domain='cursor.com';

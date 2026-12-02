-- 2 Dec 2026: display-name change only, "Cursor" -> "Grok Build desktop app (formerly Cursor)". Elliot's request, 2 Dec 2026.
-- TARGET: policypeek-db. HELD: do not run until Elliot's explicit yes to run it. Not applied anywhere.
-- EVIDENCE: cursor.com's own banner reads "Cursor is now Grok Build" and links to grok.com/news/cursor-is-now-grok-build,
-- which calls the editor "the Grok Build desktop app". Checked 2 Dec 2026 (see README.md).
-- NAME ONLY. Same row, same domain (cursor.com), same verdict, summary, facts, sources and last_checked_at. The privacy
-- policy (cursor.com/privacy, updated 11 Oct 2026) and data-use page (cursor.com/data-use, updated 3 Sep 2026) are
-- unchanged, so nothing here touches the verdict. compliance_status isn't updated, so the changelog trigger doesn't fire.
-- GUARD: the 9 Nov card exactly as in tools.json. If anything differs, the file stops and changes nothing (wrangler D1 batch).
-- Then: watcher SQL watch-targets.sql (policypeek-watcher), regenerate tools.json; the PR's tools.json already matches.
-- Rollback: backend/rollbacks/data-updates/2026-12-02-cursor-grok-build-rename.rollback.sql
SELECT 'before_snapshot' AS snapshot, id, name, domain, compliance_status, last_checked_at, manual_override FROM tools WHERE domain='cursor.com';
SELECT CASE WHEN (SELECT COUNT(*) FROM tools WHERE domain='cursor.com' AND name='Cursor' AND compliance_status='compliant_with_caveats' AND trains_on_user_data=1 AND opt_out_available=1 AND shared_domain=0 AND last_checked_at='2026-11-09T11:53:00.000Z' AND json_array_length(source_urls)=2 AND json_extract(source_urls,'$[0]')='https://cursor.com/help/security-and-privacy/privacy' AND json_extract(source_urls,'$[1]')='https://cursor.com/data-use')=1 THEN 'ok: cursor.com is the 9 Nov Cursor card' ELSE json('GUARD FAILED: cursor.com is not the expected 9 Nov Cursor card') END AS guard_row;
UPDATE tools SET
  name='Grok Build desktop app (formerly Cursor)',
  updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now')
WHERE domain='cursor.com' AND name='Cursor' AND compliance_status='compliant_with_caveats' AND last_checked_at='2026-11-09T11:53:00.000Z';
SELECT 'after' AS snapshot, id, name, domain, compliance_status, last_checked_at FROM tools WHERE domain='cursor.com';

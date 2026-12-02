-- Verify for rename.sql. TARGET: policypeek-db. Read-only. Every row should say 'ok'.
SELECT CASE WHEN (SELECT COUNT(*) FROM tools WHERE domain='cursor.com' AND name='Grok Build desktop app (formerly Cursor)')=1 THEN 'ok' ELSE 'FAIL' END AS renamed;
SELECT CASE WHEN (SELECT COUNT(*) FROM tools WHERE domain='cursor.com' AND compliance_status='compliant_with_caveats' AND trains_on_user_data=1 AND opt_out_available=1 AND last_checked_at='2026-11-09T11:53:00.000Z')=1 THEN 'ok' ELSE 'FAIL' END AS verdict_unchanged;
SELECT CASE WHEN (SELECT COUNT(*) FROM tools WHERE name='Cursor')=0 THEN 'ok' ELSE 'FAIL' END AS old_name_gone;
SELECT CASE WHEN (SELECT COUNT(*) FROM compliance_changelog WHERE tool_id=(SELECT id FROM tools WHERE domain='cursor.com') AND note='trigger: update' AND changed_at >= date('now'))=0 THEN 'ok' ELSE 'CHECK: a status-change row was written today' END AS no_status_change_row;

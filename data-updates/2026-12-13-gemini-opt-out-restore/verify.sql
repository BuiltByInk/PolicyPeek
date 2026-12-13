-- Verify for apply.sql. TARGET: policypeek-db. Read-only. Every row should say 'ok'.
SELECT CASE WHEN (SELECT COUNT(*) FROM tools WHERE domain='google.com' AND opt_out_available=1)=1 THEN 'ok' ELSE 'FAIL' END AS opt_out_restored;
SELECT CASE WHEN (SELECT COUNT(*) FROM tools WHERE domain='google.com' AND compliance_status='shared_domain_unverified' AND trains_on_user_data=1 AND shared_domain=1 AND last_checked_at='2026-12-10T04:01:05.726Z')=1 THEN 'ok' ELSE 'FAIL' END AS rest_unchanged;
SELECT CASE WHEN (SELECT COUNT(*) FROM compliance_changelog WHERE tool_id=(SELECT id FROM tools WHERE domain='google.com') AND changed_at >= date('now'))=0 THEN 'ok' ELSE 'CHECK: a changelog row was written today' END AS no_status_change_row;

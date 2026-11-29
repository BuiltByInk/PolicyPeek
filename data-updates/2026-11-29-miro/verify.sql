-- Verify 29 Nov 2026 Miro insert. Read-only. Expect 70 tools and exactly 1 miro.com row.
-- If another catalog INSERT is applied first, raise the expected count to match at rebase time.
SELECT 'count' AS k, COUNT(*) AS n FROM tools;
SELECT CASE WHEN (SELECT COUNT(*) FROM tools)=70 THEN 'ok: count 70' ELSE json('VERIFY FAILED: tools count') END AS verify_count;
SELECT CASE WHEN (SELECT COUNT(*) FROM tools WHERE domain='miro.com' AND compliance_status='compliant_with_caveats' AND trains_on_user_data=1 AND opt_out_available=1 AND manual_override=1 AND auto_published=0 AND last_checked_at='2026-11-29T11:47:46.000Z')=1 THEN 'ok: miro.com' ELSE json('VERIFY FAILED: miro.com') END AS verify_row;
SELECT 'counts_by_status' AS k, compliance_status, COUNT(*) AS n FROM tools GROUP BY compliance_status ORDER BY compliance_status;

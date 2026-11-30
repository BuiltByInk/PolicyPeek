-- 30 Nov 2026: Windsurf (windsurf.com) re-check. compliant_with_caveats -> not_compliant, rated on the Free plan.
-- TARGET: policypeek-db. HELD: verdict-direction change, needs Elliot's explicit yes. Do not run until then.
-- One guarded UPDATE of the windsurf.com row only (name and domain unchanged). The tools count must stay the same.
-- The compliance_changelog row is written by trg_tools_changelog_on_update. A failed GUARD rolls back the whole file (wrangler D1 batch).
-- Supersedes data-updates/2026-11-30-watcher-sources/card-source-urls.sql (PR #83): do NOT run that file as well.
SELECT 'before_snapshot' AS snapshot, * FROM tools WHERE domain='windsurf.com';
SELECT CASE WHEN (SELECT COUNT(*) FROM tools WHERE domain='windsurf.com' AND compliance_status='compliant_with_caveats' AND trains_on_user_data=1 AND opt_out_available=1 AND json_array_length(source_urls)=2 AND json_extract(source_urls,'$[0]')='https://windsurf.com/security' AND json_extract(source_urls,'$[1]')='https://windsurf.com/privacy-policy' AND last_checked_at='2026-10-15T16:02:55.792Z' AND summary='"By default, we may use your data for model training purposes to improve and enhance the Services." … "After you opt out, your data will not be used for training". Enterprise: never trained on without express prior written consent.')=1 THEN 'ok: windsurf.com matches the 15 Oct card' ELSE json('GUARD FAILED: windsurf.com is not the expected 15 Oct card') END AS guard_row;
UPDATE tools SET
  compliance_status='not_compliant',
  summary='Rated on the Free plan. Windsurf is now Devin Desktop (renamed by Cognition on 2 June 2026), and Cognition''s Platform Terms of Service cover "Devin Desktop (fka Windsurf)". Platform Terms (last updated November 16, 2026), section 3.3.1: "Cognition may use Customer Data for model training purposes and to improve and enhance the Services." "If you subscribe to a paid Service Tier, you may opt out of this use (“Opt-Out”)." Cognition''s security page: "By default, we may use your data for model training purposes to improve and enhance the Services." "If you’re on a paid plan, you can opt out at any time by turning on Disable training under Data controls & privacy in Settings > General". Neither page offers an opt-out on the Free plan. Paid individual plans can opt out in Settings; "On the Teams plan, only an administrator can exercise the opt-out." Enterprise: "If you are an Enterprise customer, we will never train on your data without your express prior written consent." Sources: Cognition Platform Terms of Service and the docs.devin.ai Security page, checked 30 November 2026.',
  trains_on_user_data=1,
  opt_out_available=0,
  source_urls='["https://cognition.com/legal/platform-terms-of-service", "https://docs.devin.ai/admin/security", "https://cognition.com/legal/privacy-policy"]',
  last_checked_at='2026-11-30T16:00:00.000Z',
  last_check_note=NULL,
  auto_published=0,
  manual_override=1,
  updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now')
WHERE domain='windsurf.com' AND compliance_status='compliant_with_caveats' AND trains_on_user_data=1 AND opt_out_available=1 AND json_array_length(source_urls)=2 AND json_extract(source_urls,'$[0]')='https://windsurf.com/security' AND json_extract(source_urls,'$[1]')='https://windsurf.com/privacy-policy' AND last_checked_at='2026-10-15T16:02:55.792Z' AND summary='"By default, we may use your data for model training purposes to improve and enhance the Services." … "After you opt out, your data will not be used for training". Enterprise: never trained on without express prior written consent.';
SELECT 'after' AS snapshot, domain, compliance_status, trains_on_user_data, opt_out_available, manual_override, last_checked_at, source_urls FROM tools WHERE domain='windsurf.com';

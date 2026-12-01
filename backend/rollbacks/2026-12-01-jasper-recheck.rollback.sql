-- Rollback for data-updates/2026-12-01-unclear-stale-recheck/jasper-card-update.sql. TARGET: policypeek-db.
-- Restores the 3 Sep 2026 jasper.ai card and its structured-facts row. Guarded on the 1 Dec values, so it is a
-- no-op unless that update was applied and nothing has changed the row since.
-- manual_override is restored to 0: tools.json does not carry it. Compare with the before_snapshot printed by the apply file and adjust if it was 1.
UPDATE tools SET
  compliance_status='unrated',
  summary='For the purpose of the GDPR, the Company is the Data Controller.',
  trains_on_user_data=NULL,
  opt_out_available=NULL,
  source_urls='["https://www.jasper.ai/legal/privacy"]',
  last_checked_at='2026-09-03T10:43:26.448Z',
  last_check_note=NULL,
  auto_published=0,
  manual_override=0,
  updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now')
WHERE domain='jasper.ai' AND compliance_status='compliant_with_caveats' AND last_checked_at='2026-12-01T12:00:00.000Z';
UPDATE tool_policy_facts SET
  trains_by_default='unclear', opt_out_method=NULL, opt_out_url=NULL, opt_out_available_on='unclear',
  business_plan_differs='unclear', business_plan_note=NULL,
  source_url='https://www.jasper.ai/legal/privacy', last_verified_at='2026-09-03', evidence='{}',
  updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now')
WHERE tool_id=(SELECT id FROM tools WHERE domain='jasper.ai') AND last_verified_at='2026-12-01';
SELECT domain, compliance_status, last_checked_at FROM tools WHERE domain='jasper.ai';

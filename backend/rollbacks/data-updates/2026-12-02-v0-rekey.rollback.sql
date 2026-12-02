-- Rollback for data-updates/2026-12-01-unclear-stale-recheck/v0-rekey.sql. TARGET: policypeek-db.
-- Restores the 25 Oct vercel.com card exactly (values from tools.json and the 29 Nov D1 export, which the apply guard
-- required). Guarded on the 2 Dec v0.app values, so it is a no-op if the re-key wasn't applied or the row has moved on.
-- The compliance_changelog rows the update trigger wrote stay as history. Watcher rollback:
-- workers/policy-watcher/rollbacks/2026-12-02-v0-rekey-watch-targets.rollback.sql. Frontend: revert v0-rekey-frontend.patch.
SELECT CASE WHEN (SELECT COUNT(*) FROM tools WHERE domain='vercel.com')=0 THEN 'ok: vercel.com free' ELSE json('ROLLBACK STOPPED: a vercel.com row exists') END AS guard_free;
UPDATE tool_policy_facts SET
  trains_by_default='unclear', opt_out_method=NULL, opt_out_url=NULL, opt_out_available_on='unclear',
  business_plan_differs='unclear', business_plan_note=NULL,
  source_url='https://vercel.com/legal/privacy-notice', last_verified_at='2026-10-25', evidence='{}',
  updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now')
WHERE tool_id=(SELECT id FROM tools WHERE domain='v0.app' AND last_checked_at='2026-12-02T13:00:00.000Z' AND manual_override=1) AND last_verified_at='2026-12-02';
UPDATE tools SET
  domain='vercel.com',
  compliance_status='shared_domain_unverified',
  summary='Company-wide policy, not product-verified — the only available source is Vercel''s general Privacy Notice, which was never scoped to v0 specifically and has no v0-specific policy text to verify facts against.',
  trains_on_user_data=1,
  opt_out_available=1,
  shared_domain=1,
  source_urls='["https://vercel.com/legal/privacy-notice"]',
  last_checked_at='2026-10-25T04:01:02.349Z',
  last_check_note=NULL,
  auto_published=1,
  manual_override=0,
  updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now')
WHERE domain='v0.app' AND compliance_status='compliant_with_caveats' AND last_checked_at='2026-12-02T13:00:00.000Z' AND manual_override=1;
SELECT id, name, domain, compliance_status, shared_domain, last_checked_at FROM tools WHERE domain IN ('vercel.com','v0.app');

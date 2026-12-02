-- 2 Dec 2026: v0 re-key, vercel.com -> v0.app. Elliot approved the re-key on 2 Dec 2026 (option (b): rate from a
-- policy on the product's own domain; no rule change). shared_domain_unverified -> compliant_with_caveats, Hobby (free) plan.
-- TARGET: policypeek-db. HELD: do not run until Elliot's explicit yes to run it. Not applied anywhere.
-- WHY A RE-KEY: vercel.com is in backend/src/sharedDomains.ts, so any card keyed on it is forced to Company-wide policy.
-- v0 publishes its own AI policy at https://v0.app/policy. Same row (same id, history and facts row), new domain.
-- vercel.com stays on the shared-domain list; nothing in rules.ts changes.
-- QUOTES: from https://v0.app/policy, fetched 2 Dec 2026 as consecutive verbatim chunks and rejoined.
-- GUARD: the 25 Oct card as in tools.json and the 29 Nov D1 export (manual_override=0, auto_published=1), and no
-- v0.app row yet. If anything differs, the file stops and changes nothing (wrangler D1 batch).
-- Then: watcher SQL v0-rekey-watch-targets.sql (policypeek-watcher), regenerate tools.json, apply
-- v0-rekey-frontend.patch in that same PR (redirect /tools/vercel.com/ -> /tools/v0.app/, guides, category), deploy once.
-- Rollback: backend/rollbacks/data-updates/2026-12-02-v0-rekey.rollback.sql
SELECT 'before_snapshot' AS snapshot, * FROM tools WHERE domain IN ('vercel.com','v0.app');
SELECT CASE WHEN (SELECT COUNT(*) FROM tools WHERE domain='vercel.com' AND name='v0' AND compliance_status='shared_domain_unverified' AND shared_domain=1 AND trains_on_user_data=1 AND opt_out_available=1 AND manual_override=0 AND auto_published=1 AND json_array_length(source_urls)=1 AND json_extract(source_urls,'$[0]')='https://vercel.com/legal/privacy-notice' AND last_checked_at='2026-10-25T04:01:02.349Z' AND summary='Company-wide policy, not product-verified — the only available source is Vercel''s general Privacy Notice, which was never scoped to v0 specifically and has no v0-specific policy text to verify facts against.' AND NOT EXISTS (SELECT 1 FROM tools t2 WHERE t2.domain='v0.app'))=1 THEN 'ok: vercel.com is the 25 Oct v0 card and v0.app is free' ELSE json('GUARD FAILED: vercel.com is not the expected v0 card, or v0.app already exists') END AS guard_row;
UPDATE tools SET
  domain='v0.app',
  compliance_status='compliant_with_caveats',
  summary='Rated on the Hobby (free) plan, from v0''s own AI policy on v0.app (Vercel AI Policy, last updated March 17, 2026, effective March 31, 2026). "Such content may also be used by Vercel''s models and learning systems to improve our AI Products and provide more accurate and relevant recommendations to our users." "If you are (a) on a Hobby plan or a trial Pro plan, and have opted out of Model Training as described in Section 3 of our Terms of Service, or (b) on a paid Pro plan and have not opted in to Model Training as described in Section 3 of our Terms of Service, we will not use or share the content you input and output through our AI products for Model Training, as described in Section 3 of our Terms of Service and our Privacy Policy." "Users can change their opt out of such use and sharing at any time through their Team Settings or by purchasing the appropriate subscription." So Hobby and trial Pro users are trained on unless they opt out; paid Pro is off unless you opt in. Enterprise: "For clarity, we do not use or share data from Enterprise plan customers for Model Training." Source: v0 AI Policy (v0.app/policy), checked 2 December 2026.',
  trains_on_user_data=1,
  opt_out_available=1,
  shared_domain=0,
  source_urls='["https://v0.app/policy"]',
  last_checked_at='2026-12-02T13:00:00.000Z',
  last_check_note=NULL,
  auto_published=0,
  manual_override=1,
  updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now')
WHERE domain='vercel.com' AND name='v0' AND compliance_status='shared_domain_unverified' AND shared_domain=1 AND trains_on_user_data=1 AND opt_out_available=1 AND manual_override=0 AND auto_published=1 AND json_array_length(source_urls)=1 AND json_extract(source_urls,'$[0]')='https://vercel.com/legal/privacy-notice' AND last_checked_at='2026-10-25T04:01:02.349Z' AND summary='Company-wide policy, not product-verified — the only available source is Vercel''s general Privacy Notice, which was never scoped to v0 specifically and has no v0-specific policy text to verify facts against.' AND NOT EXISTS (SELECT 1 FROM tools t2 WHERE t2.domain='v0.app');
SELECT 'after' AS snapshot, id, name, domain, compliance_status, shared_domain, trains_on_user_data, opt_out_available, manual_override, last_checked_at, source_urls FROM tools WHERE domain IN ('vercel.com','v0.app');

-- tool_policy_facts: same tool_id, so this follows the row. Guarded on the 25 Oct facts.
UPDATE tool_policy_facts SET
  trains_by_default='yes',
  opt_out_method='Team Settings (Hobby and trial Pro: opt out; paid Pro: off unless you opt in)',
  opt_out_url='https://v0.app/policy',
  opt_out_available_on='free',
  business_plan_differs='yes',
  business_plan_note='Paid Pro: not used unless you opt in. Enterprise: never used for Model Training',
  source_url='https://v0.app/policy',
  last_verified_at='2026-12-02',
  evidence='{"trains_by_default": {"quote": "Such content may also be used by Vercel''s models and learning systems to improve our AI Products and provide more accurate and relevant recommendations to our users.", "url": ["https://v0.app/policy"], "checked": "2026-12-02", "origin": "web-fetch-2026-12-02 (verbatim chunks, rejoined)"}, "opt_out_method": {"quote": "Users can change their opt out of such use and sharing at any time through their Team Settings or by purchasing the appropriate subscription.", "url": ["https://v0.app/policy"], "checked": "2026-12-02", "origin": "web-fetch-2026-12-02 (verbatim chunks, rejoined)"}, "opt_out_available_on": {"quote": "If you are (a) on a Hobby plan or a trial Pro plan, and have opted out of Model Training as described in Section 3 of our Terms of Service, or (b) on a paid Pro plan and have not opted in to Model Training as described in Section 3 of our Terms of Service, we will not use or share the content you input and output through our AI products for Model Training, as described in Section 3 of our Terms of Service and our Privacy Policy.", "url": ["https://v0.app/policy"], "checked": "2026-12-02", "origin": "web-fetch-2026-12-02 (verbatim chunks, rejoined)"}, "business_plan_differs": {"quote": "For clarity, we do not use or share data from Enterprise plan customers for Model Training.", "url": ["https://v0.app/policy"], "checked": "2026-12-02", "origin": "web-fetch-2026-12-02 (verbatim chunks, rejoined)"}}',
  updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now')
WHERE tool_id=(SELECT id FROM tools WHERE domain='v0.app' AND last_checked_at='2026-12-02T13:00:00.000Z')
  AND trains_by_default='unclear' AND opt_out_available_on='unclear' AND source_url='https://vercel.com/legal/privacy-notice' AND last_verified_at='2026-10-25';
SELECT 'after' AS snapshot, f.trains_by_default, f.opt_out_available_on, f.source_url, f.last_verified_at FROM tool_policy_facts f JOIN tools t ON t.id=f.tool_id WHERE t.domain='v0.app';

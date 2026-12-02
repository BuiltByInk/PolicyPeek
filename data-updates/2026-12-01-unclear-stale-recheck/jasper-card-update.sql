-- 1 Dec 2026: Jasper (jasper.ai) recheck. unrated -> compliant_with_caveats, rated on the Creator and Pro plans.
-- TARGET: policypeek-db. HELD: verdict change, needs Elliot's explicit yes per row. Do not run until then.
-- QUOTES: re-checked 2 Dec 2026 against https://www.jasper.ai/legal/terms, fetched as consecutive verbatim chunks and
-- rejoined (the fetch tool won't return a long sentence whole). Full sentences, curly apostrophe as on the page.
-- Guard includes manual_override=0 AND auto_published=0 (values in tools.json / not hand-curated since 3 Sep): if live
-- differs, nothing changes, so the rollback's reset to 0 always matches the before_snapshot.
-- One guarded UPDATE of the jasper.ai row only. A failed GUARD stops the file (wrangler D1 batch).
-- Rollback: backend/rollbacks/data-updates/2026-12-01-jasper-recheck.rollback.sql
SELECT 'before_snapshot' AS snapshot, * FROM tools WHERE domain='jasper.ai';
SELECT CASE WHEN (SELECT COUNT(*) FROM tools WHERE domain='jasper.ai' AND compliance_status='unrated' AND trains_on_user_data IS NULL AND opt_out_available IS NULL AND json_array_length(source_urls)=1 AND json_extract(source_urls,'$[0]')='https://www.jasper.ai/legal/privacy' AND last_checked_at='2026-09-03T10:43:26.448Z' AND manual_override=0 AND auto_published=0 AND summary='For the purpose of the GDPR, the Company is the Data Controller.')=1 THEN 'ok: jasper.ai matches the 3 Sep card' ELSE json('GUARD FAILED: jasper.ai is not the expected 3 Sep card') END AS guard_row;
UPDATE tools SET
  compliance_status='compliant_with_caveats',
  summary='Rated on the Creator and Pro plans (Jasper''s Terms of Service, Version 4.1, effective May 30, 2025, cover these plans; Business plans have separate terms). Section 7: "Jasper uses Customer Property, including Input and Output, to provide, maintain, and improve the Services, including for the purpose of developing and enhancing Jasper’s artificial intelligence models." Section 3(a): "For users located in the European Union or United Kingdom, you may have the right to object to the use of your Customer Property for the purpose of improving artificial intelligence models." Section 12: "Upon verification, Jasper will cease using your Customer Property for model training and improvement, subject to applicable law." "To exercise this right, submit a request by contacting legal@jasper.ai." The terms describe no opt-out for users outside the UK and EU. The privacy policy (effective May 30, 2025) does not mention model training. Sources: Jasper Terms of Service and Privacy Policy, checked 2 December 2026.',
  trains_on_user_data=1,
  opt_out_available=1,
  source_urls='["https://www.jasper.ai/legal/terms", "https://www.jasper.ai/legal/privacy"]',
  last_checked_at='2026-12-02T12:00:00.000Z',
  last_check_note=NULL,
  auto_published=0,
  manual_override=1,
  updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now')
WHERE domain='jasper.ai' AND compliance_status='unrated' AND trains_on_user_data IS NULL AND opt_out_available IS NULL AND json_array_length(source_urls)=1 AND json_extract(source_urls,'$[0]')='https://www.jasper.ai/legal/privacy' AND last_checked_at='2026-09-03T10:43:26.448Z' AND manual_override=0 AND auto_published=0 AND summary='For the purpose of the GDPR, the Company is the Data Controller.';
SELECT 'after' AS snapshot, domain, compliance_status, trains_on_user_data, opt_out_available, manual_override, last_checked_at, source_urls FROM tools WHERE domain='jasper.ai';

-- tool_policy_facts for jasper.ai (needs the 30 Nov structured-facts apply.sql first). Guarded on its 3 Sep row.
UPDATE tool_policy_facts SET
  trains_by_default='yes',
  opt_out_method='UK and EU users: object by emailing legal@jasper.ai (no account setting described; no opt-out described for other regions)',
  opt_out_url='https://www.jasper.ai/legal/terms',
  opt_out_available_on='paid',
  business_plan_differs='yes',
  business_plan_note='Business plans are under separate terms, not covered here',
  source_url='https://www.jasper.ai/legal/terms',
  last_verified_at='2026-12-02',
  evidence='{"trains_by_default": {"quote": "Jasper uses Customer Property, including Input and Output, to provide, maintain, and improve the Services, including for the purpose of developing and enhancing Jasper’s artificial intelligence models.", "url": ["https://www.jasper.ai/legal/terms"], "section": "7", "checked": "2026-12-02", "origin": "web-fetch-2026-12-02 (verbatim chunks, rejoined)"}, "opt_out_method": {"quote": "Upon verification, Jasper will cease using your Customer Property for model training and improvement, subject to applicable law. To exercise this right, submit a request by contacting legal@jasper.ai.", "url": ["https://www.jasper.ai/legal/terms"], "section": "12", "checked": "2026-12-02", "origin": "web-fetch-2026-12-02 (verbatim chunks, rejoined)"}, "opt_out_available_on": {"quote": "For users located in the European Union or United Kingdom, you may have the right to object to the use of your Customer Property for the purpose of improving artificial intelligence models.", "url": ["https://www.jasper.ai/legal/terms"], "section": "3(a)", "checked": "2026-12-02", "origin": "web-fetch-2026-12-02 (verbatim chunks, rejoined)"}}',
  updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now')
WHERE tool_id=(SELECT id FROM tools WHERE domain='jasper.ai')
  AND trains_by_default='unclear' AND opt_out_available_on='unclear' AND source_url='https://www.jasper.ai/legal/privacy' AND last_verified_at='2026-09-03';
SELECT 'after' AS snapshot, f.trains_by_default, f.opt_out_available_on, f.source_url, f.last_verified_at FROM tool_policy_facts f JOIN tools t ON t.id=f.tool_id WHERE t.domain='jasper.ai';

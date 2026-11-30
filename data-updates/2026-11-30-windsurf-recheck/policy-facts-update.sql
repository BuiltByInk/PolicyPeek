-- 30 Nov 2026: Windsurf tool_policy_facts row, matching card-update.sql. TARGET: policypeek-db. HELD with card-update.sql.
-- Needs backend/migrations/2026-11-30-add-tool-policy-facts.sql and data-updates/2026-11-30-structured-facts/apply.sql applied first.
-- Guarded on the row that structured-facts/apply.sql writes for windsurf.com.
SELECT 'before_snapshot' AS snapshot, f.* FROM tool_policy_facts f JOIN tools t ON t.id=f.tool_id WHERE t.domain='windsurf.com';
UPDATE tool_policy_facts SET
  trains_by_default='yes',
  opt_out_method='Settings > General > Data controls & privacy > Disable training (paid plans only; Teams: admin only)',
  opt_out_url=NULL,
  opt_out_available_on='paid',
  zero_data_retention_offered='yes',
  business_plan_differs='yes',
  business_plan_note='Enterprise: never trained on without express prior written consent',
  source_url='https://docs.devin.ai/admin/security',
  last_verified_at='2026-11-30',
  evidence='{"trains_by_default": {"quote": "Cognition may use Customer Data for model training purposes and to improve and enhance the Services.", "url": ["https://cognition.com/legal/platform-terms-of-service", "https://docs.devin.ai/admin/security"], "checked": "2026-11-30", "origin": "web-fetch-2026-11-30"}, "opt_out_method": {"quote": "If you’re on a paid plan, you can opt out at any time by turning on Disable training under Data controls & privacy in Settings > General", "url": ["https://docs.devin.ai/admin/security"], "checked": "2026-11-30", "origin": "web-fetch-2026-11-30"}, "opt_out_available_on": {"quote": "If you subscribe to a paid Service Tier, you may opt out of this use (“Opt-Out”).", "url": ["https://cognition.com/legal/platform-terms-of-service"], "checked": "2026-11-30", "origin": "web-fetch-2026-11-30"}, "zero_data_retention_offered": {"quote": "After you opt out, your data will not be used for training and Zero Data Retention will be enabled with our model providers.", "url": ["https://docs.devin.ai/admin/security"], "checked": "2026-11-30", "origin": "web-fetch-2026-11-30"}, "business_plan_differs": {"quote": "If you are an Enterprise customer, we will never train on your data without your express prior written consent.", "url": ["https://docs.devin.ai/admin/security"], "checked": "2026-11-30", "origin": "web-fetch-2026-11-30"}}',
  updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now')
WHERE tool_id=(SELECT id FROM tools WHERE domain='windsurf.com')
  AND opt_out_available_on='unclear' AND source_url='https://windsurf.com/security' AND last_verified_at='2026-10-15';
SELECT 'after' AS snapshot, f.trains_by_default, f.opt_out_available_on, f.source_url, f.last_verified_at FROM tool_policy_facts f JOIN tools t ON t.id=f.tool_id WHERE t.domain='windsurf.com';

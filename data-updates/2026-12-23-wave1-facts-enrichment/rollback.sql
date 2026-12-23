-- Rollback for data-updates/2026-12-23-wave1-facts-enrichment/apply.sql.
-- TARGET: policypeek-db. Restores pre-enrichment tool_policy_facts values and removes the added
-- $.business_plan_differs / $.retention_period / $.zero_data_retention_offered evidence keys,
-- guarded on origin = 'web-fetch-2026-12-23' so re-running is a safe no-op.

UPDATE tool_policy_facts SET
  business_plan_differs = 'unclear',
  business_plan_note = NULL,
  evidence = json_remove(evidence, '$.business_plan_differs'),
  updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
WHERE tool_id = (SELECT id FROM tools WHERE domain = 'recraft.ai')
  AND business_plan_differs = 'yes'
  AND json_extract(evidence, '$.business_plan_differs.origin') = 'web-fetch-2026-12-23';

UPDATE tool_policy_facts SET
  retention_period = NULL,
  retention_days = NULL,
  evidence = json_remove(evidence, '$.retention_period'),
  updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
WHERE tool_id = (SELECT id FROM tools WHERE domain = 'supabase.com')
  AND retention_days = 60
  AND json_extract(evidence, '$.retention_period.origin') = 'web-fetch-2026-12-23';

UPDATE tool_policy_facts SET
  retention_period = NULL,
  retention_days = NULL,
  zero_data_retention_offered = 'unclear',
  evidence = json_remove(evidence, '$.retention_period', '$.zero_data_retention_offered'),
  updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
WHERE tool_id = (SELECT id FROM tools WHERE domain = 'tealhq.com')
  AND retention_days = 30
  AND zero_data_retention_offered = 'yes'
  AND json_extract(evidence, '$.retention_period.origin') = 'web-fetch-2026-12-23';

SELECT 'after_rollback' AS snapshot, t.domain, f.retention_period, f.retention_days,
  f.zero_data_retention_offered, f.business_plan_differs, f.business_plan_note
FROM tool_policy_facts f
JOIN tools t ON t.id = f.tool_id
WHERE t.domain IN ('recraft.ai', 'supabase.com', 'tealhq.com')
ORDER BY t.domain;

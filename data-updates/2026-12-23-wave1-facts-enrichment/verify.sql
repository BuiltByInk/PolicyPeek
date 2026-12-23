-- Read-only verification for data-updates/2026-12-23-wave1-facts-enrichment/apply.sql.
-- TARGET: policypeek-db. Every assertion row must say 'ok'.

SELECT CASE
  WHEN (
    SELECT COUNT(*)
    FROM tool_policy_facts f
    JOIN tools t ON t.id = f.tool_id
    WHERE t.domain = 'recraft.ai'
      AND f.business_plan_differs = 'yes'
      AND f.business_plan_note = 'Group Workspace subscriptions and API content are not used to train Recraft''s models'
      AND json_valid(f.evidence) = 1
      AND json_extract(f.evidence, '$.business_plan_differs.quote') IS NOT NULL
      AND json_extract(f.evidence, '$.business_plan_differs.origin') = 'web-fetch-2026-12-23'
  ) = 1
  THEN 'ok'
  ELSE 'FAIL'
END AS recraft_business_plan_enriched;

SELECT CASE
  WHEN (
    SELECT COUNT(*)
    FROM tool_policy_facts f
    JOIN tools t ON t.id = f.tool_id
    WHERE t.domain = 'supabase.com'
      AND f.retention_period IS NOT NULL
      AND f.retention_days = 60
      AND json_valid(f.evidence) = 1
      AND json_extract(f.evidence, '$.retention_period.quote') IS NOT NULL
      AND json_extract(f.evidence, '$.retention_period.origin') = 'web-fetch-2026-12-23'
  ) = 1
  THEN 'ok'
  ELSE 'FAIL'
END AS supabase_retention_enriched;

SELECT CASE
  WHEN (
    SELECT COUNT(*)
    FROM tool_policy_facts f
    JOIN tools t ON t.id = f.tool_id
    WHERE t.domain = 'tealhq.com'
      AND f.retention_period IS NOT NULL
      AND f.retention_days = 30
      AND f.zero_data_retention_offered = 'yes'
      AND json_valid(f.evidence) = 1
      AND json_extract(f.evidence, '$.retention_period.quote') IS NOT NULL
      AND json_extract(f.evidence, '$.zero_data_retention_offered.quote') IS NOT NULL
      AND json_extract(f.evidence, '$.retention_period.origin') = 'web-fetch-2026-12-23'
      AND json_extract(f.evidence, '$.zero_data_retention_offered.origin') = 'web-fetch-2026-12-23'
  ) = 1
  THEN 'ok'
  ELSE 'FAIL'
END AS teal_retention_and_zdr_enriched;

SELECT CASE
  WHEN (
    SELECT COUNT(*)
    FROM tools
    WHERE (domain = 'recraft.ai' AND compliance_status = 'compliant_with_caveats')
       OR (domain = 'supabase.com' AND compliance_status = 'not_compliant')
       OR (domain = 'tealhq.com' AND compliance_status = 'compliant')
  ) = 3
  THEN 'ok'
  ELSE 'FAIL'
END AS tools_verdicts_unchanged;

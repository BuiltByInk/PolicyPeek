-- 23 Dec 2026: Enrich structured policy facts for 3 newly published Wave-1 tools
-- (recraft.ai, supabase.com, tealhq.com) using verbatim quotes from their cited URLs.
-- TARGET: policypeek-db. HELD: do not run until Elliot's explicit approval (after
-- data-updates/2026-11-30-structured-facts/apply.sql has populated tool_policy_facts
-- for the 14 tools added in commit 279c9eb). Not run on remote D1.
-- Leaves `tools`, `compliance_status`, `last_verified_at`, and all other fields untouched.
-- GUARD: All 3 target rows must currently exist in tool_policy_facts in their initial
-- 279c9eb state with no existing evidence entries for the enriched fields. On mismatch,
-- json('GUARD FAILED ...') aborts the batch.
-- AFTER: Run verify.sql (read-only).
-- ROLLBACK: rollback.sql in this folder.

SELECT 'before_snapshot' AS snapshot, t.domain, f.retention_period, f.retention_days,
  f.zero_data_retention_offered, f.business_plan_differs, f.business_plan_note, f.last_verified_at
FROM tool_policy_facts f
JOIN tools t ON t.id = f.tool_id
WHERE t.domain IN ('recraft.ai', 'supabase.com', 'tealhq.com')
ORDER BY t.domain;

SELECT CASE
  WHEN (
    SELECT COUNT(*)
    FROM tool_policy_facts f
    JOIN tools t ON t.id = f.tool_id
    WHERE (
      t.domain = 'recraft.ai'
      AND f.last_verified_at = '2026-12-23'
      AND f.business_plan_differs = 'unclear'
      AND f.business_plan_note IS NULL
      AND json_extract(f.evidence, '$.business_plan_differs') IS NULL
    ) OR (
      t.domain = 'supabase.com'
      AND f.last_verified_at = '2026-12-21'
      AND f.retention_period IS NULL
      AND f.retention_days IS NULL
      AND json_extract(f.evidence, '$.retention_period') IS NULL
    ) OR (
      t.domain = 'tealhq.com'
      AND f.last_verified_at = '2026-12-23'
      AND f.retention_period IS NULL
      AND f.retention_days IS NULL
      AND f.zero_data_retention_offered = 'unclear'
      AND json_extract(f.evidence, '$.retention_period') IS NULL
      AND json_extract(f.evidence, '$.zero_data_retention_offered') IS NULL
    )
  ) = 3
  THEN 'ok: all 3 Wave-1 tool_policy_facts rows are in expected pre-enrichment state'
  ELSE json('GUARD FAILED: one or more target tool_policy_facts rows do not match expected state')
END AS guard_facts;

UPDATE tool_policy_facts SET
  business_plan_differs = 'yes',
  business_plan_note = 'Group Workspace subscriptions and API content are not used to train Recraft''s models',
  evidence = json_set(
    evidence,
    '$.business_plan_differs',
    json('{"quote":"Content submitted through a Group Workspace subscription, or through our API, is not used to train Recraft''s models, and no opt-out is needed for that content.","url":["https://www.recraft.ai/legal/privacy"],"checked":"2026-12-23","origin":"web-fetch-2026-12-23"}')
  ),
  updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
WHERE tool_id = (SELECT id FROM tools WHERE domain = 'recraft.ai')
  AND last_verified_at = '2026-12-23'
  AND business_plan_differs = 'unclear'
  AND business_plan_note IS NULL
  AND json_extract(evidence, '$.business_plan_differs') IS NULL;

UPDATE tool_policy_facts SET
  retention_period = 'Contact information retained while account is open and for 60 days after closure',
  retention_days = 60,
  evidence = json_set(
    evidence,
    '$.retention_period',
    json('{"quote":"(f) Contact information – if you have an account with us, we retain this for as long as you have an account on our services, and for 60 days after you close your account.","url":["https://supabase.com/privacy"],"checked":"2026-12-23","origin":"web-fetch-2026-12-23"}')
  ),
  updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
WHERE tool_id = (SELECT id FROM tools WHERE domain = 'supabase.com')
  AND last_verified_at = '2026-12-21'
  AND retention_period IS NULL
  AND retention_days IS NULL
  AND json_extract(evidence, '$.retention_period') IS NULL;

UPDATE tool_policy_facts SET
  retention_period = 'Personal information deleted or anonymised within 30 days of account deletion, subject to legal or legitimate business retention',
  retention_days = 30,
  zero_data_retention_offered = 'yes',
  evidence = json_set(
    evidence,
    '$.retention_period',
    json('{"quote":"When you delete your account, we delete or anonymize your personal information within 30 days, except where we are required to retain it for legal or legitimate business purposes.","url":["https://www.tealhq.com/privacy-policy"],"checked":"2026-12-23","origin":"web-fetch-2026-12-23"}'),
    '$.zero_data_retention_offered',
    json('{"quote":"The request goes through OpenRouter, an AI routing service, to Anthropic''s Claude model running on Amazon Bedrock, on a route that requires zero data retention.","url":["https://www.tealhq.com/privacy-policy"],"checked":"2026-12-23","origin":"web-fetch-2026-12-23"}')
  ),
  updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
WHERE tool_id = (SELECT id FROM tools WHERE domain = 'tealhq.com')
  AND last_verified_at = '2026-12-23'
  AND retention_period IS NULL
  AND retention_days IS NULL
  AND zero_data_retention_offered = 'unclear'
  AND json_extract(evidence, '$.retention_period') IS NULL
  AND json_extract(evidence, '$.zero_data_retention_offered') IS NULL;

SELECT 'after_snapshot' AS snapshot, t.domain, f.retention_period, f.retention_days,
  f.zero_data_retention_offered, f.business_plan_differs, f.business_plan_note, f.last_verified_at
FROM tool_policy_facts f
JOIN tools t ON t.id = f.tool_id
WHERE t.domain IN ('recraft.ai', 'supabase.com', 'tealhq.com')
ORDER BY t.domain;

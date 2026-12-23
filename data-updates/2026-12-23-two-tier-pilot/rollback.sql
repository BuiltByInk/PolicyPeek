-- Rollback for data-updates/2026-12-23-two-tier-pilot/apply.sql.
-- Safe to run more than once (idempotent); leaves `tools` untouched.

DELETE FROM tool_plan_facts
WHERE tool_id IN (
  SELECT id FROM tools WHERE domain IN ('openai.com', 'v0.app', 'writesonic.com')
);

DELETE FROM tool_tier_metadata
WHERE tool_id IN (
  SELECT id FROM tools WHERE domain IN ('openai.com', 'v0.app', 'writesonic.com')
);

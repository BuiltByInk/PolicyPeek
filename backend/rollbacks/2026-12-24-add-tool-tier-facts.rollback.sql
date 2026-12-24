-- Reverts 2026-12-24-add-tool-tier-facts.sql. Drops only the linked
-- tool_tier_facts table and its index; the `tools` table, `tool_policy_facts`,
-- and all baseline verdicts remain untouched.
DROP INDEX IF EXISTS idx_tool_tier_facts_tier;
DROP TABLE IF EXISTS tool_tier_facts;

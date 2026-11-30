-- Reverts 2026-11-30-add-tool-policy-facts.sql. Drops only the new table; the
-- tools table and every verdict are untouched. Regenerate tools.json afterwards
-- (scripts/tools-json-rows.mjs falls back to policy_facts: null when the table
-- is missing) so the site stops showing the facts table.
DROP TABLE IF EXISTS tool_policy_facts;

-- Read-only checks after apply.sql (30 Nov 2026 structured policy facts).
-- Expect: 144 rows, no orphan tool_ids, 66/40/38 yes/no/unclear, every row sourced (counts updated 25 Dec 2026 for the launch catalogue).
SELECT COUNT(*) AS facts_rows FROM tool_policy_facts;
SELECT COUNT(*) AS tools_without_facts FROM tools t LEFT JOIN tool_policy_facts f ON f.tool_id = t.id WHERE f.tool_id IS NULL;
SELECT trains_by_default, COUNT(*) FROM tool_policy_facts GROUP BY trains_by_default ORDER BY 1;
SELECT COUNT(*) AS unsourced FROM tool_policy_facts WHERE source_url NOT LIKE 'https://%' OR last_verified_at IS NULL OR NOT json_valid(evidence);

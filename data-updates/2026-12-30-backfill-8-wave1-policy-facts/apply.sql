-- Backfill 8 Wave 1 tool_policy_facts rows that were in tools.json but missing from live D1.
-- Safe & idempotent: INSERT OR IGNORE only adds rows where tool_id does not yet exist.

INSERT OR IGNORE INTO tool_policy_facts (tool_id, trains_by_default, opt_out_method, opt_out_url, opt_out_available_on, retention_period, retention_days, zero_data_retention_offered, business_plan_differs, business_plan_note, source_url, last_verified_at)
SELECT id, 'yes', 'None found', NULL, 'none', NULL, NULL, 'unclear', 'unclear', NULL, 'https://www.apollo.io/privacy-policy', '2026-12-23'
FROM tools WHERE domain = 'apollo.io';

INSERT OR IGNORE INTO tool_policy_facts (tool_id, trains_by_default, opt_out_method, opt_out_url, opt_out_available_on, retention_period, retention_days, zero_data_retention_offered, business_plan_differs, business_plan_note, source_url, last_verified_at)
SELECT id, 'yes', 'Change settings in the Admin Console', 'https://asana.com/terms/privacy-statement', 'unclear', NULL, NULL, 'unclear', 'unclear', NULL, 'https://asana.com/terms/privacy-statement', '2026-12-23'
FROM tools WHERE domain = 'asana.com';

INSERT OR IGNORE INTO tool_policy_facts (tool_id, trains_by_default, opt_out_method, opt_out_url, opt_out_available_on, retention_period, retention_days, zero_data_retention_offered, business_plan_differs, business_plan_note, source_url, last_verified_at)
SELECT id, 'yes', 'None found', NULL, 'none', 'Audio and video stored no longer than 2 years', 730, 'unclear', 'unclear', NULL, 'https://www.read.ai/privacy-policy', '2026-12-23'
FROM tools WHERE domain = 'read.ai';

INSERT OR IGNORE INTO tool_policy_facts (tool_id, trains_by_default, opt_out_method, opt_out_url, opt_out_available_on, retention_period, retention_days, zero_data_retention_offered, business_plan_differs, business_plan_note, source_url, last_verified_at)
SELECT id, 'yes', 'Opt out in account profile settings', 'https://www.recraft.ai/legal/privacy', 'unclear', NULL, NULL, 'unclear', 'unclear', NULL, 'https://www.recraft.ai/legal/privacy', '2026-12-23'
FROM tools WHERE domain = 'recraft.ai';

INSERT OR IGNORE INTO tool_policy_facts (tool_id, trains_by_default, opt_out_method, opt_out_url, opt_out_available_on, retention_period, retention_days, zero_data_retention_offered, business_plan_differs, business_plan_note, source_url, last_verified_at)
SELECT id, 'yes', 'None found', NULL, 'none', 'Call recordings and transcripts kept for 12 months', 365, 'unclear', 'unclear', NULL, 'https://www.rev.com/legal/terms', '2026-12-23'
FROM tools WHERE domain = 'rev.com';

INSERT OR IGNORE INTO tool_policy_facts (tool_id, trains_by_default, opt_out_method, opt_out_url, opt_out_available_on, retention_period, retention_days, zero_data_retention_offered, business_plan_differs, business_plan_note, source_url, last_verified_at)
SELECT id, 'no', 'Not applicable (does not train by default)', NULL, 'not_applicable', NULL, NULL, 'unclear', 'unclear', NULL, 'https://spellbook.com/legal/privacy-policy', '2026-12-23'
FROM tools WHERE domain = 'spellbook.com';

INSERT OR IGNORE INTO tool_policy_facts (tool_id, trains_by_default, opt_out_method, opt_out_url, opt_out_available_on, retention_period, retention_days, zero_data_retention_offered, business_plan_differs, business_plan_note, source_url, last_verified_at)
SELECT id, 'no', 'Not applicable (does not train by default)', NULL, 'not_applicable', NULL, NULL, 'unclear', 'unclear', NULL, 'https://www.tealhq.com/privacy-policy', '2026-12-23'
FROM tools WHERE domain = 'tealhq.com';

INSERT OR IGNORE INTO tool_policy_facts (tool_id, trains_by_default, opt_out_method, opt_out_url, opt_out_available_on, retention_period, retention_days, zero_data_retention_offered, business_plan_differs, business_plan_note, source_url, last_verified_at)
SELECT id, 'yes', 'None found', NULL, 'none', NULL, NULL, 'unclear', 'unclear', NULL, 'https://www.wordtune.com/privacy-policy', '2026-12-23'
FROM tools WHERE domain = 'wordtune.com';

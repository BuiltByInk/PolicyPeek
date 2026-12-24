-- 2026-12-24: HELD guarded approval & structured facts for 7 verified Wave-1 tools
-- TARGET: policypeek-db (remote D1).
-- STATUS: HELD — DO NOT RUN against --remote without Elliot's explicit approval.
--
-- Triggering pending_checks IDs:
--   261 (linear.app — Linear)           -> compliant
--   275 (superhuman.com — Superhuman)   -> compliant_with_caveats
--   284 (airtable.com — Airtable AI)    -> compliant
--   288 (augmentcode.com — Augment Code)-> not_compliant (rated on Free Community tier; Pro/Ent differ)
--   289 (calendly.com — Calendly)       -> compliant
--   290 (clay.com — Clay)               -> compliant
--   297 (framer.com — Framer AI)        -> compliant_with_caveats
--
-- All 7 rows were live-verified on 2026-12-24 against primary vendor AI/legal pages.
-- compliance_changelog rows are written automatically by trg_tools_changelog_on_insert.
-- AFTER: Run verify.sql (read-only). ROLLBACK: rollback.sql in this folder.

SELECT 'before_snapshot_tools' AS snapshot, COUNT(*) AS existing_target_tools
FROM tools
WHERE domain IN ('airtable.com', 'augmentcode.com', 'calendly.com', 'clay.com', 'framer.com', 'linear.app', 'superhuman.com');

SELECT 'before_snapshot_pending' AS snapshot, id, domain, status
FROM pending_checks
WHERE id IN (261, 275, 284, 288, 289, 290, 297)
ORDER BY id;

SELECT CASE
  WHEN (
    (SELECT COUNT(*) FROM pending_checks WHERE id IN (261, 275, 284, 288, 289, 290, 297) AND status = 'extracted') = 7
    AND (SELECT COUNT(*) FROM tools WHERE domain IN ('airtable.com', 'augmentcode.com', 'calendly.com', 'clay.com', 'framer.com', 'linear.app', 'superhuman.com')) = 0
  )
  THEN 'ok: all 7 pending_checks rows are extracted and none of the 7 domains exist in tools'
  ELSE json('GUARD FAILED: expected 7 extracted pending_checks rows and 0 matching rows in tools')
END AS guard_precheck;

INSERT INTO tools (
  name, domain, compliance_status, data_retention, trains_on_user_data,
  gdpr_mentioned, opt_out_available, source_urls, verified, summary,
  shared_domain, auto_published, sourced_from_archive, last_checked_at, last_attempt_at
)
SELECT
  'Airtable AI', 'airtable.com', 'compliant',
  'For Free, Team, Pro, or Plus workspaces, Third-Party AI Providers may retain Input and Output for up to 30 days for safety and compliance moderation. For Business and Enterprise Scale workspaces, Third-Party AI Providers do not log or retain Input or Output.',
  0, 1, 0,
  '["https://www.airtable.com/company/ai-terms","https://www.airtable.com/company/privacy"]',
  1,
  'Airtable AI Terms state: "Airtable will not use, or permit the Third-Party AI Providers or others to use, Input, Output, or any other Customer Data to train generative artificial intelligence models."',
  0, 0, 0, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
WHERE NOT EXISTS (SELECT 1 FROM tools WHERE domain = 'airtable.com')
  AND EXISTS (SELECT 1 FROM pending_checks WHERE id = 284 AND status = 'extracted');

INSERT INTO tools (
  name, domain, compliance_status, data_retention, trains_on_user_data,
  gdpr_mentioned, opt_out_available, source_urls, verified, summary,
  shared_domain, auto_published, sourced_from_archive, last_checked_at, last_attempt_at
)
SELECT
  'Augment Code', 'augmentcode.com', 'not_compliant',
  NULL,
  1, 1, 0,
  '["https://www.augmentcode.com/legal/community-terms-of-service","https://www.augmentcode.com/legal/professional-terms-of-service","https://www.augmentcode.com/legal/privacy-policy"]',
  1,
  'Rated on the free Community tier. Community Terms state: "as a condition of your access to the Solution, you grant us the right to use your Customer Code, Output, and Usage Data to train the artificial intelligence models used in connection with the Solution... including those of Company and our third-party model providers." (Professional and Enterprise Terms promise never to train on Customer Code or Output.)',
  0, 0, 0, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
WHERE NOT EXISTS (SELECT 1 FROM tools WHERE domain = 'augmentcode.com')
  AND EXISTS (SELECT 1 FROM pending_checks WHERE id = 288 AND status = 'extracted');

INSERT INTO tools (
  name, domain, compliance_status, data_retention, trains_on_user_data,
  gdpr_mentioned, opt_out_available, source_urls, verified, summary,
  shared_domain, auto_published, sourced_from_archive, last_checked_at, last_attempt_at
)
SELECT
  'Calendly', 'calendly.com', 'compliant',
  NULL,
  0, 1, 0,
  '["https://calendly.com/security","https://calendly.com/legal/privacy-notice"]',
  1,
  'Policy states: "Calendly does not sell customer data or use customer data to train AI models. Third-party AI providers are prohibited from using customer data to train their models."',
  0, 0, 0, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
WHERE NOT EXISTS (SELECT 1 FROM tools WHERE domain = 'calendly.com')
  AND EXISTS (SELECT 1 FROM pending_checks WHERE id = 289 AND status = 'extracted');

INSERT INTO tools (
  name, domain, compliance_status, data_retention, trains_on_user_data,
  gdpr_mentioned, opt_out_available, source_urls, verified, summary,
  shared_domain, auto_published, sourced_from_archive, last_checked_at, last_attempt_at
)
SELECT
  'Clay', 'clay.com', 'compliant',
  NULL,
  0, 1, 0,
  '["https://www.clay.com/legal/terms-of-service","https://www.clay.com/privacy"]',
  1,
  'Terms state: "Clay will not use Customer Data, including Inputs and Outputs, to train or fine-tune any AI model without the prior express approval of Customer, except to train, fine-tune, or provide context or memory to a model solely for Customer''s benefit and use within Customer''s Clay Workspace."',
  0, 0, 0, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
WHERE NOT EXISTS (SELECT 1 FROM tools WHERE domain = 'clay.com')
  AND EXISTS (SELECT 1 FROM pending_checks WHERE id = 290 AND status = 'extracted');

INSERT INTO tools (
  name, domain, compliance_status, data_retention, trains_on_user_data,
  gdpr_mentioned, opt_out_available, source_urls, verified, summary,
  shared_domain, auto_published, sourced_from_archive, last_checked_at, last_attempt_at
)
SELECT
  'Framer AI', 'framer.com', 'compliant_with_caveats',
  NULL,
  1, 1, 1,
  '["https://www.framer.com/legal/ai-notice","https://www.framer.com/legal/privacy-statement"]',
  1,
  'AI Notice states: "Unless AI model training is disabled in the applicable Workspace settings, Customers on a non-Enterprise plan grant Framer a worldwide, non-exclusive license to use their Inputs and Outputs to train and improve Framer''s AI models." (Enterprise plans are excluded.)',
  0, 0, 0, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
WHERE NOT EXISTS (SELECT 1 FROM tools WHERE domain = 'framer.com')
  AND EXISTS (SELECT 1 FROM pending_checks WHERE id = 297 AND status = 'extracted');

INSERT INTO tools (
  name, domain, compliance_status, data_retention, trains_on_user_data,
  gdpr_mentioned, opt_out_available, source_urls, verified, summary,
  shared_domain, auto_published, sourced_from_archive, last_checked_at, last_attempt_at
)
SELECT
  'Linear', 'linear.app', 'compliant',
  NULL,
  0, 1, 0,
  '["https://linear.app/legal/ai-addendum","https://linear.app/dpa"]',
  1,
  'AI Services Addendum states: "Linear will not use Customer Data, including Prompts or Outputs, to train, fine-tune, or otherwise improve Linear''s own AI models." Third-party AI providers are barred from training and required to use zero-data-retention processing where supported.',
  0, 0, 0, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
WHERE NOT EXISTS (SELECT 1 FROM tools WHERE domain = 'linear.app')
  AND EXISTS (SELECT 1 FROM pending_checks WHERE id = 261 AND status = 'extracted');

INSERT INTO tools (
  name, domain, compliance_status, data_retention, trains_on_user_data,
  gdpr_mentioned, opt_out_available, source_urls, verified, summary,
  shared_domain, auto_published, sourced_from_archive, last_checked_at, last_attempt_at
)
SELECT
  'Superhuman', 'superhuman.com', 'compliant_with_caveats',
  NULL,
  1, 1, 1,
  '["https://superhuman.com/legal/privacy-policy"]',
  1,
  'Policy states: "We also use information we collect to train our AI models. You can decide whether Superhuman can use your user content to train our AI models by adjusting the available training control(s) in your account settings."',
  0, 0, 0, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
WHERE NOT EXISTS (SELECT 1 FROM tools WHERE domain = 'superhuman.com')
  AND EXISTS (SELECT 1 FROM pending_checks WHERE id = 275 AND status = 'extracted');

INSERT INTO tool_policy_facts (
  tool_id, trains_by_default, opt_out_method, opt_out_url, opt_out_available_on,
  retention_period, retention_days, zero_data_retention_offered, business_plan_differs,
  business_plan_note, source_url, last_verified_at, evidence
)
SELECT
  id, 'no', 'Not applicable (does not train by default)', NULL, 'not_applicable',
  'Up to 30 days by Third-Party AI Providers for safety/compliance moderation on Free/Team/Pro/Plus; zero retention on Business and Enterprise Scale',
  30, 'yes', 'yes',
  'Business and Enterprise Scale plans have zero retention and no human-review logging with Third-Party AI Providers',
  'https://www.airtable.com/company/ai-terms',
  '2026-12-24',
  json('{"trains_by_default":{"quote":"Airtable will not use, or permit the Third-Party AI Providers or others to use, Input, Output, or any other Customer Data to train generative artificial intelligence models.","url":["https://www.airtable.com/company/ai-terms"],"checked":"2026-12-24","origin":"web-fetch-2026-12-24"},"retention_period":{"quote":"For workspaces on the Free, Team, Pro, or Plus plan: Third-Party AI Providers may retain Input and Output for up to thirty (30) days for the purpose of safety and compliance moderation.","url":["https://www.airtable.com/company/ai-terms"],"checked":"2026-12-24","origin":"web-fetch-2026-12-24"},"zero_data_retention_offered":{"quote":"For workspaces on the Enterprise Scale or Business plan: Third-Party AI Providers will not (a) log Input or Output for human review, or (b) save or retain Input or Output.","url":["https://www.airtable.com/company/ai-terms"],"checked":"2026-12-24","origin":"web-fetch-2026-12-24"},"business_plan_differs":{"quote":"For workspaces on the Enterprise Scale or Business plan: Third-Party AI Providers will not (a) log Input or Output for human review, or (b) save or retain Input or Output.","url":["https://www.airtable.com/company/ai-terms"],"checked":"2026-12-24","origin":"web-fetch-2026-12-24"}}')
FROM tools WHERE domain = 'airtable.com'
  AND NOT EXISTS (SELECT 1 FROM tool_policy_facts WHERE tool_id = tools.id);

INSERT INTO tool_policy_facts (
  tool_id, trains_by_default, opt_out_method, opt_out_url, opt_out_available_on,
  retention_period, retention_days, zero_data_retention_offered, business_plan_differs,
  business_plan_note, source_url, last_verified_at, evidence
)
SELECT
  id, 'yes', 'None found', NULL, 'none',
  NULL, NULL, 'unclear', 'yes',
  'Professional and Enterprise Terms promise never to train models using Customer Code or Output',
  'https://www.augmentcode.com/legal/community-terms-of-service',
  '2026-12-24',
  json('{"trains_by_default":{"quote":"However, as a condition of your access to the Solution, you grant us the right to use your Customer Code, Output, and Usage Data to train the artificial intelligence models used in connection with the Solution for product improvements and research purposes, including those of Company and our third-party model providers","url":["https://www.augmentcode.com/legal/community-terms-of-service"],"checked":"2026-12-24","origin":"web-fetch-2026-12-24"},"business_plan_differs":{"quote":"Company will not train its Models, using the Customer Code or Output.","url":["https://www.augmentcode.com/legal/professional-terms-of-service"],"checked":"2026-12-24","origin":"web-fetch-2026-12-24"}}')
FROM tools WHERE domain = 'augmentcode.com'
  AND NOT EXISTS (SELECT 1 FROM tool_policy_facts WHERE tool_id = tools.id);

INSERT INTO tool_policy_facts (
  tool_id, trains_by_default, opt_out_method, opt_out_url, opt_out_available_on,
  retention_period, retention_days, zero_data_retention_offered, business_plan_differs,
  business_plan_note, source_url, last_verified_at, evidence
)
SELECT
  id, 'no', 'Not applicable (does not train by default)', NULL, 'not_applicable',
  NULL, NULL, 'unclear', 'unclear',
  NULL,
  'https://calendly.com/security',
  '2026-12-24',
  json('{"trains_by_default":{"quote":"Calendly does not sell customer data or use customer data to train AI models. Third-party AI providers are prohibited from using customer data to train their models.","url":["https://calendly.com/security"],"checked":"2026-12-24","origin":"web-fetch-2026-12-24"}}')
FROM tools WHERE domain = 'calendly.com'
  AND NOT EXISTS (SELECT 1 FROM tool_policy_facts WHERE tool_id = tools.id);

INSERT INTO tool_policy_facts (
  tool_id, trains_by_default, opt_out_method, opt_out_url, opt_out_available_on,
  retention_period, retention_days, zero_data_retention_offered, business_plan_differs,
  business_plan_note, source_url, last_verified_at, evidence
)
SELECT
  id, 'no', 'Not applicable (does not train by default)', NULL, 'not_applicable',
  NULL, NULL, 'unclear', 'unclear',
  NULL,
  'https://www.clay.com/legal/terms-of-service',
  '2026-12-24',
  json('{"trains_by_default":{"quote":"Clay will not use Customer Data, including Inputs and Outputs, to train or fine-tune any AI model without the prior express approval of Customer, except to train, fine-tune, or provide context or memory to a model solely for Customer''s benefit and use within Customer''s Clay Workspace.","url":["https://www.clay.com/legal/terms-of-service"],"checked":"2026-12-24","origin":"web-fetch-2026-12-24"}}')
FROM tools WHERE domain = 'clay.com'
  AND NOT EXISTS (SELECT 1 FROM tool_policy_facts WHERE tool_id = tools.id);

INSERT INTO tool_policy_facts (
  tool_id, trains_by_default, opt_out_method, opt_out_url, opt_out_available_on,
  retention_period, retention_days, zero_data_retention_offered, business_plan_differs,
  business_plan_note, source_url, last_verified_at, evidence
)
SELECT
  id, 'yes', 'Disable AI model training in Workspace settings', NULL, 'free',
  NULL, NULL, 'unclear', 'yes',
  'Enterprise plan Inputs and Outputs are never used to train Framer''s AI models',
  'https://www.framer.com/legal/ai-notice',
  '2026-12-24',
  json('{"trains_by_default":{"quote":"Unless AI model training is disabled in the applicable Workspace settings, Customers on a non-Enterprise plan grant Framer a worldwide, non-exclusive license to use their Inputs and Outputs to train and improve Framer''s AI models.","url":["https://www.framer.com/legal/ai-notice"],"checked":"2026-12-24","origin":"web-fetch-2026-12-24"},"opt_out_method":{"quote":"Where AI training is disabled in the applicable Workspace settings, Framer will not use Inputs or Outputs from that Workspace to train Framer''s AI models going forward.","url":["https://www.framer.com/legal/ai-notice"],"checked":"2026-12-24","origin":"web-fetch-2026-12-24"},"opt_out_available_on":{"quote":"Unless AI model training is disabled in the applicable Workspace settings, Customers on a non-Enterprise plan grant Framer a worldwide, non-exclusive license to use their Inputs and Outputs to train and improve Framer''s AI models.","url":["https://www.framer.com/legal/ai-notice"],"checked":"2026-12-24","origin":"web-fetch-2026-12-24"},"business_plan_differs":{"quote":"Framer will not use the Inputs or Outputs of Customers on an Enterprise plan to train Framer''s AI models.","url":["https://www.framer.com/legal/ai-notice"],"checked":"2026-12-24","origin":"web-fetch-2026-12-24"}}')
FROM tools WHERE domain = 'framer.com'
  AND NOT EXISTS (SELECT 1 FROM tool_policy_facts WHERE tool_id = tools.id);

INSERT INTO tool_policy_facts (
  tool_id, trains_by_default, opt_out_method, opt_out_url, opt_out_available_on,
  retention_period, retention_days, zero_data_retention_offered, business_plan_differs,
  business_plan_note, source_url, last_verified_at, evidence
)
SELECT
  id, 'no', 'Not applicable (does not train by default)', NULL, 'not_applicable',
  NULL, NULL, 'yes', 'unclear',
  NULL,
  'https://linear.app/legal/ai-addendum',
  '2026-12-24',
  json('{"trains_by_default":{"quote":"Linear will not use Customer Data, including Prompts or Outputs, to train, fine-tune, or otherwise improve Linear''s own AI models.","url":["https://linear.app/legal/ai-addendum"],"checked":"2026-12-24","origin":"web-fetch-2026-12-24"},"zero_data_retention_offered":{"quote":"Linear''s agreements with AI subprocessors also require that such providers process Customer Data in a zero-data-retention manner, where such processing is commercially available and technically supported by the subprocessor.","url":["https://linear.app/legal/ai-addendum"],"checked":"2026-12-24","origin":"web-fetch-2026-12-24"}}')
FROM tools WHERE domain = 'linear.app'
  AND NOT EXISTS (SELECT 1 FROM tool_policy_facts WHERE tool_id = tools.id);

INSERT INTO tool_policy_facts (
  tool_id, trains_by_default, opt_out_method, opt_out_url, opt_out_available_on,
  retention_period, retention_days, zero_data_retention_offered, business_plan_differs,
  business_plan_note, source_url, last_verified_at, evidence
)
SELECT
  id, 'yes', 'Adjust the training control(s) in account settings', NULL, 'unclear',
  NULL, NULL, 'unclear', 'yes',
  'Organizational accounts are governed by the organization''s contract and data protection terms rather than this Privacy Policy',
  'https://superhuman.com/legal/privacy-policy',
  '2026-12-24',
  json('{"trains_by_default":{"quote":"We also use information we collect to train our AI models.","url":["https://superhuman.com/legal/privacy-policy"],"checked":"2026-12-24","origin":"web-fetch-2026-12-24"},"opt_out_method":{"quote":"You can decide whether Superhuman can use your user content to train our AI models by adjusting the available training control(s) in your account settings.","url":["https://superhuman.com/legal/privacy-policy"],"checked":"2026-12-24","origin":"web-fetch-2026-12-24"},"business_plan_differs":{"quote":"This Privacy Policy does not apply to content you upload to or output from our products using such accounts. Instead, we process such content on behalf of and in accordance with the contract and data protection terms with that Organization.","url":["https://superhuman.com/legal/privacy-policy"],"checked":"2026-12-24","origin":"web-fetch-2026-12-24"}}')
FROM tools WHERE domain = 'superhuman.com'
  AND NOT EXISTS (SELECT 1 FROM tool_policy_facts WHERE tool_id = tools.id);

UPDATE pending_checks
SET status = 'approved', updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
WHERE id IN (261, 275, 284, 288, 289, 290, 297)
  AND status = 'extracted';

SELECT 'after_snapshot_tools' AS snapshot, domain, name, compliance_status, verified
FROM tools
WHERE domain IN ('airtable.com', 'augmentcode.com', 'calendly.com', 'clay.com', 'framer.com', 'linear.app', 'superhuman.com')
ORDER BY domain;

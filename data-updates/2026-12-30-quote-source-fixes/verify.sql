-- Read-only. Run after apply.sql. 5 results, and every one must be 'ok'.
SELECT 'n8n.io' AS check_name, CASE WHEN (
  SELECT COUNT(*) FROM tools
  WHERE domain = 'n8n.io' AND shared_domain = 0
    AND compliance_status IS 'compliant'
    AND trains_on_user_data IS 0
    AND opt_out_available IS 1
    AND json(source_urls) = json('["https://n8n.io/legal/privacy/"]')
    AND last_checked_at IS '2026-12-30T11:25:00.000Z'
    AND summary IS 'n8n''s privacy policy (updated 21 December 2026) says: "We do not use personal data processed in connection with the Website or Services, including data from third-party services or integrations, to train n8n or third party machine learning (ML) models."'
    AND data_retention IS NULL
    AND (EXISTS (SELECT 1 FROM tool_policy_facts f WHERE f.tool_id = tools.id
    AND f.trains_by_default IS 'no'
    AND f.opt_out_method IS 'Not applicable (does not train by default)'
    AND f.opt_out_url IS NULL
    AND f.opt_out_available_on IS 'not_applicable'
    AND f.retention_period IS NULL
    AND f.retention_days IS NULL
    AND f.zero_data_retention_offered IS 'unclear'
    AND f.business_plan_differs IS 'unclear'
    AND f.business_plan_note IS NULL
    AND f.source_url IS 'https://n8n.io/legal/privacy/'
    AND f.last_verified_at IS '2026-12-30'
    AND json_extract(f.evidence, '$.trains_by_default.quote') IS 'We do not use personal data processed in connection with the Website or Services, including data from third-party services or integrations, to train n8n or third party machine learning (ML) models.'
    AND json_extract(f.evidence, '$.trains_by_default.checked') IS '2026-12-30'
    AND json_extract(f.evidence, '$.retention_period.quote') IS NULL
    AND json_extract(f.evidence, '$.retention_period.checked') IS NULL
    AND json_extract(f.evidence, '$.zero_data_retention_offered.quote') IS NULL
    AND json_extract(f.evidence, '$.zero_data_retention_offered.checked') IS NULL))
) = 1 THEN 'ok' ELSE 'FAIL' END AS result;

SELECT 'raycast.com' AS check_name, CASE WHEN (
  SELECT COUNT(*) FROM tools
  WHERE domain = 'raycast.com' AND shared_domain = 0
    AND compliance_status IS 'compliant'
    AND trains_on_user_data IS 0
    AND opt_out_available IS 0
    AND json(source_urls) = json('["https://www.raycast.com/terms-of-service","https://www.raycast.com/privacy"]')
    AND last_checked_at IS '2026-12-30T11:25:00.000Z'
    AND summary IS 'Raycast''s terms (updated 21 December 2026) say: "Raycast does not use Inputs to train, tune or customise its models." On the outside AI providers it uses, its privacy policy says: "Where available, we configure AI providers so that inputs and outputs are not used to train their models and are subject to zero data retention." If you connect your own AI account to Raycast Agents, those chats "are governed by your agreement with that provider".'
    AND data_retention IS 'Generally, we store Personal Data until it is no longer necessary to provide the Service or until your account is deleted – whichever comes first. When it is no longer necessary to retain your Personal Data, we will delete or anonymise it.'
    AND (EXISTS (SELECT 1 FROM tool_policy_facts f WHERE f.tool_id = tools.id
    AND f.trains_by_default IS 'no'
    AND f.opt_out_method IS 'Not applicable (does not train by default)'
    AND f.opt_out_url IS NULL
    AND f.opt_out_available_on IS 'not_applicable'
    AND f.retention_period IS NULL
    AND f.retention_days IS NULL
    AND f.zero_data_retention_offered IS 'yes'
    AND f.business_plan_differs IS 'unclear'
    AND f.business_plan_note IS NULL
    AND f.source_url IS 'https://www.raycast.com/terms-of-service'
    AND f.last_verified_at IS '2026-12-30'
    AND json_extract(f.evidence, '$.trains_by_default.quote') IS 'Raycast does not use Inputs to train, tune or customise its models.'
    AND json_extract(f.evidence, '$.trains_by_default.checked') IS '2026-12-30'
    AND json_extract(f.evidence, '$.retention_period.quote') IS NULL
    AND json_extract(f.evidence, '$.retention_period.checked') IS NULL
    AND json_extract(f.evidence, '$.zero_data_retention_offered.quote') IS 'Where available, we configure AI providers so that inputs and outputs are not used to train their models and are subject to zero data retention.'
    AND json_extract(f.evidence, '$.zero_data_retention_offered.checked') IS '2026-12-30')
    OR NOT EXISTS (SELECT 1 FROM tool_policy_facts f WHERE f.tool_id = tools.id))
) = 1 THEN 'ok' ELSE 'FAIL' END AS result;

SELECT 'kagi.com' AS check_name, CASE WHEN (
  SELECT COUNT(*) FROM tools
  WHERE domain = 'kagi.com' AND shared_domain = 0
    AND compliance_status IS 'compliant'
    AND trains_on_user_data IS 0
    AND opt_out_available IS 0
    AND json(source_urls) = json('["https://help.kagi.com/kagi/ai/assistant.html","https://help.kagi.com/kagi/ai/llms-privacy.html","https://kagi.com/privacy"]')
    AND last_checked_at IS '2026-12-30T11:25:00.000Z'
    AND summary IS 'Kagi''s Assistant page says: "When you use the Assistant by Kagi, your data is never used to train AI models (not by us or by the LLM providers), and no account information is shared with the LLM providers." Its list of AI providers says "No" to training for every model except Qwen3.8 Flash, which is marked "Not verified". For its AI tools in general, its privacy policy says it uses services "that do not save the data or use it for training, whenever possible."'
    AND data_retention IS 'Load Balancer Logs: 7 days; Virtual Machine Logs: 7 days; Sentry: 90 days; Assistant threads: 1 day (default, auto-delete); Reported threads: 30 days; Web page summaries: max 1 day'
    AND (EXISTS (SELECT 1 FROM tool_policy_facts f WHERE f.tool_id = tools.id
    AND f.trains_by_default IS 'no'
    AND f.opt_out_method IS 'Not applicable (does not train by default)'
    AND f.opt_out_url IS NULL
    AND f.opt_out_available_on IS 'not_applicable'
    AND f.retention_period IS 'Kagi Assistant threads are deleted after one day by default'
    AND f.retention_days IS 1
    AND f.zero_data_retention_offered IS 'unclear'
    AND f.business_plan_differs IS 'unclear'
    AND f.business_plan_note IS NULL
    AND f.source_url IS 'https://help.kagi.com/kagi/ai/assistant.html'
    AND f.last_verified_at IS '2026-12-30'
    AND json_extract(f.evidence, '$.trains_by_default.quote') IS 'When you use the Assistant by Kagi, your data is never used to train AI models (not by us or by the LLM providers), and no account information is shared with the LLM providers.'
    AND json_extract(f.evidence, '$.trains_by_default.checked') IS '2026-12-30'
    AND json_extract(f.evidence, '$.retention_period.quote') IS 'By default and unless otherwise stated, Kagi Assistant automatically deletes conversation threads after one day.'
    AND json_extract(f.evidence, '$.retention_period.checked') IS '2026-12-30'
    AND json_extract(f.evidence, '$.zero_data_retention_offered.quote') IS NULL
    AND json_extract(f.evidence, '$.zero_data_retention_offered.checked') IS NULL))
) = 1 THEN 'ok' ELSE 'FAIL' END AS result;

SELECT 'retool.com' AS check_name, CASE WHEN (
  SELECT COUNT(*) FROM tools
  WHERE domain = 'retool.com' AND shared_domain = 0
    AND compliance_status IS 'compliant'
    AND trains_on_user_data IS 0
    AND opt_out_available IS 0
    AND json(source_urls) = json('["https://docs.retool.com/agents/concepts/faq","https://docs.retool.com/build/apps/concepts/security","https://docs.retool.com/legal/customer-terms-of-service","https://docs.retool.com/legal/privacy-policy"]')
    AND last_checked_at IS '2026-12-30T11:25:00.000Z'
    AND summary IS 'Retool''s Agents FAQ says: "Neither Retool nor the providers of the third-party models will use agent inputs or outputs to train or fine-tune models." For its AI app builder with Retool''s own AI key: "Retool does not use chat history to train or fine-tune internal models and does not permit external LLM providers to do so." If an Enterprise customer brings its own key: "Usage of your data depends on your negotiated agreement with the LLM provider."'
    AND data_retention IS NULL
    AND (EXISTS (SELECT 1 FROM tool_policy_facts f WHERE f.tool_id = tools.id
    AND f.trains_by_default IS 'no'
    AND f.opt_out_method IS 'Not applicable (does not train by default)'
    AND f.opt_out_url IS NULL
    AND f.opt_out_available_on IS 'not_applicable'
    AND f.retention_period IS NULL
    AND f.retention_days IS NULL
    AND f.zero_data_retention_offered IS 'unclear'
    AND f.business_plan_differs IS 'unclear'
    AND f.business_plan_note IS NULL
    AND f.source_url IS 'https://docs.retool.com/agents/concepts/faq'
    AND f.last_verified_at IS '2026-12-30'
    AND json_extract(f.evidence, '$.trains_by_default.quote') IS 'Neither Retool nor the providers of the third-party models will use agent inputs or outputs to train or fine-tune models. […] Retool does not use chat history to train or fine-tune internal models and does not permit external LLM providers to do so.'
    AND json_extract(f.evidence, '$.trains_by_default.checked') IS '2026-12-30'
    AND json_extract(f.evidence, '$.retention_period.quote') IS NULL
    AND json_extract(f.evidence, '$.retention_period.checked') IS NULL
    AND json_extract(f.evidence, '$.zero_data_retention_offered.quote') IS NULL
    AND json_extract(f.evidence, '$.zero_data_retention_offered.checked') IS NULL)
    OR NOT EXISTS (SELECT 1 FROM tool_policy_facts f WHERE f.tool_id = tools.id))
) = 1 THEN 'ok' ELSE 'FAIL' END AS result;

SELECT 'novita_and_deepinfra_still_compliant' AS check_name, CASE WHEN (
  SELECT COUNT(*) FROM tools WHERE domain IN ('novita.ai', 'deepinfra.com') AND compliance_status = 'compliant'
) = 2 THEN 'ok' ELSE 'FAIL' END AS result;

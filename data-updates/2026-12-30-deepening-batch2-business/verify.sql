-- Read-only. Run after apply.sql. Every result must be 'ok'.
SELECT 'cards_unchanged' AS check_name, CASE WHEN (
  SELECT COUNT(*) FROM tools WHERE shared_domain = 0 AND ((domain = 'notion.com' AND compliance_status = 'compliant')
  OR (domain = 'figma.com' AND compliance_status = 'compliant_with_caveats')
  OR (domain = 'loom.com' AND compliance_status = 'unrated')
  OR (domain = 'grammarly.com' AND compliance_status = 'compliant_with_caveats')
  OR (domain = 'zapier.com' AND compliance_status = 'compliant_with_caveats')
  OR (domain = 'hubspot.com' AND compliance_status = 'compliant_with_caveats')
  OR (domain = 'intercom.com' AND compliance_status = 'compliant_with_caveats')
  OR (domain = 'gong.io' AND compliance_status = 'unrated')
  OR (domain = 'fireflies.ai' AND compliance_status = 'compliant')
  OR (domain = 'perplexity.ai' AND compliance_status = 'compliant_with_caveats')
  OR (domain = 'runway.com' AND compliance_status = 'not_compliant')
  OR (domain = 'jasper.ai' AND compliance_status = 'compliant_with_caveats')
  OR (domain = 'descript.com' AND compliance_status = 'unrated')
  OR (domain = 'airtable.com' AND compliance_status = 'compliant')
  OR (domain = 'asana.com' AND compliance_status = 'compliant_with_caveats')
  OR (domain = 'monday.com' AND compliance_status = 'compliant')
  OR (domain = 'clickup.com' AND compliance_status = 'unrated')
  OR (domain = 'datadoghq.com' AND compliance_status = 'unrated')
  OR (domain = 'slack.com' AND compliance_status = 'compliant_with_caveats')
  OR (domain = 'brex.com' AND compliance_status = 'unrated')
  OR (domain = 'ramp.com' AND compliance_status = 'unrated'))
) = 21 THEN 'ok' ELSE 'FAIL' END AS result
UNION ALL
SELECT 'new_rows' AS check_name, CASE WHEN (
  SELECT COUNT(*) FROM tool_tier_facts WHERE EXISTS (SELECT 1 FROM json_each(tool_tier_facts.evidence) e WHERE json_extract(e.value, '$.origin') = 'deepening-batch2-business-2026-12-30:tier') AND ((tier = 'business_team' AND tool_id = (SELECT id FROM tools WHERE domain = 'loom.com')
    AND trains_by_default IS 'unclear'
    AND opt_out_available IS 'unclear'
    AND opt_out_method IS NULL
    AND opt_out_url IS NULL
    AND zero_data_retention IS 'unclear'
    AND retention_days IS NULL
    AND retention_note IS 'Business + AI and Enterprise admins can delete videos automatically after 30, 90 or 365 days, or a period they choose'
    AND dpa_available IS 'yes'
    AND dpa_url IS 'https://www.atlassian.com/legal/data-processing-addendum'
    AND eu_data_residency IS 'unclear'
    AND source_url IS 'https://www.atlassian.com/legal/atlassian-customer-agreement'
    AND last_verified_at IS '2026-12-30')
  OR (tier = 'business_team' AND tool_id = (SELECT id FROM tools WHERE domain = 'gong.io')
    AND trains_by_default IS 'unclear'
    AND opt_out_available IS 'unclear'
    AND opt_out_method IS NULL
    AND opt_out_url IS NULL
    AND zero_data_retention IS 'unclear'
    AND retention_days IS NULL
    AND retention_note IS 'Up to three years or the length of the contract, whichever is shorter. Deleted 30 days after the contract ends'
    AND dpa_available IS 'yes'
    AND dpa_url IS 'https://www.gong.io/legal/data-processing-addendum'
    AND eu_data_residency IS 'yes'
    AND source_url IS 'https://www.gong.io/legal/data-processing-addendum'
    AND last_verified_at IS '2026-12-30')
  OR (tier = 'consumer_free' AND tool_id = (SELECT id FROM tools WHERE domain = 'runway.com')
    AND trains_by_default IS 'yes'
    AND opt_out_available IS 'unclear'
    AND opt_out_method IS NULL
    AND opt_out_url IS NULL
    AND zero_data_retention IS 'unclear'
    AND retention_days IS NULL
    AND retention_note IS NULL
    AND dpa_available IS 'enterprise_only'
    AND dpa_url IS 'https://runway.com/customer-data-processing-addendum.pdf'
    AND eu_data_residency IS 'unclear'
    AND source_url IS 'https://runway.com/terms-of-use'
    AND last_verified_at IS '2026-12-30')
  OR (tier = 'paid_personal' AND tool_id = (SELECT id FROM tools WHERE domain = 'runway.com')
    AND trains_by_default IS 'yes'
    AND opt_out_available IS 'unclear'
    AND opt_out_method IS NULL
    AND opt_out_url IS NULL
    AND zero_data_retention IS 'unclear'
    AND retention_days IS NULL
    AND retention_note IS NULL
    AND dpa_available IS 'enterprise_only'
    AND dpa_url IS 'https://runway.com/customer-data-processing-addendum.pdf'
    AND eu_data_residency IS 'unclear'
    AND source_url IS 'https://runway.com/terms-of-use'
    AND last_verified_at IS '2026-12-30')
  OR (tier = 'business_team' AND tool_id = (SELECT id FROM tools WHERE domain = 'brex.com')
    AND trains_by_default IS 'unclear'
    AND opt_out_available IS 'unclear'
    AND opt_out_method IS NULL
    AND opt_out_url IS NULL
    AND zero_data_retention IS 'unclear'
    AND retention_days IS NULL
    AND retention_note IS NULL
    AND dpa_available IS 'yes'
    AND dpa_url IS 'https://www.brex.com/legal/dpa'
    AND eu_data_residency IS 'unclear'
    AND source_url IS 'https://www.brex.com/legal/dpa'
    AND last_verified_at IS '2026-12-30')
  OR (tier = 'business_team' AND tool_id = (SELECT id FROM tools WHERE domain = 'ramp.com')
    AND trains_by_default IS 'unclear'
    AND opt_out_available IS 'unclear'
    AND opt_out_method IS NULL
    AND opt_out_url IS NULL
    AND zero_data_retention IS 'unclear'
    AND retention_days IS NULL
    AND retention_note IS 'Deleted or de-identified within 90 days of closing the account, with exceptions such as legal and audit records'
    AND dpa_available IS 'yes'
    AND dpa_url IS 'https://ramp.com/legal/customer-terms/services-terms/dpa'
    AND eu_data_residency IS 'unclear'
    AND source_url IS 'https://ramp.com/legal/customer-terms/services-terms/dpa'
    AND last_verified_at IS '2026-12-30'))
) = 6 THEN 'ok' ELSE 'FAIL' END AS result
UNION ALL
SELECT 'filled_rows' AS check_name, CASE WHEN (
  SELECT COUNT(*) FROM tool_tier_facts WHERE EXISTS (SELECT 1 FROM json_each(tool_tier_facts.evidence) e WHERE json_extract(e.value, '$.origin') = 'deepening-batch2-business-2026-12-30:tier-filled') AND ((tier = 'business_team' AND tool_id = (SELECT id FROM tools WHERE domain = 'notion.com')
    AND trains_by_default IS 'no'
    AND opt_out_available IS 'not_applicable'
    AND opt_out_method IS NULL
    AND opt_out_url IS NULL
    AND zero_data_retention IS 'unclear'
    AND retention_days IS 30
    AND retention_note IS 'Applies to Notion''s AI providers on the Free, Plus and Business plans. Enterprise varies by model.'
    AND dpa_available IS 'yes'
    AND dpa_url IS 'https://www.notion.com/help/gdpr-at-notion'
    AND eu_data_residency IS 'enterprise_only'
    AND source_url IS 'https://www.notion.com/help/notion-ai-security-practices'
    AND last_verified_at IS '2026-10-28')
  OR (tier = 'consumer_free' AND tool_id = (SELECT id FROM tools WHERE domain = 'figma.com')
    AND trains_by_default IS 'yes'
    AND opt_out_available IS 'yes'
    AND opt_out_method IS 'A team admin turns off Content training in the team''s settings'
    AND opt_out_url IS NULL
    AND zero_data_retention IS 'unclear'
    AND retention_days IS NULL
    AND retention_note IS NULL
    AND dpa_available IS 'unclear'
    AND dpa_url IS NULL
    AND eu_data_residency IS 'enterprise_only'
    AND source_url IS 'https://help.figma.com/hc/en-us/articles/17725942479127-Manage-AI-settings-and-content-training-for-your-team-or-organization'
    AND last_verified_at IS '2026-12-24')
  OR (tier = 'business_team' AND tool_id = (SELECT id FROM tools WHERE domain = 'figma.com')
    AND trains_by_default IS 'yes'
    AND opt_out_available IS 'yes'
    AND opt_out_method IS 'Professional: a team admin turns off Content training in the team''s settings. Off by default on Organization and Enterprise'
    AND opt_out_url IS NULL
    AND zero_data_retention IS 'unclear'
    AND retention_days IS NULL
    AND retention_note IS NULL
    AND dpa_available IS 'yes'
    AND dpa_url IS 'https://www.figma.com/legal/dpa/'
    AND eu_data_residency IS 'enterprise_only'
    AND source_url IS 'https://help.figma.com/hc/en-us/articles/17725942479127-Manage-AI-settings-and-content-training-for-your-team-or-organization'
    AND last_verified_at IS '2026-12-24')
  OR (tier = 'business_team' AND tool_id = (SELECT id FROM tools WHERE domain = 'grammarly.com')
    AND trains_by_default IS 'yes'
    AND opt_out_available IS 'yes'
    AND opt_out_method IS 'An admin turns off Product Improvement and Training at account.grammarly.com/admin/data_settings'
    AND opt_out_url IS NULL
    AND zero_data_retention IS 'unclear'
    AND retention_days IS NULL
    AND retention_note IS NULL
    AND dpa_available IS 'yes'
    AND dpa_url IS 'https://superhuman.com/legal/dpa'
    AND eu_data_residency IS 'unclear'
    AND source_url IS 'https://support.grammarly.com/hc/en-us/articles/25555503115277-Product-Improvement-and-Training-Control'
    AND last_verified_at IS '2026-10-28')
  OR (tier = 'business_team' AND tool_id = (SELECT id FROM tools WHERE domain = 'zapier.com')
    AND trains_by_default IS 'yes'
    AND opt_out_available IS 'yes'
    AND opt_out_method IS NULL
    AND opt_out_url IS NULL
    AND zero_data_retention IS 'unclear'
    AND retention_days IS NULL
    AND retention_note IS 'Zap content: 29 to 69 days in your account, and up to 4 months in backups. The Company and Enterprise plans can set a shorter period'
    AND dpa_available IS 'yes'
    AND dpa_url IS 'https://zapier.com/legal/data-processing-addendum'
    AND eu_data_residency IS 'no'
    AND source_url IS 'https://zapier.com/legal/automation-platform-information'
    AND last_verified_at IS '2026-10-24')
  OR (tier = 'consumer_free' AND tool_id = (SELECT id FROM tools WHERE domain = 'hubspot.com')
    AND trains_by_default IS 'yes'
    AND opt_out_available IS 'yes'
    AND opt_out_method IS 'A Super Admin turns off AI Model Training under Settings > Account management > AI > Access'
    AND opt_out_url IS NULL
    AND zero_data_retention IS 'unclear'
    AND retention_days IS NULL
    AND retention_note IS NULL
    AND dpa_available IS 'yes'
    AND dpa_url IS 'https://legal.hubspot.com/dpa'
    AND eu_data_residency IS 'unclear'
    AND source_url IS 'https://knowledge.hubspot.com/account-management/manage-your-ai-settings'
    AND last_verified_at IS '2026-12-24')
  OR (tier = 'business_team' AND tool_id = (SELECT id FROM tools WHERE domain = 'hubspot.com')
    AND trains_by_default IS 'yes'
    AND opt_out_available IS 'yes'
    AND opt_out_method IS 'A Super Admin turns off AI Model Training under Settings > Account management > AI > Access'
    AND opt_out_url IS NULL
    AND zero_data_retention IS 'unclear'
    AND retention_days IS NULL
    AND retention_note IS NULL
    AND dpa_available IS 'yes'
    AND dpa_url IS 'https://legal.hubspot.com/dpa'
    AND eu_data_residency IS 'yes'
    AND source_url IS 'https://knowledge.hubspot.com/account-management/manage-your-ai-settings'
    AND last_verified_at IS '2026-12-24')
  OR (tier = 'business_team' AND tool_id = (SELECT id FROM tools WHERE domain = 'intercom.com')
    AND trains_by_default IS 'yes'
    AND opt_out_available IS 'yes'
    AND opt_out_method IS 'Request an opt-out under Settings > Workspace > Security > AI model training and fine-tuning'
    AND opt_out_url IS NULL
    AND zero_data_retention IS 'unclear'
    AND retention_days IS NULL
    AND retention_note IS 'Data on visitors not seen for 9 months is deleted automatically. No period is given for other data'
    AND dpa_available IS 'yes'
    AND dpa_url IS 'https://www.intercom.com/legal/data-processing-agreement'
    AND eu_data_residency IS 'unclear'
    AND source_url IS 'https://www.intercom.com/help/en/articles/11993352-ai-model-training-and-fine-tuning'
    AND last_verified_at IS '2026-12-24')
  OR (tier = 'consumer_free' AND tool_id = (SELECT id FROM tools WHERE domain = 'fireflies.ai')
    AND trains_by_default IS 'no'
    AND opt_out_available IS 'not_applicable'
    AND opt_out_method IS NULL
    AND opt_out_url IS NULL
    AND zero_data_retention IS 'unclear'
    AND retention_days IS NULL
    AND retention_note IS 'Kept while your account is active, then deleted within 30 days of closing it. Outside vendors don''t store meeting content after processing'
    AND dpa_available IS 'unclear'
    AND dpa_url IS NULL
    AND eu_data_residency IS 'unclear'
    AND source_url IS 'https://fireflies.ai/pricing'
    AND last_verified_at IS '2026-12-24')
  OR (tier = 'paid_personal' AND tool_id = (SELECT id FROM tools WHERE domain = 'fireflies.ai')
    AND trains_by_default IS 'no'
    AND opt_out_available IS 'not_applicable'
    AND opt_out_method IS NULL
    AND opt_out_url IS NULL
    AND zero_data_retention IS 'unclear'
    AND retention_days IS NULL
    AND retention_note IS 'Kept while your account is active, then deleted within 30 days of closing it. Outside vendors don''t store meeting content after processing'
    AND dpa_available IS 'unclear'
    AND dpa_url IS NULL
    AND eu_data_residency IS 'unclear'
    AND source_url IS 'https://fireflies.ai/pricing'
    AND last_verified_at IS '2026-12-24')
  OR (tier = 'business_team' AND tool_id = (SELECT id FROM tools WHERE domain = 'fireflies.ai')
    AND trains_by_default IS 'no'
    AND opt_out_available IS 'not_applicable'
    AND opt_out_method IS NULL
    AND opt_out_url IS NULL
    AND zero_data_retention IS 'unclear'
    AND retention_days IS NULL
    AND retention_note IS 'Kept while your account is active, then deleted within 30 days of closing it. Outside vendors don''t store meeting content after processing'
    AND dpa_available IS 'yes'
    AND dpa_url IS 'https://fireflies.ai/dpa'
    AND eu_data_residency IS 'unclear'
    AND source_url IS 'https://fireflies.ai/pricing'
    AND last_verified_at IS '2026-12-24')
  OR (tier = 'business_team' AND tool_id = (SELECT id FROM tools WHERE domain = 'perplexity.ai')
    AND trains_by_default IS 'no'
    AND opt_out_available IS 'not_applicable'
    AND opt_out_method IS NULL
    AND opt_out_url IS NULL
    AND zero_data_retention IS 'unclear'
    AND retention_days IS NULL
    AND retention_note IS 'Uploaded files are kept for 7 days. No single period is stated for other data.'
    AND dpa_available IS 'yes'
    AND dpa_url IS 'https://www.perplexity.ai/hub/legal/dpa'
    AND eu_data_residency IS 'unclear'
    AND source_url IS 'https://www.perplexity.ai/help-center/en/articles/11564572-data-collection-at-perplexity'
    AND last_verified_at IS '2026-10-28')
  OR (tier = 'paid_personal' AND tool_id = (SELECT id FROM tools WHERE domain = 'jasper.ai')
    AND trains_by_default IS 'yes'
    AND opt_out_available IS 'yes'
    AND opt_out_method IS 'EU and UK users only: email legal@jasper.ai to object. No opt-out is described for other regions'
    AND opt_out_url IS NULL
    AND zero_data_retention IS 'unclear'
    AND retention_days IS NULL
    AND retention_note IS NULL
    AND dpa_available IS 'unclear'
    AND dpa_url IS NULL
    AND eu_data_residency IS 'no'
    AND source_url IS 'https://www.jasper.ai/legal/terms'
    AND last_verified_at IS '2026-12-24')
  OR (tier = 'paid_personal' AND tool_id = (SELECT id FROM tools WHERE domain = 'descript.com')
    AND trains_by_default IS 'yes'
    AND opt_out_available IS 'yes'
    AND opt_out_method IS 'Turn off the Share Data with Descript setting'
    AND opt_out_url IS NULL
    AND zero_data_retention IS 'unclear'
    AND retention_days IS NULL
    AND retention_note IS 'Deleted projects are removed from Descript''s servers within 30 days. No period is given for projects you keep'
    AND dpa_available IS 'unclear'
    AND dpa_url IS NULL
    AND eu_data_residency IS 'unclear'
    AND source_url IS 'https://www.descript.com/terms'
    AND last_verified_at IS '2026-12-24')
  OR (tier = 'business_team' AND tool_id = (SELECT id FROM tools WHERE domain = 'descript.com')
    AND trains_by_default IS 'yes'
    AND opt_out_available IS 'yes'
    AND opt_out_method IS 'Turn off the Share Data with Descript setting'
    AND opt_out_url IS NULL
    AND zero_data_retention IS 'unclear'
    AND retention_days IS NULL
    AND retention_note IS 'Deleted projects are removed from Descript''s servers within 30 days. No period is given for projects you keep'
    AND dpa_available IS 'unclear'
    AND dpa_url IS NULL
    AND eu_data_residency IS 'unclear'
    AND source_url IS 'https://www.descript.com/terms'
    AND last_verified_at IS '2026-12-24')
  OR (tier = 'consumer_free' AND tool_id = (SELECT id FROM tools WHERE domain = 'airtable.com')
    AND trains_by_default IS 'no'
    AND opt_out_available IS 'not_applicable'
    AND opt_out_method IS NULL
    AND opt_out_url IS NULL
    AND zero_data_retention IS 'unclear'
    AND retention_days IS 30
    AND retention_note IS 'AI providers may keep inputs and outputs for up to 30 days'
    AND dpa_available IS 'unclear'
    AND dpa_url IS NULL
    AND eu_data_residency IS 'enterprise_only'
    AND source_url IS 'https://www.airtable.com/company/ai-terms'
    AND last_verified_at IS '2026-12-25')
  OR (tier = 'business_team' AND tool_id = (SELECT id FROM tools WHERE domain = 'airtable.com')
    AND trains_by_default IS 'no'
    AND opt_out_available IS 'not_applicable'
    AND opt_out_method IS NULL
    AND opt_out_url IS NULL
    AND zero_data_retention IS 'unclear'
    AND retention_days IS NULL
    AND retention_note IS 'AI providers don''t keep inputs or outputs on Business and Enterprise Scale. On Team they may keep them for up to 30 days'
    AND dpa_available IS 'yes'
    AND dpa_url IS 'https://www.airtable.com/company/dpa'
    AND eu_data_residency IS 'enterprise_only'
    AND source_url IS 'https://www.airtable.com/company/ai-terms'
    AND last_verified_at IS '2026-12-25')
  OR (tier = 'business_team' AND tool_id = (SELECT id FROM tools WHERE domain = 'asana.com')
    AND trains_by_default IS 'yes'
    AND opt_out_available IS 'yes'
    AND opt_out_method IS 'Change the data contribution setting in the Admin Console'
    AND opt_out_url IS NULL
    AND zero_data_retention IS 'unclear'
    AND retention_days IS NULL
    AND retention_note IS NULL
    AND dpa_available IS 'yes'
    AND dpa_url IS 'https://asana.com/terms/data-processing'
    AND eu_data_residency IS 'enterprise_only'
    AND source_url IS 'https://asana.com/terms/privacy-statement'
    AND last_verified_at IS '2026-12-23')
  OR (tier = 'consumer_free' AND tool_id = (SELECT id FROM tools WHERE domain = 'monday.com')
    AND trains_by_default IS 'no'
    AND opt_out_available IS 'not_applicable'
    AND opt_out_method IS NULL
    AND opt_out_url IS NULL
    AND zero_data_retention IS 'unclear'
    AND retention_days IS NULL
    AND retention_note IS NULL
    AND dpa_available IS 'yes'
    AND dpa_url IS 'https://monday.com/l/privacy/dpa/'
    AND eu_data_residency IS 'enterprise_only'
    AND source_url IS 'https://monday.com/l/legal/ai/'
    AND last_verified_at IS '2026-12-24')
  OR (tier = 'business_team' AND tool_id = (SELECT id FROM tools WHERE domain = 'monday.com')
    AND trains_by_default IS 'no'
    AND opt_out_available IS 'not_applicable'
    AND opt_out_method IS NULL
    AND opt_out_url IS NULL
    AND zero_data_retention IS 'unclear'
    AND retention_days IS NULL
    AND retention_note IS NULL
    AND dpa_available IS 'yes'
    AND dpa_url IS 'https://monday.com/l/privacy/dpa/'
    AND eu_data_residency IS 'enterprise_only'
    AND source_url IS 'https://monday.com/l/legal/ai/'
    AND last_verified_at IS '2026-12-24')
  OR (tier = 'business_team' AND tool_id = (SELECT id FROM tools WHERE domain = 'clickup.com')
    AND trains_by_default IS 'unclear'
    AND opt_out_available IS 'unclear'
    AND opt_out_method IS NULL
    AND opt_out_url IS NULL
    AND zero_data_retention IS 'unclear'
    AND retention_days IS NULL
    AND retention_note IS NULL
    AND dpa_available IS 'yes'
    AND dpa_url IS 'https://clickup.com/terms/dpa'
    AND eu_data_residency IS 'enterprise_only'
    AND source_url IS 'https://clickup.com/security'
    AND last_verified_at IS '2026-12-25')
  OR (tier = 'business_team' AND tool_id = (SELECT id FROM tools WHERE domain = 'datadoghq.com')
    AND trains_by_default IS 'unclear'
    AND opt_out_available IS 'unclear'
    AND opt_out_method IS NULL
    AND opt_out_url IS NULL
    AND zero_data_retention IS 'unclear'
    AND retention_days IS NULL
    AND retention_note IS 'Varies by product. Defaults include 15 days for LLM traces, 15 or 30 days for indexed spans and 90 days for audit logs'
    AND dpa_available IS 'yes'
    AND dpa_url IS 'https://www.datadoghq.com/legal/data-processing-addendum/'
    AND eu_data_residency IS 'yes'
    AND source_url IS 'https://www.datadoghq.com/legal/msa/'
    AND last_verified_at IS '2026-12-27')
  OR (tier = 'business_team' AND tool_id = (SELECT id FROM tools WHERE domain = 'slack.com')
    AND trains_by_default IS 'yes'
    AND opt_out_available IS 'yes'
    AND opt_out_method IS 'A workspace or org owner emails feedback@slack.com with the workspace/org URL and the subject line ''Slack global model opt-out request'''
    AND opt_out_url IS NULL
    AND zero_data_retention IS 'unclear'
    AND retention_days IS NULL
    AND retention_note IS 'Paid plans keep data for the life of the workspace by default. You can set a shorter period'
    AND dpa_available IS 'yes'
    AND dpa_url IS 'https://slack.com/intl/en-gb/terms-of-service/data-processing'
    AND eu_data_residency IS 'unclear'
    AND source_url IS 'https://slack.com/intl/en-gb/trust/data-management/privacy-principles'
    AND last_verified_at IS '2026-11-09'))
) = 23 THEN 'ok' ELSE 'FAIL' END AS result
UNION ALL
SELECT 'free_plan_matches_card' AS check_name, CASE WHEN (
  SELECT COUNT(*) FROM tool_tier_facts f JOIN tools t ON t.id = f.tool_id
  WHERE t.domain IN ('notion.com', 'figma.com', 'loom.com', 'grammarly.com', 'zapier.com', 'hubspot.com', 'intercom.com', 'gong.io', 'fireflies.ai', 'perplexity.ai', 'runway.com', 'jasper.ai', 'descript.com', 'airtable.com', 'asana.com', 'monday.com', 'clickup.com', 'datadoghq.com', 'slack.com', 'brex.com', 'ramp.com') AND f.tier = 'consumer_free'
    AND t.compliance_status IS NOT CASE
      WHEN f.trains_by_default = 'no' THEN 'compliant'
      WHEN f.trains_by_default = 'yes' AND f.opt_out_available = 'yes' THEN 'compliant_with_caveats'
      WHEN f.trains_by_default = 'yes' THEN 'not_compliant'
      ELSE 'unrated' END
) = 0 THEN 'ok' ELSE 'FAIL' END AS result;

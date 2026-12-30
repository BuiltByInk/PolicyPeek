-- Read-only. Run after apply.sql. Every result must be 'ok'.
SELECT 'cards_unchanged' AS check_name, CASE WHEN (
  SELECT COUNT(*) FROM tools WHERE (domain = 'ahrefs.com' AND shared_domain = 0 AND compliance_status = 'not_compliant')
  OR (domain = 'apollo.io' AND shared_domain = 0 AND compliance_status = 'not_compliant')
  OR (domain = 'braintrust.dev' AND shared_domain = 0 AND compliance_status = 'compliant')
  OR (domain = 'clay.com' AND shared_domain = 0 AND compliance_status = 'compliant')
  OR (domain = 'coda.io' AND shared_domain = 0 AND compliance_status = 'compliant_with_caveats')
  OR (domain = 'docusign.com' AND shared_domain = 0 AND compliance_status = 'compliant_with_caveats')
  OR (domain = 'e2b.dev' AND shared_domain = 0 AND compliance_status = 'unrated')
  OR (domain = 'exa.ai' AND shared_domain = 0 AND compliance_status = 'not_compliant')
  OR (domain = 'firecrawl.dev' AND shared_domain = 0 AND compliance_status = 'unrated')
  OR (domain = 'llamaindex.ai' AND shared_domain = 0 AND compliance_status = 'compliant')
  OR (domain = 'mailchimp.com' AND shared_domain = 0 AND compliance_status = 'unrated')
  OR (domain = 'mixpanel.com' AND shared_domain = 0 AND compliance_status = 'compliant')
  OR (domain = 'modal.com' AND shared_domain = 0 AND compliance_status = 'compliant')
  OR (domain = 'reclaim.ai' AND shared_domain = 0 AND compliance_status = 'compliant')
  OR (domain = 'semrush.com' AND shared_domain = 0 AND compliance_status = 'compliant')
  OR (domain = 'smartsheet.com' AND shared_domain = 0 AND compliance_status = 'compliant')
  OR (domain = 'snowflake.com' AND shared_domain = 0 AND compliance_status = 'unrated')
  OR (domain = 'superhuman.com' AND shared_domain = 1 AND compliance_status = 'shared_domain_unverified')
  OR (domain = 'typeform.com' AND shared_domain = 0 AND compliance_status = 'unrated')
  OR (domain = 'wandb.ai' AND shared_domain = 0 AND compliance_status = 'unrated')
  OR (domain = 'workday.com' AND shared_domain = 0 AND compliance_status = 'compliant_with_caveats')
) = 21 THEN 'ok' ELSE 'FAIL' END AS result
UNION ALL
SELECT 'new_rows' AS check_name, CASE WHEN (
  SELECT COUNT(*) FROM tool_tier_facts WHERE EXISTS (SELECT 1 FROM json_each(tool_tier_facts.evidence) e WHERE json_extract(e.value, '$.origin') = 'deepening-batch4-saas-and-rechecks-2026-12-30:tier') AND ((tier = 'business_team' AND tool_id = (SELECT id FROM tools WHERE domain = 'ahrefs.com')
    AND trains_by_default IS 'yes'
    AND opt_out_available IS 'unclear'
    AND opt_out_method IS NULL
    AND opt_out_url IS NULL
    AND zero_data_retention IS 'unclear'
    AND retention_days IS NULL
    AND retention_note IS NULL
    AND dpa_available IS 'yes'
    AND dpa_url IS 'https://ahrefs.com/legal/data-processing-addendum'
    AND eu_data_residency IS 'unclear'
    AND source_url IS 'https://ahrefs.com/legal/terms'
    AND last_verified_at IS '2026-12-30')
  OR (tier = 'business_team' AND tool_id = (SELECT id FROM tools WHERE domain = 'docusign.com')
    AND trains_by_default IS 'yes'
    AND opt_out_available IS 'yes'
    AND opt_out_method IS 'Use the opt-out toggle in the Docusign service'
    AND opt_out_url IS NULL
    AND zero_data_retention IS 'unclear'
    AND retention_days IS NULL
    AND retention_note IS NULL
    AND dpa_available IS 'yes'
    AND dpa_url IS 'https://www.docusign.com/legal/terms-and-conditions/data-protection-attachment'
    AND eu_data_residency IS 'unclear'
    AND source_url IS 'https://www.docusign.com/legal/terms-and-conditions/ai-attachment-docusign-services'
    AND last_verified_at IS '2026-12-30')
  OR (tier = 'api_sdk' AND tool_id = (SELECT id FROM tools WHERE domain = 'exa.ai')
    AND trains_by_default IS 'yes'
    AND opt_out_available IS 'unclear'
    AND opt_out_method IS NULL
    AND opt_out_url IS NULL
    AND zero_data_retention IS 'unclear'
    AND retention_days IS NULL
    AND retention_note IS 'Zero retention is available on Growth and Enterprise plans, and has to be turned on for each team. EU teams always have it'
    AND dpa_available IS 'yes'
    AND dpa_url IS NULL
    AND eu_data_residency IS 'yes'
    AND source_url IS 'https://exa.ai/privacy-policy'
    AND last_verified_at IS '2026-12-30')
  OR (tier = 'business_team' AND tool_id = (SELECT id FROM tools WHERE domain = 'llamaindex.ai')
    AND trains_by_default IS 'no'
    AND opt_out_available IS 'not_applicable'
    AND opt_out_method IS NULL
    AND opt_out_url IS NULL
    AND zero_data_retention IS 'unclear'
    AND retention_days IS NULL
    AND retention_note IS 'Input files and outputs are deleted within 48 hours of processing. Indexes and pipelines you store are kept until you delete them or close your account'
    AND dpa_available IS 'yes'
    AND dpa_url IS 'https://www.llamaindex.ai/data-processing-addendum'
    AND eu_data_residency IS 'yes'
    AND source_url IS 'https://www.llamaindex.ai/terms-of-service'
    AND last_verified_at IS '2026-12-30')
  OR (tier = 'consumer_free' AND tool_id = (SELECT id FROM tools WHERE domain = 'mailchimp.com')
    AND trains_by_default IS 'unclear'
    AND opt_out_available IS 'unclear'
    AND opt_out_method IS NULL
    AND opt_out_url IS NULL
    AND zero_data_retention IS 'unclear'
    AND retention_days IS NULL
    AND retention_note IS NULL
    AND dpa_available IS 'yes'
    AND dpa_url IS 'https://mailchimp.com/legal/data-processing-addendum/'
    AND eu_data_residency IS 'unclear'
    AND source_url IS 'https://mailchimp.com/legal/terms/'
    AND last_verified_at IS '2026-12-30')
  OR (tier = 'paid_personal' AND tool_id = (SELECT id FROM tools WHERE domain = 'mailchimp.com')
    AND trains_by_default IS 'unclear'
    AND opt_out_available IS 'unclear'
    AND opt_out_method IS NULL
    AND opt_out_url IS NULL
    AND zero_data_retention IS 'unclear'
    AND retention_days IS NULL
    AND retention_note IS NULL
    AND dpa_available IS 'yes'
    AND dpa_url IS 'https://mailchimp.com/legal/data-processing-addendum/'
    AND eu_data_residency IS 'unclear'
    AND source_url IS 'https://mailchimp.com/legal/terms/'
    AND last_verified_at IS '2026-12-30')
  OR (tier = 'business_team' AND tool_id = (SELECT id FROM tools WHERE domain = 'mailchimp.com')
    AND trains_by_default IS 'unclear'
    AND opt_out_available IS 'unclear'
    AND opt_out_method IS NULL
    AND opt_out_url IS NULL
    AND zero_data_retention IS 'unclear'
    AND retention_days IS NULL
    AND retention_note IS NULL
    AND dpa_available IS 'yes'
    AND dpa_url IS 'https://mailchimp.com/legal/data-processing-addendum/'
    AND eu_data_residency IS 'unclear'
    AND source_url IS 'https://mailchimp.com/legal/terms/'
    AND last_verified_at IS '2026-12-30')
  OR (tier = 'consumer_free' AND tool_id = (SELECT id FROM tools WHERE domain = 'mixpanel.com')
    AND trains_by_default IS 'no'
    AND opt_out_available IS 'not_applicable'
    AND opt_out_method IS NULL
    AND opt_out_url IS NULL
    AND zero_data_retention IS 'unclear'
    AND retention_days IS NULL
    AND retention_note IS 'Data is deleted 2 years after it comes in by default. When the agreement ends, personal information is available to you for 30 days and then destroyed'
    AND dpa_available IS 'yes'
    AND dpa_url IS 'https://mixpanel.com/legal/dpa/'
    AND eu_data_residency IS 'yes'
    AND source_url IS 'https://mixpanel.com/legal/supplemental-terms/'
    AND last_verified_at IS '2026-12-30')
  OR (tier = 'business_team' AND tool_id = (SELECT id FROM tools WHERE domain = 'superhuman.com')
    AND trains_by_default IS 'unclear'
    AND opt_out_available IS 'unclear'
    AND opt_out_method IS NULL
    AND opt_out_url IS NULL
    AND zero_data_retention IS 'unclear'
    AND retention_days IS NULL
    AND retention_note IS NULL
    AND dpa_available IS 'yes'
    AND dpa_url IS 'https://superhuman.com/legal/dpa'
    AND eu_data_residency IS 'unclear'
    AND source_url IS 'https://superhuman.com/legal/terms/customer-business-agreement'
    AND last_verified_at IS '2026-12-30')
  OR (tier = 'consumer_free' AND tool_id = (SELECT id FROM tools WHERE domain = 'typeform.com')
    AND trains_by_default IS 'unclear'
    AND opt_out_available IS 'unclear'
    AND opt_out_method IS NULL
    AND opt_out_url IS NULL
    AND zero_data_retention IS 'unclear'
    AND retention_days IS NULL
    AND retention_note IS 'Data is deleted after 24 months without use'
    AND dpa_available IS 'yes'
    AND dpa_url IS 'https://www.typeform.com/legal/data-processing-agreement'
    AND eu_data_residency IS 'unclear'
    AND source_url IS 'https://www.typeform.com/legal/data-processing-agreement'
    AND last_verified_at IS '2026-12-30')
  OR (tier = 'paid_personal' AND tool_id = (SELECT id FROM tools WHERE domain = 'typeform.com')
    AND trains_by_default IS 'unclear'
    AND opt_out_available IS 'unclear'
    AND opt_out_method IS NULL
    AND opt_out_url IS NULL
    AND zero_data_retention IS 'unclear'
    AND retention_days IS NULL
    AND retention_note IS NULL
    AND dpa_available IS 'yes'
    AND dpa_url IS 'https://www.typeform.com/legal/data-processing-agreement'
    AND eu_data_residency IS 'unclear'
    AND source_url IS 'https://www.typeform.com/legal/data-processing-agreement'
    AND last_verified_at IS '2026-12-30')
  OR (tier = 'business_team' AND tool_id = (SELECT id FROM tools WHERE domain = 'typeform.com')
    AND trains_by_default IS 'unclear'
    AND opt_out_available IS 'unclear'
    AND opt_out_method IS NULL
    AND opt_out_url IS NULL
    AND zero_data_retention IS 'unclear'
    AND retention_days IS NULL
    AND retention_note IS NULL
    AND dpa_available IS 'yes'
    AND dpa_url IS 'https://www.typeform.com/legal/data-processing-agreement'
    AND eu_data_residency IS 'enterprise_only'
    AND source_url IS 'https://www.typeform.com/legal/data-processing-agreement'
    AND last_verified_at IS '2026-12-30'))
) = 12 THEN 'ok' ELSE 'FAIL' END AS result
UNION ALL
SELECT 'filled_rows' AS check_name, CASE WHEN (
  SELECT COUNT(*) FROM tool_tier_facts WHERE EXISTS (SELECT 1 FROM json_each(tool_tier_facts.evidence) e WHERE json_extract(e.value, '$.origin') = 'deepening-batch4-saas-and-rechecks-2026-12-30:tier-filled') AND ((tier = 'consumer_free' AND tool_id = (SELECT id FROM tools WHERE domain = 'ahrefs.com')
    AND trains_by_default IS 'yes'
    AND opt_out_available IS 'unclear'
    AND opt_out_method IS NULL
    AND opt_out_url IS NULL
    AND zero_data_retention IS 'unclear'
    AND retention_days IS NULL
    AND retention_note IS NULL
    AND dpa_available IS 'yes'
    AND dpa_url IS 'https://ahrefs.com/legal/data-processing-addendum'
    AND eu_data_residency IS 'unclear'
    AND source_url IS 'https://ahrefs.com/legal/terms'
    AND last_verified_at IS '2026-12-24')
  OR (tier = 'paid_personal' AND tool_id = (SELECT id FROM tools WHERE domain = 'ahrefs.com')
    AND trains_by_default IS 'yes'
    AND opt_out_available IS 'unclear'
    AND opt_out_method IS NULL
    AND opt_out_url IS NULL
    AND zero_data_retention IS 'unclear'
    AND retention_days IS NULL
    AND retention_note IS NULL
    AND dpa_available IS 'yes'
    AND dpa_url IS 'https://ahrefs.com/legal/data-processing-addendum'
    AND eu_data_residency IS 'unclear'
    AND source_url IS 'https://ahrefs.com/legal/terms'
    AND last_verified_at IS '2026-12-24')
  OR (tier = 'consumer_free' AND tool_id = (SELECT id FROM tools WHERE domain = 'apollo.io')
    AND trains_by_default IS 'yes'
    AND opt_out_available IS 'unclear'
    AND opt_out_method IS NULL
    AND opt_out_url IS NULL
    AND zero_data_retention IS 'unclear'
    AND retention_days IS NULL
    AND retention_note IS 'If you choose deletion, customer personal data is deleted within 90 days of the agreement ending'
    AND dpa_available IS 'yes'
    AND dpa_url IS 'https://www.apollo.io/dpa'
    AND eu_data_residency IS 'unclear'
    AND source_url IS 'https://www.apollo.io/ai-policy'
    AND last_verified_at IS '2026-12-24')
  OR (tier = 'business_team' AND tool_id = (SELECT id FROM tools WHERE domain = 'apollo.io')
    AND trains_by_default IS 'yes'
    AND opt_out_available IS 'unclear'
    AND opt_out_method IS NULL
    AND opt_out_url IS NULL
    AND zero_data_retention IS 'unclear'
    AND retention_days IS NULL
    AND retention_note IS 'If you choose deletion, customer personal data is deleted within 90 days of the agreement ending'
    AND dpa_available IS 'yes'
    AND dpa_url IS 'https://www.apollo.io/dpa'
    AND eu_data_residency IS 'unclear'
    AND source_url IS 'https://www.apollo.io/ai-policy'
    AND last_verified_at IS '2026-12-24')
  OR (tier = 'business_team' AND tool_id = (SELECT id FROM tools WHERE domain = 'braintrust.dev')
    AND trains_by_default IS 'no'
    AND opt_out_available IS 'not_applicable'
    AND opt_out_method IS NULL
    AND opt_out_url IS NULL
    AND zero_data_retention IS 'unclear'
    AND retention_days IS NULL
    AND retention_note IS 'Stored data: 14 days on Starter, 30 days on Pro and custom on Enterprise. Personal data is returned or deleted within 60 days of the agreement ending'
    AND dpa_available IS 'yes'
    AND dpa_url IS 'https://www.braintrust.dev/legal/dpa'
    AND eu_data_residency IS 'yes'
    AND source_url IS 'https://www.braintrust.dev/legal/dpa'
    AND last_verified_at IS '2026-12-25')
  OR (tier = 'business_team' AND tool_id = (SELECT id FROM tools WHERE domain = 'clay.com')
    AND trains_by_default IS 'no'
    AND opt_out_available IS 'not_applicable'
    AND opt_out_method IS NULL
    AND opt_out_url IS NULL
    AND zero_data_retention IS 'unclear'
    AND retention_days IS NULL
    AND retention_note IS 'Deleting a workspace removes all its data after 30 days'
    AND dpa_available IS 'yes'
    AND dpa_url IS 'https://www.clay.com/dpa'
    AND eu_data_residency IS 'unclear'
    AND source_url IS 'https://www.clay.com/legal/terms-of-service'
    AND last_verified_at IS '2026-12-25')
  OR (tier = 'business_team' AND tool_id = (SELECT id FROM tools WHERE domain = 'coda.io')
    AND trains_by_default IS 'no'
    AND opt_out_available IS 'not_applicable'
    AND opt_out_method IS NULL
    AND opt_out_url IS NULL
    AND zero_data_retention IS 'unclear'
    AND retention_days IS NULL
    AND retention_note IS 'Deleted docs can be recovered for 7 days, then stay in backups for another 35 days'
    AND dpa_available IS 'yes'
    AND dpa_url IS 'https://superhuman.com/legal/dpa'
    AND eu_data_residency IS 'unclear'
    AND source_url IS 'https://superhuman.com/legal/terms/customer-business-agreement'
    AND last_verified_at IS '2026-12-25')
  OR (tier = 'api_sdk' AND tool_id = (SELECT id FROM tools WHERE domain = 'e2b.dev')
    AND trains_by_default IS 'unclear'
    AND opt_out_available IS 'unclear'
    AND opt_out_method IS NULL
    AND opt_out_url IS NULL
    AND zero_data_retention IS 'unclear'
    AND retention_days IS NULL
    AND retention_note IS NULL
    AND dpa_available IS 'yes'
    AND dpa_url IS NULL
    AND eu_data_residency IS 'yes'
    AND source_url IS 'https://e2b.dev/security'
    AND last_verified_at IS '2026-12-27')
  OR (tier = 'api_sdk' AND tool_id = (SELECT id FROM tools WHERE domain = 'firecrawl.dev')
    AND trains_by_default IS 'unclear'
    AND opt_out_available IS 'unclear'
    AND opt_out_method IS NULL
    AND opt_out_url IS NULL
    AND zero_data_retention IS 'enterprise_only'
    AND retention_days IS NULL
    AND retention_note IS 'With zero retention on, screenshots, audio, video and Agent results are still kept for 24 hours'
    AND dpa_available IS 'yes'
    AND dpa_url IS NULL
    AND eu_data_residency IS 'no'
    AND source_url IS 'https://docs.firecrawl.dev/security.md'
    AND last_verified_at IS '2026-12-25')
  OR (tier = 'consumer_free' AND tool_id = (SELECT id FROM tools WHERE domain = 'llamaindex.ai')
    AND trains_by_default IS 'no'
    AND opt_out_available IS 'not_applicable'
    AND opt_out_method IS NULL
    AND opt_out_url IS NULL
    AND zero_data_retention IS 'unclear'
    AND retention_days IS NULL
    AND retention_note IS 'Input files and outputs are deleted within 48 hours of processing. Indexes and pipelines you store are kept until you delete them or close your account'
    AND dpa_available IS 'yes'
    AND dpa_url IS 'https://www.llamaindex.ai/data-processing-addendum'
    AND eu_data_residency IS 'yes'
    AND source_url IS 'https://www.llamaindex.ai/terms-of-service'
    AND last_verified_at IS '2026-12-27')
  OR (tier = 'paid_personal' AND tool_id = (SELECT id FROM tools WHERE domain = 'llamaindex.ai')
    AND trains_by_default IS 'no'
    AND opt_out_available IS 'not_applicable'
    AND opt_out_method IS NULL
    AND opt_out_url IS NULL
    AND zero_data_retention IS 'unclear'
    AND retention_days IS NULL
    AND retention_note IS 'Input files and outputs are deleted within 48 hours of processing. Indexes and pipelines you store are kept until you delete them or close your account'
    AND dpa_available IS 'yes'
    AND dpa_url IS 'https://www.llamaindex.ai/data-processing-addendum'
    AND eu_data_residency IS 'yes'
    AND source_url IS 'https://www.llamaindex.ai/terms-of-service'
    AND last_verified_at IS '2026-12-27')
  OR (tier = 'api_sdk' AND tool_id = (SELECT id FROM tools WHERE domain = 'llamaindex.ai')
    AND trains_by_default IS 'no'
    AND opt_out_available IS 'not_applicable'
    AND opt_out_method IS NULL
    AND opt_out_url IS NULL
    AND zero_data_retention IS 'unclear'
    AND retention_days IS NULL
    AND retention_note IS 'Input files and outputs are deleted within 48 hours of processing. Indexes and pipelines you store are kept until you delete them or close your account'
    AND dpa_available IS 'yes'
    AND dpa_url IS 'https://www.llamaindex.ai/data-processing-addendum'
    AND eu_data_residency IS 'yes'
    AND source_url IS 'https://www.llamaindex.ai/terms-of-service'
    AND last_verified_at IS '2026-12-27')
  OR (tier = 'business_team' AND tool_id = (SELECT id FROM tools WHERE domain = 'mixpanel.com')
    AND trains_by_default IS 'no'
    AND opt_out_available IS 'not_applicable'
    AND opt_out_method IS NULL
    AND opt_out_url IS NULL
    AND zero_data_retention IS 'unclear'
    AND retention_days IS NULL
    AND retention_note IS 'Data is deleted 2 years after it comes in by default. When the agreement ends, personal information is available to you for 30 days and then destroyed'
    AND dpa_available IS 'yes'
    AND dpa_url IS 'https://mixpanel.com/legal/dpa/'
    AND eu_data_residency IS 'yes'
    AND source_url IS 'https://mixpanel.com/legal/supplemental-terms/'
    AND last_verified_at IS '2026-12-27')
  OR (tier = 'api_sdk' AND tool_id = (SELECT id FROM tools WHERE domain = 'modal.com')
    AND trains_by_default IS 'no'
    AND opt_out_available IS 'not_applicable'
    AND opt_out_method IS NULL
    AND opt_out_url IS NULL
    AND zero_data_retention IS 'yes'
    AND retention_days IS NULL
    AND retention_note IS 'Zero retention covers Servers, Endpoints and Model APIs. Function inputs and outputs are kept for up to 7 days. Logs: 1 day on Starter, 30 days on Team'
    AND dpa_available IS 'yes'
    AND dpa_url IS 'https://modal.com/legal/terms'
    AND eu_data_residency IS 'unclear'
    AND source_url IS 'https://modal.com/legal/terms'
    AND last_verified_at IS '2026-12-25')
  OR (tier = 'consumer_free' AND tool_id = (SELECT id FROM tools WHERE domain = 'reclaim.ai')
    AND trains_by_default IS 'no'
    AND opt_out_available IS 'not_applicable'
    AND opt_out_method IS NULL
    AND opt_out_url IS NULL
    AND zero_data_retention IS 'unclear'
    AND retention_days IS NULL
    AND retention_note IS 'Calendar data is wiped within one hour of you deleting your account'
    AND dpa_available IS 'unclear'
    AND dpa_url IS NULL
    AND eu_data_residency IS 'no'
    AND source_url IS 'https://reclaim.ai/'
    AND last_verified_at IS '2026-12-27')
  OR (tier = 'business_team' AND tool_id = (SELECT id FROM tools WHERE domain = 'reclaim.ai')
    AND trains_by_default IS 'no'
    AND opt_out_available IS 'not_applicable'
    AND opt_out_method IS NULL
    AND opt_out_url IS NULL
    AND zero_data_retention IS 'unclear'
    AND retention_days IS NULL
    AND retention_note IS 'Calendar data is wiped within one hour of you deleting your account'
    AND dpa_available IS 'yes'
    AND dpa_url IS 'https://reclaim.ai/dpa'
    AND eu_data_residency IS 'no'
    AND source_url IS 'https://reclaim.ai/'
    AND last_verified_at IS '2026-12-27')
  OR (tier = 'consumer_free' AND tool_id = (SELECT id FROM tools WHERE domain = 'semrush.com')
    AND trains_by_default IS 'no'
    AND opt_out_available IS 'not_applicable'
    AND opt_out_method IS NULL
    AND opt_out_url IS NULL
    AND zero_data_retention IS 'unclear'
    AND retention_days IS NULL
    AND retention_note IS 'Semrush may erase your data after the agreement ends or you close your account, but not within the first 30 days'
    AND dpa_available IS 'yes'
    AND dpa_url IS 'https://www.semrush.com/company/legal/dpa/'
    AND eu_data_residency IS 'unclear'
    AND source_url IS 'https://www.semrush.com/company/legal/semrush-artificial-intelligence-services-terms/'
    AND last_verified_at IS '2026-12-24')
  OR (tier = 'paid_personal' AND tool_id = (SELECT id FROM tools WHERE domain = 'semrush.com')
    AND trains_by_default IS 'no'
    AND opt_out_available IS 'not_applicable'
    AND opt_out_method IS NULL
    AND opt_out_url IS NULL
    AND zero_data_retention IS 'unclear'
    AND retention_days IS NULL
    AND retention_note IS 'Semrush may erase your data after the agreement ends or you close your account, but not within the first 30 days'
    AND dpa_available IS 'yes'
    AND dpa_url IS 'https://www.semrush.com/company/legal/dpa/'
    AND eu_data_residency IS 'unclear'
    AND source_url IS 'https://www.semrush.com/company/legal/semrush-artificial-intelligence-services-terms/'
    AND last_verified_at IS '2026-12-24')
  OR (tier = 'business_team' AND tool_id = (SELECT id FROM tools WHERE domain = 'semrush.com')
    AND trains_by_default IS 'no'
    AND opt_out_available IS 'not_applicable'
    AND opt_out_method IS NULL
    AND opt_out_url IS NULL
    AND zero_data_retention IS 'unclear'
    AND retention_days IS NULL
    AND retention_note IS 'Semrush may erase your data after the agreement ends or you close your account, but not within the first 30 days'
    AND dpa_available IS 'yes'
    AND dpa_url IS 'https://www.semrush.com/company/legal/dpa/'
    AND eu_data_residency IS 'unclear'
    AND source_url IS 'https://www.semrush.com/company/legal/semrush-artificial-intelligence-services-terms/'
    AND last_verified_at IS '2026-12-24')
  OR (tier = 'business_team' AND tool_id = (SELECT id FROM tools WHERE domain = 'smartsheet.com')
    AND trains_by_default IS 'no'
    AND opt_out_available IS 'not_applicable'
    AND opt_out_method IS NULL
    AND opt_out_url IS NULL
    AND zero_data_retention IS 'unclear'
    AND retention_days IS NULL
    AND retention_note IS 'Your content is deleted within 180 days of the contract ending'
    AND dpa_available IS 'yes'
    AND dpa_url IS 'https://www.smartsheet.com/legal/DPA'
    AND eu_data_residency IS 'yes'
    AND source_url IS 'https://www.smartsheet.com/enterprise-grade-security'
    AND last_verified_at IS '2026-12-27')
  OR (tier = 'business_team' AND tool_id = (SELECT id FROM tools WHERE domain = 'snowflake.com')
    AND trains_by_default IS 'unclear'
    AND opt_out_available IS 'unclear'
    AND opt_out_method IS NULL
    AND opt_out_url IS NULL
    AND zero_data_retention IS 'unclear'
    AND retention_days IS NULL
    AND retention_note IS 'Changed and deleted data is kept for 1 day by default, or up to 90 days if you choose on Enterprise and higher. Snowflake may be able to recover it for another 7 days'
    AND dpa_available IS 'unclear'
    AND dpa_url IS NULL
    AND eu_data_residency IS 'yes'
    AND source_url IS 'https://docs.snowflake.com/en/user-guide/intro-regions'
    AND last_verified_at IS '2026-12-27')
  OR (tier = 'consumer_free' AND tool_id = (SELECT id FROM tools WHERE domain = 'wandb.ai')
    AND trains_by_default IS 'unclear'
    AND opt_out_available IS 'unclear'
    AND opt_out_method IS NULL
    AND opt_out_url IS NULL
    AND zero_data_retention IS 'unclear'
    AND retention_days IS NULL
    AND retention_note IS 'Deleted runs, run files and artifacts can be restored for 7 days'
    AND dpa_available IS 'yes'
    AND dpa_url IS 'https://wandb.ai/site/dpa'
    AND eu_data_residency IS 'no'
    AND source_url IS 'https://wandb.ai/site/terms/'
    AND last_verified_at IS '2026-12-25')
  OR (tier = 'paid_personal' AND tool_id = (SELECT id FROM tools WHERE domain = 'wandb.ai')
    AND trains_by_default IS 'unclear'
    AND opt_out_available IS 'unclear'
    AND opt_out_method IS NULL
    AND opt_out_url IS NULL
    AND zero_data_retention IS 'unclear'
    AND retention_days IS NULL
    AND retention_note IS 'Deleted runs, run files and artifacts can be restored for 7 days'
    AND dpa_available IS 'yes'
    AND dpa_url IS 'https://wandb.ai/site/dpa'
    AND eu_data_residency IS 'no'
    AND source_url IS 'https://wandb.ai/site/terms/'
    AND last_verified_at IS '2026-12-25')
  OR (tier = 'business_team' AND tool_id = (SELECT id FROM tools WHERE domain = 'wandb.ai')
    AND trains_by_default IS 'unclear'
    AND opt_out_available IS 'unclear'
    AND opt_out_method IS NULL
    AND opt_out_url IS NULL
    AND zero_data_retention IS 'unclear'
    AND retention_days IS NULL
    AND retention_note IS 'Deleted runs, run files and artifacts can be restored for 7 days'
    AND dpa_available IS 'yes'
    AND dpa_url IS 'https://wandb.ai/site/dpa'
    AND eu_data_residency IS 'yes'
    AND source_url IS 'https://wandb.ai/site/terms/'
    AND last_verified_at IS '2026-12-25')
  OR (tier = 'business_team' AND tool_id = (SELECT id FROM tools WHERE domain = 'workday.com')
    AND trains_by_default IS 'yes'
    AND opt_out_available IS 'yes'
    AND opt_out_method IS 'Turn it off in the Data Contribution for Workday AI report'
    AND opt_out_url IS 'https://doc.workday.com/admin-guide/en-us/workday-ai/ai-data-contributions/faq--transitioning-from-innovation-services-addend.html'
    AND zero_data_retention IS 'unclear'
    AND retention_days IS NULL
    AND retention_note IS NULL
    AND dpa_available IS 'yes'
    AND dpa_url IS 'https://www.workday.com/content/dam/web/en-us/documents/legal/umsa-universal-data-processing-exhibit-limited.pdf'
    AND eu_data_residency IS 'unclear'
    AND source_url IS 'https://doc.workday.com/admin-guide/en-us/workday-ai/ai-data-contributions/concept--machine-learning-for-umsa-subscribers.html'
    AND last_verified_at IS '2026-12-27'))
) = 25 THEN 'ok' ELSE 'FAIL' END AS result
UNION ALL
SELECT 'free_plan_matches_card' AS check_name, CASE WHEN (
  SELECT COUNT(*) FROM tool_tier_facts f JOIN tools t ON t.id = f.tool_id
  WHERE t.domain IN ('ahrefs.com', 'apollo.io', 'braintrust.dev', 'clay.com', 'coda.io', 'docusign.com', 'e2b.dev', 'exa.ai', 'firecrawl.dev', 'llamaindex.ai', 'mailchimp.com', 'mixpanel.com', 'modal.com', 'reclaim.ai', 'semrush.com', 'smartsheet.com', 'snowflake.com', 'superhuman.com', 'typeform.com', 'wandb.ai', 'workday.com') AND t.shared_domain = 0 AND f.tier = 'consumer_free'
    AND t.compliance_status IS NOT CASE
      WHEN f.trains_by_default = 'no' THEN 'compliant'
      WHEN f.trains_by_default = 'yes' AND f.opt_out_available = 'yes' THEN 'compliant_with_caveats'
      WHEN f.trains_by_default = 'yes' THEN 'not_compliant'
      ELSE 'unrated' END
) = 0 THEN 'ok' ELSE 'FAIL' END AS result;

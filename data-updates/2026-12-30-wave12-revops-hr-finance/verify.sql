-- Read-only. Run after apply.sql. Every result must be 'ok'.
SELECT 'highspot.com' AS check_name, CASE WHEN EXISTS (SELECT 1 FROM tools WHERE tools.name IS 'Highspot'
  AND tools.domain IS 'highspot.com'
  AND tools.compliance_status IS 'compliant'
  AND tools.summary IS 'Highspot''s enterprise page says: "Never uses your customer data to train AI models". Other Highspot pages word it more narrowly, ruling out only third-party or public models. These are product pages: we didn''t find its customer contract or data processing agreement. Highspot is now part of Seismic.'
  AND tools.data_retention IS NULL
  AND tools.trains_on_user_data IS 0
  AND tools.gdpr_mentioned IS 1
  AND tools.opt_out_available IS 0
  AND tools.source_urls IS '["https://www.highspot.com/solutions/enterprise-sales-enablement/","https://www.highspot.com/solutions/financial-services/","https://www.highspot.com/product/security/","https://www.highspot.com/product/sales-coaching-software/"]'
  AND tools.verified IS 1
  AND tools.auto_published IS 0
  AND tools.shared_domain IS 0
  AND tools.sourced_from_archive IS 0
  AND tools.manual_override IS 1
  AND tools.last_checked_at IS '2026-12-30T20:14:00.000Z'
  AND EXISTS (SELECT 1 FROM tool_policy_facts f WHERE f.tool_id = tools.id AND f.trains_by_default IS 'no'
  AND f.opt_out_method IS 'Not applicable (does not train by default)'
  AND f.opt_out_url IS NULL
  AND f.opt_out_available_on IS 'not_applicable'
  AND f.retention_period IS NULL
  AND f.retention_days IS NULL
  AND f.zero_data_retention_offered IS 'unclear'
  AND f.business_plan_differs IS 'unclear'
  AND f.business_plan_note IS NULL
  AND f.source_url IS 'https://www.highspot.com/solutions/enterprise-sales-enablement/'
  AND f.last_verified_at IS '2026-12-30'
  AND f.evidence IS '{"trains_by_default":{"quote":"Never uses your customer data to train AI models […] a commitment to never using customer data to train models","url":["https://www.highspot.com/solutions/enterprise-sales-enablement/","https://www.highspot.com/solutions/financial-services/"],"checked":"2026-12-30","origin":"live-page-2026-12-30"}}')
  AND EXISTS (SELECT 1 FROM tool_tier_facts x WHERE x.tool_id = tools.id AND x.tier IS 'business_team'
  AND x.trains_by_default IS 'no'
  AND x.opt_out_available IS 'not_applicable'
  AND x.zero_data_retention IS 'unclear'
  AND x.dpa_available IS 'unclear'
  AND x.eu_data_residency IS 'unclear'
  AND x.opt_out_method IS NULL
  AND x.opt_out_url IS NULL
  AND x.retention_days IS NULL
  AND x.retention_note IS NULL
  AND x.dpa_url IS NULL
  AND x.source_url IS 'https://www.highspot.com/solutions/enterprise-sales-enablement/'
  AND x.last_verified_at IS '2026-12-30'
  AND x.evidence IS '{"trains_by_default":{"quote":"Never uses your customer data to train AI models […] a commitment to never using customer data to train models","url":["https://www.highspot.com/solutions/enterprise-sales-enablement/","https://www.highspot.com/solutions/financial-services/"],"checked":"2026-12-30","origin":"live-page-2026-12-30"},"opt_out_available":{"quote":"Never uses your customer data to train AI models […] a commitment to never using customer data to train models","url":["https://www.highspot.com/solutions/enterprise-sales-enablement/","https://www.highspot.com/solutions/financial-services/"],"checked":"2026-12-30","origin":"live-page-2026-12-30"}}')
  AND (SELECT COUNT(*) FROM tool_tier_facts x WHERE x.tool_id = tools.id) = 1
) THEN 'ok' ELSE 'FAIL' END AS result;
SELECT 'pendo.io' AS check_name, CASE WHEN EXISTS (SELECT 1 FROM tools WHERE tools.name IS 'Pendo'
  AND tools.domain IS 'pendo.io'
  AND tools.compliance_status IS 'compliant'
  AND tools.summary IS 'Pendo says: "Pendo does not train on your customer data. Full stop." The one exception is models it trains for you alone on your users'' behavior, which it doesn''t share and deletes with your account. Its outside AI providers don''t get your data for training. It may use aggregated, anonymized data to improve its platform.'
  AND tools.data_retention IS NULL
  AND tools.trains_on_user_data IS 0
  AND tools.gdpr_mentioned IS 1
  AND tools.opt_out_available IS 0
  AND tools.source_urls IS '["https://www.pendo.io/contract-center/customers/","https://www.pendo.io/pendo-blog/how-to-get-pendos-ai-features-approved-at-your-company/"]'
  AND tools.verified IS 1
  AND tools.auto_published IS 0
  AND tools.shared_domain IS 0
  AND tools.sourced_from_archive IS 0
  AND tools.manual_override IS 1
  AND tools.last_checked_at IS '2026-12-30T20:14:00.000Z'
  AND EXISTS (SELECT 1 FROM tool_policy_facts f WHERE f.tool_id = tools.id AND f.trains_by_default IS 'no'
  AND f.opt_out_method IS 'Not applicable (does not train by default)'
  AND f.opt_out_url IS NULL
  AND f.opt_out_available_on IS 'not_applicable'
  AND f.retention_period IS NULL
  AND f.retention_days IS NULL
  AND f.zero_data_retention_offered IS 'unclear'
  AND f.business_plan_differs IS 'unclear'
  AND f.business_plan_note IS NULL
  AND f.source_url IS 'https://www.pendo.io/contract-center/customers/'
  AND f.last_verified_at IS '2026-12-30'
  AND f.evidence IS '{"trains_by_default":{"quote":"Pendo does not train on your customer data. Full stop. […] We train subscription-specific machine-learning models (non-generative) using your behavioral data in isolation of other customers'' data. […] is never shared with other customers or with third parties and such customer model is deleted upon deletion of customer''s account.","url":["https://www.pendo.io/pendo-blog/how-to-get-pendos-ai-features-approved-at-your-company/","https://www.pendo.io/contract-center/customers/"],"checked":"2026-12-30","origin":"live-page-2026-12-30"}}')
  AND EXISTS (SELECT 1 FROM tool_tier_facts x WHERE x.tool_id = tools.id AND x.tier IS 'business_team'
  AND x.trains_by_default IS 'no'
  AND x.opt_out_available IS 'not_applicable'
  AND x.zero_data_retention IS 'unclear'
  AND x.dpa_available IS 'yes'
  AND x.eu_data_residency IS 'yes'
  AND x.opt_out_method IS NULL
  AND x.opt_out_url IS NULL
  AND x.retention_days IS NULL
  AND x.retention_note IS 'The model trained for a customer is deleted when that customer''s account is deleted'
  AND x.dpa_url IS 'https://www.pendo.io/contract-center/customers/'
  AND x.source_url IS 'https://www.pendo.io/pendo-blog/how-to-get-pendos-ai-features-approved-at-your-company/'
  AND x.last_verified_at IS '2026-12-30'
  AND x.evidence IS '{"trains_by_default":{"quote":"Pendo does not train on your customer data. Full stop. […] We train subscription-specific machine-learning models (non-generative) using your behavioral data in isolation of other customers'' data. […] is never shared with other customers or with third parties and such customer model is deleted upon deletion of customer''s account. […] your data is never submitted to those providers for model training or development.","url":["https://www.pendo.io/pendo-blog/how-to-get-pendos-ai-features-approved-at-your-company/","https://www.pendo.io/contract-center/customers/"],"checked":"2026-12-30","origin":"live-page-2026-12-30"},"opt_out_available":{"quote":"Pendo does not train on your customer data. Full stop. […] We train subscription-specific machine-learning models (non-generative) using your behavioral data in isolation of other customers'' data. […] is never shared with other customers or with third parties and such customer model is deleted upon deletion of customer''s account. […] your data is never submitted to those providers for model training or development.","url":["https://www.pendo.io/pendo-blog/how-to-get-pendos-ai-features-approved-at-your-company/","https://www.pendo.io/contract-center/customers/"],"checked":"2026-12-30","origin":"live-page-2026-12-30"},"dpa_available":{"quote":"Our DPA, Security Exhibit, Terms of Service, and Acceptable Use Policy are all publicly available at pendo.io/contract-center/customers.","url":["https://www.pendo.io/pendo-blog/how-to-get-pendos-ai-features-approved-at-your-company/"],"checked":"2026-12-30","origin":"live-page-2026-12-30"},"dpa_url":{"quote":"Our DPA, Security Exhibit, Terms of Service, and Acceptable Use Policy are all publicly available at pendo.io/contract-center/customers.","url":["https://www.pendo.io/pendo-blog/how-to-get-pendos-ai-features-approved-at-your-company/"],"checked":"2026-12-30","origin":"live-page-2026-12-30"},"eu_data_residency":{"quote":"Available data center locations: […] European Economic Area […] For customers in the EU data environment, Google Generative AI, OpenAI, and Pendo AI features are all off by default with opt-in available.","url":["https://www.pendo.io/contract-center/customers/","https://www.pendo.io/pendo-blog/how-to-get-pendos-ai-features-approved-at-your-company/"],"checked":"2026-12-30","origin":"live-page-2026-12-30"},"retention_note":{"quote":"is never shared with other customers or with third parties and such customer model is deleted upon deletion of customer''s account.","url":["https://www.pendo.io/contract-center/customers/"],"checked":"2026-12-30","origin":"live-page-2026-12-30"}}')
  AND (SELECT COUNT(*) FROM tool_tier_facts x WHERE x.tool_id = tools.id) = 1
) THEN 'ok' ELSE 'FAIL' END AS result;
SELECT 'qualified.com' AS check_name, CASE WHEN EXISTS (SELECT 1 FROM tools WHERE tools.name IS 'Qualified'
  AND tools.domain IS 'qualified.com'
  AND tools.compliance_status IS 'unrated'
  AND tools.summary IS 'Policy unclear: Qualified''s privacy policy (25 September 2025) says your information isn''t used to train generalized AI models. But that policy doesn''t cover what Qualified collects from visitors to its customers'' websites, and the contract pages we read don''t mention AI training. They let it use anonymized or aggregated data to improve its services.'
  AND tools.data_retention IS NULL
  AND tools.trains_on_user_data IS NULL
  AND tools.gdpr_mentioned IS 1
  AND tools.opt_out_available IS NULL
  AND tools.source_urls IS '["https://www.qualified.com/legal/privacy","https://www.qualified.com/legal/data-processing-addendum","https://www.qualified.com/legal/terms-of-service","https://www.qualified.com/trust"]'
  AND tools.verified IS 1
  AND tools.auto_published IS 0
  AND tools.shared_domain IS 0
  AND tools.sourced_from_archive IS 0
  AND tools.manual_override IS 1
  AND tools.last_checked_at IS '2026-12-30T20:14:00.000Z'
  AND EXISTS (SELECT 1 FROM tool_policy_facts f WHERE f.tool_id = tools.id AND f.trains_by_default IS 'unclear'
  AND f.opt_out_method IS NULL
  AND f.opt_out_url IS NULL
  AND f.opt_out_available_on IS 'unclear'
  AND f.retention_period IS NULL
  AND f.retention_days IS NULL
  AND f.zero_data_retention_offered IS 'unclear'
  AND f.business_plan_differs IS 'unclear'
  AND f.business_plan_note IS NULL
  AND f.source_url IS 'https://www.qualified.com/legal/privacy'
  AND f.last_verified_at IS '2026-12-30'
  AND f.evidence IS '{}')
  AND EXISTS (SELECT 1 FROM tool_tier_facts x WHERE x.tool_id = tools.id AND x.tier IS 'business_team'
  AND x.trains_by_default IS 'unclear'
  AND x.opt_out_available IS 'unclear'
  AND x.zero_data_retention IS 'unclear'
  AND x.dpa_available IS 'yes'
  AND x.eu_data_residency IS 'unclear'
  AND x.opt_out_method IS NULL
  AND x.opt_out_url IS NULL
  AND x.retention_days IS NULL
  AND x.retention_note IS 'Customers can change their data retention settings in the app'
  AND x.dpa_url IS 'https://www.qualified.com/legal/data-processing-addendum'
  AND x.source_url IS 'https://www.qualified.com/legal/terms-of-service'
  AND x.last_verified_at IS '2026-12-30'
  AND x.evidence IS '{"dpa_available":{"quote":"The DPA is made part of and incorporated into the Agreement.","url":["https://www.qualified.com/legal/terms-of-service"],"checked":"2026-12-30","origin":"live-page-2026-12-30"},"dpa_url":{"quote":"The DPA is made part of and incorporated into the Agreement.","url":["https://www.qualified.com/legal/terms-of-service"],"checked":"2026-12-30","origin":"live-page-2026-12-30"},"retention_note":{"quote":"Customers may, at their discretion, change their data retention settings within the Qualified application to align with their company policies.","url":["https://www.qualified.com/trust"],"checked":"2026-12-30","origin":"live-page-2026-12-30"}}')
  AND (SELECT COUNT(*) FROM tool_tier_facts x WHERE x.tool_id = tools.id) = 1
) THEN 'ok' ELSE 'FAIL' END AS result;
SELECT 'one card per domain' AS check_name, CASE WHEN (
  SELECT COUNT(*) FROM tools WHERE lower(domain) IN ('highspot.com', 'www.highspot.com', 'pendo.io', 'www.pendo.io', 'qualified.com', 'www.qualified.com')
) = 3 THEN 'ok' ELSE 'FAIL' END AS result;
SELECT 'changelog' AS check_name, CASE WHEN (
  SELECT COUNT(DISTINCT t.id) FROM compliance_changelog c JOIN tools t ON t.id = c.tool_id
  WHERE t.domain IN ('highspot.com', 'pendo.io', 'qualified.com') AND c.old_status IS NULL AND c.new_status = t.compliance_status
) = 3 THEN 'ok' ELSE 'FAIL' END AS result;

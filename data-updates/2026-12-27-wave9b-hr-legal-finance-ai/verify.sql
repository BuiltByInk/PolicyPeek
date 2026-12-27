-- Read-only. Run after apply.sql. Every result must be 'ok'.
SELECT 'rippling.com' AS check_name, CASE WHEN EXISTS (SELECT 1 FROM tools WHERE tools.name IS 'Rippling'
  AND tools.domain IS 'rippling.com'
  AND tools.compliance_status IS 'unrated'
  AND tools.summary IS 'Policy unclear: Rippling''s AI page says "Your usage data will not be used to train AI models." It doesn''t define usage data, or say whether that covers the employee and company records you store. Its developer FAQ covers outside AI companies: "Rippling never permits third-party model providers to train LLMs on your company data or inputs."'
  AND tools.data_retention IS NULL
  AND tools.trains_on_user_data IS NULL
  AND tools.gdpr_mentioned IS NULL
  AND tools.opt_out_available IS NULL
  AND tools.source_urls IS '["https://www.rippling.com/platform/ai","https://developer.rippling.com/documentation/rippling-platform/pipelines/faqs"]'
  AND tools.verified IS 1
  AND tools.auto_published IS 0
  AND tools.shared_domain IS 0
  AND tools.sourced_from_archive IS 0
  AND tools.manual_override IS 1
  AND tools.last_checked_at IS '2026-12-27T20:25:00.000Z'
  AND EXISTS (SELECT 1 FROM tool_policy_facts f WHERE f.tool_id = tools.id AND f.trains_by_default IS 'unclear'
  AND f.opt_out_method IS NULL
  AND f.opt_out_url IS NULL
  AND f.opt_out_available_on IS 'unclear'
  AND f.retention_period IS NULL
  AND f.retention_days IS NULL
  AND f.zero_data_retention_offered IS 'unclear'
  AND f.business_plan_differs IS 'unclear'
  AND f.business_plan_note IS NULL
  AND f.source_url IS 'https://www.rippling.com/platform/ai'
  AND f.last_verified_at IS '2026-12-27'
  AND f.evidence IS '{}')
  AND (SELECT COUNT(*) FROM tool_tier_facts x WHERE x.tool_id = tools.id) = 0
) THEN 'ok' ELSE 'FAIL' END AS result;
SELECT 'deel.com' AS check_name, CASE WHEN EXISTS (SELECT 1 FROM tools WHERE tools.name IS 'Deel'
  AND tools.domain IS 'deel.com'
  AND tools.compliance_status IS 'compliant'
  AND tools.summary IS 'Deel''s AI terms say: "Deel does not use Clients'' or Authorized Users personal data to train AI models." Its ChatGPT page says: "Your data is never used to train AI models." The terms add that "Deel may use anonymised and aggregated platform usage data" to improve its AI systems.'
  AND tools.data_retention IS NULL
  AND tools.trains_on_user_data IS 0
  AND tools.gdpr_mentioned IS 1
  AND tools.opt_out_available IS 0
  AND tools.source_urls IS '["https://www.deel.com/legal/ai-terms-of-service/","https://www.deel.com/blog/deel-in-chatgpt/"]'
  AND tools.verified IS 1
  AND tools.auto_published IS 0
  AND tools.shared_domain IS 0
  AND tools.sourced_from_archive IS 0
  AND tools.manual_override IS 1
  AND tools.last_checked_at IS '2026-12-27T20:25:00.000Z'
  AND EXISTS (SELECT 1 FROM tool_policy_facts f WHERE f.tool_id = tools.id AND f.trains_by_default IS 'no'
  AND f.opt_out_method IS 'Not applicable (does not train by default)'
  AND f.opt_out_url IS NULL
  AND f.opt_out_available_on IS 'not_applicable'
  AND f.retention_period IS NULL
  AND f.retention_days IS NULL
  AND f.zero_data_retention_offered IS 'unclear'
  AND f.business_plan_differs IS 'unclear'
  AND f.business_plan_note IS NULL
  AND f.source_url IS 'https://www.deel.com/legal/ai-terms-of-service/'
  AND f.last_verified_at IS '2026-12-27'
  AND f.evidence IS '{"trains_by_default":{"quote":"Deel does not use Clients'' or Authorized Users personal data to train AI models. […] Your data is never used to train AI models.","url":["https://www.deel.com/legal/ai-terms-of-service/","https://www.deel.com/blog/deel-in-chatgpt/"],"checked":"2026-12-27","origin":"live-page-2026-12-27"}}')
  AND EXISTS (SELECT 1 FROM tool_tier_facts x WHERE x.tool_id = tools.id AND x.tier IS 'business_team'
  AND x.trains_by_default IS 'no'
  AND x.opt_out_available IS 'not_applicable'
  AND x.zero_data_retention IS 'unclear'
  AND x.dpa_available IS 'yes'
  AND x.eu_data_residency IS 'unclear'
  AND x.opt_out_method IS NULL
  AND x.opt_out_url IS NULL
  AND x.retention_days IS NULL
  AND x.retention_note IS NULL
  AND x.dpa_url IS NULL
  AND x.source_url IS 'https://www.deel.com/legal/ai-terms-of-service/'
  AND x.last_verified_at IS '2026-12-27'
  AND x.evidence IS '{"trains_by_default":{"quote":"Deel does not use Clients'' or Authorized Users personal data to train AI models. […] Your data is never used to train AI models.","url":["https://www.deel.com/legal/ai-terms-of-service/","https://www.deel.com/blog/deel-in-chatgpt/"],"checked":"2026-12-27","origin":"live-page-2026-12-27"},"opt_out_available":{"quote":"Deel does not use Clients'' or Authorized Users personal data to train AI models. […] Your data is never used to train AI models.","url":["https://www.deel.com/legal/ai-terms-of-service/","https://www.deel.com/blog/deel-in-chatgpt/"],"checked":"2026-12-27","origin":"live-page-2026-12-27"},"dpa_available":{"quote":"where applicable, data processing is governed by our DPA.","url":["https://www.deel.com/legal/ai-terms-of-service/"],"checked":"2026-12-27","origin":"live-page-2026-12-27"}}')
  AND (SELECT COUNT(*) FROM tool_tier_facts x WHERE x.tool_id = tools.id) = 1
) THEN 'ok' ELSE 'FAIL' END AS result;
SELECT 'workday.com' AS check_name, CASE WHEN EXISTS (SELECT 1 FROM tools WHERE tools.name IS 'Workday'
  AND tools.domain IS 'workday.com'
  AND tools.compliance_status IS 'compliant_with_caveats'
  AND tools.summary IS 'Rated on Workday''s current contract, the UMSA. "For customers who are subject to the UMSA, Workday automatically enables data contributions for AI features in your purchased SKUs." "Workday may use this data to train or enhance the associated AI feature." An administrator can turn this off, and "Workday deletes your past data contributions within 30 days." Customers on the older contract (MSA) opt in instead.'
  AND tools.data_retention IS NULL
  AND tools.trains_on_user_data IS 1
  AND tools.gdpr_mentioned IS NULL
  AND tools.opt_out_available IS 1
  AND tools.source_urls IS '["https://doc.workday.com/admin-guide/en-us/workday-ai/ai-data-contributions/concept--machine-learning-for-umsa-subscribers.html","https://doc.workday.com/admin-guide/en-us/workday-ai/ai-data-contributions/faq--transitioning-from-innovation-services-addend.html"]'
  AND tools.verified IS 1
  AND tools.auto_published IS 0
  AND tools.shared_domain IS 0
  AND tools.sourced_from_archive IS 0
  AND tools.manual_override IS 1
  AND tools.last_checked_at IS '2026-12-27T20:25:00.000Z'
  AND EXISTS (SELECT 1 FROM tool_policy_facts f WHERE f.tool_id = tools.id AND f.trains_by_default IS 'yes'
  AND f.opt_out_method IS 'Turn it off in the Data Contribution for Workday AI report'
  AND f.opt_out_url IS 'https://doc.workday.com/admin-guide/en-us/workday-ai/ai-data-contributions/faq--transitioning-from-innovation-services-addend.html'
  AND f.opt_out_available_on IS 'business'
  AND f.retention_period IS NULL
  AND f.retention_days IS NULL
  AND f.zero_data_retention_offered IS 'unclear'
  AND f.business_plan_differs IS 'unclear'
  AND f.business_plan_note IS NULL
  AND f.source_url IS 'https://doc.workday.com/admin-guide/en-us/workday-ai/ai-data-contributions/concept--machine-learning-for-umsa-subscribers.html'
  AND f.last_verified_at IS '2026-12-27'
  AND f.evidence IS '{"trains_by_default":{"quote":"For customers who are subject to the UMSA, Workday automatically enables data contributions for AI features in your purchased SKUs. […] Workday may use this data to train or enhance the associated AI feature.","url":["https://doc.workday.com/admin-guide/en-us/workday-ai/ai-data-contributions/concept--machine-learning-for-umsa-subscribers.html"],"checked":"2026-12-27","origin":"live-page-2026-12-27"},"opt_out_method":{"quote":"To disable data contribution, you can use the Data Contribution for Workday AI report","url":["https://doc.workday.com/admin-guide/en-us/workday-ai/ai-data-contributions/faq--transitioning-from-innovation-services-addend.html"],"checked":"2026-12-27","origin":"live-page-2026-12-27"},"opt_out_url":{"quote":"To disable data contribution, you can use the Data Contribution for Workday AI report","url":["https://doc.workday.com/admin-guide/en-us/workday-ai/ai-data-contributions/faq--transitioning-from-innovation-services-addend.html"],"checked":"2026-12-27","origin":"live-page-2026-12-27"},"opt_out_available_on":{"quote":"To disable data contribution, you can use the Data Contribution for Workday AI report","url":["https://doc.workday.com/admin-guide/en-us/workday-ai/ai-data-contributions/faq--transitioning-from-innovation-services-addend.html"],"checked":"2026-12-27","origin":"live-page-2026-12-27"}}')
  AND EXISTS (SELECT 1 FROM tool_tier_facts x WHERE x.tool_id = tools.id AND x.tier IS 'business_team'
  AND x.trains_by_default IS 'yes'
  AND x.opt_out_available IS 'yes'
  AND x.zero_data_retention IS 'unclear'
  AND x.dpa_available IS 'unclear'
  AND x.eu_data_residency IS 'unclear'
  AND x.opt_out_method IS 'Turn it off in the Data Contribution for Workday AI report'
  AND x.opt_out_url IS 'https://doc.workday.com/admin-guide/en-us/workday-ai/ai-data-contributions/faq--transitioning-from-innovation-services-addend.html'
  AND x.retention_days IS NULL
  AND x.retention_note IS NULL
  AND x.dpa_url IS NULL
  AND x.source_url IS 'https://doc.workday.com/admin-guide/en-us/workday-ai/ai-data-contributions/concept--machine-learning-for-umsa-subscribers.html'
  AND x.last_verified_at IS '2026-12-27'
  AND x.evidence IS '{"trains_by_default":{"quote":"For customers who are subject to the UMSA, Workday automatically enables data contributions for AI features in your purchased SKUs. […] Workday may use this data to train or enhance the associated AI feature.","url":["https://doc.workday.com/admin-guide/en-us/workday-ai/ai-data-contributions/concept--machine-learning-for-umsa-subscribers.html"],"checked":"2026-12-27","origin":"live-page-2026-12-27"},"opt_out_available":{"quote":"To disable data contribution, you can use the Data Contribution for Workday AI report","url":["https://doc.workday.com/admin-guide/en-us/workday-ai/ai-data-contributions/faq--transitioning-from-innovation-services-addend.html"],"checked":"2026-12-27","origin":"live-page-2026-12-27"},"opt_out_method":{"quote":"To disable data contribution, you can use the Data Contribution for Workday AI report","url":["https://doc.workday.com/admin-guide/en-us/workday-ai/ai-data-contributions/faq--transitioning-from-innovation-services-addend.html"],"checked":"2026-12-27","origin":"live-page-2026-12-27"},"opt_out_url":{"quote":"To disable data contribution, you can use the Data Contribution for Workday AI report","url":["https://doc.workday.com/admin-guide/en-us/workday-ai/ai-data-contributions/faq--transitioning-from-innovation-services-addend.html"],"checked":"2026-12-27","origin":"live-page-2026-12-27"}}')
  AND (SELECT COUNT(*) FROM tool_tier_facts x WHERE x.tool_id = tools.id) = 1
) THEN 'ok' ELSE 'FAIL' END AS result;
SELECT 'bamboohr.com' AS check_name, CASE WHEN EXISTS (SELECT 1 FROM tools WHERE tools.name IS 'BambooHR'
  AND tools.domain IS 'bamboohr.com'
  AND tools.compliance_status IS 'compliant'
  AND tools.summary IS 'BambooHR''s help centre says: "No, BambooHR does not use any customer data to train proprietary or third-party artificial intelligence models." Its AI addendum (11 September 2026) says that if it does train on your data, "it will do so just to provide the Bamboo AI features to you", and "BambooHR will not otherwise use the Customer Trained Model to provide services to other customers."'
  AND tools.data_retention IS NULL
  AND tools.trains_on_user_data IS 0
  AND tools.gdpr_mentioned IS NULL
  AND tools.opt_out_available IS 0
  AND tools.source_urls IS '["https://help.bamboohr.com/s/article/1881521","https://www.bamboohr.com/legal/bamboohr-artificial-intelligence-addendum"]'
  AND tools.verified IS 1
  AND tools.auto_published IS 0
  AND tools.shared_domain IS 0
  AND tools.sourced_from_archive IS 0
  AND tools.manual_override IS 1
  AND tools.last_checked_at IS '2026-12-27T20:25:00.000Z'
  AND EXISTS (SELECT 1 FROM tool_policy_facts f WHERE f.tool_id = tools.id AND f.trains_by_default IS 'no'
  AND f.opt_out_method IS 'Not applicable (does not train by default)'
  AND f.opt_out_url IS NULL
  AND f.opt_out_available_on IS 'not_applicable'
  AND f.retention_period IS NULL
  AND f.retention_days IS NULL
  AND f.zero_data_retention_offered IS 'unclear'
  AND f.business_plan_differs IS 'unclear'
  AND f.business_plan_note IS NULL
  AND f.source_url IS 'https://help.bamboohr.com/s/article/1881521'
  AND f.last_verified_at IS '2026-12-27'
  AND f.evidence IS '{"trains_by_default":{"quote":"No, BambooHR does not use any customer data to train proprietary or third-party artificial intelligence models.","url":["https://help.bamboohr.com/s/article/1881521"],"checked":"2026-12-27","origin":"live-page-2026-12-27"}}')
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
  AND x.source_url IS 'https://help.bamboohr.com/s/article/1881521'
  AND x.last_verified_at IS '2026-12-27'
  AND x.evidence IS '{"trains_by_default":{"quote":"No, BambooHR does not use any customer data to train proprietary or third-party artificial intelligence models.","url":["https://help.bamboohr.com/s/article/1881521"],"checked":"2026-12-27","origin":"live-page-2026-12-27"},"opt_out_available":{"quote":"No, BambooHR does not use any customer data to train proprietary or third-party artificial intelligence models.","url":["https://help.bamboohr.com/s/article/1881521"],"checked":"2026-12-27","origin":"live-page-2026-12-27"}}')
  AND (SELECT COUNT(*) FROM tool_tier_facts x WHERE x.tool_id = tools.id) = 1
) THEN 'ok' ELSE 'FAIL' END AS result;
SELECT 'greenhouse.io' AS check_name, CASE WHEN EXISTS (SELECT 1 FROM tools WHERE tools.name IS 'Greenhouse'
  AND tools.domain IS 'greenhouse.io'
  AND tools.compliance_status IS 'not_compliant'
  AND tools.summary IS 'Greenhouse''s help centre (30 January 2026) says: "Greenhouse’s internal ML and LLM models are trained using customer data solely in an anonymized and de-identified form". Turning off AI features doesn''t stop it: "Customers may toggle AI features off/on in the “AI Features” menu within Greenhouse Recruiting (but this does not opt them out of training)." It says it doesn''t train on personal data.'
  AND tools.data_retention IS NULL
  AND tools.trains_on_user_data IS 1
  AND tools.gdpr_mentioned IS NULL
  AND tools.opt_out_available IS 0
  AND tools.source_urls IS '["https://support.greenhouse.io/hc/en-us/articles/24315491395227-AI-ML-Security-Privacy","https://support.greenhouse.io/hc/en-us/articles/53746061320091-Candidate-Insights-Data-Processing-FAQ"]'
  AND tools.verified IS 1
  AND tools.auto_published IS 0
  AND tools.shared_domain IS 0
  AND tools.sourced_from_archive IS 0
  AND tools.manual_override IS 1
  AND tools.last_checked_at IS '2026-12-27T20:25:00.000Z'
  AND EXISTS (SELECT 1 FROM tool_policy_facts f WHERE f.tool_id = tools.id AND f.trains_by_default IS 'yes'
  AND f.opt_out_method IS 'None found'
  AND f.opt_out_url IS NULL
  AND f.opt_out_available_on IS 'none'
  AND f.retention_period IS NULL
  AND f.retention_days IS NULL
  AND f.zero_data_retention_offered IS 'unclear'
  AND f.business_plan_differs IS 'unclear'
  AND f.business_plan_note IS NULL
  AND f.source_url IS 'https://support.greenhouse.io/hc/en-us/articles/24315491395227-AI-ML-Security-Privacy'
  AND f.last_verified_at IS '2026-12-27'
  AND f.evidence IS '{"trains_by_default":{"quote":"Greenhouse’s internal ML and LLM models are trained using customer data solely in an anonymized and de-identified form","url":["https://support.greenhouse.io/hc/en-us/articles/24315491395227-AI-ML-Security-Privacy"],"checked":"2026-12-27","origin":"live-page-2026-12-27"}}')
  AND EXISTS (SELECT 1 FROM tool_tier_facts x WHERE x.tool_id = tools.id AND x.tier IS 'business_team'
  AND x.trains_by_default IS 'yes'
  AND x.opt_out_available IS 'no'
  AND x.zero_data_retention IS 'unclear'
  AND x.dpa_available IS 'yes'
  AND x.eu_data_residency IS 'unclear'
  AND x.opt_out_method IS NULL
  AND x.opt_out_url IS NULL
  AND x.retention_days IS NULL
  AND x.retention_note IS NULL
  AND x.dpa_url IS NULL
  AND x.source_url IS 'https://support.greenhouse.io/hc/en-us/articles/24315491395227-AI-ML-Security-Privacy'
  AND x.last_verified_at IS '2026-12-27'
  AND x.evidence IS '{"trains_by_default":{"quote":"Greenhouse’s internal ML and LLM models are trained using customer data solely in an anonymized and de-identified form","url":["https://support.greenhouse.io/hc/en-us/articles/24315491395227-AI-ML-Security-Privacy"],"checked":"2026-12-27","origin":"live-page-2026-12-27"},"opt_out_available":{"quote":"Customers may toggle AI features off/on in the “AI Features” menu within Greenhouse Recruiting (but this does not opt them out of training).","url":["https://support.greenhouse.io/hc/en-us/articles/24315491395227-AI-ML-Security-Privacy"],"checked":"2026-12-27","origin":"live-page-2026-12-27"},"dpa_available":{"quote":"refer to your Greenhouse Data Processing Addendum and the Greenhouse Trust materials.","url":["https://support.greenhouse.io/hc/en-us/articles/53746061320091-Candidate-Insights-Data-Processing-FAQ"],"checked":"2026-12-27","origin":"live-page-2026-12-27"}}')
  AND (SELECT COUNT(*) FROM tool_tier_facts x WHERE x.tool_id = tools.id) = 1
) THEN 'ok' ELSE 'FAIL' END AS result;
SELECT 'ashbyhq.com' AS check_name, CASE WHEN EXISTS (SELECT 1 FROM tools WHERE tools.name IS 'Ashby'
  AND tools.domain IS 'ashbyhq.com'
  AND tools.compliance_status IS 'compliant'
  AND tools.summary IS 'Ashby''s AI terms (2 December 2026) say: "Neither Ashby nor any of the Third-Party AI Services will use Customer Data to train machine learning models." Its product terms say the same for interview recordings and transcripts.'
  AND tools.data_retention IS NULL
  AND tools.trains_on_user_data IS 0
  AND tools.gdpr_mentioned IS 1
  AND tools.opt_out_available IS 0
  AND tools.source_urls IS '["https://www.ashbyhq.com/resources/terms-ai-features","https://www.ashbyhq.com/resources/product-specific-terms","https://www.ashbyhq.com/ai"]'
  AND tools.verified IS 1
  AND tools.auto_published IS 0
  AND tools.shared_domain IS 0
  AND tools.sourced_from_archive IS 0
  AND tools.manual_override IS 1
  AND tools.last_checked_at IS '2026-12-27T20:25:00.000Z'
  AND EXISTS (SELECT 1 FROM tool_policy_facts f WHERE f.tool_id = tools.id AND f.trains_by_default IS 'no'
  AND f.opt_out_method IS 'Not applicable (does not train by default)'
  AND f.opt_out_url IS NULL
  AND f.opt_out_available_on IS 'not_applicable'
  AND f.retention_period IS NULL
  AND f.retention_days IS NULL
  AND f.zero_data_retention_offered IS 'unclear'
  AND f.business_plan_differs IS 'unclear'
  AND f.business_plan_note IS NULL
  AND f.source_url IS 'https://www.ashbyhq.com/resources/terms-ai-features'
  AND f.last_verified_at IS '2026-12-27'
  AND f.evidence IS '{"trains_by_default":{"quote":"Neither Ashby nor any of the Third-Party AI Services will use Customer Data to train machine learning models.","url":["https://www.ashbyhq.com/resources/terms-ai-features"],"checked":"2026-12-27","origin":"live-page-2026-12-27"}}')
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
  AND x.source_url IS 'https://www.ashbyhq.com/resources/terms-ai-features'
  AND x.last_verified_at IS '2026-12-27'
  AND x.evidence IS '{"trains_by_default":{"quote":"Neither Ashby nor any of the Third-Party AI Services will use Customer Data to train machine learning models.","url":["https://www.ashbyhq.com/resources/terms-ai-features"],"checked":"2026-12-27","origin":"live-page-2026-12-27"},"opt_out_available":{"quote":"Neither Ashby nor any of the Third-Party AI Services will use Customer Data to train machine learning models.","url":["https://www.ashbyhq.com/resources/terms-ai-features"],"checked":"2026-12-27","origin":"live-page-2026-12-27"}}')
  AND (SELECT COUNT(*) FROM tool_tier_facts x WHERE x.tool_id = tools.id) = 1
) THEN 'ok' ELSE 'FAIL' END AS result;
SELECT 'brex.com' AS check_name, CASE WHEN EXISTS (SELECT 1 FROM tools WHERE tools.name IS 'Brex'
  AND tools.domain IS 'brex.com'
  AND tools.compliance_status IS 'unrated'
  AND tools.summary IS 'Policy unclear: Brex rules out training other companies'' AI. "Your financial data is never used to train third-party AI models", and "Brex does not use it to train external AI models." No page read says whether Brex trains its own models on customer data.'
  AND tools.data_retention IS NULL
  AND tools.trains_on_user_data IS NULL
  AND tools.gdpr_mentioned IS NULL
  AND tools.opt_out_available IS NULL
  AND tools.source_urls IS '["https://www.brex.com/platform/intelligent-finance","https://www.brex.com/journal/articles/intelligent-finance"]'
  AND tools.verified IS 1
  AND tools.auto_published IS 0
  AND tools.shared_domain IS 0
  AND tools.sourced_from_archive IS 0
  AND tools.manual_override IS 1
  AND tools.last_checked_at IS '2026-12-27T20:25:00.000Z'
  AND EXISTS (SELECT 1 FROM tool_policy_facts f WHERE f.tool_id = tools.id AND f.trains_by_default IS 'unclear'
  AND f.opt_out_method IS NULL
  AND f.opt_out_url IS NULL
  AND f.opt_out_available_on IS 'unclear'
  AND f.retention_period IS NULL
  AND f.retention_days IS NULL
  AND f.zero_data_retention_offered IS 'unclear'
  AND f.business_plan_differs IS 'unclear'
  AND f.business_plan_note IS NULL
  AND f.source_url IS 'https://www.brex.com/platform/intelligent-finance'
  AND f.last_verified_at IS '2026-12-27'
  AND f.evidence IS '{}')
  AND (SELECT COUNT(*) FROM tool_tier_facts x WHERE x.tool_id = tools.id) = 0
) THEN 'ok' ELSE 'FAIL' END AS result;
SELECT 'ramp.com' AS check_name, CASE WHEN EXISTS (SELECT 1 FROM tools WHERE tools.name IS 'Ramp'
  AND tools.domain IS 'ramp.com'
  AND tools.compliance_status IS 'unrated'
  AND tools.summary IS 'Policy unclear: Ramp''s pages disagree. A blog post describes "General models trained on aggregated and masked customer data to handle common tasks." Its AI services page says "AI models never train on or view your data." Its Policy Agent help page says "your business’s data is not used to train models for other customers."'
  AND tools.data_retention IS NULL
  AND tools.trains_on_user_data IS NULL
  AND tools.gdpr_mentioned IS NULL
  AND tools.opt_out_available IS NULL
  AND tools.source_urls IS '["https://ramp.com/blog/how-ramp-builds-customer-first-ai","https://ramp.com/applied-ai-solutions","https://support.ramp.com/policy-agent-overview/"]'
  AND tools.verified IS 1
  AND tools.auto_published IS 0
  AND tools.shared_domain IS 0
  AND tools.sourced_from_archive IS 0
  AND tools.manual_override IS 1
  AND tools.last_checked_at IS '2026-12-27T20:25:00.000Z'
  AND EXISTS (SELECT 1 FROM tool_policy_facts f WHERE f.tool_id = tools.id AND f.trains_by_default IS 'unclear'
  AND f.opt_out_method IS NULL
  AND f.opt_out_url IS NULL
  AND f.opt_out_available_on IS 'unclear'
  AND f.retention_period IS NULL
  AND f.retention_days IS NULL
  AND f.zero_data_retention_offered IS 'unclear'
  AND f.business_plan_differs IS 'unclear'
  AND f.business_plan_note IS NULL
  AND f.source_url IS 'https://ramp.com/blog/how-ramp-builds-customer-first-ai'
  AND f.last_verified_at IS '2026-12-27'
  AND f.evidence IS '{}')
  AND (SELECT COUNT(*) FROM tool_tier_facts x WHERE x.tool_id = tools.id) = 0
) THEN 'ok' ELSE 'FAIL' END AS result;
SELECT 'xero.com' AS check_name, CASE WHEN EXISTS (SELECT 1 FROM tools WHERE tools.name IS 'Xero'
  AND tools.domain IS 'xero.com'
  AND tools.compliance_status IS 'unrated'
  AND tools.summary IS 'Policy unclear: Xero rules out one kind of training. "No, JAX chat doesn’t use your data to train the LLMs it uses." Its terms (26 October 2026) let it anonymise your data: "Once anonymised, we may use it for our own purposes, such as to provide and improve our services, to develop new services or product offerings". They don''t say whether that includes training Xero''s own AI.'
  AND tools.data_retention IS NULL
  AND tools.trains_on_user_data IS NULL
  AND tools.gdpr_mentioned IS 1
  AND tools.opt_out_available IS NULL
  AND tools.source_urls IS '["https://www.xero.com/us/ai-in-accounting/jax/","https://www.xero.com/us/legal/terms/","https://www.xero.com/us/data/"]'
  AND tools.verified IS 1
  AND tools.auto_published IS 0
  AND tools.shared_domain IS 0
  AND tools.sourced_from_archive IS 0
  AND tools.manual_override IS 1
  AND tools.last_checked_at IS '2026-12-27T20:25:00.000Z'
  AND EXISTS (SELECT 1 FROM tool_policy_facts f WHERE f.tool_id = tools.id AND f.trains_by_default IS 'unclear'
  AND f.opt_out_method IS NULL
  AND f.opt_out_url IS NULL
  AND f.opt_out_available_on IS 'unclear'
  AND f.retention_period IS NULL
  AND f.retention_days IS NULL
  AND f.zero_data_retention_offered IS 'unclear'
  AND f.business_plan_differs IS 'unclear'
  AND f.business_plan_note IS NULL
  AND f.source_url IS 'https://www.xero.com/us/ai-in-accounting/jax/'
  AND f.last_verified_at IS '2026-12-27'
  AND f.evidence IS '{}')
  AND (SELECT COUNT(*) FROM tool_tier_facts x WHERE x.tool_id = tools.id) = 0
) THEN 'ok' ELSE 'FAIL' END AS result;
SELECT 'intuit.com' AS check_name, CASE WHEN EXISTS (SELECT 1 FROM tools WHERE tools.name IS 'Intuit'
  AND tools.domain IS 'intuit.com'
  AND tools.compliance_status IS 'shared_domain_unverified'
  AND tools.summary IS 'Policy text is shared across multiple company products — not verified as specific to this tool.'
  AND tools.data_retention IS NULL
  AND tools.trains_on_user_data IS 1
  AND tools.gdpr_mentioned IS 1
  AND tools.opt_out_available IS NULL
  AND tools.source_urls IS '["https://www.intuit.com/privacy/statement/"]'
  AND tools.verified IS 1
  AND tools.auto_published IS 0
  AND tools.shared_domain IS 1
  AND tools.sourced_from_archive IS 0
  AND tools.manual_override IS 1
  AND tools.last_checked_at IS '2026-12-27T20:25:00.000Z'
  AND EXISTS (SELECT 1 FROM tool_policy_facts f WHERE f.tool_id = tools.id AND f.trains_by_default IS 'unclear'
  AND f.opt_out_method IS NULL
  AND f.opt_out_url IS NULL
  AND f.opt_out_available_on IS 'unclear'
  AND f.retention_period IS NULL
  AND f.retention_days IS NULL
  AND f.zero_data_retention_offered IS 'unclear'
  AND f.business_plan_differs IS 'unclear'
  AND f.business_plan_note IS NULL
  AND f.source_url IS 'https://www.intuit.com/privacy/statement/'
  AND f.last_verified_at IS '2026-12-27'
  AND f.evidence IS '{}')
  AND (SELECT COUNT(*) FROM tool_tier_facts x WHERE x.tool_id = tools.id) = 0
) THEN 'ok' ELSE 'FAIL' END AS result;
SELECT 'ironcladapp.com' AS check_name, CASE WHEN EXISTS (SELECT 1 FROM tools WHERE tools.name IS 'Ironclad'
  AND tools.domain IS 'ironcladapp.com'
  AND tools.compliance_status IS 'compliant'
  AND tools.summary IS 'Ironclad trains on your data only if you opt in. Its AI addendum (20 April 2026) says: "Customer may elect to enable the “AI Training Settings” through the settings available in the administrative section of the Enterprise Services (such election, an “Opt In”)." Its AI page says "it’s entirely optional, and your protections don’t change either way." Data is anonymised first. An older help page still says AI Assist data trains the model for other customers.'
  AND tools.data_retention IS NULL
  AND tools.trains_on_user_data IS 0
  AND tools.gdpr_mentioned IS 1
  AND tools.opt_out_available IS 0
  AND tools.source_urls IS '["https://legal.ironcladapp.com/ai-addendum","https://ironcladapp.com/product/ironclad-ai","https://support.ironcladapp.com/en-us/articles/18170922-ironclad-ai-assist-faqs"]'
  AND tools.verified IS 1
  AND tools.auto_published IS 0
  AND tools.shared_domain IS 0
  AND tools.sourced_from_archive IS 0
  AND tools.manual_override IS 1
  AND tools.last_checked_at IS '2026-12-27T20:25:00.000Z'
  AND EXISTS (SELECT 1 FROM tool_policy_facts f WHERE f.tool_id = tools.id AND f.trains_by_default IS 'no'
  AND f.opt_out_method IS 'Not applicable (does not train by default)'
  AND f.opt_out_url IS NULL
  AND f.opt_out_available_on IS 'not_applicable'
  AND f.retention_period IS NULL
  AND f.retention_days IS NULL
  AND f.zero_data_retention_offered IS 'unclear'
  AND f.business_plan_differs IS 'unclear'
  AND f.business_plan_note IS NULL
  AND f.source_url IS 'https://legal.ironcladapp.com/ai-addendum'
  AND f.last_verified_at IS '2026-12-27'
  AND f.evidence IS '{"trains_by_default":{"quote":"Customer may elect to enable the “AI Training Settings” through the settings available in the administrative section of the Enterprise Services (such election, an “Opt In”). […] it’s entirely optional, and your protections don’t change either way.","url":["https://legal.ironcladapp.com/ai-addendum","https://ironcladapp.com/product/ironclad-ai"],"checked":"2026-12-27","origin":"live-page-2026-12-27"}}')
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
  AND x.source_url IS 'https://legal.ironcladapp.com/ai-addendum'
  AND x.last_verified_at IS '2026-12-27'
  AND x.evidence IS '{"trains_by_default":{"quote":"Customer may elect to enable the “AI Training Settings” through the settings available in the administrative section of the Enterprise Services (such election, an “Opt In”). […] it’s entirely optional, and your protections don’t change either way.","url":["https://legal.ironcladapp.com/ai-addendum","https://ironcladapp.com/product/ironclad-ai"],"checked":"2026-12-27","origin":"live-page-2026-12-27"},"opt_out_available":{"quote":"Customer may elect to enable the “AI Training Settings” through the settings available in the administrative section of the Enterprise Services (such election, an “Opt In”). […] it’s entirely optional, and your protections don’t change either way.","url":["https://legal.ironcladapp.com/ai-addendum","https://ironcladapp.com/product/ironclad-ai"],"checked":"2026-12-27","origin":"live-page-2026-12-27"}}')
  AND (SELECT COUNT(*) FROM tool_tier_facts x WHERE x.tool_id = tools.id) = 1
) THEN 'ok' ELSE 'FAIL' END AS result;
SELECT 'pandadoc.com' AS check_name, CASE WHEN EXISTS (SELECT 1 FROM tools WHERE tools.name IS 'PandaDoc'
  AND tools.domain IS 'pandadoc.com'
  AND tools.compliance_status IS 'compliant_with_caveats'
  AND tools.summary IS 'PandaDoc''s AI policy (2 November 2026) says: "Anonymized and aggregated AI outputs, metadata and analytics such as usage data from your sessions may be used to improve our models unless you opt out of AI features." The only opt-out is turning AI off for the whole workspace, and it doesn''t undo past training. For your documents, it says "Customer Content is not used to train any AI LLMs."'
  AND tools.data_retention IS NULL
  AND tools.trains_on_user_data IS 1
  AND tools.gdpr_mentioned IS 1
  AND tools.opt_out_available IS 1
  AND tools.source_urls IS '["https://support.pandadoc.com/en/articles/13794735-pandadoc-ai-policy","https://www.pandadoc.com/legal/ai-addendum/","https://support.pandadoc.com/en/articles/16106373-ai-data-privacy-settings","https://www.pandadoc.com/legal/dpa/"]'
  AND tools.verified IS 1
  AND tools.auto_published IS 0
  AND tools.shared_domain IS 0
  AND tools.sourced_from_archive IS 0
  AND tools.manual_override IS 1
  AND tools.last_checked_at IS '2026-12-27T20:25:00.000Z'
  AND EXISTS (SELECT 1 FROM tool_policy_facts f WHERE f.tool_id = tools.id AND f.trains_by_default IS 'yes'
  AND f.opt_out_method IS 'Admin turns off AI in Settings, Data privacy settings'
  AND f.opt_out_url IS 'https://support.pandadoc.com/en/articles/16106373-ai-data-privacy-settings'
  AND f.opt_out_available_on IS 'business'
  AND f.retention_period IS NULL
  AND f.retention_days IS NULL
  AND f.zero_data_retention_offered IS 'unclear'
  AND f.business_plan_differs IS 'unclear'
  AND f.business_plan_note IS NULL
  AND f.source_url IS 'https://support.pandadoc.com/en/articles/13794735-pandadoc-ai-policy'
  AND f.last_verified_at IS '2026-12-27'
  AND f.evidence IS '{"trains_by_default":{"quote":"Anonymized and aggregated AI outputs, metadata and analytics such as usage data from your sessions may be used to improve our models unless you opt out of AI features. […] Customer hereby grants PandaDoc a perpetual, irrevocable, non-exclusive, sublicensable, worldwide, fully paid right and license, to use, host, reproduce, display, perform, and modify AI Output to create AI Improvement Data for PandaDoc’s AI Training.","url":["https://support.pandadoc.com/en/articles/13794735-pandadoc-ai-policy","https://www.pandadoc.com/legal/ai-addendum/"],"checked":"2026-12-27","origin":"live-page-2026-12-27"},"opt_out_method":{"quote":"It turns AI features on or off for your entire workspace.","url":["https://support.pandadoc.com/en/articles/16106373-ai-data-privacy-settings"],"checked":"2026-12-27","origin":"live-page-2026-12-27"},"opt_out_url":{"quote":"It turns AI features on or off for your entire workspace.","url":["https://support.pandadoc.com/en/articles/16106373-ai-data-privacy-settings"],"checked":"2026-12-27","origin":"live-page-2026-12-27"},"opt_out_available_on":{"quote":"It turns AI features on or off for your entire workspace.","url":["https://support.pandadoc.com/en/articles/16106373-ai-data-privacy-settings"],"checked":"2026-12-27","origin":"live-page-2026-12-27"}}')
  AND EXISTS (SELECT 1 FROM tool_tier_facts x WHERE x.tool_id = tools.id AND x.tier IS 'business_team'
  AND x.trains_by_default IS 'yes'
  AND x.opt_out_available IS 'yes'
  AND x.zero_data_retention IS 'unclear'
  AND x.dpa_available IS 'yes'
  AND x.eu_data_residency IS 'unclear'
  AND x.opt_out_method IS 'Admin turns off AI in Settings, Data privacy settings'
  AND x.opt_out_url IS 'https://support.pandadoc.com/en/articles/16106373-ai-data-privacy-settings'
  AND x.retention_days IS NULL
  AND x.retention_note IS NULL
  AND x.dpa_url IS 'https://www.pandadoc.com/legal/dpa/'
  AND x.source_url IS 'https://support.pandadoc.com/en/articles/13794735-pandadoc-ai-policy'
  AND x.last_verified_at IS '2026-12-27'
  AND x.evidence IS '{"trains_by_default":{"quote":"Anonymized and aggregated AI outputs, metadata and analytics such as usage data from your sessions may be used to improve our models unless you opt out of AI features. […] Customer hereby grants PandaDoc a perpetual, irrevocable, non-exclusive, sublicensable, worldwide, fully paid right and license, to use, host, reproduce, display, perform, and modify AI Output to create AI Improvement Data for PandaDoc’s AI Training.","url":["https://support.pandadoc.com/en/articles/13794735-pandadoc-ai-policy","https://www.pandadoc.com/legal/ai-addendum/"],"checked":"2026-12-27","origin":"live-page-2026-12-27"},"opt_out_available":{"quote":"Anonymized and aggregated AI outputs, metadata and analytics such as usage data from your sessions may be used to improve our models unless you opt out of AI features. […] It turns AI features on or off for your entire workspace.","url":["https://support.pandadoc.com/en/articles/13794735-pandadoc-ai-policy","https://support.pandadoc.com/en/articles/16106373-ai-data-privacy-settings"],"checked":"2026-12-27","origin":"live-page-2026-12-27"},"opt_out_method":{"quote":"It turns AI features on or off for your entire workspace.","url":["https://support.pandadoc.com/en/articles/16106373-ai-data-privacy-settings"],"checked":"2026-12-27","origin":"live-page-2026-12-27"},"opt_out_url":{"quote":"It turns AI features on or off for your entire workspace.","url":["https://support.pandadoc.com/en/articles/16106373-ai-data-privacy-settings"],"checked":"2026-12-27","origin":"live-page-2026-12-27"},"dpa_available":{"quote":"This Data Processing Agreement (“DPA”) is incorporated into the agreement between PandaDoc, Inc. (“PandaDoc”) and Customer","url":["https://www.pandadoc.com/legal/dpa/"],"checked":"2026-12-27","origin":"live-page-2026-12-27"},"dpa_url":{"quote":"This Data Processing Agreement (“DPA”) is incorporated into the agreement between PandaDoc, Inc. (“PandaDoc”) and Customer","url":["https://www.pandadoc.com/legal/dpa/"],"checked":"2026-12-27","origin":"live-page-2026-12-27"}}')
  AND (SELECT COUNT(*) FROM tool_tier_facts x WHERE x.tool_id = tools.id) = 1
) THEN 'ok' ELSE 'FAIL' END AS result;
SELECT 'outreach.io' AS check_name, CASE WHEN EXISTS (SELECT 1 FROM tools WHERE tools.name IS 'Outreach'
  AND tools.domain IS 'outreach.io'
  AND tools.compliance_status IS 'unrated'
  AND tools.summary IS 'Policy unclear: Outreach trains its own models ("3 billion + signals used to train Outreach machine learning models") but doesn''t say plainly whether customer data is included. It says "Outreach only uses customer data per customers’ contractual commitments." For its email assistant: "Customer data is also not incorporated or used to train Azure OpenAI models."'
  AND tools.data_retention IS NULL
  AND tools.trains_on_user_data IS NULL
  AND tools.gdpr_mentioned IS NULL
  AND tools.opt_out_available IS NULL
  AND tools.source_urls IS '["https://www.outreach.ai/platform/sales-ai","https://support.outreach.io/support/solutions/articles/159000425957-smart-email-assist-overview"]'
  AND tools.verified IS 1
  AND tools.auto_published IS 0
  AND tools.shared_domain IS 0
  AND tools.sourced_from_archive IS 0
  AND tools.manual_override IS 1
  AND tools.last_checked_at IS '2026-12-27T20:25:00.000Z'
  AND EXISTS (SELECT 1 FROM tool_policy_facts f WHERE f.tool_id = tools.id AND f.trains_by_default IS 'unclear'
  AND f.opt_out_method IS NULL
  AND f.opt_out_url IS NULL
  AND f.opt_out_available_on IS 'unclear'
  AND f.retention_period IS NULL
  AND f.retention_days IS NULL
  AND f.zero_data_retention_offered IS 'unclear'
  AND f.business_plan_differs IS 'unclear'
  AND f.business_plan_note IS NULL
  AND f.source_url IS 'https://www.outreach.ai/platform/sales-ai'
  AND f.last_verified_at IS '2026-12-27'
  AND f.evidence IS '{}')
  AND (SELECT COUNT(*) FROM tool_tier_facts x WHERE x.tool_id = tools.id) = 0
) THEN 'ok' ELSE 'FAIL' END AS result;
SELECT 'salesloft.com' AS check_name, CASE WHEN EXISTS (SELECT 1 FROM tools WHERE tools.name IS 'Salesloft'
  AND tools.domain IS 'salesloft.com'
  AND tools.compliance_status IS 'compliant'
  AND tools.summary IS 'Salesloft''s platform page says: "We use private AI models that ensure your data is never used to train models for other customers." Its help centre says its generative AI suppliers don''t train on customer data unless a customer allows it, which can include a model for that customer alone.'
  AND tools.data_retention IS NULL
  AND tools.trains_on_user_data IS 0
  AND tools.gdpr_mentioned IS 1
  AND tools.opt_out_available IS 0
  AND tools.source_urls IS '["https://www.salesloft.com/platform-overview","https://help.salesloft.com/s/article/Salesloft-AI","https://www.salesloft.com/legal/privacy-policies"]'
  AND tools.verified IS 1
  AND tools.auto_published IS 0
  AND tools.shared_domain IS 0
  AND tools.sourced_from_archive IS 0
  AND tools.manual_override IS 1
  AND tools.last_checked_at IS '2026-12-27T20:25:00.000Z'
  AND EXISTS (SELECT 1 FROM tool_policy_facts f WHERE f.tool_id = tools.id AND f.trains_by_default IS 'no'
  AND f.opt_out_method IS 'Not applicable (does not train by default)'
  AND f.opt_out_url IS NULL
  AND f.opt_out_available_on IS 'not_applicable'
  AND f.retention_period IS NULL
  AND f.retention_days IS NULL
  AND f.zero_data_retention_offered IS 'unclear'
  AND f.business_plan_differs IS 'unclear'
  AND f.business_plan_note IS NULL
  AND f.source_url IS 'https://www.salesloft.com/platform-overview'
  AND f.last_verified_at IS '2026-12-27'
  AND f.evidence IS '{"trains_by_default":{"quote":"We use private AI models that ensure your data is never used to train models for other customers.","url":["https://www.salesloft.com/platform-overview"],"checked":"2026-12-27","origin":"live-page-2026-12-27"}}')
  AND EXISTS (SELECT 1 FROM tool_tier_facts x WHERE x.tool_id = tools.id AND x.tier IS 'business_team'
  AND x.trains_by_default IS 'no'
  AND x.opt_out_available IS 'not_applicable'
  AND x.zero_data_retention IS 'unclear'
  AND x.dpa_available IS 'yes'
  AND x.eu_data_residency IS 'unclear'
  AND x.opt_out_method IS NULL
  AND x.opt_out_url IS NULL
  AND x.retention_days IS NULL
  AND x.retention_note IS NULL
  AND x.dpa_url IS NULL
  AND x.source_url IS 'https://www.salesloft.com/platform-overview'
  AND x.last_verified_at IS '2026-12-27'
  AND x.evidence IS '{"trains_by_default":{"quote":"We use private AI models that ensure your data is never used to train models for other customers.","url":["https://www.salesloft.com/platform-overview"],"checked":"2026-12-27","origin":"live-page-2026-12-27"},"opt_out_available":{"quote":"We use private AI models that ensure your data is never used to train models for other customers.","url":["https://www.salesloft.com/platform-overview"],"checked":"2026-12-27","origin":"live-page-2026-12-27"},"dpa_available":{"quote":"the use of AI within Salesloft''s products and services is governed separately by our Master Service Agreement (MSA), Data Processing Addendum (DPA), and AI Addendum","url":["https://www.salesloft.com/legal/privacy-policies"],"checked":"2026-12-27","origin":"live-page-2026-12-27"}}')
  AND (SELECT COUNT(*) FROM tool_tier_facts x WHERE x.tool_id = tools.id) = 1
) THEN 'ok' ELSE 'FAIL' END AS result;
SELECT 'zoominfo.com' AS check_name, CASE WHEN EXISTS (SELECT 1 FROM tools WHERE tools.name IS 'ZoomInfo'
  AND tools.domain IS 'zoominfo.com'
  AND tools.compliance_status IS 'not_compliant'
  AND tools.summary IS 'ZoomInfo''s privacy policy (16 November 2026) lists "Fine-tune or train LLMs or other Artificial Intelligence models" among its uses of the information it collects. It mentions "aggregated, de-identified, minimized, or other appropriately handled data". It describes no opt-out from AI training. Its Data Sharing setting covers data that customers contribute.'
  AND tools.data_retention IS NULL
  AND tools.trains_on_user_data IS 1
  AND tools.gdpr_mentioned IS NULL
  AND tools.opt_out_available IS 0
  AND tools.source_urls IS '["https://www.zoominfo.com/legal/privacy-policy"]'
  AND tools.verified IS 1
  AND tools.auto_published IS 0
  AND tools.shared_domain IS 0
  AND tools.sourced_from_archive IS 0
  AND tools.manual_override IS 1
  AND tools.last_checked_at IS '2026-12-27T20:25:00.000Z'
  AND EXISTS (SELECT 1 FROM tool_policy_facts f WHERE f.tool_id = tools.id AND f.trains_by_default IS 'yes'
  AND f.opt_out_method IS 'None found'
  AND f.opt_out_url IS NULL
  AND f.opt_out_available_on IS 'none'
  AND f.retention_period IS NULL
  AND f.retention_days IS NULL
  AND f.zero_data_retention_offered IS 'unclear'
  AND f.business_plan_differs IS 'unclear'
  AND f.business_plan_note IS NULL
  AND f.source_url IS 'https://www.zoominfo.com/legal/privacy-policy'
  AND f.last_verified_at IS '2026-12-27'
  AND f.evidence IS '{"trains_by_default":{"quote":"we may also use collected information for one or more of the following purposes […] Fine-tune or train LLMs or other Artificial Intelligence models […] to fine-tune or train large language models or other AI models using aggregated, de-identified, minimized, or other appropriately handled data where suitable","url":["https://www.zoominfo.com/legal/privacy-policy"],"checked":"2026-12-27","origin":"live-page-2026-12-27"}}')
  AND EXISTS (SELECT 1 FROM tool_tier_facts x WHERE x.tool_id = tools.id AND x.tier IS 'business_team'
  AND x.trains_by_default IS 'yes'
  AND x.opt_out_available IS 'unclear'
  AND x.zero_data_retention IS 'unclear'
  AND x.dpa_available IS 'unclear'
  AND x.eu_data_residency IS 'unclear'
  AND x.opt_out_method IS NULL
  AND x.opt_out_url IS NULL
  AND x.retention_days IS NULL
  AND x.retention_note IS NULL
  AND x.dpa_url IS NULL
  AND x.source_url IS 'https://www.zoominfo.com/legal/privacy-policy'
  AND x.last_verified_at IS '2026-12-27'
  AND x.evidence IS '{"trains_by_default":{"quote":"we may also use collected information for one or more of the following purposes […] Fine-tune or train LLMs or other Artificial Intelligence models […] to fine-tune or train large language models or other AI models using aggregated, de-identified, minimized, or other appropriately handled data where suitable","url":["https://www.zoominfo.com/legal/privacy-policy"],"checked":"2026-12-27","origin":"live-page-2026-12-27"}}')
  AND (SELECT COUNT(*) FROM tool_tier_facts x WHERE x.tool_id = tools.id) = 1
) THEN 'ok' ELSE 'FAIL' END AS result;
SELECT 'freshworks.com' AS check_name, CASE WHEN EXISTS (SELECT 1 FROM tools WHERE tools.name IS 'Freshworks'
  AND tools.domain IS 'freshworks.com'
  AND tools.compliance_status IS 'compliant_with_caveats'
  AND tools.summary IS 'Freshworks'' terms (14 December 2026) let it train AI on de-identified customer data by default, including models shared between customers. Customers who want to stop this "may do so by emailing support@freshworks.com and indicating they wish to opt out of all AI Training." Outside generative AI is ruled out: "Freshworks will not use or permit Customer Data to train third-party hosted generative AI models".'
  AND tools.data_retention IS NULL
  AND tools.trains_on_user_data IS 1
  AND tools.gdpr_mentioned IS NULL
  AND tools.opt_out_available IS 1
  AND tools.source_urls IS '["https://www.freshworks.com/terms/supplemental-terms/"]'
  AND tools.verified IS 1
  AND tools.auto_published IS 0
  AND tools.shared_domain IS 0
  AND tools.sourced_from_archive IS 0
  AND tools.manual_override IS 1
  AND tools.last_checked_at IS '2026-12-27T20:25:00.000Z'
  AND EXISTS (SELECT 1 FROM tool_policy_facts f WHERE f.tool_id = tools.id AND f.trains_by_default IS 'yes'
  AND f.opt_out_method IS 'Email support@freshworks.com asking to opt out of all AI Training'
  AND f.opt_out_url IS 'https://www.freshworks.com/terms/supplemental-terms/'
  AND f.opt_out_available_on IS 'business'
  AND f.retention_period IS NULL
  AND f.retention_days IS NULL
  AND f.zero_data_retention_offered IS 'unclear'
  AND f.business_plan_differs IS 'unclear'
  AND f.business_plan_note IS NULL
  AND f.source_url IS 'https://www.freshworks.com/terms/supplemental-terms/'
  AND f.last_verified_at IS '2026-12-27'
  AND f.evidence IS '{"trains_by_default":{"quote":"Unless the Customer opts out, as further set forth below, Customer expressly consents to its Customer Data being used and processed by or on behalf of Freshworks […] de-identification and aggregation in order to train Collaborative Models and/or create Synthetic Data.","url":["https://www.freshworks.com/terms/supplemental-terms/"],"checked":"2026-12-27","origin":"live-page-2026-12-27"},"opt_out_method":{"quote":"may do so by emailing support@freshworks.com and indicating they wish to opt out of all AI Training.","url":["https://www.freshworks.com/terms/supplemental-terms/"],"checked":"2026-12-27","origin":"live-page-2026-12-27"},"opt_out_url":{"quote":"may do so by emailing support@freshworks.com and indicating they wish to opt out of all AI Training.","url":["https://www.freshworks.com/terms/supplemental-terms/"],"checked":"2026-12-27","origin":"live-page-2026-12-27"},"opt_out_available_on":{"quote":"may do so by emailing support@freshworks.com and indicating they wish to opt out of all AI Training.","url":["https://www.freshworks.com/terms/supplemental-terms/"],"checked":"2026-12-27","origin":"live-page-2026-12-27"}}')
  AND EXISTS (SELECT 1 FROM tool_tier_facts x WHERE x.tool_id = tools.id AND x.tier IS 'business_team'
  AND x.trains_by_default IS 'yes'
  AND x.opt_out_available IS 'yes'
  AND x.zero_data_retention IS 'unclear'
  AND x.dpa_available IS 'unclear'
  AND x.eu_data_residency IS 'unclear'
  AND x.opt_out_method IS 'Email support@freshworks.com asking to opt out of all AI Training'
  AND x.opt_out_url IS 'https://www.freshworks.com/terms/supplemental-terms/'
  AND x.retention_days IS NULL
  AND x.retention_note IS NULL
  AND x.dpa_url IS NULL
  AND x.source_url IS 'https://www.freshworks.com/terms/supplemental-terms/'
  AND x.last_verified_at IS '2026-12-27'
  AND x.evidence IS '{"trains_by_default":{"quote":"Unless the Customer opts out, as further set forth below, Customer expressly consents to its Customer Data being used and processed by or on behalf of Freshworks […] de-identification and aggregation in order to train Collaborative Models and/or create Synthetic Data.","url":["https://www.freshworks.com/terms/supplemental-terms/"],"checked":"2026-12-27","origin":"live-page-2026-12-27"},"opt_out_available":{"quote":"may do so by emailing support@freshworks.com and indicating they wish to opt out of all AI Training.","url":["https://www.freshworks.com/terms/supplemental-terms/"],"checked":"2026-12-27","origin":"live-page-2026-12-27"},"opt_out_method":{"quote":"may do so by emailing support@freshworks.com and indicating they wish to opt out of all AI Training.","url":["https://www.freshworks.com/terms/supplemental-terms/"],"checked":"2026-12-27","origin":"live-page-2026-12-27"},"opt_out_url":{"quote":"may do so by emailing support@freshworks.com and indicating they wish to opt out of all AI Training.","url":["https://www.freshworks.com/terms/supplemental-terms/"],"checked":"2026-12-27","origin":"live-page-2026-12-27"}}')
  AND (SELECT COUNT(*) FROM tool_tier_facts x WHERE x.tool_id = tools.id) = 1
) THEN 'ok' ELSE 'FAIL' END AS result;
SELECT 'zoho.com' AS check_name, CASE WHEN EXISTS (SELECT 1 FROM tools WHERE tools.name IS 'Zoho'
  AND tools.domain IS 'zoho.com'
  AND tools.compliance_status IS 'shared_domain_unverified'
  AND tools.summary IS 'Policy text is shared across multiple company products — not verified as specific to this tool.'
  AND tools.data_retention IS NULL
  AND tools.trains_on_user_data IS NULL
  AND tools.gdpr_mentioned IS 1
  AND tools.opt_out_available IS NULL
  AND tools.source_urls IS '["https://www.zoho.com/privacy.html","https://www.zoho.com/projects/ai.html"]'
  AND tools.verified IS 1
  AND tools.auto_published IS 0
  AND tools.shared_domain IS 1
  AND tools.sourced_from_archive IS 0
  AND tools.manual_override IS 1
  AND tools.last_checked_at IS '2026-12-27T20:25:00.000Z'
  AND EXISTS (SELECT 1 FROM tool_policy_facts f WHERE f.tool_id = tools.id AND f.trains_by_default IS 'unclear'
  AND f.opt_out_method IS NULL
  AND f.opt_out_url IS NULL
  AND f.opt_out_available_on IS 'unclear'
  AND f.retention_period IS NULL
  AND f.retention_days IS NULL
  AND f.zero_data_retention_offered IS 'unclear'
  AND f.business_plan_differs IS 'unclear'
  AND f.business_plan_note IS NULL
  AND f.source_url IS 'https://www.zoho.com/privacy.html'
  AND f.last_verified_at IS '2026-12-27'
  AND f.evidence IS '{}')
  AND (SELECT COUNT(*) FROM tool_tier_facts x WHERE x.tool_id = tools.id) = 0
) THEN 'ok' ELSE 'FAIL' END AS result;
SELECT 'aircall.io' AS check_name, CASE WHEN EXISTS (SELECT 1 FROM tools WHERE tools.name IS 'Aircall'
  AND tools.domain IS 'aircall.io'
  AND tools.compliance_status IS 'compliant'
  AND tools.summary IS 'Aircall''s AI page says: "Your call data, including recordings and transcripts, are protected and not provided to any third parties outside of Aircall or used to train any internal or third-party AI models." Its privacy FAQ says its AI features don''t train its suppliers'' models either.'
  AND tools.data_retention IS NULL
  AND tools.trains_on_user_data IS 0
  AND tools.gdpr_mentioned IS 1
  AND tools.opt_out_available IS 0
  AND tools.source_urls IS '["https://aircall.io/products/ai/ai-assist/","https://aircall.io/privacy-faqs/"]'
  AND tools.verified IS 1
  AND tools.auto_published IS 0
  AND tools.shared_domain IS 0
  AND tools.sourced_from_archive IS 0
  AND tools.manual_override IS 1
  AND tools.last_checked_at IS '2026-12-27T20:25:00.000Z'
  AND EXISTS (SELECT 1 FROM tool_policy_facts f WHERE f.tool_id = tools.id AND f.trains_by_default IS 'no'
  AND f.opt_out_method IS 'Not applicable (does not train by default)'
  AND f.opt_out_url IS NULL
  AND f.opt_out_available_on IS 'not_applicable'
  AND f.retention_period IS NULL
  AND f.retention_days IS NULL
  AND f.zero_data_retention_offered IS 'unclear'
  AND f.business_plan_differs IS 'unclear'
  AND f.business_plan_note IS NULL
  AND f.source_url IS 'https://aircall.io/products/ai/ai-assist/'
  AND f.last_verified_at IS '2026-12-27'
  AND f.evidence IS '{"trains_by_default":{"quote":"Your call data, including recordings and transcripts, are protected and not provided to any third parties outside of Aircall or used to train any internal or third-party AI models.","url":["https://aircall.io/products/ai/ai-assist/"],"checked":"2026-12-27","origin":"live-page-2026-12-27"}}')
  AND EXISTS (SELECT 1 FROM tool_tier_facts x WHERE x.tool_id = tools.id AND x.tier IS 'business_team'
  AND x.trains_by_default IS 'no'
  AND x.opt_out_available IS 'not_applicable'
  AND x.zero_data_retention IS 'unclear'
  AND x.dpa_available IS 'yes'
  AND x.eu_data_residency IS 'unclear'
  AND x.opt_out_method IS NULL
  AND x.opt_out_url IS NULL
  AND x.retention_days IS NULL
  AND x.retention_note IS NULL
  AND x.dpa_url IS NULL
  AND x.source_url IS 'https://aircall.io/products/ai/ai-assist/'
  AND x.last_verified_at IS '2026-12-27'
  AND x.evidence IS '{"trains_by_default":{"quote":"Your call data, including recordings and transcripts, are protected and not provided to any third parties outside of Aircall or used to train any internal or third-party AI models.","url":["https://aircall.io/products/ai/ai-assist/"],"checked":"2026-12-27","origin":"live-page-2026-12-27"},"opt_out_available":{"quote":"Your call data, including recordings and transcripts, are protected and not provided to any third parties outside of Aircall or used to train any internal or third-party AI models.","url":["https://aircall.io/products/ai/ai-assist/"],"checked":"2026-12-27","origin":"live-page-2026-12-27"},"dpa_available":{"quote":"Aircall concludes a Data Processing Agreement with its customers","url":["https://aircall.io/privacy-faqs/"],"checked":"2026-12-27","origin":"live-page-2026-12-27"}}')
  AND (SELECT COUNT(*) FROM tool_tier_facts x WHERE x.tool_id = tools.id) = 1
) THEN 'ok' ELSE 'FAIL' END AS result;
SELECT 'one card per domain' AS check_name, CASE WHEN (
  SELECT COUNT(*) FROM tools WHERE lower(domain) IN ('rippling.com', 'www.rippling.com', 'deel.com', 'www.deel.com', 'workday.com', 'www.workday.com', 'bamboohr.com', 'www.bamboohr.com', 'greenhouse.io', 'www.greenhouse.io', 'greenhouse.com', 'www.greenhouse.com', 'ashbyhq.com', 'www.ashbyhq.com', 'brex.com', 'www.brex.com', 'ramp.com', 'www.ramp.com', 'xero.com', 'www.xero.com', 'intuit.com', 'www.intuit.com', 'ironcladapp.com', 'www.ironcladapp.com', 'pandadoc.com', 'www.pandadoc.com', 'outreach.io', 'www.outreach.io', 'outreach.ai', 'www.outreach.ai', 'salesloft.com', 'www.salesloft.com', 'zoominfo.com', 'www.zoominfo.com', 'freshworks.com', 'www.freshworks.com', 'zoho.com', 'www.zoho.com', 'aircall.io', 'www.aircall.io')
) = 18 THEN 'ok' ELSE 'FAIL' END AS result;
SELECT 'changelog' AS check_name, CASE WHEN (
  SELECT COUNT(DISTINCT t.id) FROM compliance_changelog c JOIN tools t ON t.id = c.tool_id
  WHERE t.domain IN ('rippling.com', 'deel.com', 'workday.com', 'bamboohr.com', 'greenhouse.io', 'ashbyhq.com', 'brex.com', 'ramp.com', 'xero.com', 'intuit.com', 'ironcladapp.com', 'pandadoc.com', 'outreach.io', 'salesloft.com', 'zoominfo.com', 'freshworks.com', 'zoho.com', 'aircall.io') AND c.old_status IS NULL AND c.new_status = t.compliance_status
) = 18 THEN 'ok' ELSE 'FAIL' END AS result;

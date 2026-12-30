-- Read-only. Run after apply.sql. Every result must be 'ok'.
SELECT 'dovetail.com' AS check_name, CASE WHEN EXISTS (SELECT 1 FROM tools WHERE tools.name IS 'Dovetail'
  AND tools.domain IS 'dovetail.com'
  AND tools.compliance_status IS 'compliant'
  AND tools.summary IS 'Dovetail''s terms for AI features (16 July 2025) say: "Customer Data is never used to train large language models or third party models." Its docs go further: "No customer data is used to train or improve models — for Dovetail or for anyone else." You choose where a workspace is stored, including Europe, though some data such as support and billing details is always kept in the US.'
  AND tools.data_retention IS NULL
  AND tools.trains_on_user_data IS 0
  AND tools.gdpr_mentioned IS 1
  AND tools.opt_out_available IS 0
  AND tools.source_urls IS '["https://dovetail.com/legal/ai-features/","https://docs.dovetail.com/help/security-and-trust","https://dovetail.com/privacy/data-processing-agreement/","https://dovetail.com/legal/master-subscription-agreement/"]'
  AND tools.verified IS 1
  AND tools.auto_published IS 0
  AND tools.shared_domain IS 0
  AND tools.sourced_from_archive IS 0
  AND tools.manual_override IS 1
  AND tools.last_checked_at IS '2026-12-30T20:25:00.000Z'
  AND EXISTS (SELECT 1 FROM tool_policy_facts f WHERE f.tool_id = tools.id AND f.trains_by_default IS 'no'
  AND f.opt_out_method IS 'Not applicable (does not train by default)'
  AND f.opt_out_url IS NULL
  AND f.opt_out_available_on IS 'not_applicable'
  AND f.retention_period IS NULL
  AND f.retention_days IS NULL
  AND f.zero_data_retention_offered IS 'unclear'
  AND f.business_plan_differs IS 'unclear'
  AND f.business_plan_note IS NULL
  AND f.source_url IS 'https://dovetail.com/legal/ai-features/'
  AND f.last_verified_at IS '2026-12-30'
  AND f.evidence IS '{"trains_by_default":{"quote":"Customer Data is never used to train large language models or third party models. […] No customer data is used to train or improve models — for Dovetail or for anyone else.","url":["https://dovetail.com/legal/ai-features/","https://docs.dovetail.com/help/security-and-trust"],"checked":"2026-12-30","origin":"live-page-2026-12-30"}}')
  AND EXISTS (SELECT 1 FROM tool_tier_facts x WHERE x.tool_id = tools.id AND x.tier IS 'business_team'
  AND x.trains_by_default IS 'no'
  AND x.opt_out_available IS 'not_applicable'
  AND x.zero_data_retention IS 'unclear'
  AND x.dpa_available IS 'yes'
  AND x.eu_data_residency IS 'yes'
  AND x.opt_out_method IS NULL
  AND x.opt_out_url IS NULL
  AND x.retention_days IS NULL
  AND x.retention_note IS 'On some plans, admins can have audio and video deleted after 90 days to 12 years'
  AND x.dpa_url IS 'https://dovetail.com/privacy/data-processing-agreement/'
  AND x.source_url IS 'https://dovetail.com/legal/ai-features/'
  AND x.last_verified_at IS '2026-12-30'
  AND x.evidence IS '{"trains_by_default":{"quote":"Customer Data is never used to train large language models or third party models. […] No customer data is used to train or improve models — for Dovetail or for anyone else.","url":["https://dovetail.com/legal/ai-features/","https://docs.dovetail.com/help/security-and-trust"],"checked":"2026-12-30","origin":"live-page-2026-12-30"},"opt_out_available":{"quote":"Customer Data is never used to train large language models or third party models. […] No customer data is used to train or improve models — for Dovetail or for anyone else.","url":["https://dovetail.com/legal/ai-features/","https://docs.dovetail.com/help/security-and-trust"],"checked":"2026-12-30","origin":"live-page-2026-12-30"},"dpa_available":{"quote":"Our Data Processing Agreement (DPA) is incorporated into our Master Subscription Agreement in certain circumstances.","url":["https://dovetail.com/privacy/data-processing-agreement/"],"checked":"2026-12-30","origin":"live-page-2026-12-30"},"dpa_url":{"quote":"Our Data Processing Agreement (DPA) is incorporated into our Master Subscription Agreement in certain circumstances.","url":["https://dovetail.com/privacy/data-processing-agreement/"],"checked":"2026-12-30","origin":"live-page-2026-12-30"},"eu_data_residency":{"quote":"When you create a workspace, you choose whether its data is stored in the United States, Europe, or Australia.","url":["https://docs.dovetail.com/help/security-and-trust"],"checked":"2026-12-30","origin":"live-page-2026-12-30"},"retention_note":{"quote":"Set a retention period — from 90 days up to 12 years, or indefinite — after which audio and video files are automatically deleted","url":["https://docs.dovetail.com/help/security-and-trust"],"checked":"2026-12-30","origin":"live-page-2026-12-30"}}')
  AND (SELECT COUNT(*) FROM tool_tier_facts x WHERE x.tool_id = tools.id) = 1
) THEN 'ok' ELSE 'FAIL' END AS result;
SELECT 'productboard.com' AS check_name, CASE WHEN EXISTS (SELECT 1 FROM tools WHERE tools.name IS 'Productboard'
  AND tools.domain IS 'productboard.com'
  AND tools.compliance_status IS 'compliant'
  AND tools.summary IS 'Productboard''s AI terms (15 November 2026) say: "Productboard will not use Customer Property to train or fine-tune any proprietary AI models." Its AI providers are barred from training on it too. The same terms give it a permanent "license to use AI Content for quality monitoring, statistical analysis, and diagnostics".'
  AND tools.data_retention IS NULL
  AND tools.trains_on_user_data IS 0
  AND tools.gdpr_mentioned IS NULL
  AND tools.opt_out_available IS 0
  AND tools.source_urls IS '["https://www.productboard.com/legal/productboard-ai-terms/","https://www.productboard.com/msa/"]'
  AND tools.verified IS 1
  AND tools.auto_published IS 0
  AND tools.shared_domain IS 0
  AND tools.sourced_from_archive IS 0
  AND tools.manual_override IS 1
  AND tools.last_checked_at IS '2026-12-30T20:25:00.000Z'
  AND EXISTS (SELECT 1 FROM tool_policy_facts f WHERE f.tool_id = tools.id AND f.trains_by_default IS 'no'
  AND f.opt_out_method IS 'Not applicable (does not train by default)'
  AND f.opt_out_url IS NULL
  AND f.opt_out_available_on IS 'not_applicable'
  AND f.retention_period IS NULL
  AND f.retention_days IS NULL
  AND f.zero_data_retention_offered IS 'unclear'
  AND f.business_plan_differs IS 'unclear'
  AND f.business_plan_note IS NULL
  AND f.source_url IS 'https://www.productboard.com/legal/productboard-ai-terms/'
  AND f.last_verified_at IS '2026-12-30'
  AND f.evidence IS '{"trains_by_default":{"quote":"Productboard will not use Customer Property to train or fine-tune any proprietary AI models. […] Productboard has prohibited such third parties from using your Customer Property to train or fine-tune their AI models or for other commercial purposes.","url":["https://www.productboard.com/legal/productboard-ai-terms/"],"checked":"2026-12-30","origin":"live-page-2026-12-30"}}')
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
  AND x.dpa_url IS 'https://www.productboard.com/dpa/'
  AND x.source_url IS 'https://www.productboard.com/legal/productboard-ai-terms/'
  AND x.last_verified_at IS '2026-12-30'
  AND x.evidence IS '{"trains_by_default":{"quote":"Productboard will not use Customer Property to train or fine-tune any proprietary AI models. […] Productboard has prohibited such third parties from using your Customer Property to train or fine-tune their AI models or for other commercial purposes.","url":["https://www.productboard.com/legal/productboard-ai-terms/"],"checked":"2026-12-30","origin":"live-page-2026-12-30"},"opt_out_available":{"quote":"Productboard will not use Customer Property to train or fine-tune any proprietary AI models. […] Productboard has prohibited such third parties from using your Customer Property to train or fine-tune their AI models or for other commercial purposes.","url":["https://www.productboard.com/legal/productboard-ai-terms/"],"checked":"2026-12-30","origin":"live-page-2026-12-30"},"dpa_available":{"quote":"The DPA is incorporated by reference herein and is part of this Agreement.","url":["https://www.productboard.com/msa/"],"checked":"2026-12-30","origin":"live-page-2026-12-30"},"dpa_url":{"quote":"The DPA is incorporated by reference herein and is part of this Agreement.","url":["https://www.productboard.com/msa/"],"checked":"2026-12-30","origin":"live-page-2026-12-30"}}')
  AND (SELECT COUNT(*) FROM tool_tier_facts x WHERE x.tool_id = tools.id) = 1
) THEN 'ok' ELSE 'FAIL' END AS result;
SELECT 'fullstory.com' AS check_name, CASE WHEN EXISTS (SELECT 1 FROM tools WHERE tools.name IS 'Fullstory'
  AND tools.domain IS 'fullstory.com'
  AND tools.compliance_status IS 'unrated'
  AND tools.summary IS 'Policy unclear: Fullstory''s help center says of its AI features: "Your data is not used by any of our sub-processors to train their generative AI models." It doesn''t say whether Fullstory trains its own models. Its terms (20 May 2026) let it use customer data "to monitor, develop, and improve the SaaS Services and/or Professional Services", without mentioning training.'
  AND tools.data_retention IS NULL
  AND tools.trains_on_user_data IS NULL
  AND tools.gdpr_mentioned IS 1
  AND tools.opt_out_available IS NULL
  AND tools.source_urls IS '["https://help.fullstory.com/hc/en-us/articles/30944300173719-Overview-of-StoryAI","https://www.fullstory.com/legal/terms-and-conditions/","https://www.fullstory.com/legal/form-of-standard-dpa/","https://help.fullstory.com/hc/en-us/articles/8901113940375-Fullstory-Data-Residency"]'
  AND tools.verified IS 1
  AND tools.auto_published IS 0
  AND tools.shared_domain IS 0
  AND tools.sourced_from_archive IS 0
  AND tools.manual_override IS 1
  AND tools.last_checked_at IS '2026-12-30T20:25:00.000Z'
  AND EXISTS (SELECT 1 FROM tool_policy_facts f WHERE f.tool_id = tools.id AND f.trains_by_default IS 'unclear'
  AND f.opt_out_method IS NULL
  AND f.opt_out_url IS NULL
  AND f.opt_out_available_on IS 'unclear'
  AND f.retention_period IS NULL
  AND f.retention_days IS NULL
  AND f.zero_data_retention_offered IS 'unclear'
  AND f.business_plan_differs IS 'unclear'
  AND f.business_plan_note IS NULL
  AND f.source_url IS 'https://help.fullstory.com/hc/en-us/articles/30944300173719-Overview-of-StoryAI'
  AND f.last_verified_at IS '2026-12-30'
  AND f.evidence IS '{}')
  AND EXISTS (SELECT 1 FROM tool_tier_facts x WHERE x.tool_id = tools.id AND x.tier IS 'business_team'
  AND x.trains_by_default IS 'unclear'
  AND x.opt_out_available IS 'unclear'
  AND x.zero_data_retention IS 'unclear'
  AND x.dpa_available IS 'yes'
  AND x.eu_data_residency IS 'yes'
  AND x.opt_out_method IS NULL
  AND x.opt_out_url IS NULL
  AND x.retention_days IS NULL
  AND x.retention_note IS NULL
  AND x.dpa_url IS 'https://www.fullstory.com/legal/form-of-standard-dpa/'
  AND x.source_url IS 'https://www.fullstory.com/legal/terms-and-conditions/'
  AND x.last_verified_at IS '2026-12-30'
  AND x.evidence IS '{"dpa_available":{"quote":"means the applicable Data Protection Addendum available at","url":["https://www.fullstory.com/legal/terms-and-conditions/"],"checked":"2026-12-30","origin":"live-page-2026-12-30"},"dpa_url":{"quote":"means the applicable Data Protection Addendum available at","url":["https://www.fullstory.com/legal/terms-and-conditions/"],"checked":"2026-12-30","origin":"live-page-2026-12-30"},"eu_data_residency":{"quote":"Customers now have the option to designate the location of the data center that supports their Fullstory account.","url":["https://help.fullstory.com/hc/en-us/articles/8901113940375-Fullstory-Data-Residency"],"checked":"2026-12-30","origin":"live-page-2026-12-30"}}')
  AND (SELECT COUNT(*) FROM tool_tier_facts x WHERE x.tool_id = tools.id) = 1
) THEN 'ok' ELSE 'FAIL' END AS result;
SELECT 'contentsquare.com' AS check_name, CASE WHEN EXISTS (SELECT 1 FROM tools WHERE tools.name IS 'Contentsquare'
  AND tools.domain IS 'contentsquare.com'
  AND tools.compliance_status IS 'not_compliant'
  AND tools.summary IS 'Contentsquare''s contract lets it use customer data, in anonymous or aggregated form, "for benchmarking or machine learning purposes". Its services privacy policy (October 2026) says that covers model training. We found no way to opt out of it. Its guide to Sense, its AI assistant, says "Your data is never used to train Sense’s AI models". Hotjar is now part of Contentsquare.'
  AND tools.data_retention IS NULL
  AND tools.trains_on_user_data IS 1
  AND tools.gdpr_mentioned IS 1
  AND tools.opt_out_available IS 0
  AND tools.source_urls IS '["https://contentsquare.com/legal/terms-conditions/","https://contentsquare.com/privacy-center/services-privacy-policy/","https://contentsquare.com/guides/sense/","https://contentsquare.com/hotjar/?utm_campaign=exp__hj_hp_redirection","https://contentsquare.com/privacy-center/data-processing-agreement/"]'
  AND tools.verified IS 1
  AND tools.auto_published IS 0
  AND tools.shared_domain IS 0
  AND tools.sourced_from_archive IS 0
  AND tools.manual_override IS 1
  AND tools.last_checked_at IS '2026-12-30T20:25:00.000Z'
  AND EXISTS (SELECT 1 FROM tool_policy_facts f WHERE f.tool_id = tools.id AND f.trains_by_default IS 'yes'
  AND f.opt_out_method IS 'None found'
  AND f.opt_out_url IS NULL
  AND f.opt_out_available_on IS 'none'
  AND f.retention_period IS NULL
  AND f.retention_days IS NULL
  AND f.zero_data_retention_offered IS 'unclear'
  AND f.business_plan_differs IS 'unclear'
  AND f.business_plan_note IS NULL
  AND f.source_url IS 'https://contentsquare.com/legal/terms-conditions/'
  AND f.last_verified_at IS '2026-12-30'
  AND f.evidence IS '{"trains_by_default":{"quote":"use Customer Data in an anonymous or aggregated form where no such information could directly identify or will reasonably be used to identify Customer […] for benchmarking or machine learning purposes […] machine learning (development, training, fine-tuning, evaluation and improvement)","url":["https://contentsquare.com/legal/terms-conditions/","https://contentsquare.com/privacy-center/services-privacy-policy/"],"checked":"2026-12-30","origin":"live-page-2026-12-30"}}')
  AND EXISTS (SELECT 1 FROM tool_tier_facts x WHERE x.tool_id = tools.id AND x.tier IS 'business_team'
  AND x.trains_by_default IS 'yes'
  AND x.opt_out_available IS 'unclear'
  AND x.zero_data_retention IS 'unclear'
  AND x.dpa_available IS 'yes'
  AND x.eu_data_residency IS 'unclear'
  AND x.opt_out_method IS NULL
  AND x.opt_out_url IS NULL
  AND x.retention_days IS 365
  AND x.retention_note IS 'Personal data is processed for 365 days from capture'
  AND x.dpa_url IS 'https://contentsquare.com/privacy-center/data-processing-agreement/'
  AND x.source_url IS 'https://contentsquare.com/legal/terms-conditions/'
  AND x.last_verified_at IS '2026-12-30'
  AND x.evidence IS '{"trains_by_default":{"quote":"use Customer Data in an anonymous or aggregated form where no such information could directly identify or will reasonably be used to identify Customer […] for benchmarking or machine learning purposes […] machine learning (development, training, fine-tuning, evaluation and improvement)","url":["https://contentsquare.com/legal/terms-conditions/","https://contentsquare.com/privacy-center/services-privacy-policy/"],"checked":"2026-12-30","origin":"live-page-2026-12-30"},"dpa_available":{"quote":"Customer is the Controller of Personal Data, (ii) Contentsquare is the Processor of Personal Data","url":["https://contentsquare.com/privacy-center/data-processing-agreement/"],"checked":"2026-12-30","origin":"live-page-2026-12-30"},"dpa_url":{"quote":"Customer is the Controller of Personal Data, (ii) Contentsquare is the Processor of Personal Data","url":["https://contentsquare.com/privacy-center/data-processing-agreement/"],"checked":"2026-12-30","origin":"live-page-2026-12-30"},"retention_days":{"quote":"Contentsquare will Process Personal Data pursuant to this DPA, Agreement and Services Schedules for 365 days, starting from the date of capture.","url":["https://contentsquare.com/privacy-center/data-processing-agreement/"],"checked":"2026-12-30","origin":"live-page-2026-12-30"},"retention_note":{"quote":"Contentsquare will Process Personal Data pursuant to this DPA, Agreement and Services Schedules for 365 days, starting from the date of capture.","url":["https://contentsquare.com/privacy-center/data-processing-agreement/"],"checked":"2026-12-30","origin":"live-page-2026-12-30"}}')
  AND (SELECT COUNT(*) FROM tool_tier_facts x WHERE x.tool_id = tools.id) = 1
) THEN 'ok' ELSE 'FAIL' END AS result;
SELECT 'optimizely.com' AS check_name, CASE WHEN EXISTS (SELECT 1 FROM tools WHERE tools.name IS 'Optimizely'
  AND tools.domain IS 'optimizely.com'
  AND tools.compliance_status IS 'compliant'
  AND tools.summary IS 'Optimizely''s page for its AI agent platform says "your data is never used to train any general models". Its docs say the same of the AI models it uses: "Your data is never used to train the model or shared across customers." Its service description now needs a sign-in, so we couldn''t check what that says.'
  AND tools.data_retention IS NULL
  AND tools.trains_on_user_data IS 0
  AND tools.gdpr_mentioned IS 1
  AND tools.opt_out_available IS 0
  AND tools.source_urls IS '["https://www.optimizely.com/products/ai","https://docs.optimizely.com/agent-platform/docs/agent-platform-overview","https://www.optimizely.com/trust-center/privacy","https://www.optimizely.com/trust-center/Optimizely-EU-Data-Privacy"]'
  AND tools.verified IS 1
  AND tools.auto_published IS 0
  AND tools.shared_domain IS 0
  AND tools.sourced_from_archive IS 0
  AND tools.manual_override IS 1
  AND tools.last_checked_at IS '2026-12-30T20:25:00.000Z'
  AND EXISTS (SELECT 1 FROM tool_policy_facts f WHERE f.tool_id = tools.id AND f.trains_by_default IS 'no'
  AND f.opt_out_method IS 'Not applicable (does not train by default)'
  AND f.opt_out_url IS NULL
  AND f.opt_out_available_on IS 'not_applicable'
  AND f.retention_period IS NULL
  AND f.retention_days IS NULL
  AND f.zero_data_retention_offered IS 'unclear'
  AND f.business_plan_differs IS 'unclear'
  AND f.business_plan_note IS NULL
  AND f.source_url IS 'https://www.optimizely.com/products/ai'
  AND f.last_verified_at IS '2026-12-30'
  AND f.evidence IS '{"trains_by_default":{"quote":"your data is never used to train any general models […] Your data is never used to train the model or shared across customers.","url":["https://www.optimizely.com/products/ai","https://docs.optimizely.com/agent-platform/docs/agent-platform-overview"],"checked":"2026-12-30","origin":"live-page-2026-12-30"}}')
  AND EXISTS (SELECT 1 FROM tool_tier_facts x WHERE x.tool_id = tools.id AND x.tier IS 'business_team'
  AND x.trains_by_default IS 'no'
  AND x.opt_out_available IS 'not_applicable'
  AND x.zero_data_retention IS 'unclear'
  AND x.dpa_available IS 'yes'
  AND x.eu_data_residency IS 'yes'
  AND x.opt_out_method IS NULL
  AND x.opt_out_url IS NULL
  AND x.retention_days IS NULL
  AND x.retention_note IS NULL
  AND x.dpa_url IS 'https://www.optimizely.com/trust-center/data-processing-agreement/'
  AND x.source_url IS 'https://www.optimizely.com/products/ai'
  AND x.last_verified_at IS '2026-12-30'
  AND x.evidence IS '{"trains_by_default":{"quote":"your data is never used to train any general models […] Your data is never used to train the model or shared across customers.","url":["https://www.optimizely.com/products/ai","https://docs.optimizely.com/agent-platform/docs/agent-platform-overview"],"checked":"2026-12-30","origin":"live-page-2026-12-30"},"opt_out_available":{"quote":"your data is never used to train any general models […] Your data is never used to train the model or shared across customers.","url":["https://www.optimizely.com/products/ai","https://docs.optimizely.com/agent-platform/docs/agent-platform-overview"],"checked":"2026-12-30","origin":"live-page-2026-12-30"},"dpa_available":{"quote":"Data Processing Agreement (DPA)","url":["https://www.optimizely.com/trust-center/privacy"],"checked":"2026-12-30","origin":"live-page-2026-12-30"},"dpa_url":{"quote":"Data Processing Agreement (DPA)","url":["https://www.optimizely.com/trust-center/privacy"],"checked":"2026-12-30","origin":"live-page-2026-12-30"},"eu_data_residency":{"quote":"If you choose to select the EU Data Hosting (where applicable), your data will be stored in EU data centers","url":["https://www.optimizely.com/trust-center/Optimizely-EU-Data-Privacy"],"checked":"2026-12-30","origin":"live-page-2026-12-30"}}')
  AND (SELECT COUNT(*) FROM tool_tier_facts x WHERE x.tool_id = tools.id) = 1
) THEN 'ok' ELSE 'FAIL' END AS result;
SELECT 'statsig.com' AS check_name, CASE WHEN EXISTS (SELECT 1 FROM tools WHERE tools.name IS 'Statsig'
  AND tools.domain IS 'statsig.com'
  AND tools.compliance_status IS 'compliant'
  AND tools.summary IS 'Statsig''s AI governance page says: "Statsig doesn''t use your data to build or develop any AI models unless you provide explicit written consent." It adds that its AI providers don''t keep or use your data. Its terms, now with Amplitude, Inc., let it use customer data to improve its services, without mentioning training.'
  AND tools.data_retention IS NULL
  AND tools.trains_on_user_data IS 0
  AND tools.gdpr_mentioned IS 1
  AND tools.opt_out_available IS 0
  AND tools.source_urls IS '["https://docs.statsig.com/compliance/ai_governance_security_privacy","https://www.statsig.com/terms","https://statsig.com/legal/online-dpa"]'
  AND tools.verified IS 1
  AND tools.auto_published IS 0
  AND tools.shared_domain IS 0
  AND tools.sourced_from_archive IS 0
  AND tools.manual_override IS 1
  AND tools.last_checked_at IS '2026-12-30T20:25:00.000Z'
  AND EXISTS (SELECT 1 FROM tool_policy_facts f WHERE f.tool_id = tools.id AND f.trains_by_default IS 'no'
  AND f.opt_out_method IS 'Not applicable (does not train by default)'
  AND f.opt_out_url IS NULL
  AND f.opt_out_available_on IS 'not_applicable'
  AND f.retention_period IS NULL
  AND f.retention_days IS NULL
  AND f.zero_data_retention_offered IS 'unclear'
  AND f.business_plan_differs IS 'unclear'
  AND f.business_plan_note IS NULL
  AND f.source_url IS 'https://docs.statsig.com/compliance/ai_governance_security_privacy'
  AND f.last_verified_at IS '2026-12-30'
  AND f.evidence IS '{"trains_by_default":{"quote":"Statsig doesn''t use your data to build or develop any AI models unless you provide explicit written consent.","url":["https://docs.statsig.com/compliance/ai_governance_security_privacy"],"checked":"2026-12-30","origin":"live-page-2026-12-30"}}')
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
  AND x.dpa_url IS 'https://statsig.com/legal/online-dpa'
  AND x.source_url IS 'https://docs.statsig.com/compliance/ai_governance_security_privacy'
  AND x.last_verified_at IS '2026-12-30'
  AND x.evidence IS '{"trains_by_default":{"quote":"Statsig doesn''t use your data to build or develop any AI models unless you provide explicit written consent.","url":["https://docs.statsig.com/compliance/ai_governance_security_privacy"],"checked":"2026-12-30","origin":"live-page-2026-12-30"},"opt_out_available":{"quote":"Statsig doesn''t use your data to build or develop any AI models unless you provide explicit written consent.","url":["https://docs.statsig.com/compliance/ai_governance_security_privacy"],"checked":"2026-12-30","origin":"live-page-2026-12-30"},"dpa_available":{"quote":"in compliance with the Data Processing Addendum (“DPA”) available at https://statsig.com/legal/online-dpa, which is hereby incorporated by reference","url":["https://www.statsig.com/terms"],"checked":"2026-12-30","origin":"live-page-2026-12-30"},"dpa_url":{"quote":"in compliance with the Data Processing Addendum (“DPA”) available at https://statsig.com/legal/online-dpa, which is hereby incorporated by reference","url":["https://www.statsig.com/terms"],"checked":"2026-12-30","origin":"live-page-2026-12-30"}}')
  AND (SELECT COUNT(*) FROM tool_tier_facts x WHERE x.tool_id = tools.id) = 1
) THEN 'ok' ELSE 'FAIL' END AS result;
SELECT 'sonarsource.com' AS check_name, CASE WHEN EXISTS (SELECT 1 FROM tools WHERE tools.name IS 'Sonar'
  AND tools.domain IS 'sonarsource.com'
  AND tools.compliance_status IS 'not_compliant'
  AND tools.summary IS 'Rated on SonarQube Cloud''s Free and Team plans. Their terms let Sonar use customer data "to develop, train, tune, and improve" its products and machine learning models. We found no opt-out. For SonarQube Cloud Enterprise and SonarQube Server, it trains only for that customer''s own benefit.'
  AND tools.data_retention IS NULL
  AND tools.trains_on_user_data IS 1
  AND tools.gdpr_mentioned IS 1
  AND tools.opt_out_available IS 0
  AND tools.source_urls IS '["https://www.sonarsource.com/legal/cloud-free-and-team/","https://www.sonarsource.com/legal/ai/","https://www.sonarsource.com/legal/primary-agreement/","https://docs.sonarsource.com/sonarqube-cloud/getting-started/choosing-your-region","https://www.sonarsource.com/legal/data-processing-addendum/"]'
  AND tools.verified IS 1
  AND tools.auto_published IS 0
  AND tools.shared_domain IS 0
  AND tools.sourced_from_archive IS 0
  AND tools.manual_override IS 1
  AND tools.last_checked_at IS '2026-12-30T20:25:00.000Z'
  AND EXISTS (SELECT 1 FROM tool_policy_facts f WHERE f.tool_id = tools.id AND f.trains_by_default IS 'yes'
  AND f.opt_out_method IS 'None found'
  AND f.opt_out_url IS NULL
  AND f.opt_out_available_on IS 'none'
  AND f.retention_period IS NULL
  AND f.retention_days IS NULL
  AND f.zero_data_retention_offered IS 'unclear'
  AND f.business_plan_differs IS 'yes'
  AND f.business_plan_note IS 'SonarQube Cloud Enterprise and SonarQube Server: trains only for that customer''s own benefit'
  AND f.source_url IS 'https://www.sonarsource.com/legal/cloud-free-and-team/'
  AND f.last_verified_at IS '2026-12-30'
  AND f.evidence IS '{"trains_by_default":{"quote":"SonarSource may use Customer Data and Usage Data provided to Free and Team Plans to develop, train, tune, and improve SonarSource’s products, services, and machine learning models","url":["https://www.sonarsource.com/legal/cloud-free-and-team/"],"checked":"2026-12-30","origin":"live-page-2026-12-30"},"business_plan_differs":{"quote":"SonarSource will Train on the Input Data of Customers of SonarQube Cloud Enterprise or SonarQube Server only if such Training is solely for the benefit of Customer.","url":["https://www.sonarsource.com/legal/ai/"],"checked":"2026-12-30","origin":"live-page-2026-12-30"},"business_plan_note":{"quote":"SonarSource will Train on the Input Data of Customers of SonarQube Cloud Enterprise or SonarQube Server only if such Training is solely for the benefit of Customer.","url":["https://www.sonarsource.com/legal/ai/"],"checked":"2026-12-30","origin":"live-page-2026-12-30"}}')
  AND EXISTS (SELECT 1 FROM tool_tier_facts x WHERE x.tool_id = tools.id AND x.tier IS 'consumer_free'
  AND x.trains_by_default IS 'yes'
  AND x.opt_out_available IS 'unclear'
  AND x.zero_data_retention IS 'unclear'
  AND x.dpa_available IS 'no'
  AND x.eu_data_residency IS 'yes'
  AND x.opt_out_method IS NULL
  AND x.opt_out_url IS NULL
  AND x.retention_days IS NULL
  AND x.retention_note IS NULL
  AND x.dpa_url IS NULL
  AND x.source_url IS 'https://www.sonarsource.com/legal/cloud-free-and-team/'
  AND x.last_verified_at IS '2026-12-30'
  AND x.evidence IS '{"trains_by_default":{"quote":"SonarSource may use Customer Data and Usage Data provided to Free and Team Plans to develop, train, tune, and improve SonarSource’s products, services, and machine learning models","url":["https://www.sonarsource.com/legal/cloud-free-and-team/"],"checked":"2026-12-30","origin":"live-page-2026-12-30"},"dpa_available":{"quote":"The Data Processing Addendum referenced in Section 7 (Personal Data) of the Agreement does not apply to the Free and Team Plans.","url":["https://www.sonarsource.com/legal/cloud-free-and-team/"],"checked":"2026-12-30","origin":"live-page-2026-12-30"},"eu_data_residency":{"quote":"SonarQube Cloud is available in three regions: EU (European Union), US (United States), and AU (Australia). Your choice of region determines where your data is stored","url":["https://docs.sonarsource.com/sonarqube-cloud/getting-started/choosing-your-region"],"checked":"2026-12-30","origin":"live-page-2026-12-30"}}')
  AND EXISTS (SELECT 1 FROM tool_tier_facts x WHERE x.tool_id = tools.id AND x.tier IS 'business_team'
  AND x.trains_by_default IS 'yes'
  AND x.opt_out_available IS 'unclear'
  AND x.zero_data_retention IS 'unclear'
  AND x.dpa_available IS 'enterprise_only'
  AND x.eu_data_residency IS 'yes'
  AND x.opt_out_method IS NULL
  AND x.opt_out_url IS NULL
  AND x.retention_days IS NULL
  AND x.retention_note IS NULL
  AND x.dpa_url IS 'https://www.sonarsource.com/legal/data-processing-addendum/'
  AND x.source_url IS 'https://www.sonarsource.com/legal/cloud-free-and-team/'
  AND x.last_verified_at IS '2026-12-30'
  AND x.evidence IS '{"trains_by_default":{"quote":"SonarSource may use Customer Data and Usage Data provided to Free and Team Plans to develop, train, tune, and improve SonarSource’s products, services, and machine learning models","url":["https://www.sonarsource.com/legal/cloud-free-and-team/"],"checked":"2026-12-30","origin":"live-page-2026-12-30"},"dpa_available":{"quote":"The Data Processing Addendum referenced in Section 7 (Personal Data) of the Agreement does not apply to the Free and Team Plans. […] in accordance with the Data Processing Addendum set forth at sonarsource.com/legal/data-processing-addendum/","url":["https://www.sonarsource.com/legal/cloud-free-and-team/","https://www.sonarsource.com/legal/primary-agreement/"],"checked":"2026-12-30","origin":"live-page-2026-12-30"},"dpa_url":{"quote":"in accordance with the Data Processing Addendum set forth at sonarsource.com/legal/data-processing-addendum/","url":["https://www.sonarsource.com/legal/primary-agreement/"],"checked":"2026-12-30","origin":"live-page-2026-12-30"},"eu_data_residency":{"quote":"SonarQube Cloud is available in three regions: EU (European Union), US (United States), and AU (Australia). Your choice of region determines where your data is stored","url":["https://docs.sonarsource.com/sonarqube-cloud/getting-started/choosing-your-region"],"checked":"2026-12-30","origin":"live-page-2026-12-30"}}')
  AND (SELECT COUNT(*) FROM tool_tier_facts x WHERE x.tool_id = tools.id) = 2
) THEN 'ok' ELSE 'FAIL' END AS result;
SELECT 'veracode.com' AS check_name, CASE WHEN EXISTS (SELECT 1 FROM tools WHERE tools.name IS 'Veracode'
  AND tools.domain IS 'veracode.com'
  AND tools.compliance_status IS 'compliant'
  AND tools.summary IS 'Veracode''s post about Veracode Fix, its AI code-fixing tool (28 June 2023), says: "Veracode does not use open-source code, code in the wild, or customer data to train the model." Its current product page says: "The architecture does not retain customer code". Both cover Veracode Fix only. We didn''t find a public customer contract to check.'
  AND tools.data_retention IS NULL
  AND tools.trains_on_user_data IS 0
  AND tools.gdpr_mentioned IS 1
  AND tools.opt_out_available IS 0
  AND tools.source_urls IS '["https://www.veracode.com/blog/how-measurably-reduce-software-security-risk-veracode-fix/","https://www.veracode.com/products/fix/","https://www.veracode.com/legal-privacy/data-processing-addendum/"]'
  AND tools.verified IS 1
  AND tools.auto_published IS 0
  AND tools.shared_domain IS 0
  AND tools.sourced_from_archive IS 0
  AND tools.manual_override IS 1
  AND tools.last_checked_at IS '2026-12-30T20:25:00.000Z'
  AND EXISTS (SELECT 1 FROM tool_policy_facts f WHERE f.tool_id = tools.id AND f.trains_by_default IS 'no'
  AND f.opt_out_method IS 'Not applicable (does not train by default)'
  AND f.opt_out_url IS NULL
  AND f.opt_out_available_on IS 'not_applicable'
  AND f.retention_period IS NULL
  AND f.retention_days IS NULL
  AND f.zero_data_retention_offered IS 'unclear'
  AND f.business_plan_differs IS 'unclear'
  AND f.business_plan_note IS NULL
  AND f.source_url IS 'https://www.veracode.com/blog/how-measurably-reduce-software-security-risk-veracode-fix/'
  AND f.last_verified_at IS '2026-12-30'
  AND f.evidence IS '{"trains_by_default":{"quote":"Veracode does not use open-source code, code in the wild, or customer data to train the model.","url":["https://www.veracode.com/blog/how-measurably-reduce-software-security-risk-veracode-fix/"],"checked":"2026-12-30","origin":"live-page-2026-12-30"}}')
  AND EXISTS (SELECT 1 FROM tool_tier_facts x WHERE x.tool_id = tools.id AND x.tier IS 'business_team'
  AND x.trains_by_default IS 'no'
  AND x.opt_out_available IS 'not_applicable'
  AND x.zero_data_retention IS 'unclear'
  AND x.dpa_available IS 'yes'
  AND x.eu_data_residency IS 'unclear'
  AND x.opt_out_method IS NULL
  AND x.opt_out_url IS NULL
  AND x.retention_days IS NULL
  AND x.retention_note IS 'Veracode Fix discards customer code after generating a fix'
  AND x.dpa_url IS 'https://www.veracode.com/legal-privacy/data-processing-addendum/'
  AND x.source_url IS 'https://www.veracode.com/blog/how-measurably-reduce-software-security-risk-veracode-fix/'
  AND x.last_verified_at IS '2026-12-30'
  AND x.evidence IS '{"trains_by_default":{"quote":"Veracode does not use open-source code, code in the wild, or customer data to train the model.","url":["https://www.veracode.com/blog/how-measurably-reduce-software-security-risk-veracode-fix/"],"checked":"2026-12-30","origin":"live-page-2026-12-30"},"opt_out_available":{"quote":"Veracode does not use open-source code, code in the wild, or customer data to train the model.","url":["https://www.veracode.com/blog/how-measurably-reduce-software-security-risk-veracode-fix/"],"checked":"2026-12-30","origin":"live-page-2026-12-30"},"dpa_available":{"quote":"Veracode has prepared a data processing addendum (“DPA”)","url":["https://www.veracode.com/legal-privacy/data-processing-addendum/"],"checked":"2026-12-30","origin":"live-page-2026-12-30"},"dpa_url":{"quote":"Veracode has prepared a data processing addendum (“DPA”)","url":["https://www.veracode.com/legal-privacy/data-processing-addendum/"],"checked":"2026-12-30","origin":"live-page-2026-12-30"},"retention_note":{"quote":"discarding it immediately after generating fix suggestions […] The architecture does not retain customer code","url":["https://www.veracode.com/blog/how-measurably-reduce-software-security-risk-veracode-fix/","https://www.veracode.com/products/fix/"],"checked":"2026-12-30","origin":"live-page-2026-12-30"}}')
  AND (SELECT COUNT(*) FROM tool_tier_facts x WHERE x.tool_id = tools.id) = 1
) THEN 'ok' ELSE 'FAIL' END AS result;
SELECT '1password.com' AS check_name, CASE WHEN EXISTS (SELECT 1 FROM tools WHERE tools.name IS '1Password'
  AND tools.domain IS '1password.com'
  AND tools.compliance_status IS 'unrated'
  AND tools.summary IS 'Policy unclear: a 1Password post (November 2025) says your data is "never used to train AI models". But its privacy policy says it uses contact, service and diagnostic data "to develop and train new technology", without saying if that means AI. You can object. Your saved passwords are encrypted, and it can''t read them.'
  AND tools.data_retention IS NULL
  AND tools.trains_on_user_data IS NULL
  AND tools.gdpr_mentioned IS 1
  AND tools.opt_out_available IS NULL
  AND tools.source_urls IS '["https://1password.com/legal/privacy","https://1password.com/blog/simplifying-credential-security-on-chatgpt-atlas","https://support.1password.com/regions/","https://1password.com/files/legal/agilebits-dpa-012026.pdf"]'
  AND tools.verified IS 1
  AND tools.auto_published IS 0
  AND tools.shared_domain IS 0
  AND tools.sourced_from_archive IS 0
  AND tools.manual_override IS 1
  AND tools.last_checked_at IS '2026-12-30T20:25:00.000Z'
  AND EXISTS (SELECT 1 FROM tool_policy_facts f WHERE f.tool_id = tools.id AND f.trains_by_default IS 'unclear'
  AND f.opt_out_method IS NULL
  AND f.opt_out_url IS NULL
  AND f.opt_out_available_on IS 'unclear'
  AND f.retention_period IS NULL
  AND f.retention_days IS NULL
  AND f.zero_data_retention_offered IS 'unclear'
  AND f.business_plan_differs IS 'unclear'
  AND f.business_plan_note IS NULL
  AND f.source_url IS 'https://1password.com/legal/privacy'
  AND f.last_verified_at IS '2026-12-30'
  AND f.evidence IS '{}')
  AND EXISTS (SELECT 1 FROM tool_tier_facts x WHERE x.tool_id = tools.id AND x.tier IS 'business_team'
  AND x.trains_by_default IS 'unclear'
  AND x.opt_out_available IS 'unclear'
  AND x.zero_data_retention IS 'unclear'
  AND x.dpa_available IS 'yes'
  AND x.eu_data_residency IS 'yes'
  AND x.opt_out_method IS NULL
  AND x.opt_out_url IS NULL
  AND x.retention_days IS NULL
  AND x.retention_note IS NULL
  AND x.dpa_url IS 'https://1password.com/files/legal/agilebits-dpa-012026.pdf'
  AND x.source_url IS 'https://1password.com/files/legal/agilebits-dpa-012026.pdf'
  AND x.last_verified_at IS '2026-12-30'
  AND x.evidence IS '{"dpa_available":{"quote":"This DPA forms part of the Master Services Agreement, Terms of Service or other such titled written or electronic agreement","url":["https://1password.com/files/legal/agilebits-dpa-012026.pdf"],"checked":"2026-12-30","origin":"live-page-2026-12-30"},"dpa_url":{"quote":"This DPA forms part of the Master Services Agreement, Terms of Service or other such titled written or electronic agreement","url":["https://1password.com/files/legal/agilebits-dpa-012026.pdf"],"checked":"2026-12-30","origin":"live-page-2026-12-30"},"eu_data_residency":{"quote":"You can create your 1Password account in one of three different regions. […] Your data stays in the region you choose.","url":["https://support.1password.com/regions/"],"checked":"2026-12-30","origin":"live-page-2026-12-30"}}')
  AND (SELECT COUNT(*) FROM tool_tier_facts x WHERE x.tool_id = tools.id) = 1
) THEN 'ok' ELSE 'FAIL' END AS result;
SELECT 'tailscale.com' AS check_name, CASE WHEN EXISTS (SELECT 1 FROM tools WHERE tools.name IS 'Tailscale'
  AND tools.domain IS 'tailscale.com'
  AND tools.compliance_status IS 'compliant'
  AND tools.summary IS 'Tailscale''s terms (25 August 2026) rule out using customer data or AI content to train generative AI or other foundation models, by Tailscale or third parties, unless it is only for you and you agreed first. They do allow machine learning on usage and de-identified data to run and improve the service.'
  AND tools.data_retention IS NULL
  AND tools.trains_on_user_data IS 0
  AND tools.gdpr_mentioned IS 1
  AND tools.opt_out_available IS 0
  AND tools.source_urls IS '["https://tailscale.com/terms","https://tailscale.com/resources/eu-data-sovereignty","https://tailscale.com/dpa"]'
  AND tools.verified IS 1
  AND tools.auto_published IS 0
  AND tools.shared_domain IS 0
  AND tools.sourced_from_archive IS 0
  AND tools.manual_override IS 1
  AND tools.last_checked_at IS '2026-12-30T20:25:00.000Z'
  AND EXISTS (SELECT 1 FROM tool_policy_facts f WHERE f.tool_id = tools.id AND f.trains_by_default IS 'no'
  AND f.opt_out_method IS 'Not applicable (does not train by default)'
  AND f.opt_out_url IS NULL
  AND f.opt_out_available_on IS 'not_applicable'
  AND f.retention_period IS NULL
  AND f.retention_days IS NULL
  AND f.zero_data_retention_offered IS 'unclear'
  AND f.business_plan_differs IS 'unclear'
  AND f.business_plan_note IS NULL
  AND f.source_url IS 'https://tailscale.com/terms'
  AND f.last_verified_at IS '2026-12-30'
  AND f.evidence IS '{"trains_by_default":{"quote":"Tailscale will not use, and will not allow third parties to use, Customer Data, Customer AI Content, or PAM Data to train generative artificial intelligence models, large language models, or other foundation models […] except where such processing is performed solely for Customer''s benefit in connection with the Services and with Customer''s prior consent","url":["https://tailscale.com/terms"],"checked":"2026-12-30","origin":"live-page-2026-12-30"}}')
  AND EXISTS (SELECT 1 FROM tool_tier_facts x WHERE x.tool_id = tools.id AND x.tier IS 'business_team'
  AND x.trains_by_default IS 'no'
  AND x.opt_out_available IS 'not_applicable'
  AND x.zero_data_retention IS 'unclear'
  AND x.dpa_available IS 'yes'
  AND x.eu_data_residency IS 'unclear'
  AND x.opt_out_method IS NULL
  AND x.opt_out_url IS NULL
  AND x.retention_days IS NULL
  AND x.retention_note IS 'Aperture, its AI gateway, has an optional mode that never writes prompts and responses to disk'
  AND x.dpa_url IS 'https://tailscale.com/dpa'
  AND x.source_url IS 'https://tailscale.com/terms'
  AND x.last_verified_at IS '2026-12-30'
  AND x.evidence IS '{"trains_by_default":{"quote":"Tailscale will not use, and will not allow third parties to use, Customer Data, Customer AI Content, or PAM Data to train generative artificial intelligence models, large language models, or other foundation models […] except where such processing is performed solely for Customer''s benefit in connection with the Services and with Customer''s prior consent","url":["https://tailscale.com/terms"],"checked":"2026-12-30","origin":"live-page-2026-12-30"},"opt_out_available":{"quote":"Tailscale will not use, and will not allow third parties to use, Customer Data, Customer AI Content, or PAM Data to train generative artificial intelligence models, large language models, or other foundation models […] except where such processing is performed solely for Customer''s benefit in connection with the Services and with Customer''s prior consent","url":["https://tailscale.com/terms"],"checked":"2026-12-30","origin":"live-page-2026-12-30"},"dpa_available":{"quote":"the parties expressly incorporate by reference the Tailscale Data Processing Addendum (the “DPA”)","url":["https://tailscale.com/terms"],"checked":"2026-12-30","origin":"live-page-2026-12-30"},"dpa_url":{"quote":"the parties expressly incorporate by reference the Tailscale Data Processing Addendum (the “DPA”)","url":["https://tailscale.com/terms"],"checked":"2026-12-30","origin":"live-page-2026-12-30"},"retention_note":{"quote":"An optional zero-retention mode can be used to ensure that prompts and responses are never written to disk.","url":["https://tailscale.com/resources/eu-data-sovereignty"],"checked":"2026-12-30","origin":"live-page-2026-12-30"}}')
  AND (SELECT COUNT(*) FROM tool_tier_facts x WHERE x.tool_id = tools.id) = 1
) THEN 'ok' ELSE 'FAIL' END AS result;
SELECT 'postman.com' AS check_name, CASE WHEN EXISTS (SELECT 1 FROM tools WHERE tools.name IS 'Postman'
  AND tools.domain IS 'postman.com'
  AND tools.compliance_status IS 'not_compliant'
  AND tools.summary IS 'Rated on plans below Enterprise. Postman''s AI terms (23 September 2025) let it train its AI models on de-identified inputs and outputs from those plans. They describe no opt-out, though you can turn AI features off. Enterprise data isn''t used. Its security page says "Your data doesn''t train our models", without mentioning this.'
  AND tools.data_retention IS NULL
  AND tools.trains_on_user_data IS 1
  AND tools.gdpr_mentioned IS 1
  AND tools.opt_out_available IS 0
  AND tools.source_urls IS '["https://www.postman.com/legal/postman-ai-terms/","https://www.postman.com/security/","https://www.postman.com/legal/terms/","https://www.postman.com/legal/postman-product-terms/","https://privacy.postman.com/policies/"]'
  AND tools.verified IS 1
  AND tools.auto_published IS 0
  AND tools.shared_domain IS 0
  AND tools.sourced_from_archive IS 0
  AND tools.manual_override IS 1
  AND tools.last_checked_at IS '2026-12-30T20:25:00.000Z'
  AND EXISTS (SELECT 1 FROM tool_policy_facts f WHERE f.tool_id = tools.id AND f.trains_by_default IS 'yes'
  AND f.opt_out_method IS 'None found'
  AND f.opt_out_url IS NULL
  AND f.opt_out_available_on IS 'none'
  AND f.retention_period IS NULL
  AND f.retention_days IS NULL
  AND f.zero_data_retention_offered IS 'unclear'
  AND f.business_plan_differs IS 'yes'
  AND f.business_plan_note IS 'Enterprise plan: AI inputs and outputs are not used for training'
  AND f.source_url IS 'https://www.postman.com/legal/postman-ai-terms/'
  AND f.last_verified_at IS '2026-12-30'
  AND f.evidence IS '{"trains_by_default":{"quote":"All non-Enterprise Plan customers hereby grant Postman a worldwide, limited, irrevocable, non-exclusive right and license to use and reproduce Customer''s Inputs and Outputs in a deidentified manner for the purposes of training Postman''s artificial intelligence models.","url":["https://www.postman.com/legal/postman-ai-terms/"],"checked":"2026-12-30","origin":"live-page-2026-12-30"},"business_plan_differs":{"quote":"For Enterprise Plan customers, Customer''s Inputs and Outputs will not be used for training Postman or Postman''s Sub-processors artificial intelligence models.","url":["https://www.postman.com/legal/postman-ai-terms/"],"checked":"2026-12-30","origin":"live-page-2026-12-30"},"business_plan_note":{"quote":"For Enterprise Plan customers, Customer''s Inputs and Outputs will not be used for training Postman or Postman''s Sub-processors artificial intelligence models.","url":["https://www.postman.com/legal/postman-ai-terms/"],"checked":"2026-12-30","origin":"live-page-2026-12-30"}}')
  AND EXISTS (SELECT 1 FROM tool_tier_facts x WHERE x.tool_id = tools.id AND x.tier IS 'consumer_free'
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
  AND x.source_url IS 'https://www.postman.com/legal/postman-ai-terms/'
  AND x.last_verified_at IS '2026-12-30'
  AND x.evidence IS '{"trains_by_default":{"quote":"All non-Enterprise Plan customers hereby grant Postman a worldwide, limited, irrevocable, non-exclusive right and license to use and reproduce Customer''s Inputs and Outputs in a deidentified manner for the purposes of training Postman''s artificial intelligence models.","url":["https://www.postman.com/legal/postman-ai-terms/"],"checked":"2026-12-30","origin":"live-page-2026-12-30"}}')
  AND EXISTS (SELECT 1 FROM tool_tier_facts x WHERE x.tool_id = tools.id AND x.tier IS 'business_team'
  AND x.trains_by_default IS 'yes'
  AND x.opt_out_available IS 'unclear'
  AND x.zero_data_retention IS 'unclear'
  AND x.dpa_available IS 'yes'
  AND x.eu_data_residency IS 'enterprise_only'
  AND x.opt_out_method IS NULL
  AND x.opt_out_url IS NULL
  AND x.retention_days IS NULL
  AND x.retention_note IS NULL
  AND x.dpa_url IS NULL
  AND x.source_url IS 'https://www.postman.com/legal/postman-ai-terms/'
  AND x.last_verified_at IS '2026-12-30'
  AND x.evidence IS '{"trains_by_default":{"quote":"All non-Enterprise Plan customers hereby grant Postman a worldwide, limited, irrevocable, non-exclusive right and license to use and reproduce Customer''s Inputs and Outputs in a deidentified manner for the purposes of training Postman''s artificial intelligence models.","url":["https://www.postman.com/legal/postman-ai-terms/"],"checked":"2026-12-30","origin":"live-page-2026-12-30"},"dpa_available":{"quote":"the Data Privacy Agreement or Data Processing Addendum (\"DPA\") applies and shall govern","url":["https://www.postman.com/legal/terms/"],"checked":"2026-12-30","origin":"live-page-2026-12-30"},"eu_data_residency":{"quote":"is an option for some Customers who have purchased an Enterprise Plan","url":["https://www.postman.com/legal/postman-product-terms/"],"checked":"2026-12-30","origin":"live-page-2026-12-30"}}')
  AND (SELECT COUNT(*) FROM tool_tier_facts x WHERE x.tool_id = tools.id) = 2
) THEN 'ok' ELSE 'FAIL' END AS result;
SELECT 'readme.com' AS check_name, CASE WHEN EXISTS (SELECT 1 FROM tools WHERE tools.name IS 'ReadMe'
  AND tools.domain IS 'readme.com'
  AND tools.compliance_status IS 'compliant'
  AND tools.summary IS 'ReadMe''s AI page says: "Your data generates answers. It never trains a model." Its docs add: "No AI provider uses your data for model training." Its service agreement (13 August 2023) doesn''t mention AI training.'
  AND tools.data_retention IS NULL
  AND tools.trains_on_user_data IS 0
  AND tools.gdpr_mentioned IS 1
  AND tools.opt_out_available IS 0
  AND tools.source_urls IS '["https://readme.com/ai","https://docs.readme.com/main/docs/ai-overview","https://readme.com/privacy"]'
  AND tools.verified IS 1
  AND tools.auto_published IS 0
  AND tools.shared_domain IS 0
  AND tools.sourced_from_archive IS 0
  AND tools.manual_override IS 1
  AND tools.last_checked_at IS '2026-12-30T20:25:00.000Z'
  AND EXISTS (SELECT 1 FROM tool_policy_facts f WHERE f.tool_id = tools.id AND f.trains_by_default IS 'no'
  AND f.opt_out_method IS 'Not applicable (does not train by default)'
  AND f.opt_out_url IS NULL
  AND f.opt_out_available_on IS 'not_applicable'
  AND f.retention_period IS NULL
  AND f.retention_days IS NULL
  AND f.zero_data_retention_offered IS 'unclear'
  AND f.business_plan_differs IS 'unclear'
  AND f.business_plan_note IS NULL
  AND f.source_url IS 'https://readme.com/ai'
  AND f.last_verified_at IS '2026-12-30'
  AND f.evidence IS '{"trains_by_default":{"quote":"Your data generates answers. It never trains a model. […] No AI provider uses your data for model training.","url":["https://readme.com/ai","https://docs.readme.com/main/docs/ai-overview"],"checked":"2026-12-30","origin":"live-page-2026-12-30"}}')
  AND EXISTS (SELECT 1 FROM tool_tier_facts x WHERE x.tool_id = tools.id AND x.tier IS 'business_team'
  AND x.trains_by_default IS 'no'
  AND x.opt_out_available IS 'not_applicable'
  AND x.zero_data_retention IS 'unclear'
  AND x.dpa_available IS 'yes'
  AND x.eu_data_residency IS 'unclear'
  AND x.opt_out_method IS NULL
  AND x.opt_out_url IS NULL
  AND x.retention_days IS NULL
  AND x.retention_note IS 'Personal data is kept while the account is open and for 12 months after'
  AND x.dpa_url IS NULL
  AND x.source_url IS 'https://readme.com/ai'
  AND x.last_verified_at IS '2026-12-30'
  AND x.evidence IS '{"trains_by_default":{"quote":"Your data generates answers. It never trains a model. […] No AI provider uses your data for model training.","url":["https://readme.com/ai","https://docs.readme.com/main/docs/ai-overview"],"checked":"2026-12-30","origin":"live-page-2026-12-30"},"opt_out_available":{"quote":"Your data generates answers. It never trains a model. […] No AI provider uses your data for model training.","url":["https://readme.com/ai","https://docs.readme.com/main/docs/ai-overview"],"checked":"2026-12-30","origin":"live-page-2026-12-30"},"dpa_available":{"quote":"SOC 2 Type II, DPA, and security questionnaire support.","url":["https://readme.com/ai"],"checked":"2026-12-30","origin":"live-page-2026-12-30"},"retention_note":{"quote":"We retain Personal Data about you for as long as you have an open account with us and for 12 months after you close your account.","url":["https://readme.com/privacy"],"checked":"2026-12-30","origin":"live-page-2026-12-30"}}')
  AND (SELECT COUNT(*) FROM tool_tier_facts x WHERE x.tool_id = tools.id) = 1
) THEN 'ok' ELSE 'FAIL' END AS result;
SELECT 'algolia.com' AS check_name, CASE WHEN EXISTS (SELECT 1 FROM tools WHERE tools.name IS 'Algolia'
  AND tools.domain IS 'algolia.com'
  AND tools.compliance_status IS 'compliant_with_caveats'
  AND tools.summary IS 'If your plan includes NeuralSearch, Algolia''s terms (15 July 2026) let it train its search models on your data, but not on personal data. This is on by default, and you can turn it off in the dashboard. Its blog says only the Elevate plan is included for now, and that customers with their own written agreement are left out unless they opt in.'
  AND tools.data_retention IS NULL
  AND tools.trains_on_user_data IS 1
  AND tools.gdpr_mentioned IS 1
  AND tools.opt_out_available IS 1
  AND tools.source_urls IS '["https://www.algolia.com/policies/product-specific-terms","https://www.algolia.com/doc/guides/ai-relevance/neuralsearch/model-training","https://www.algolia.com/blog/ai/language-model-training","https://www.algolia.com/policies/terms","https://www.algolia.com/policies/data-processing-addendum"]'
  AND tools.verified IS 1
  AND tools.auto_published IS 0
  AND tools.shared_domain IS 0
  AND tools.sourced_from_archive IS 0
  AND tools.manual_override IS 1
  AND tools.last_checked_at IS '2026-12-30T20:25:00.000Z'
  AND EXISTS (SELECT 1 FROM tool_policy_facts f WHERE f.tool_id = tools.id AND f.trains_by_default IS 'yes'
  AND f.opt_out_method IS 'Application owner turns it off in the dashboard: General section, Model Training'
  AND f.opt_out_url IS 'https://www.algolia.com/doc/guides/ai-relevance/neuralsearch/model-training'
  AND f.opt_out_available_on IS 'paid'
  AND f.retention_period IS NULL
  AND f.retention_days IS NULL
  AND f.zero_data_retention_offered IS 'unclear'
  AND f.business_plan_differs IS 'yes'
  AND f.business_plan_note IS 'Customers with a separate written agreement are left out unless they opt in'
  AND f.source_url IS 'https://www.algolia.com/policies/product-specific-terms'
  AND f.last_verified_at IS '2026-12-30'
  AND f.evidence IS '{"trains_by_default":{"quote":"if Subscriber is on a plan that includes access to NeuralSearch, Subscriber hereby grants Algolia and its Affiliates a worldwide, nonexclusive, revocable, transferable, sublicensable, royalty-free and limited license to use, store, copy, modify, transmit, display, reproduce, and create derivative works of Subscriber Data to train Algolia’s NeuralSearch models. […] By default, all applications in your organization are automatically included in model training.","url":["https://www.algolia.com/policies/product-specific-terms","https://www.algolia.com/doc/guides/ai-relevance/neuralsearch/model-training"],"checked":"2026-12-30","origin":"live-page-2026-12-30"},"opt_out_method":{"quote":"Subscriber can opt-out of training Algolia’s NeuralSearch models at any time via the Algolia user interface dashboard. […] In the General section, click Model Training.","url":["https://www.algolia.com/policies/product-specific-terms","https://www.algolia.com/doc/guides/ai-relevance/neuralsearch/model-training"],"checked":"2026-12-30","origin":"live-page-2026-12-30"},"opt_out_url":{"quote":"In the General section, click Model Training.","url":["https://www.algolia.com/doc/guides/ai-relevance/neuralsearch/model-training"],"checked":"2026-12-30","origin":"live-page-2026-12-30"},"opt_out_available_on":{"quote":"Subscriber can opt-out of training Algolia’s NeuralSearch models at any time via the Algolia user interface dashboard. […] At this stage, model training includes anonymized data from customers on the Elevate pricing plan.","url":["https://www.algolia.com/policies/product-specific-terms","https://www.algolia.com/blog/ai/language-model-training"],"checked":"2026-12-30","origin":"live-page-2026-12-30"},"business_plan_differs":{"quote":"Customers operating under separate written agreements are automatically excluded from model training by default but can choose to opt in.","url":["https://www.algolia.com/blog/ai/language-model-training"],"checked":"2026-12-30","origin":"live-page-2026-12-30"},"business_plan_note":{"quote":"Customers operating under separate written agreements are automatically excluded from model training by default but can choose to opt in.","url":["https://www.algolia.com/blog/ai/language-model-training"],"checked":"2026-12-30","origin":"live-page-2026-12-30"}}')
  AND EXISTS (SELECT 1 FROM tool_tier_facts x WHERE x.tool_id = tools.id AND x.tier IS 'business_team'
  AND x.trains_by_default IS 'yes'
  AND x.opt_out_available IS 'yes'
  AND x.zero_data_retention IS 'unclear'
  AND x.dpa_available IS 'yes'
  AND x.eu_data_residency IS 'unclear'
  AND x.opt_out_method IS 'Application owner turns it off in the dashboard: General section, Model Training'
  AND x.opt_out_url IS 'https://www.algolia.com/doc/guides/ai-relevance/neuralsearch/model-training'
  AND x.retention_days IS NULL
  AND x.retention_note IS 'Data used for model training is kept for 90 days'
  AND x.dpa_url IS 'https://www.algolia.com/policies/data-processing-addendum'
  AND x.source_url IS 'https://www.algolia.com/policies/product-specific-terms'
  AND x.last_verified_at IS '2026-12-30'
  AND x.evidence IS '{"trains_by_default":{"quote":"if Subscriber is on a plan that includes access to NeuralSearch, Subscriber hereby grants Algolia and its Affiliates a worldwide, nonexclusive, revocable, transferable, sublicensable, royalty-free and limited license to use, store, copy, modify, transmit, display, reproduce, and create derivative works of Subscriber Data to train Algolia’s NeuralSearch models. […] By default, all applications in your organization are automatically included in model training.","url":["https://www.algolia.com/policies/product-specific-terms","https://www.algolia.com/doc/guides/ai-relevance/neuralsearch/model-training"],"checked":"2026-12-30","origin":"live-page-2026-12-30"},"opt_out_available":{"quote":"Subscriber can opt-out of training Algolia’s NeuralSearch models at any time via the Algolia user interface dashboard.","url":["https://www.algolia.com/policies/product-specific-terms"],"checked":"2026-12-30","origin":"live-page-2026-12-30"},"opt_out_method":{"quote":"Subscriber can opt-out of training Algolia’s NeuralSearch models at any time via the Algolia user interface dashboard. […] In the General section, click Model Training.","url":["https://www.algolia.com/policies/product-specific-terms","https://www.algolia.com/doc/guides/ai-relevance/neuralsearch/model-training"],"checked":"2026-12-30","origin":"live-page-2026-12-30"},"opt_out_url":{"quote":"In the General section, click Model Training.","url":["https://www.algolia.com/doc/guides/ai-relevance/neuralsearch/model-training"],"checked":"2026-12-30","origin":"live-page-2026-12-30"},"dpa_available":{"quote":"(the \"DPA\"), which are incorporated herein by reference, will apply","url":["https://www.algolia.com/policies/terms"],"checked":"2026-12-30","origin":"live-page-2026-12-30"},"dpa_url":{"quote":"(the \"DPA\"), which are incorporated herein by reference, will apply","url":["https://www.algolia.com/policies/terms"],"checked":"2026-12-30","origin":"live-page-2026-12-30"},"retention_note":{"quote":"The data aggregation process in the model training pipeline uses a 90-day data retention period.","url":["https://www.algolia.com/blog/ai/language-model-training"],"checked":"2026-12-30","origin":"live-page-2026-12-30"}}')
  AND (SELECT COUNT(*) FROM tool_tier_facts x WHERE x.tool_id = tools.id) = 1
) THEN 'ok' ELSE 'FAIL' END AS result;
SELECT 'sanity.io' AS check_name, CASE WHEN EXISTS (SELECT 1 FROM tools WHERE tools.name IS 'Sanity'
  AND tools.domain IS 'sanity.io'
  AND tools.compliance_status IS 'unrated'
  AND tools.summary IS 'Policy unclear: Sanity''s AI terms (6 February 2025) say its AI providers are set up not to train on your data. They don''t say whether Sanity trains its own models. They let it use usage data from AI features "to help develop new technologies for Sanity". Its docs say of its AI agent: "Conversations may be stored for up to 30 days to improve the system."'
  AND tools.data_retention IS NULL
  AND tools.trains_on_user_data IS NULL
  AND tools.gdpr_mentioned IS 1
  AND tools.opt_out_available IS NULL
  AND tools.source_urls IS '["https://www.sanity.io/legal/tos-ai","https://www.sanity.io/docs/content-agent/introduction","https://www.sanity.io/legal/tos","https://www.sanity.io/legal/dpa"]'
  AND tools.verified IS 1
  AND tools.auto_published IS 0
  AND tools.shared_domain IS 0
  AND tools.sourced_from_archive IS 0
  AND tools.manual_override IS 1
  AND tools.last_checked_at IS '2026-12-30T20:25:00.000Z'
  AND EXISTS (SELECT 1 FROM tool_policy_facts f WHERE f.tool_id = tools.id AND f.trains_by_default IS 'unclear'
  AND f.opt_out_method IS NULL
  AND f.opt_out_url IS NULL
  AND f.opt_out_available_on IS 'unclear'
  AND f.retention_period IS NULL
  AND f.retention_days IS NULL
  AND f.zero_data_retention_offered IS 'unclear'
  AND f.business_plan_differs IS 'unclear'
  AND f.business_plan_note IS NULL
  AND f.source_url IS 'https://www.sanity.io/legal/tos-ai'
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
  AND x.retention_note IS 'Content Agent conversations may be kept for up to 30 days'
  AND x.dpa_url IS 'https://www.sanity.io/legal/dpa'
  AND x.source_url IS 'https://www.sanity.io/legal/tos'
  AND x.last_verified_at IS '2026-12-30'
  AND x.evidence IS '{"dpa_available":{"quote":"is incorporated by reference into and forms part of the Agreement","url":["https://www.sanity.io/legal/tos"],"checked":"2026-12-30","origin":"live-page-2026-12-30"},"dpa_url":{"quote":"is incorporated by reference into and forms part of the Agreement","url":["https://www.sanity.io/legal/tos"],"checked":"2026-12-30","origin":"live-page-2026-12-30"},"retention_note":{"quote":"Conversations may be stored for up to 30 days to improve the system.","url":["https://www.sanity.io/docs/content-agent/introduction"],"checked":"2026-12-30","origin":"live-page-2026-12-30"}}')
  AND (SELECT COUNT(*) FROM tool_tier_facts x WHERE x.tool_id = tools.id) = 1
) THEN 'ok' ELSE 'FAIL' END AS result;
SELECT 'twilio.com' AS check_name, CASE WHEN EXISTS (SELECT 1 FROM tools WHERE tools.name IS 'Twilio'
  AND tools.domain IS 'twilio.com'
  AND tools.compliance_status IS 'unrated'
  AND tools.summary IS 'Policy unclear: Twilio''s AI terms (18 December 2026) say your AI content won''t train AI features you don''t use unless you agree. But they allow "model training to detect, investigate, and prevent" security incidents, abuse and spam, with no opt-out described. Its SMS fraud tool also trains on message metadata.'
  AND tools.data_retention IS NULL
  AND tools.trains_on_user_data IS NULL
  AND tools.gdpr_mentioned IS 1
  AND tools.opt_out_available IS NULL
  AND tools.source_urls IS '["https://www.twilio.com/en-us/legal/ai-terms/predictive-generative-ai-features","https://www.twilio.com/docs/messaging/features/sms-pumping-protection-programmable-messaging","https://www.twilio.com/en-us/legal/tos","https://www.twilio.com/en-us/legal/data-protection-addendum"]'
  AND tools.verified IS 1
  AND tools.auto_published IS 0
  AND tools.shared_domain IS 0
  AND tools.sourced_from_archive IS 0
  AND tools.manual_override IS 1
  AND tools.last_checked_at IS '2026-12-30T20:25:00.000Z'
  AND EXISTS (SELECT 1 FROM tool_policy_facts f WHERE f.tool_id = tools.id AND f.trains_by_default IS 'unclear'
  AND f.opt_out_method IS NULL
  AND f.opt_out_url IS NULL
  AND f.opt_out_available_on IS 'unclear'
  AND f.retention_period IS NULL
  AND f.retention_days IS NULL
  AND f.zero_data_retention_offered IS 'unclear'
  AND f.business_plan_differs IS 'unclear'
  AND f.business_plan_note IS NULL
  AND f.source_url IS 'https://www.twilio.com/en-us/legal/ai-terms/predictive-generative-ai-features'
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
  AND x.retention_note IS NULL
  AND x.dpa_url IS 'https://www.twilio.com/en-us/legal/data-protection-addendum'
  AND x.source_url IS 'https://www.twilio.com/en-us/legal/tos'
  AND x.last_verified_at IS '2026-12-30'
  AND x.evidence IS '{"dpa_available":{"quote":"“Twilio Data Protection Addendum” means the personal data processing-related terms for the Services","url":["https://www.twilio.com/en-us/legal/tos"],"checked":"2026-12-30","origin":"live-page-2026-12-30"},"dpa_url":{"quote":"“Twilio Data Protection Addendum” means the personal data processing-related terms for the Services","url":["https://www.twilio.com/en-us/legal/tos"],"checked":"2026-12-30","origin":"live-page-2026-12-30"}}')
  AND (SELECT COUNT(*) FROM tool_tier_facts x WHERE x.tool_id = tools.id) = 1
) THEN 'ok' ELSE 'FAIL' END AS result;
SELECT 'sendgrid.com' AS check_name, CASE WHEN EXISTS (SELECT 1 FROM tools WHERE tools.name IS 'Twilio SendGrid'
  AND tools.domain IS 'sendgrid.com'
  AND tools.compliance_status IS 'shared_domain_unverified'
  AND tools.summary IS 'Policy text is shared across multiple company products — not verified as specific to this tool.'
  AND tools.data_retention IS NULL
  AND tools.trains_on_user_data IS NULL
  AND tools.gdpr_mentioned IS NULL
  AND tools.opt_out_available IS NULL
  AND tools.source_urls IS '["https://www.twilio.com/en-us/legal/privacy","https://www.twilio.com/en-us/legal/data-protection-addendum"]'
  AND tools.verified IS 1
  AND tools.auto_published IS 0
  AND tools.shared_domain IS 1
  AND tools.sourced_from_archive IS 0
  AND tools.manual_override IS 1
  AND tools.last_checked_at IS '2026-12-30T20:25:00.000Z'
  AND EXISTS (SELECT 1 FROM tool_policy_facts f WHERE f.tool_id = tools.id AND f.trains_by_default IS 'unclear'
  AND f.opt_out_method IS NULL
  AND f.opt_out_url IS NULL
  AND f.opt_out_available_on IS 'unclear'
  AND f.retention_period IS NULL
  AND f.retention_days IS NULL
  AND f.zero_data_retention_offered IS 'unclear'
  AND f.business_plan_differs IS 'unclear'
  AND f.business_plan_note IS NULL
  AND f.source_url IS 'https://www.twilio.com/en-us/legal/privacy'
  AND f.last_verified_at IS '2026-12-30'
  AND f.evidence IS '{}')
  AND (SELECT COUNT(*) FROM tool_tier_facts x WHERE x.tool_id = tools.id) = 0
) THEN 'ok' ELSE 'FAIL' END AS result;
SELECT 'one card per domain' AS check_name, CASE WHEN (
  SELECT COUNT(*) FROM tools WHERE lower(domain) IN ('dovetail.com', 'www.dovetail.com', 'productboard.com', 'www.productboard.com', 'fullstory.com', 'www.fullstory.com', 'contentsquare.com', 'www.contentsquare.com', 'hotjar.com', 'www.hotjar.com', 'optimizely.com', 'www.optimizely.com', 'statsig.com', 'www.statsig.com', 'sonarsource.com', 'www.sonarsource.com', 'veracode.com', 'www.veracode.com', '1password.com', 'www.1password.com', 'tailscale.com', 'www.tailscale.com', 'postman.com', 'www.postman.com', 'readme.com', 'www.readme.com', 'algolia.com', 'www.algolia.com', 'sanity.io', 'www.sanity.io', 'twilio.com', 'www.twilio.com', 'sendgrid.com', 'www.sendgrid.com')
) = 16 THEN 'ok' ELSE 'FAIL' END AS result;
SELECT 'changelog' AS check_name, CASE WHEN (
  SELECT COUNT(DISTINCT t.id) FROM compliance_changelog c JOIN tools t ON t.id = c.tool_id
  WHERE t.domain IN ('dovetail.com', 'productboard.com', 'fullstory.com', 'contentsquare.com', 'optimizely.com', 'statsig.com', 'sonarsource.com', 'veracode.com', '1password.com', 'tailscale.com', 'postman.com', 'readme.com', 'algolia.com', 'sanity.io', 'twilio.com', 'sendgrid.com') AND c.old_status IS NULL AND c.new_status = t.compliance_status
) = 16 THEN 'ok' ELSE 'FAIL' END AS result;

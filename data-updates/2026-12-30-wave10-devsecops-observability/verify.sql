-- Read-only. Run after apply.sql. Every result must be 'ok'.
SELECT 'snyk.io' AS check_name, CASE WHEN EXISTS (SELECT 1 FROM tools WHERE tools.name IS 'Snyk'
  AND tools.domain IS 'snyk.io'
  AND tools.compliance_status IS 'compliant'
  AND tools.summary IS 'Snyk''s terms rule out using what you put in to train its AI models. The one exception is training done for you alone and not shared with others. Its docs add: "Snyk does not use customer proprietary software code to train, optimize, fine-tune, or improve any AI models". Scanned source code is cached for about 24 to 48 hours, depending on region.'
  AND tools.data_retention IS NULL
  AND tools.trains_on_user_data IS 0
  AND tools.gdpr_mentioned IS 1
  AND tools.opt_out_available IS 0
  AND tools.source_urls IS '["https://snyk.io/policies/terms-of-service/","https://docs.snyk.io/snyk-data-and-governance/how-snyk-incorporates-generative-ai-into-the-platform","https://snyk.io/policies/dpa/","https://docs.snyk.io/snyk-data-and-governance/how-snyk-handles-your-data","https://snyk.io/policies/privacy/"]'
  AND tools.verified IS 1
  AND tools.auto_published IS 0
  AND tools.shared_domain IS 0
  AND tools.sourced_from_archive IS 0
  AND tools.manual_override IS 1
  AND tools.last_checked_at IS '2026-12-30T15:03:00.000Z'
  AND EXISTS (SELECT 1 FROM tool_policy_facts f WHERE f.tool_id = tools.id AND f.trains_by_default IS 'no'
  AND f.opt_out_method IS 'Not applicable (does not train by default)'
  AND f.opt_out_url IS NULL
  AND f.opt_out_available_on IS 'not_applicable'
  AND f.retention_period IS NULL
  AND f.retention_days IS NULL
  AND f.zero_data_retention_offered IS 'unclear'
  AND f.business_plan_differs IS 'unclear'
  AND f.business_plan_note IS NULL
  AND f.source_url IS 'https://snyk.io/policies/terms-of-service/'
  AND f.last_verified_at IS '2026-12-30'
  AND f.evidence IS '{"trains_by_default":{"quote":"Snyk will not use (or permit any of its Affiliates, sub-processors, or other third parties to use) any Inputs to train, enhance or improve any AI Models incorporated within the Services […] Snyk does not use customer proprietary software code to train, optimize, fine-tune, or improve any AI models","url":["https://snyk.io/policies/terms-of-service/","https://docs.snyk.io/snyk-data-and-governance/how-snyk-incorporates-generative-ai-into-the-platform"],"checked":"2026-12-30","origin":"live-page-2026-12-30"}}')
  AND EXISTS (SELECT 1 FROM tool_tier_facts x WHERE x.tool_id = tools.id AND x.tier IS 'business_team'
  AND x.trains_by_default IS 'no'
  AND x.opt_out_available IS 'not_applicable'
  AND x.zero_data_retention IS 'unclear'
  AND x.dpa_available IS 'yes'
  AND x.eu_data_residency IS 'yes'
  AND x.opt_out_method IS NULL
  AND x.opt_out_url IS NULL
  AND x.retention_days IS NULL
  AND x.retention_note IS 'Vulnerability source data is cached for about 24 hours (US) or 24 to 48 hours (EU, AU and private tenants)'
  AND x.dpa_url IS 'https://snyk.io/policies/dpa/'
  AND x.source_url IS 'https://snyk.io/policies/terms-of-service/'
  AND x.last_verified_at IS '2026-12-30'
  AND x.evidence IS '{"trains_by_default":{"quote":"Snyk will not use (or permit any of its Affiliates, sub-processors, or other third parties to use) any Inputs to train, enhance or improve any AI Models incorporated within the Services […] Snyk does not use customer proprietary software code to train, optimize, fine-tune, or improve any AI models","url":["https://snyk.io/policies/terms-of-service/","https://docs.snyk.io/snyk-data-and-governance/how-snyk-incorporates-generative-ai-into-the-platform"],"checked":"2026-12-30","origin":"live-page-2026-12-30"},"opt_out_available":{"quote":"Snyk will not use (or permit any of its Affiliates, sub-processors, or other third parties to use) any Inputs to train, enhance or improve any AI Models incorporated within the Services […] Snyk does not use customer proprietary software code to train, optimize, fine-tune, or improve any AI models","url":["https://snyk.io/policies/terms-of-service/","https://docs.snyk.io/snyk-data-and-governance/how-snyk-incorporates-generative-ai-into-the-platform"],"checked":"2026-12-30","origin":"live-page-2026-12-30"},"dpa_available":{"quote":"is incorporated into and subject to the Terms of Service or the Snyk Master Service Agreement, as applicable","url":["https://snyk.io/policies/dpa/"],"checked":"2026-12-30","origin":"live-page-2026-12-30"},"dpa_url":{"quote":"is incorporated into and subject to the Terms of Service or the Snyk Master Service Agreement, as applicable","url":["https://snyk.io/policies/dpa/"],"checked":"2026-12-30","origin":"live-page-2026-12-30"},"eu_data_residency":{"quote":"Snyk supports multi- and single-tenant options in the US, EU, and AU regions.","url":["https://docs.snyk.io/snyk-data-and-governance/how-snyk-handles-your-data"],"checked":"2026-12-30","origin":"live-page-2026-12-30"},"retention_note":{"quote":"For GCP tenants - US (Default): 24 hours under the Google Cloud Storage Policy […] For AWS tenants - EU/AU/Private Tenant: 24 to 48 hours under the S3 policy","url":["https://docs.snyk.io/snyk-data-and-governance/how-snyk-handles-your-data"],"checked":"2026-12-30","origin":"live-page-2026-12-30"}}')
  AND (SELECT COUNT(*) FROM tool_tier_facts x WHERE x.tool_id = tools.id) = 1
) THEN 'ok' ELSE 'FAIL' END AS result;
SELECT 'wiz.io' AS check_name, CASE WHEN EXISTS (SELECT 1 FROM tools WHERE tools.name IS 'Wiz'
  AND tools.domain IS 'wiz.io'
  AND tools.compliance_status IS 'shared_domain_unverified'
  AND tools.summary IS 'Policy text is shared across multiple company products — not verified as specific to this tool.'
  AND tools.data_retention IS NULL
  AND tools.trains_on_user_data IS NULL
  AND tools.gdpr_mentioned IS NULL
  AND tools.opt_out_available IS NULL
  AND tools.source_urls IS '["https://cloud.google.com/terms/cloud-acquisitions-privacy-notice"]'
  AND tools.verified IS 1
  AND tools.auto_published IS 0
  AND tools.shared_domain IS 1
  AND tools.sourced_from_archive IS 0
  AND tools.manual_override IS 1
  AND tools.last_checked_at IS '2026-12-30T15:03:00.000Z'
  AND EXISTS (SELECT 1 FROM tool_policy_facts f WHERE f.tool_id = tools.id AND f.trains_by_default IS 'unclear'
  AND f.opt_out_method IS NULL
  AND f.opt_out_url IS NULL
  AND f.opt_out_available_on IS 'unclear'
  AND f.retention_period IS NULL
  AND f.retention_days IS NULL
  AND f.zero_data_retention_offered IS 'unclear'
  AND f.business_plan_differs IS 'unclear'
  AND f.business_plan_note IS NULL
  AND f.source_url IS 'https://cloud.google.com/terms/cloud-acquisitions-privacy-notice'
  AND f.last_verified_at IS '2026-12-30'
  AND f.evidence IS '{}')
  AND (SELECT COUNT(*) FROM tool_tier_facts x WHERE x.tool_id = tools.id) = 0
) THEN 'ok' ELSE 'FAIL' END AS result;
SELECT 'vanta.com' AS check_name, CASE WHEN EXISTS (SELECT 1 FROM tools WHERE tools.name IS 'Vanta'
  AND tools.domain IS 'vanta.com'
  AND tools.compliance_status IS 'compliant'
  AND tools.summary IS 'Vanta''s terms say: "Vanta will not, and will not permit any third party to, use any Customer Information to train any artificial intelligence or machine learning models." Its AI features are on by default, and an administrator can turn them off. Vanta says it would give customers notice before changing this.'
  AND tools.data_retention IS NULL
  AND tools.trains_on_user_data IS 0
  AND tools.gdpr_mentioned IS 1
  AND tools.opt_out_available IS 0
  AND tools.source_urls IS '["https://www.vanta.com/legal/terms","https://www.vanta.com/resources/ai-commitments-to-customers","https://www.vanta.com/legal/terms-faq","https://www.vanta.com/legal/dpa"]'
  AND tools.verified IS 1
  AND tools.auto_published IS 0
  AND tools.shared_domain IS 0
  AND tools.sourced_from_archive IS 0
  AND tools.manual_override IS 1
  AND tools.last_checked_at IS '2026-12-30T15:03:00.000Z'
  AND EXISTS (SELECT 1 FROM tool_policy_facts f WHERE f.tool_id = tools.id AND f.trains_by_default IS 'no'
  AND f.opt_out_method IS 'Not applicable (does not train by default)'
  AND f.opt_out_url IS NULL
  AND f.opt_out_available_on IS 'not_applicable'
  AND f.retention_period IS NULL
  AND f.retention_days IS NULL
  AND f.zero_data_retention_offered IS 'unclear'
  AND f.business_plan_differs IS 'unclear'
  AND f.business_plan_note IS NULL
  AND f.source_url IS 'https://www.vanta.com/legal/terms'
  AND f.last_verified_at IS '2026-12-30'
  AND f.evidence IS '{"trains_by_default":{"quote":"Vanta will not, and will not permit any third party to, use any Customer Information to train any artificial intelligence or machine learning models. […] Vanta does not train models on customer data today. Should this change, we will provide our customers with advanced notice","url":["https://www.vanta.com/legal/terms","https://www.vanta.com/resources/ai-commitments-to-customers"],"checked":"2026-12-30","origin":"live-page-2026-12-30"}}')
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
  AND x.dpa_url IS 'https://www.vanta.com/legal/dpa'
  AND x.source_url IS 'https://www.vanta.com/legal/terms'
  AND x.last_verified_at IS '2026-12-30'
  AND x.evidence IS '{"trains_by_default":{"quote":"Vanta will not, and will not permit any third party to, use any Customer Information to train any artificial intelligence or machine learning models. […] Vanta does not train models on customer data today. Should this change, we will provide our customers with advanced notice","url":["https://www.vanta.com/legal/terms","https://www.vanta.com/resources/ai-commitments-to-customers"],"checked":"2026-12-30","origin":"live-page-2026-12-30"},"opt_out_available":{"quote":"Vanta will not, and will not permit any third party to, use any Customer Information to train any artificial intelligence or machine learning models. […] Vanta does not train models on customer data today. Should this change, we will provide our customers with advanced notice","url":["https://www.vanta.com/legal/terms","https://www.vanta.com/resources/ai-commitments-to-customers"],"checked":"2026-12-30","origin":"live-page-2026-12-30"},"dpa_available":{"quote":"This Data Processing Addendum (“DPA”) supplements the Vanta Master Subscription Agreement or other agreement for access to and use of the Services","url":["https://www.vanta.com/legal/dpa"],"checked":"2026-12-30","origin":"live-page-2026-12-30"},"dpa_url":{"quote":"This Data Processing Addendum (“DPA”) supplements the Vanta Master Subscription Agreement or other agreement for access to and use of the Services","url":["https://www.vanta.com/legal/dpa"],"checked":"2026-12-30","origin":"live-page-2026-12-30"}}')
  AND (SELECT COUNT(*) FROM tool_tier_facts x WHERE x.tool_id = tools.id) = 1
) THEN 'ok' ELSE 'FAIL' END AS result;
SELECT 'secureframe.com' AS check_name, CASE WHEN EXISTS (SELECT 1 FROM tools WHERE tools.name IS 'Secureframe'
  AND tools.domain IS 'secureframe.com'
  AND tools.compliance_status IS 'compliant'
  AND tools.summary IS 'Secureframe''s help center says: "Secureframe does not use any customer data to train AI or machine learning models." Its AI provider, OpenAI, may not train on it either. Its terms (4 April 2025) do let it use "information related to Customer’s use of the Services to train its algorithms through machine learning techniques". That is worded as information about your use, not the data you upload.'
  AND tools.data_retention IS NULL
  AND tools.trains_on_user_data IS 0
  AND tools.gdpr_mentioned IS 1
  AND tools.opt_out_available IS 0
  AND tools.source_urls IS '["https://support.secureframe.com/en/articles/15111057-artificial-intelligence-ai-and-machine-learning-ml","https://secureframe.com/terms","https://secureframe.com/dpa"]'
  AND tools.verified IS 1
  AND tools.auto_published IS 0
  AND tools.shared_domain IS 0
  AND tools.sourced_from_archive IS 0
  AND tools.manual_override IS 1
  AND tools.last_checked_at IS '2026-12-30T15:03:00.000Z'
  AND EXISTS (SELECT 1 FROM tool_policy_facts f WHERE f.tool_id = tools.id AND f.trains_by_default IS 'no'
  AND f.opt_out_method IS 'Not applicable (does not train by default)'
  AND f.opt_out_url IS NULL
  AND f.opt_out_available_on IS 'not_applicable'
  AND f.retention_period IS NULL
  AND f.retention_days IS NULL
  AND f.zero_data_retention_offered IS 'unclear'
  AND f.business_plan_differs IS 'unclear'
  AND f.business_plan_note IS NULL
  AND f.source_url IS 'https://support.secureframe.com/en/articles/15111057-artificial-intelligence-ai-and-machine-learning-ml'
  AND f.last_verified_at IS '2026-12-30'
  AND f.evidence IS '{"trains_by_default":{"quote":"Secureframe does not use any customer data to train AI or machine learning models. […] OpenAI is not permitted to use any Secureframe or Secureframe customer data for machine learning or to train its algorithms.","url":["https://support.secureframe.com/en/articles/15111057-artificial-intelligence-ai-and-machine-learning-ml"],"checked":"2026-12-30","origin":"live-page-2026-12-30"}}')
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
  AND x.dpa_url IS 'https://secureframe.com/dpa'
  AND x.source_url IS 'https://support.secureframe.com/en/articles/15111057-artificial-intelligence-ai-and-machine-learning-ml'
  AND x.last_verified_at IS '2026-12-30'
  AND x.evidence IS '{"trains_by_default":{"quote":"Secureframe does not use any customer data to train AI or machine learning models. […] OpenAI is not permitted to use any Secureframe or Secureframe customer data for machine learning or to train its algorithms.","url":["https://support.secureframe.com/en/articles/15111057-artificial-intelligence-ai-and-machine-learning-ml"],"checked":"2026-12-30","origin":"live-page-2026-12-30"},"opt_out_available":{"quote":"Secureframe does not use any customer data to train AI or machine learning models. […] OpenAI is not permitted to use any Secureframe or Secureframe customer data for machine learning or to train its algorithms.","url":["https://support.secureframe.com/en/articles/15111057-artificial-intelligence-ai-and-machine-learning-ml"],"checked":"2026-12-30","origin":"live-page-2026-12-30"},"dpa_available":{"quote":"the Data Processing Addendum provided at https://secureframe.com/dpa (“DPA”) is hereby incorporated into, and shall be fully governed by, this Agreement.","url":["https://secureframe.com/terms"],"checked":"2026-12-30","origin":"live-page-2026-12-30"},"dpa_url":{"quote":"the Data Processing Addendum provided at https://secureframe.com/dpa (“DPA”) is hereby incorporated into, and shall be fully governed by, this Agreement.","url":["https://secureframe.com/terms"],"checked":"2026-12-30","origin":"live-page-2026-12-30"}}')
  AND (SELECT COUNT(*) FROM tool_tier_facts x WHERE x.tool_id = tools.id) = 1
) THEN 'ok' ELSE 'FAIL' END AS result;
SELECT 'patronus.ai' AS check_name, CASE WHEN EXISTS (SELECT 1 FROM tools WHERE tools.name IS 'Patronus AI'
  AND tools.domain IS 'patronus.ai'
  AND tools.compliance_status IS 'compliant'
  AND tools.summary IS 'Patronus AI''s privacy policy (7 August 2024) says: "We do not train models on your data." It can use data to improve its platform, but "this does not include training models on your data." If you ask for complete deletion, it says your data is deleted within 30 days.'
  AND tools.data_retention IS NULL
  AND tools.trains_on_user_data IS 0
  AND tools.gdpr_mentioned IS 1
  AND tools.opt_out_available IS 0
  AND tools.source_urls IS '["https://www.patronus.ai/privacy-policy"]'
  AND tools.verified IS 1
  AND tools.auto_published IS 0
  AND tools.shared_domain IS 0
  AND tools.sourced_from_archive IS 0
  AND tools.manual_override IS 1
  AND tools.last_checked_at IS '2026-12-30T15:03:00.000Z'
  AND EXISTS (SELECT 1 FROM tool_policy_facts f WHERE f.tool_id = tools.id AND f.trains_by_default IS 'no'
  AND f.opt_out_method IS 'Not applicable (does not train by default)'
  AND f.opt_out_url IS NULL
  AND f.opt_out_available_on IS 'not_applicable'
  AND f.retention_period IS NULL
  AND f.retention_days IS NULL
  AND f.zero_data_retention_offered IS 'unclear'
  AND f.business_plan_differs IS 'unclear'
  AND f.business_plan_note IS NULL
  AND f.source_url IS 'https://www.patronus.ai/privacy-policy'
  AND f.last_verified_at IS '2026-12-30'
  AND f.evidence IS '{"trains_by_default":{"quote":"We do not train models on your data. […] this does not include training models on your data.","url":["https://www.patronus.ai/privacy-policy"],"checked":"2026-12-30","origin":"live-page-2026-12-30"}}')
  AND EXISTS (SELECT 1 FROM tool_tier_facts x WHERE x.tool_id = tools.id AND x.tier IS 'business_team'
  AND x.trains_by_default IS 'no'
  AND x.opt_out_available IS 'not_applicable'
  AND x.zero_data_retention IS 'unclear'
  AND x.dpa_available IS 'unclear'
  AND x.eu_data_residency IS 'unclear'
  AND x.opt_out_method IS NULL
  AND x.opt_out_url IS NULL
  AND x.retention_days IS NULL
  AND x.retention_note IS 'Deleted within 30 days of a complete deletion request'
  AND x.dpa_url IS NULL
  AND x.source_url IS 'https://www.patronus.ai/privacy-policy'
  AND x.last_verified_at IS '2026-12-30'
  AND x.evidence IS '{"trains_by_default":{"quote":"We do not train models on your data. […] this does not include training models on your data.","url":["https://www.patronus.ai/privacy-policy"],"checked":"2026-12-30","origin":"live-page-2026-12-30"},"opt_out_available":{"quote":"We do not train models on your data. […] this does not include training models on your data.","url":["https://www.patronus.ai/privacy-policy"],"checked":"2026-12-30","origin":"live-page-2026-12-30"},"retention_note":{"quote":"Your data will be deleted within 30 days.","url":["https://www.patronus.ai/privacy-policy"],"checked":"2026-12-30","origin":"live-page-2026-12-30"}}')
  AND (SELECT COUNT(*) FROM tool_tier_facts x WHERE x.tool_id = tools.id) = 1
) THEN 'ok' ELSE 'FAIL' END AS result;
SELECT 'launchdarkly.com' AS check_name, CASE WHEN EXISTS (SELECT 1 FROM tools WHERE tools.name IS 'LaunchDarkly'
  AND tools.domain IS 'launchdarkly.com'
  AND tools.compliance_status IS 'compliant'
  AND tools.summary IS 'The privacy page for AgentControl, LaunchDarkly''s AI product, says: "LaunchDarkly does not use information you provide to fine-tune or train models." Its product terms add: "Our third-party providers are prohibited from using Customer Data for their own model training." Those terms also let it use information from your interactions to improve its product, without mentioning training.'
  AND tools.data_retention IS NULL
  AND tools.trains_on_user_data IS 0
  AND tools.gdpr_mentioned IS 1
  AND tools.opt_out_available IS 0
  AND tools.source_urls IS '["https://launchdarkly.com/docs/home/agentcontrol/privacy","https://launchdarkly.com/policies/product-specific-terms/","https://launchdarkly.com/policies/subscription-terms/","https://launchdarkly.com/docs/home/infrastructure/eu","https://launchdarkly.com/policies/data-processing-addendum/"]'
  AND tools.verified IS 1
  AND tools.auto_published IS 0
  AND tools.shared_domain IS 0
  AND tools.sourced_from_archive IS 0
  AND tools.manual_override IS 1
  AND tools.last_checked_at IS '2026-12-30T15:03:00.000Z'
  AND EXISTS (SELECT 1 FROM tool_policy_facts f WHERE f.tool_id = tools.id AND f.trains_by_default IS 'no'
  AND f.opt_out_method IS 'Not applicable (does not train by default)'
  AND f.opt_out_url IS NULL
  AND f.opt_out_available_on IS 'not_applicable'
  AND f.retention_period IS NULL
  AND f.retention_days IS NULL
  AND f.zero_data_retention_offered IS 'unclear'
  AND f.business_plan_differs IS 'unclear'
  AND f.business_plan_note IS NULL
  AND f.source_url IS 'https://launchdarkly.com/docs/home/agentcontrol/privacy'
  AND f.last_verified_at IS '2026-12-30'
  AND f.evidence IS '{"trains_by_default":{"quote":"LaunchDarkly does not use information you provide to fine-tune or train models. […] Our third-party providers are prohibited from using Customer Data for their own model training.","url":["https://launchdarkly.com/docs/home/agentcontrol/privacy","https://launchdarkly.com/policies/product-specific-terms/"],"checked":"2026-12-30","origin":"live-page-2026-12-30"}}')
  AND EXISTS (SELECT 1 FROM tool_tier_facts x WHERE x.tool_id = tools.id AND x.tier IS 'business_team'
  AND x.trains_by_default IS 'no'
  AND x.opt_out_available IS 'not_applicable'
  AND x.zero_data_retention IS 'unclear'
  AND x.dpa_available IS 'yes'
  AND x.eu_data_residency IS 'enterprise_only'
  AND x.opt_out_method IS NULL
  AND x.opt_out_url IS NULL
  AND x.retention_days IS NULL
  AND x.retention_note IS NULL
  AND x.dpa_url IS 'https://launchdarkly.com/policies/data-processing-addendum/'
  AND x.source_url IS 'https://launchdarkly.com/docs/home/agentcontrol/privacy'
  AND x.last_verified_at IS '2026-12-30'
  AND x.evidence IS '{"trains_by_default":{"quote":"LaunchDarkly does not use information you provide to fine-tune or train models. […] Our third-party providers are prohibited from using Customer Data for their own model training.","url":["https://launchdarkly.com/docs/home/agentcontrol/privacy","https://launchdarkly.com/policies/product-specific-terms/"],"checked":"2026-12-30","origin":"live-page-2026-12-30"},"opt_out_available":{"quote":"LaunchDarkly does not use information you provide to fine-tune or train models. […] Our third-party providers are prohibited from using Customer Data for their own model training.","url":["https://launchdarkly.com/docs/home/agentcontrol/privacy","https://launchdarkly.com/policies/product-specific-terms/"],"checked":"2026-12-30","origin":"live-page-2026-12-30"},"dpa_available":{"quote":"is also governed by the LaunchDarkly Data Processing Addendum (“DPA”)","url":["https://launchdarkly.com/policies/subscription-terms/"],"checked":"2026-12-30","origin":"live-page-2026-12-30"},"dpa_url":{"quote":"is also governed by the LaunchDarkly Data Processing Addendum (“DPA”)","url":["https://launchdarkly.com/policies/subscription-terms/"],"checked":"2026-12-30","origin":"live-page-2026-12-30"},"eu_data_residency":{"quote":"The EU instance resides in the AWS Frankfurt (eu-central-1) region […] The EU instance only supports net new Enterprise plan accounts and LaunchDarkly trials.","url":["https://launchdarkly.com/docs/home/infrastructure/eu"],"checked":"2026-12-30","origin":"live-page-2026-12-30"}}')
  AND (SELECT COUNT(*) FROM tool_tier_facts x WHERE x.tool_id = tools.id) = 1
) THEN 'ok' ELSE 'FAIL' END AS result;
SELECT 'circleci.com' AS check_name, CASE WHEN EXISTS (SELECT 1 FROM tools WHERE tools.name IS 'CircleCI'
  AND tools.domain IS 'circleci.com'
  AND tools.compliance_status IS 'unrated'
  AND tools.summary IS 'Policy unclear: CircleCI''s AI commitment page says your code and data are "never used for model training without explicit consent". But its AI terms (15 August 2025) let it use customer data to build and improve its AI features unless you opt out in writing, and don''t say whether that includes training. Its AI providers may not train on it.'
  AND tools.data_retention IS NULL
  AND tools.trains_on_user_data IS NULL
  AND tools.gdpr_mentioned IS 1
  AND tools.opt_out_available IS NULL
  AND tools.source_urls IS '["https://circleci.com/legal/ai-terms/","https://circleci.com/ai-responsibility-commitment/","https://circleci.com/legal/privacy/"]'
  AND tools.verified IS 1
  AND tools.auto_published IS 0
  AND tools.shared_domain IS 0
  AND tools.sourced_from_archive IS 0
  AND tools.manual_override IS 1
  AND tools.last_checked_at IS '2026-12-30T15:03:00.000Z'
  AND EXISTS (SELECT 1 FROM tool_policy_facts f WHERE f.tool_id = tools.id AND f.trains_by_default IS 'unclear'
  AND f.opt_out_method IS NULL
  AND f.opt_out_url IS NULL
  AND f.opt_out_available_on IS 'unclear'
  AND f.retention_period IS NULL
  AND f.retention_days IS NULL
  AND f.zero_data_retention_offered IS 'unclear'
  AND f.business_plan_differs IS 'unclear'
  AND f.business_plan_note IS NULL
  AND f.source_url IS 'https://circleci.com/legal/ai-terms/'
  AND f.last_verified_at IS '2026-12-30'
  AND f.evidence IS '{}')
  AND (SELECT COUNT(*) FROM tool_tier_facts x WHERE x.tool_id = tools.id) = 0
) THEN 'ok' ELSE 'FAIL' END AS result;
SELECT 'gitlab.com' AS check_name, CASE WHEN EXISTS (SELECT 1 FROM tools WHERE tools.name IS 'GitLab'
  AND tools.domain IS 'gitlab.com'
  AND tools.compliance_status IS 'compliant'
  AND tools.summary IS 'GitLab''s docs for its AI features, GitLab Duo, say: "GitLab does not train generative AI models." "All GitLab AI model sub-processors are restricted from using model input and output to train models." Some Anthropic and OpenAI models keep data for a limited time. If you turn on usage data collection, GitLab logs AI interactions, but not for training.'
  AND tools.data_retention IS NULL
  AND tools.trains_on_user_data IS 0
  AND tools.gdpr_mentioned IS 1
  AND tools.opt_out_available IS 0
  AND tools.source_urls IS '["https://docs.gitlab.com/user/gitlab_duo/data_usage/","https://handbook.gitlab.com/handbook/legal/subscription-agreement/","https://about.gitlab.com/privacy/"]'
  AND tools.verified IS 1
  AND tools.auto_published IS 0
  AND tools.shared_domain IS 0
  AND tools.sourced_from_archive IS 0
  AND tools.manual_override IS 1
  AND tools.last_checked_at IS '2026-12-30T15:03:00.000Z'
  AND EXISTS (SELECT 1 FROM tool_policy_facts f WHERE f.tool_id = tools.id AND f.trains_by_default IS 'no'
  AND f.opt_out_method IS 'Not applicable (does not train by default)'
  AND f.opt_out_url IS NULL
  AND f.opt_out_available_on IS 'not_applicable'
  AND f.retention_period IS NULL
  AND f.retention_days IS NULL
  AND f.zero_data_retention_offered IS 'unclear'
  AND f.business_plan_differs IS 'unclear'
  AND f.business_plan_note IS NULL
  AND f.source_url IS 'https://docs.gitlab.com/user/gitlab_duo/data_usage/'
  AND f.last_verified_at IS '2026-12-30'
  AND f.evidence IS '{"trains_by_default":{"quote":"GitLab does not train generative AI models. […] All GitLab AI model sub-processors are restricted from using model input and output to train models.","url":["https://docs.gitlab.com/user/gitlab_duo/data_usage/"],"checked":"2026-12-30","origin":"live-page-2026-12-30"}}')
  AND EXISTS (SELECT 1 FROM tool_tier_facts x WHERE x.tool_id = tools.id AND x.tier IS 'business_team'
  AND x.trains_by_default IS 'no'
  AND x.opt_out_available IS 'not_applicable'
  AND x.zero_data_retention IS 'unclear'
  AND x.dpa_available IS 'yes'
  AND x.eu_data_residency IS 'unclear'
  AND x.opt_out_method IS NULL
  AND x.opt_out_url IS NULL
  AND x.retention_days IS NULL
  AND x.retention_note IS 'Some Anthropic and OpenAI models have limited retention by the model vendor'
  AND x.dpa_url IS 'https://handbook.gitlab.com/handbook/legal/data-processing-agreement/'
  AND x.source_url IS 'https://docs.gitlab.com/user/gitlab_duo/data_usage/'
  AND x.last_verified_at IS '2026-12-30'
  AND x.evidence IS '{"trains_by_default":{"quote":"GitLab does not train generative AI models. […] All GitLab AI model sub-processors are restricted from using model input and output to train models. […] This data is used exclusively for service improvement and debugging, and not for training AI models.","url":["https://docs.gitlab.com/user/gitlab_duo/data_usage/"],"checked":"2026-12-30","origin":"live-page-2026-12-30"},"opt_out_available":{"quote":"GitLab does not train generative AI models. […] All GitLab AI model sub-processors are restricted from using model input and output to train models. […] This data is used exclusively for service improvement and debugging, and not for training AI models.","url":["https://docs.gitlab.com/user/gitlab_duo/data_usage/"],"checked":"2026-12-30","origin":"live-page-2026-12-30"},"dpa_available":{"quote":"If this Agreement is entered into on behalf of an Enterprise, the terms of the data processing addendum at https://about.gitlab.com/handbook/legal/data-processing-agreement/ (“DPA”) are hereby incorporated by reference","url":["https://handbook.gitlab.com/handbook/legal/subscription-agreement/"],"checked":"2026-12-30","origin":"live-page-2026-12-30"},"dpa_url":{"quote":"If this Agreement is entered into on behalf of an Enterprise, the terms of the data processing addendum at https://about.gitlab.com/handbook/legal/data-processing-agreement/ (“DPA”) are hereby incorporated by reference","url":["https://handbook.gitlab.com/handbook/legal/subscription-agreement/"],"checked":"2026-12-30","origin":"live-page-2026-12-30"},"retention_note":{"quote":"Certain Anthropic and OpenAI models, including when hosted on Amazon Bedrock and Gemini Enterprise Agent Platform, are subject to limited vendor-side data retention.","url":["https://docs.gitlab.com/user/gitlab_duo/data_usage/"],"checked":"2026-12-30","origin":"live-page-2026-12-30"}}')
  AND (SELECT COUNT(*) FROM tool_tier_facts x WHERE x.tool_id = tools.id) = 1
) THEN 'ok' ELSE 'FAIL' END AS result;
SELECT 'newrelic.com' AS check_name, CASE WHEN EXISTS (SELECT 1 FROM tools WHERE tools.name IS 'New Relic'
  AND tools.domain IS 'newrelic.com'
  AND tools.compliance_status IS 'unrated'
  AND tools.summary IS 'Policy unclear: New Relic''s terms for its generative AI (17 September 2026) treat what you enter as customer data, but don''t say whether it is used for training. Its main terms let it use customer data "to the extent necessary to manage, improve, and provide the Service and related services". Its blog says Azure OpenAI doesn''t use customer data to improve its models.'
  AND tools.data_retention IS NULL
  AND tools.trains_on_user_data IS NULL
  AND tools.gdpr_mentioned IS 1
  AND tools.opt_out_available IS NULL
  AND tools.source_urls IS '["https://newrelic.com/termsandconditions/service-specific","https://newrelic.com/termsandconditions/paid","https://newrelic.com/blog/ai/protecting-data-privacy-and-security-with-generative-ai","https://newrelic.com/termsandconditions/dataprotection"]'
  AND tools.verified IS 1
  AND tools.auto_published IS 0
  AND tools.shared_domain IS 0
  AND tools.sourced_from_archive IS 0
  AND tools.manual_override IS 1
  AND tools.last_checked_at IS '2026-12-30T15:03:00.000Z'
  AND EXISTS (SELECT 1 FROM tool_policy_facts f WHERE f.tool_id = tools.id AND f.trains_by_default IS 'unclear'
  AND f.opt_out_method IS NULL
  AND f.opt_out_url IS NULL
  AND f.opt_out_available_on IS 'unclear'
  AND f.retention_period IS NULL
  AND f.retention_days IS NULL
  AND f.zero_data_retention_offered IS 'unclear'
  AND f.business_plan_differs IS 'unclear'
  AND f.business_plan_note IS NULL
  AND f.source_url IS 'https://newrelic.com/termsandconditions/service-specific'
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
  AND x.dpa_url IS 'https://newrelic.com/termsandconditions/dataprotection'
  AND x.source_url IS 'https://newrelic.com/termsandconditions/service-specific'
  AND x.last_verified_at IS '2026-12-30'
  AND x.evidence IS '{"dpa_available":{"quote":"applies to the extent your configuration or use of the New Relic Services processes Personal Data (as defined in the DPA).","url":["https://newrelic.com/termsandconditions/service-specific"],"checked":"2026-12-30","origin":"live-page-2026-12-30"},"dpa_url":{"quote":"applies to the extent your configuration or use of the New Relic Services processes Personal Data (as defined in the DPA).","url":["https://newrelic.com/termsandconditions/service-specific"],"checked":"2026-12-30","origin":"live-page-2026-12-30"}}')
  AND (SELECT COUNT(*) FROM tool_tier_facts x WHERE x.tool_id = tools.id) = 1
) THEN 'ok' ELSE 'FAIL' END AS result;
SELECT 'grafana.com' AS check_name, CASE WHEN EXISTS (SELECT 1 FROM tools WHERE tools.name IS 'Grafana'
  AND tools.domain IS 'grafana.com'
  AND tools.compliance_status IS 'compliant'
  AND tools.summary IS 'Grafana''s terms for AI features say: "Grafana Labs will not use Customer Data to train models or permit its subcontractors, including third-party AI providers, to use Customer Data to train their models." Grafana Cloud keeps your AI Assistant chats, and an administrator can set how long: 30, 90 or 180 days. This covers Grafana Labs'' own AI features.'
  AND tools.data_retention IS NULL
  AND tools.trains_on_user_data IS 0
  AND tools.gdpr_mentioned IS 1
  AND tools.opt_out_available IS 0
  AND tools.source_urls IS '["https://grafana.com/legal/supplemental-terms/","https://grafana.com/docs/grafana-cloud/platform/grafana-assistant/privacy-and-security/privacy/","https://grafana.com/legal/data-processing-agreement/","https://grafana.com/legal/privacy-policy/"]'
  AND tools.verified IS 1
  AND tools.auto_published IS 0
  AND tools.shared_domain IS 0
  AND tools.sourced_from_archive IS 0
  AND tools.manual_override IS 1
  AND tools.last_checked_at IS '2026-12-30T15:03:00.000Z'
  AND EXISTS (SELECT 1 FROM tool_policy_facts f WHERE f.tool_id = tools.id AND f.trains_by_default IS 'no'
  AND f.opt_out_method IS 'Not applicable (does not train by default)'
  AND f.opt_out_url IS NULL
  AND f.opt_out_available_on IS 'not_applicable'
  AND f.retention_period IS NULL
  AND f.retention_days IS NULL
  AND f.zero_data_retention_offered IS 'unclear'
  AND f.business_plan_differs IS 'unclear'
  AND f.business_plan_note IS NULL
  AND f.source_url IS 'https://grafana.com/legal/supplemental-terms/'
  AND f.last_verified_at IS '2026-12-30'
  AND f.evidence IS '{"trains_by_default":{"quote":"Grafana Labs will not use Customer Data to train models or permit its subcontractors, including third-party AI providers, to use Customer Data to train their models.","url":["https://grafana.com/legal/supplemental-terms/"],"checked":"2026-12-30","origin":"live-page-2026-12-30"}}')
  AND EXISTS (SELECT 1 FROM tool_tier_facts x WHERE x.tool_id = tools.id AND x.tier IS 'business_team'
  AND x.trains_by_default IS 'no'
  AND x.opt_out_available IS 'not_applicable'
  AND x.zero_data_retention IS 'unclear'
  AND x.dpa_available IS 'yes'
  AND x.eu_data_residency IS 'yes'
  AND x.opt_out_method IS NULL
  AND x.opt_out_url IS NULL
  AND x.retention_days IS NULL
  AND x.retention_note IS 'AI Assistant chats are stored. An administrator can choose 30, 90 or 180 days'
  AND x.dpa_url IS 'https://grafana.com/legal/data-processing-agreement/'
  AND x.source_url IS 'https://grafana.com/legal/supplemental-terms/'
  AND x.last_verified_at IS '2026-12-30'
  AND x.evidence IS '{"trains_by_default":{"quote":"Grafana Labs will not use Customer Data to train models or permit its subcontractors, including third-party AI providers, to use Customer Data to train their models.","url":["https://grafana.com/legal/supplemental-terms/"],"checked":"2026-12-30","origin":"live-page-2026-12-30"},"opt_out_available":{"quote":"Grafana Labs will not use Customer Data to train models or permit its subcontractors, including third-party AI providers, to use Customer Data to train their models.","url":["https://grafana.com/legal/supplemental-terms/"],"checked":"2026-12-30","origin":"live-page-2026-12-30"},"dpa_available":{"quote":"Click the link to download the Data Processing Agreement (PDF)","url":["https://grafana.com/legal/data-processing-agreement/"],"checked":"2026-12-30","origin":"live-page-2026-12-30"},"dpa_url":{"quote":"Click the link to download the Data Processing Agreement (PDF)","url":["https://grafana.com/legal/data-processing-agreement/"],"checked":"2026-12-30","origin":"live-page-2026-12-30"},"eu_data_residency":{"quote":"If your stack is in the EU, Assistant stores and processes your data and runs LLM inference in the EU.","url":["https://grafana.com/docs/grafana-cloud/platform/grafana-assistant/privacy-and-security/privacy/"],"checked":"2026-12-30","origin":"live-page-2026-12-30"},"retention_note":{"quote":"Conversation history is stored in Grafana Cloud so you can reopen chats, provide feedback, and manage history. […] Select a retention period of 30, 90, or 180 days.","url":["https://grafana.com/docs/grafana-cloud/platform/grafana-assistant/privacy-and-security/privacy/"],"checked":"2026-12-30","origin":"live-page-2026-12-30"}}')
  AND (SELECT COUNT(*) FROM tool_tier_facts x WHERE x.tool_id = tools.id) = 1
) THEN 'ok' ELSE 'FAIL' END AS result;
SELECT 'pagerduty.com' AS check_name, CASE WHEN EXISTS (SELECT 1 FROM tools WHERE tools.name IS 'PagerDuty'
  AND tools.domain IS 'pagerduty.com'
  AND tools.compliance_status IS 'compliant'
  AND tools.summary IS 'PagerDuty''s generative AI guidelines say that if you turn on an AI feature, "we will not use that customer’s data to train an AI model that may benefit other parties unless that customer gives explicit permission for that type of training." Its generative AI features are opt-in.'
  AND tools.data_retention IS NULL
  AND tools.trains_on_user_data IS 0
  AND tools.gdpr_mentioned IS 1
  AND tools.opt_out_available IS 0
  AND tools.source_urls IS '["https://www.pagerduty.com/security/generative-ai-guidelines/","https://www.pagerduty.com/terms-of-service/","https://www.pagerduty.com/privacy-policy/"]'
  AND tools.verified IS 1
  AND tools.auto_published IS 0
  AND tools.shared_domain IS 0
  AND tools.sourced_from_archive IS 0
  AND tools.manual_override IS 1
  AND tools.last_checked_at IS '2026-12-30T15:03:00.000Z'
  AND EXISTS (SELECT 1 FROM tool_policy_facts f WHERE f.tool_id = tools.id AND f.trains_by_default IS 'no'
  AND f.opt_out_method IS 'Not applicable (does not train by default)'
  AND f.opt_out_url IS NULL
  AND f.opt_out_available_on IS 'not_applicable'
  AND f.retention_period IS NULL
  AND f.retention_days IS NULL
  AND f.zero_data_retention_offered IS 'unclear'
  AND f.business_plan_differs IS 'unclear'
  AND f.business_plan_note IS NULL
  AND f.source_url IS 'https://www.pagerduty.com/security/generative-ai-guidelines/'
  AND f.last_verified_at IS '2026-12-30'
  AND f.evidence IS '{"trains_by_default":{"quote":"we will not use that customer’s data to train an AI model that may benefit other parties unless that customer gives explicit permission for that type of training.","url":["https://www.pagerduty.com/security/generative-ai-guidelines/"],"checked":"2026-12-30","origin":"live-page-2026-12-30"}}')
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
  AND x.dpa_url IS 'https://www.pagerduty.com/data-processing-addendum/'
  AND x.source_url IS 'https://www.pagerduty.com/security/generative-ai-guidelines/'
  AND x.last_verified_at IS '2026-12-30'
  AND x.evidence IS '{"trains_by_default":{"quote":"we will not use that customer’s data to train an AI model that may benefit other parties unless that customer gives explicit permission for that type of training. […] Generative AI will not be used to provide the PagerDuty service to a customer unless that customer opts-in to the use.","url":["https://www.pagerduty.com/security/generative-ai-guidelines/"],"checked":"2026-12-30","origin":"live-page-2026-12-30"},"opt_out_available":{"quote":"we will not use that customer’s data to train an AI model that may benefit other parties unless that customer gives explicit permission for that type of training. […] Generative AI will not be used to provide the PagerDuty service to a customer unless that customer opts-in to the use.","url":["https://www.pagerduty.com/security/generative-ai-guidelines/"],"checked":"2026-12-30","origin":"live-page-2026-12-30"},"dpa_available":{"quote":"Each party agrees to comply with the applicable terms of the PagerDuty Data Processing Addendum","url":["https://www.pagerduty.com/terms-of-service/"],"checked":"2026-12-30","origin":"live-page-2026-12-30"},"dpa_url":{"quote":"Each party agrees to comply with the applicable terms of the PagerDuty Data Processing Addendum","url":["https://www.pagerduty.com/terms-of-service/"],"checked":"2026-12-30","origin":"live-page-2026-12-30"}}')
  AND (SELECT COUNT(*) FROM tool_tier_facts x WHERE x.tool_id = tools.id) = 1
) THEN 'ok' ELSE 'FAIL' END AS result;
SELECT 'honeycomb.io' AS check_name, CASE WHEN EXISTS (SELECT 1 FROM tools WHERE tools.name IS 'Honeycomb'
  AND tools.domain IS 'honeycomb.io'
  AND tools.compliance_status IS 'unrated'
  AND tools.summary IS 'Policy unclear: asked whether your data trains models, Honeycomb''s AI policy (21 September 2026) says: "We may fine-tune pre-trained models to provide a better product offering." It doesn''t say whose data that uses. Some features may train a model on your team''s data for your team. Its AI providers don''t train foundation models on what you enter.'
  AND tools.data_retention IS NULL
  AND tools.trains_on_user_data IS NULL
  AND tools.gdpr_mentioned IS NULL
  AND tools.opt_out_available IS NULL
  AND tools.source_urls IS '["https://docs.honeycomb.io/security-compliance/ai-policies","https://www.honeycomb.io/ai-terms","https://www.honeycomb.io/terms"]'
  AND tools.verified IS 1
  AND tools.auto_published IS 0
  AND tools.shared_domain IS 0
  AND tools.sourced_from_archive IS 0
  AND tools.manual_override IS 1
  AND tools.last_checked_at IS '2026-12-30T15:03:00.000Z'
  AND EXISTS (SELECT 1 FROM tool_policy_facts f WHERE f.tool_id = tools.id AND f.trains_by_default IS 'unclear'
  AND f.opt_out_method IS NULL
  AND f.opt_out_url IS NULL
  AND f.opt_out_available_on IS 'unclear'
  AND f.retention_period IS NULL
  AND f.retention_days IS NULL
  AND f.zero_data_retention_offered IS 'unclear'
  AND f.business_plan_differs IS 'unclear'
  AND f.business_plan_note IS NULL
  AND f.source_url IS 'https://docs.honeycomb.io/security-compliance/ai-policies'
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
  AND x.dpa_url IS 'https://www.honeycomb.io/dpa'
  AND x.source_url IS 'https://www.honeycomb.io/terms'
  AND x.last_verified_at IS '2026-12-30'
  AND x.evidence IS '{"dpa_available":{"quote":"these Terms further incorporate the terms of the Honeycomb Data Processing Addendum, available at https://www.honeycomb.io/dpa","url":["https://www.honeycomb.io/terms"],"checked":"2026-12-30","origin":"live-page-2026-12-30"},"dpa_url":{"quote":"these Terms further incorporate the terms of the Honeycomb Data Processing Addendum, available at https://www.honeycomb.io/dpa","url":["https://www.honeycomb.io/terms"],"checked":"2026-12-30","origin":"live-page-2026-12-30"}}')
  AND (SELECT COUNT(*) FROM tool_tier_facts x WHERE x.tool_id = tools.id) = 1
) THEN 'ok' ELSE 'FAIL' END AS result;
SELECT 'linearb.io' AS check_name, CASE WHEN EXISTS (SELECT 1 FROM tools WHERE tools.name IS 'LinearB'
  AND tools.domain IS 'linearb.io'
  AND tools.compliance_status IS 'compliant'
  AND tools.summary IS 'LinearB''s AI security FAQ (March 2025), which its terms point to, says: "No, LinearB does not use customer data to train our AI models." But its terms (17 October 2026) let it use aggregate or anonymous data to improve "the algorithms and models used by the Solution", without saying whether that includes training.'
  AND tools.data_retention IS NULL
  AND tools.trains_on_user_data IS 0
  AND tools.gdpr_mentioned IS 1
  AND tools.opt_out_available IS 0
  AND tools.source_urls IS '["https://assets.linearb.io/image/upload/v1757449068/resources/LinearB-AI-Features-SecurityFAQ.pdf","https://linearb.io/services-agreement","https://linearb.io/platform/ai-code-reviews"]'
  AND tools.verified IS 1
  AND tools.auto_published IS 0
  AND tools.shared_domain IS 0
  AND tools.sourced_from_archive IS 0
  AND tools.manual_override IS 1
  AND tools.last_checked_at IS '2026-12-30T15:03:00.000Z'
  AND EXISTS (SELECT 1 FROM tool_policy_facts f WHERE f.tool_id = tools.id AND f.trains_by_default IS 'no'
  AND f.opt_out_method IS 'Not applicable (does not train by default)'
  AND f.opt_out_url IS NULL
  AND f.opt_out_available_on IS 'not_applicable'
  AND f.retention_period IS NULL
  AND f.retention_days IS NULL
  AND f.zero_data_retention_offered IS 'unclear'
  AND f.business_plan_differs IS 'unclear'
  AND f.business_plan_note IS NULL
  AND f.source_url IS 'https://assets.linearb.io/image/upload/v1757449068/resources/LinearB-AI-Features-SecurityFAQ.pdf'
  AND f.last_verified_at IS '2026-12-30'
  AND f.evidence IS '{"trains_by_default":{"quote":"No, LinearB does not use customer data to train our AI models.","url":["https://assets.linearb.io/image/upload/v1757449068/resources/LinearB-AI-Features-SecurityFAQ.pdf"],"checked":"2026-12-30","origin":"live-page-2026-12-30"}}')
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
  AND x.dpa_url IS 'https://linearb.io/data-processing-agreement'
  AND x.source_url IS 'https://assets.linearb.io/image/upload/v1757449068/resources/LinearB-AI-Features-SecurityFAQ.pdf'
  AND x.last_verified_at IS '2026-12-30'
  AND x.evidence IS '{"trains_by_default":{"quote":"No, LinearB does not use customer data to train our AI models.","url":["https://assets.linearb.io/image/upload/v1757449068/resources/LinearB-AI-Features-SecurityFAQ.pdf"],"checked":"2026-12-30","origin":"live-page-2026-12-30"},"opt_out_available":{"quote":"No, LinearB does not use customer data to train our AI models.","url":["https://assets.linearb.io/image/upload/v1757449068/resources/LinearB-AI-Features-SecurityFAQ.pdf"],"checked":"2026-12-30","origin":"live-page-2026-12-30"},"dpa_available":{"quote":"the Data Processing Agreement available at https://linearb.io/data-processing-agreement/ (the “DPA”)","url":["https://linearb.io/services-agreement"],"checked":"2026-12-30","origin":"live-page-2026-12-30"},"dpa_url":{"quote":"the Data Processing Agreement available at https://linearb.io/data-processing-agreement/ (the “DPA”)","url":["https://linearb.io/services-agreement"],"checked":"2026-12-30","origin":"live-page-2026-12-30"},"eu_data_residency":{"quote":"EU data hosting available on request.","url":["https://linearb.io/platform/ai-code-reviews"],"checked":"2026-12-30","origin":"live-page-2026-12-30"}}')
  AND (SELECT COUNT(*) FROM tool_tier_facts x WHERE x.tool_id = tools.id) = 1
) THEN 'ok' ELSE 'FAIL' END AS result;
SELECT 'coder.com' AS check_name, CASE WHEN EXISTS (SELECT 1 FROM tools WHERE tools.name IS 'Coder'
  AND tools.domain IS 'coder.com'
  AND tools.compliance_status IS 'unrated'
  AND tools.summary IS 'Policy unclear: none of the Coder pages we read says whether it trains AI on customer data. Its AI agent product runs on your own servers: "There is no SaaS or managed component, and your code never passes through Coder''s infrastructure." Prompts go to the AI provider you choose, whose own terms apply. Usage telemetry is on by default and can be turned off.'
  AND tools.data_retention IS NULL
  AND tools.trains_on_user_data IS NULL
  AND tools.gdpr_mentioned IS 1
  AND tools.opt_out_available IS NULL
  AND tools.source_urls IS '["https://coder.com/docs/coder-agents","https://coder.com/docs/admin/setup/telemetry","https://coder.com/legal/privacy-policy"]'
  AND tools.verified IS 1
  AND tools.auto_published IS 0
  AND tools.shared_domain IS 0
  AND tools.sourced_from_archive IS 0
  AND tools.manual_override IS 1
  AND tools.last_checked_at IS '2026-12-30T15:03:00.000Z'
  AND EXISTS (SELECT 1 FROM tool_policy_facts f WHERE f.tool_id = tools.id AND f.trains_by_default IS 'unclear'
  AND f.opt_out_method IS NULL
  AND f.opt_out_url IS NULL
  AND f.opt_out_available_on IS 'unclear'
  AND f.retention_period IS NULL
  AND f.retention_days IS NULL
  AND f.zero_data_retention_offered IS 'unclear'
  AND f.business_plan_differs IS 'unclear'
  AND f.business_plan_note IS NULL
  AND f.source_url IS 'https://coder.com/docs/coder-agents'
  AND f.last_verified_at IS '2026-12-30'
  AND f.evidence IS '{}')
  AND (SELECT COUNT(*) FROM tool_tier_facts x WHERE x.tool_id = tools.id) = 0
) THEN 'ok' ELSE 'FAIL' END AS result;
SELECT 'one card per domain' AS check_name, CASE WHEN (
  SELECT COUNT(*) FROM tools WHERE lower(domain) IN ('snyk.io', 'www.snyk.io', 'wiz.io', 'www.wiz.io', 'vanta.com', 'www.vanta.com', 'secureframe.com', 'www.secureframe.com', 'patronus.ai', 'www.patronus.ai', 'launchdarkly.com', 'www.launchdarkly.com', 'circleci.com', 'www.circleci.com', 'gitlab.com', 'www.gitlab.com', 'newrelic.com', 'www.newrelic.com', 'grafana.com', 'www.grafana.com', 'pagerduty.com', 'www.pagerduty.com', 'honeycomb.io', 'www.honeycomb.io', 'linearb.io', 'www.linearb.io', 'coder.com', 'www.coder.com')
) = 14 THEN 'ok' ELSE 'FAIL' END AS result;
SELECT 'changelog' AS check_name, CASE WHEN (
  SELECT COUNT(DISTINCT t.id) FROM compliance_changelog c JOIN tools t ON t.id = c.tool_id
  WHERE t.domain IN ('snyk.io', 'wiz.io', 'vanta.com', 'secureframe.com', 'patronus.ai', 'launchdarkly.com', 'circleci.com', 'gitlab.com', 'newrelic.com', 'grafana.com', 'pagerduty.com', 'honeycomb.io', 'linearb.io', 'coder.com') AND c.old_status IS NULL AND c.new_status = t.compliance_status
) = 14 THEN 'ok' ELSE 'FAIL' END AS result;

-- Read-only. Run after apply.sql. Every result must be 'ok'.
SELECT 'atlassian.com' AS check_name, CASE WHEN EXISTS (SELECT 1 FROM tools WHERE tools.name IS 'Atlassian (Jira, Confluence, Rovo)'
  AND tools.domain IS 'atlassian.com'
  AND tools.compliance_status IS 'shared_domain_unverified'
  AND tools.summary IS 'Policy text is shared across multiple company products — not verified as specific to this tool.'
  AND tools.data_retention IS NULL
  AND tools.trains_on_user_data IS 1
  AND tools.gdpr_mentioned IS NULL
  AND tools.opt_out_available IS 0
  AND tools.source_urls IS '["https://support.atlassian.com/security-and-access-policies/docs/data-contribution-settings/","https://support.atlassian.com/security-and-access-policies/docs/data-contribution-settings-availability/","https://support.atlassian.com/security-and-access-policies/docs/understand-data-contribution/"]'
  AND tools.verified IS 1
  AND tools.auto_published IS 0
  AND tools.shared_domain IS 1
  AND tools.sourced_from_archive IS 0
  AND tools.manual_override IS 1
  AND tools.last_checked_at IS '2026-12-25T11:30:00.000Z'
  AND EXISTS (SELECT 1 FROM tool_policy_facts f WHERE f.tool_id = tools.id AND f.trains_by_default IS 'unclear'
  AND f.opt_out_method IS NULL
  AND f.opt_out_url IS NULL
  AND f.opt_out_available_on IS 'unclear'
  AND f.retention_period IS NULL
  AND f.retention_days IS NULL
  AND f.zero_data_retention_offered IS 'unclear'
  AND f.business_plan_differs IS 'unclear'
  AND f.business_plan_note IS NULL
  AND f.source_url IS 'https://support.atlassian.com/security-and-access-policies/docs/data-contribution-settings/'
  AND f.last_verified_at IS '2026-12-25'
  AND f.evidence IS '{}')
  AND EXISTS (SELECT 1 FROM tool_tier_facts x WHERE x.tool_id = tools.id AND x.tier IS 'consumer_free'
  AND x.trains_by_default IS 'yes'
  AND x.opt_out_available IS 'no'
  AND x.zero_data_retention IS 'unclear'
  AND x.dpa_available IS 'unclear'
  AND x.eu_data_residency IS 'unclear'
  AND x.opt_out_method IS NULL
  AND x.opt_out_url IS NULL
  AND x.retention_days IS NULL
  AND x.retention_note IS NULL
  AND x.dpa_url IS NULL
  AND x.source_url IS 'https://support.atlassian.com/security-and-access-policies/docs/data-contribution-settings/'
  AND x.last_verified_at IS '2026-12-25'
  AND x.evidence IS '{"trains_by_default":{"quote":"Metadata contribution: Is always contributed […] to improve our apps and AI experiences for all customers […] retrain any models previously trained on that data.","url":["https://support.atlassian.com/security-and-access-policies/docs/data-contribution-settings/","https://support.atlassian.com/security-and-access-policies/docs/understand-data-contribution/"],"checked":"2026-12-25","origin":"web-fetch-2026-12-25"},"opt_out_available":{"quote":"Metadata contribution: You can’t change this setting.","url":["https://support.atlassian.com/security-and-access-policies/docs/data-contribution-settings/"],"checked":"2026-12-25","origin":"web-fetch-2026-12-25"}}')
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
  AND x.source_url IS 'https://support.atlassian.com/security-and-access-policies/docs/data-contribution-settings/'
  AND x.last_verified_at IS '2026-12-25'
  AND x.evidence IS '{"trains_by_default":{"quote":"Metadata contribution: Is always contributed […] to improve our apps and AI experiences for all customers […] retrain any models previously trained on that data.","url":["https://support.atlassian.com/security-and-access-policies/docs/data-contribution-settings/","https://support.atlassian.com/security-and-access-policies/docs/understand-data-contribution/"],"checked":"2026-12-25","origin":"web-fetch-2026-12-25"}}')
  AND (SELECT COUNT(*) FROM tool_tier_facts x WHERE x.tool_id = tools.id) = 2
) THEN 'ok' ELSE 'FAIL' END AS result;
SELECT 'loom.com' AS check_name, CASE WHEN EXISTS (SELECT 1 FROM tools WHERE tools.name IS 'Loom'
  AND tools.domain IS 'loom.com'
  AND tools.compliance_status IS 'unrated'
  AND tools.summary IS 'Policy unclear: no page read says outright whether Loom videos or transcripts train AI models. Loom belongs to Atlassian, whose help page says: "Atlassian doesn’t use metadata or in-app data from apps that do not yet have data contribution settings available, such as Loom or Bitbucket." Loom''s AI page says: "OpenAI receives transcript data as text files in order to generate titles and summaries." It does not say whether OpenAI may train on them.'
  AND tools.data_retention IS NULL
  AND tools.trains_on_user_data IS NULL
  AND tools.gdpr_mentioned IS NULL
  AND tools.opt_out_available IS NULL
  AND tools.source_urls IS '["https://support.atlassian.com/security-and-access-policies/docs/data-contribution-settings-availability/","https://www.loom.com/ai"]'
  AND tools.verified IS 1
  AND tools.auto_published IS 0
  AND tools.shared_domain IS 0
  AND tools.sourced_from_archive IS 0
  AND tools.manual_override IS 1
  AND tools.last_checked_at IS '2026-12-25T11:30:00.000Z'
  AND EXISTS (SELECT 1 FROM tool_policy_facts f WHERE f.tool_id = tools.id AND f.trains_by_default IS 'unclear'
  AND f.opt_out_method IS NULL
  AND f.opt_out_url IS NULL
  AND f.opt_out_available_on IS 'unclear'
  AND f.retention_period IS NULL
  AND f.retention_days IS NULL
  AND f.zero_data_retention_offered IS 'unclear'
  AND f.business_plan_differs IS 'unclear'
  AND f.business_plan_note IS NULL
  AND f.source_url IS 'https://support.atlassian.com/security-and-access-policies/docs/data-contribution-settings-availability/'
  AND f.last_verified_at IS '2026-12-25'
  AND f.evidence IS '{}')
  AND (SELECT COUNT(*) FROM tool_tier_facts x WHERE x.tool_id = tools.id) = 0
) THEN 'ok' ELSE 'FAIL' END AS result;
SELECT 'coderabbit.ai' AS check_name, CASE WHEN EXISTS (SELECT 1 FROM tools WHERE tools.name IS 'CodeRabbit'
  AND tools.domain IS 'coderabbit.ai'
  AND tools.compliance_status IS 'unrated'
  AND tools.summary IS 'Policy unclear: CodeRabbit''s own pages disagree about open-source projects. Its terms (updated 7 December 2026) say: "Neither CodeRabbit nor its Third-Party AI Model Providers use Customer''s code to train any AI models." Its privacy policy (updated 16 October 2026) also rules out training on code reviews, but exempts open-source projects: "We use OSS to train our systems." No opt-out for those projects is described.'
  AND tools.data_retention IS NULL
  AND tools.trains_on_user_data IS NULL
  AND tools.gdpr_mentioned IS 1
  AND tools.opt_out_available IS NULL
  AND tools.source_urls IS '["https://www.coderabbit.ai/terms-of-service","https://www.coderabbit.ai/privacy-policy"]'
  AND tools.verified IS 1
  AND tools.auto_published IS 0
  AND tools.shared_domain IS 0
  AND tools.sourced_from_archive IS 0
  AND tools.manual_override IS 1
  AND tools.last_checked_at IS '2026-12-25T11:30:00.000Z'
  AND EXISTS (SELECT 1 FROM tool_policy_facts f WHERE f.tool_id = tools.id AND f.trains_by_default IS 'unclear'
  AND f.opt_out_method IS NULL
  AND f.opt_out_url IS NULL
  AND f.opt_out_available_on IS 'unclear'
  AND f.retention_period IS NULL
  AND f.retention_days IS NULL
  AND f.zero_data_retention_offered IS 'unclear'
  AND f.business_plan_differs IS 'unclear'
  AND f.business_plan_note IS NULL
  AND f.source_url IS 'https://www.coderabbit.ai/terms-of-service'
  AND f.last_verified_at IS '2026-12-25'
  AND f.evidence IS '{}')
  AND (SELECT COUNT(*) FROM tool_tier_facts x WHERE x.tool_id = tools.id) = 0
) THEN 'ok' ELSE 'FAIL' END AS result;
SELECT 'cognition.ai' AS check_name, CASE WHEN EXISTS (SELECT 1 FROM tools WHERE tools.name IS 'Cognition (Devin)'
  AND tools.domain IS 'cognition.ai'
  AND tools.compliance_status IS 'not_compliant'
  AND tools.summary IS 'Rated on the free tier, like Windsurf, which Cognition also owns. Its terms (updated 16 November 2026) say: "Cognition may use Customer Data for model training purposes and to improve and enhance the Services." Only paid plans get an opt-out: "If you subscribe to a paid Service Tier, you may opt out of this use". Its security page adds: "If you are an Enterprise customer, we will never train on your data without your express prior written consent."'
  AND tools.data_retention IS NULL
  AND tools.trains_on_user_data IS 1
  AND tools.gdpr_mentioned IS NULL
  AND tools.opt_out_available IS 0
  AND tools.source_urls IS '["https://cognition.com/terms-of-service","https://docs.devin.ai/admin/security"]'
  AND tools.verified IS 1
  AND tools.auto_published IS 0
  AND tools.shared_domain IS 0
  AND tools.sourced_from_archive IS 0
  AND tools.manual_override IS 1
  AND tools.last_checked_at IS '2026-12-25T11:30:00.000Z'
  AND EXISTS (SELECT 1 FROM tool_policy_facts f WHERE f.tool_id = tools.id AND f.trains_by_default IS 'yes'
  AND f.opt_out_method IS 'Settings > General > Data controls & privacy > turn off Allow training (paid plans only; Teams: admin only)'
  AND f.opt_out_url IS NULL
  AND f.opt_out_available_on IS 'paid'
  AND f.retention_period IS NULL
  AND f.retention_days IS NULL
  AND f.zero_data_retention_offered IS 'yes'
  AND f.business_plan_differs IS 'yes'
  AND f.business_plan_note IS 'Enterprise: never trained on without express prior written consent'
  AND f.source_url IS 'https://cognition.com/terms-of-service'
  AND f.last_verified_at IS '2026-12-25'
  AND f.evidence IS '{"trains_by_default":{"quote":"Cognition may use Customer Data for model training purposes and to improve and enhance the Services.","url":["https://cognition.com/terms-of-service"],"checked":"2026-12-25","origin":"web-fetch-2026-12-25"},"opt_out_method":{"quote":"If you subscribe to a paid Service Tier, you may opt out of this use […] you can opt out at any time by turning off Allow training under Data controls & privacy","url":["https://cognition.com/terms-of-service","https://docs.devin.ai/admin/security"],"checked":"2026-12-25","origin":"web-fetch-2026-12-25"},"opt_out_available_on":{"quote":"If you subscribe to a paid Service Tier, you may opt out of this use","url":["https://cognition.com/terms-of-service"],"checked":"2026-12-25","origin":"web-fetch-2026-12-25"},"zero_data_retention_offered":{"quote":"Zero Data Retention will be enabled with our model providers.","url":["https://cognition.com/terms-of-service"],"checked":"2026-12-25","origin":"web-fetch-2026-12-25"},"business_plan_differs":{"quote":"If you are an Enterprise customer, we will never train on your data without your express prior written consent.","url":["https://docs.devin.ai/admin/security"],"checked":"2026-12-25","origin":"web-fetch-2026-12-25"},"business_plan_note":{"quote":"If you are an Enterprise customer, we will never train on your data without your express prior written consent.","url":["https://docs.devin.ai/admin/security"],"checked":"2026-12-25","origin":"web-fetch-2026-12-25"}}')
  AND EXISTS (SELECT 1 FROM tool_tier_facts x WHERE x.tool_id = tools.id AND x.tier IS 'consumer_free'
  AND x.trains_by_default IS 'yes'
  AND x.opt_out_available IS 'no'
  AND x.zero_data_retention IS 'unclear'
  AND x.dpa_available IS 'unclear'
  AND x.eu_data_residency IS 'unclear'
  AND x.opt_out_method IS NULL
  AND x.opt_out_url IS NULL
  AND x.retention_days IS NULL
  AND x.retention_note IS NULL
  AND x.dpa_url IS NULL
  AND x.source_url IS 'https://cognition.com/terms-of-service'
  AND x.last_verified_at IS '2026-12-25'
  AND x.evidence IS '{"trains_by_default":{"quote":"Cognition may use Customer Data for model training purposes and to improve and enhance the Services.","url":["https://cognition.com/terms-of-service"],"checked":"2026-12-25","origin":"web-fetch-2026-12-25"},"opt_out_available":{"quote":"If you subscribe to a paid Service Tier, you may opt out of this use","url":["https://cognition.com/terms-of-service"],"checked":"2026-12-25","origin":"web-fetch-2026-12-25"}}')
  AND EXISTS (SELECT 1 FROM tool_tier_facts x WHERE x.tool_id = tools.id AND x.tier IS 'paid_personal'
  AND x.trains_by_default IS 'yes'
  AND x.opt_out_available IS 'yes'
  AND x.zero_data_retention IS 'unclear'
  AND x.dpa_available IS 'unclear'
  AND x.eu_data_residency IS 'unclear'
  AND x.opt_out_method IS 'Settings > General > Data controls & privacy > turn off Allow training'
  AND x.opt_out_url IS NULL
  AND x.retention_days IS NULL
  AND x.retention_note IS NULL
  AND x.dpa_url IS NULL
  AND x.source_url IS 'https://cognition.com/terms-of-service'
  AND x.last_verified_at IS '2026-12-25'
  AND x.evidence IS '{"trains_by_default":{"quote":"Cognition may use Customer Data for model training purposes and to improve and enhance the Services.","url":["https://cognition.com/terms-of-service"],"checked":"2026-12-25","origin":"web-fetch-2026-12-25"},"opt_out_available":{"quote":"If you subscribe to a paid Service Tier, you may opt out of this use","url":["https://cognition.com/terms-of-service"],"checked":"2026-12-25","origin":"web-fetch-2026-12-25"},"opt_out_method":{"quote":"you can opt out at any time by turning off Allow training under Data controls & privacy","url":["https://docs.devin.ai/admin/security"],"checked":"2026-12-25","origin":"web-fetch-2026-12-25"}}')
  AND (SELECT COUNT(*) FROM tool_tier_facts x WHERE x.tool_id = tools.id) = 2
) THEN 'ok' ELSE 'FAIL' END AS result;
SELECT 'augmentcode.com' AS check_name, CASE WHEN EXISTS (SELECT 1 FROM tools WHERE tools.name IS 'Augment Code'
  AND tools.domain IS 'augmentcode.com'
  AND tools.compliance_status IS 'compliant'
  AND tools.summary IS 'Rated on the plans on sale, which are all paid. Asked whether it trains on your data, Augment''s pricing page says: "No. All paid plans exclude any AI training on your data as part of our Commercial Terms of Service." Its Community terms are different: they let it use your code "to train the artificial intelligence models used in connection with the Solution". The pricing page lists no free or Community plan, but those terms are still published.'
  AND tools.data_retention IS NULL
  AND tools.trains_on_user_data IS 0
  AND tools.gdpr_mentioned IS 1
  AND tools.opt_out_available IS 0
  AND tools.source_urls IS '["https://www.augmentcode.com/pricing","https://www.augmentcode.com/legal/professional-terms-of-service","https://www.augmentcode.com/legal/community-terms-of-service"]'
  AND tools.verified IS 1
  AND tools.auto_published IS 0
  AND tools.shared_domain IS 0
  AND tools.sourced_from_archive IS 0
  AND tools.manual_override IS 1
  AND tools.last_checked_at IS '2026-12-25T11:30:00.000Z'
  AND EXISTS (SELECT 1 FROM tool_policy_facts f WHERE f.tool_id = tools.id AND f.trains_by_default IS 'no'
  AND f.opt_out_method IS 'Not applicable (does not train by default)'
  AND f.opt_out_url IS NULL
  AND f.opt_out_available_on IS 'not_applicable'
  AND f.retention_period IS NULL
  AND f.retention_days IS NULL
  AND f.zero_data_retention_offered IS 'unclear'
  AND f.business_plan_differs IS 'unclear'
  AND f.business_plan_note IS NULL
  AND f.source_url IS 'https://www.augmentcode.com/pricing'
  AND f.last_verified_at IS '2026-12-25'
  AND f.evidence IS '{"trains_by_default":{"quote":"No. All paid plans exclude any AI training on your data as part of our Commercial Terms of Service. […] Company will not train its Models, using the Customer Code or Output.","url":["https://www.augmentcode.com/pricing","https://www.augmentcode.com/legal/professional-terms-of-service"],"checked":"2026-12-25","origin":"web-fetch-2026-12-25"}}')
  AND EXISTS (SELECT 1 FROM tool_tier_facts x WHERE x.tool_id = tools.id AND x.tier IS 'paid_personal'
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
  AND x.source_url IS 'https://www.augmentcode.com/pricing'
  AND x.last_verified_at IS '2026-12-25'
  AND x.evidence IS '{"trains_by_default":{"quote":"No. All paid plans exclude any AI training on your data as part of our Commercial Terms of Service.","url":["https://www.augmentcode.com/pricing"],"checked":"2026-12-25","origin":"web-fetch-2026-12-25"},"opt_out_available":{"quote":"No. All paid plans exclude any AI training on your data as part of our Commercial Terms of Service.","url":["https://www.augmentcode.com/pricing"],"checked":"2026-12-25","origin":"web-fetch-2026-12-25"}}')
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
  AND x.source_url IS 'https://www.augmentcode.com/pricing'
  AND x.last_verified_at IS '2026-12-25'
  AND x.evidence IS '{"trains_by_default":{"quote":"No. All paid plans exclude any AI training on your data as part of our Commercial Terms of Service. […] Company will not train its Models, using the Customer Code or Output.","url":["https://www.augmentcode.com/pricing","https://www.augmentcode.com/legal/professional-terms-of-service"],"checked":"2026-12-25","origin":"web-fetch-2026-12-25"},"opt_out_available":{"quote":"No. All paid plans exclude any AI training on your data as part of our Commercial Terms of Service. […] Company will not train its Models, using the Customer Code or Output.","url":["https://www.augmentcode.com/pricing","https://www.augmentcode.com/legal/professional-terms-of-service"],"checked":"2026-12-25","origin":"web-fetch-2026-12-25"}}')
  AND (SELECT COUNT(*) FROM tool_tier_facts x WHERE x.tool_id = tools.id) = 2
) THEN 'ok' ELSE 'FAIL' END AS result;
SELECT 'e2b.dev' AS check_name, CASE WHEN EXISTS (SELECT 1 FROM tools WHERE tools.name IS 'E2B'
  AND tools.domain IS 'e2b.dev'
  AND tools.compliance_status IS 'unrated'
  AND tools.summary IS 'Policy unclear: no page read says whether data sent to E2B trains AI models. For data you submit, its terms take "a perpetual, irrevocable, worldwide, non-exclusive, fully paid-up and royalty-free license", limited to use "for the purposes of providing the Services to you and generally operating our business in compliance with these Terms". They don''t mention training, and no opt-out is described.'
  AND tools.data_retention IS NULL
  AND tools.trains_on_user_data IS NULL
  AND tools.gdpr_mentioned IS 1
  AND tools.opt_out_available IS NULL
  AND tools.source_urls IS '["https://e2b.dev/terms"]'
  AND tools.verified IS 1
  AND tools.auto_published IS 0
  AND tools.shared_domain IS 0
  AND tools.sourced_from_archive IS 0
  AND tools.manual_override IS 1
  AND tools.last_checked_at IS '2026-12-25T11:30:00.000Z'
  AND EXISTS (SELECT 1 FROM tool_policy_facts f WHERE f.tool_id = tools.id AND f.trains_by_default IS 'unclear'
  AND f.opt_out_method IS NULL
  AND f.opt_out_url IS NULL
  AND f.opt_out_available_on IS 'unclear'
  AND f.retention_period IS NULL
  AND f.retention_days IS NULL
  AND f.zero_data_retention_offered IS 'unclear'
  AND f.business_plan_differs IS 'unclear'
  AND f.business_plan_note IS NULL
  AND f.source_url IS 'https://e2b.dev/terms'
  AND f.last_verified_at IS '2026-12-25'
  AND f.evidence IS '{}')
  AND (SELECT COUNT(*) FROM tool_tier_facts x WHERE x.tool_id = tools.id) = 0
) THEN 'ok' ELSE 'FAIL' END AS result;
SELECT 'browserbase.com' AS check_name, CASE WHEN EXISTS (SELECT 1 FROM tools WHERE tools.name IS 'Browserbase'
  AND tools.domain IS 'browserbase.com'
  AND tools.compliance_status IS 'compliant'
  AND tools.summary IS 'Browserbase''s privacy policy (effective 1 June 2024) says: "We do not use your browser data to train any generative artificial intelligence models without your affirmative consent." It covers generative models only, and the policy doesn''t define browser data or say how consent is given. Zero data retention is for Enterprise plans only.'
  AND tools.data_retention IS NULL
  AND tools.trains_on_user_data IS 0
  AND tools.gdpr_mentioned IS NULL
  AND tools.opt_out_available IS 0
  AND tools.source_urls IS '["https://www.browserbase.com/privacy-policy","https://docs.browserbase.com/account/enterprise/zero-data-retention.md"]'
  AND tools.verified IS 1
  AND tools.auto_published IS 0
  AND tools.shared_domain IS 0
  AND tools.sourced_from_archive IS 0
  AND tools.manual_override IS 1
  AND tools.last_checked_at IS '2026-12-25T11:30:00.000Z'
  AND EXISTS (SELECT 1 FROM tool_policy_facts f WHERE f.tool_id = tools.id AND f.trains_by_default IS 'no'
  AND f.opt_out_method IS 'Not applicable (does not train by default)'
  AND f.opt_out_url IS NULL
  AND f.opt_out_available_on IS 'not_applicable'
  AND f.retention_period IS NULL
  AND f.retention_days IS NULL
  AND f.zero_data_retention_offered IS 'yes'
  AND f.business_plan_differs IS 'unclear'
  AND f.business_plan_note IS NULL
  AND f.source_url IS 'https://www.browserbase.com/privacy-policy'
  AND f.last_verified_at IS '2026-12-25'
  AND f.evidence IS '{"trains_by_default":{"quote":"We do not use your browser data to train any generative artificial intelligence models without your affirmative consent.","url":["https://www.browserbase.com/privacy-policy"],"checked":"2026-12-25","origin":"web-fetch-2026-12-25"},"zero_data_retention_offered":{"quote":"ZDR is available only on Enterprise plans.","url":["https://docs.browserbase.com/account/enterprise/zero-data-retention.md"],"checked":"2026-12-25","origin":"web-fetch-2026-12-25"}}')
  AND EXISTS (SELECT 1 FROM tool_tier_facts x WHERE x.tool_id = tools.id AND x.tier IS 'api_sdk'
  AND x.trains_by_default IS 'no'
  AND x.opt_out_available IS 'not_applicable'
  AND x.zero_data_retention IS 'enterprise_only'
  AND x.dpa_available IS 'unclear'
  AND x.eu_data_residency IS 'unclear'
  AND x.opt_out_method IS NULL
  AND x.opt_out_url IS NULL
  AND x.retention_days IS NULL
  AND x.retention_note IS NULL
  AND x.dpa_url IS NULL
  AND x.source_url IS 'https://www.browserbase.com/privacy-policy'
  AND x.last_verified_at IS '2026-12-25'
  AND x.evidence IS '{"trains_by_default":{"quote":"We do not use your browser data to train any generative artificial intelligence models without your affirmative consent.","url":["https://www.browserbase.com/privacy-policy"],"checked":"2026-12-25","origin":"web-fetch-2026-12-25"},"opt_out_available":{"quote":"We do not use your browser data to train any generative artificial intelligence models without your affirmative consent.","url":["https://www.browserbase.com/privacy-policy"],"checked":"2026-12-25","origin":"web-fetch-2026-12-25"},"zero_data_retention":{"quote":"ZDR is available only on Enterprise plans.","url":["https://docs.browserbase.com/account/enterprise/zero-data-retention.md"],"checked":"2026-12-25","origin":"web-fetch-2026-12-25"}}')
  AND (SELECT COUNT(*) FROM tool_tier_facts x WHERE x.tool_id = tools.id) = 1
) THEN 'ok' ELSE 'FAIL' END AS result;
SELECT 'firecrawl.dev' AS check_name, CASE WHEN EXISTS (SELECT 1 FROM tools WHERE tools.name IS 'Firecrawl'
  AND tools.domain IS 'firecrawl.dev'
  AND tools.compliance_status IS 'unrated'
  AND tools.summary IS 'Policy unclear: no page read says whether customer data trains AI models. Firecrawl''s privacy policy (revised 26 December 2024) lists this among its uses of your information: "To determine how to improve our product;" It doesn''t say whether that includes training. Of zero data retention, its security page says: "It is available on Enterprise plans and must be enabled for your team."'
  AND tools.data_retention IS NULL
  AND tools.trains_on_user_data IS NULL
  AND tools.gdpr_mentioned IS NULL
  AND tools.opt_out_available IS NULL
  AND tools.source_urls IS '["https://www.firecrawl.dev/privacy-policy","https://docs.firecrawl.dev/security.md"]'
  AND tools.verified IS 1
  AND tools.auto_published IS 0
  AND tools.shared_domain IS 0
  AND tools.sourced_from_archive IS 0
  AND tools.manual_override IS 1
  AND tools.last_checked_at IS '2026-12-25T11:30:00.000Z'
  AND EXISTS (SELECT 1 FROM tool_policy_facts f WHERE f.tool_id = tools.id AND f.trains_by_default IS 'unclear'
  AND f.opt_out_method IS NULL
  AND f.opt_out_url IS NULL
  AND f.opt_out_available_on IS 'unclear'
  AND f.retention_period IS NULL
  AND f.retention_days IS NULL
  AND f.zero_data_retention_offered IS 'unclear'
  AND f.business_plan_differs IS 'unclear'
  AND f.business_plan_note IS NULL
  AND f.source_url IS 'https://www.firecrawl.dev/privacy-policy'
  AND f.last_verified_at IS '2026-12-25'
  AND f.evidence IS '{}')
  AND EXISTS (SELECT 1 FROM tool_tier_facts x WHERE x.tool_id = tools.id AND x.tier IS 'api_sdk'
  AND x.trains_by_default IS 'unclear'
  AND x.opt_out_available IS 'unclear'
  AND x.zero_data_retention IS 'enterprise_only'
  AND x.dpa_available IS 'unclear'
  AND x.eu_data_residency IS 'no'
  AND x.opt_out_method IS NULL
  AND x.opt_out_url IS NULL
  AND x.retention_days IS NULL
  AND x.retention_note IS NULL
  AND x.dpa_url IS NULL
  AND x.source_url IS 'https://docs.firecrawl.dev/security.md'
  AND x.last_verified_at IS '2026-12-25'
  AND x.evidence IS '{"zero_data_retention":{"quote":"It is available on Enterprise plans and must be enabled for your team.","url":["https://docs.firecrawl.dev/security.md"],"checked":"2026-12-25","origin":"web-fetch-2026-12-25"},"eu_data_residency":{"quote":"Firecrawl does not offer EU data residency.","url":["https://docs.firecrawl.dev/security.md"],"checked":"2026-12-25","origin":"web-fetch-2026-12-25"}}')
  AND (SELECT COUNT(*) FROM tool_tier_facts x WHERE x.tool_id = tools.id) = 1
) THEN 'ok' ELSE 'FAIL' END AS result;
SELECT 'exa.ai' AS check_name, CASE WHEN EXISTS (SELECT 1 FROM tools WHERE tools.name IS 'Exa'
  AND tools.domain IS 'exa.ai'
  AND tools.compliance_status IS 'not_compliant'
  AND tools.summary IS 'Rated on use under Exa''s public privacy policy (updated 29 June 2026), which says of search queries: "Query Data is used to improve our products and technology, including by training and fine-tuning models". No opt-out is described. Business customers may have other terms: "This Privacy Policy does not apply to content or other information that we process on behalf of customers" of its business offerings. Exa doesn''t say whether zero data retention (Growth and Enterprise) stops training.'
  AND tools.data_retention IS NULL
  AND tools.trains_on_user_data IS 1
  AND tools.gdpr_mentioned IS NULL
  AND tools.opt_out_available IS 0
  AND tools.source_urls IS '["https://exa.ai/privacy-policy","https://exa.ai/docs/admin/security/zero-data-retention.md"]'
  AND tools.verified IS 1
  AND tools.auto_published IS 0
  AND tools.shared_domain IS 0
  AND tools.sourced_from_archive IS 0
  AND tools.manual_override IS 1
  AND tools.last_checked_at IS '2026-12-25T11:30:00.000Z'
  AND EXISTS (SELECT 1 FROM tool_policy_facts f WHERE f.tool_id = tools.id AND f.trains_by_default IS 'yes'
  AND f.opt_out_method IS 'None found'
  AND f.opt_out_url IS NULL
  AND f.opt_out_available_on IS 'none'
  AND f.retention_period IS NULL
  AND f.retention_days IS NULL
  AND f.zero_data_retention_offered IS 'yes'
  AND f.business_plan_differs IS 'unclear'
  AND f.business_plan_note IS NULL
  AND f.source_url IS 'https://exa.ai/privacy-policy'
  AND f.last_verified_at IS '2026-12-25'
  AND f.evidence IS '{"trains_by_default":{"quote":"Query Data is used to improve our products and technology, including by training and fine-tuning models","url":["https://exa.ai/privacy-policy"],"checked":"2026-12-25","origin":"web-fetch-2026-12-25"},"zero_data_retention_offered":{"quote":"Zero Data Retention (ZDR) is available on Growth and Enterprise plans and enabled per team.","url":["https://exa.ai/docs/admin/security/zero-data-retention.md"],"checked":"2026-12-25","origin":"web-fetch-2026-12-25"}}')
  AND (SELECT COUNT(*) FROM tool_tier_facts x WHERE x.tool_id = tools.id) = 0
) THEN 'ok' ELSE 'FAIL' END AS result;
SELECT 'tavily.com' AS check_name, CASE WHEN EXISTS (SELECT 1 FROM tools WHERE tools.name IS 'Tavily'
  AND tools.domain IS 'tavily.com'
  AND tools.compliance_status IS 'not_compliant'
  AND tools.summary IS 'Tavily''s terms (updated 4 May 2026) let it and its AI providers use input "submitted to the AI Functionality and Outputs generated by the AI Functionality for purposes of training," and more. Its privacy policy adds: "we may use certain portions of your query data to improve our responses to future queries." No general opt-out is described. Under GDPR you can object to that second use: "you can submit your objection via email to support@tavily.com." Signed contracts can override this.'
  AND tools.data_retention IS NULL
  AND tools.trains_on_user_data IS 1
  AND tools.gdpr_mentioned IS 1
  AND tools.opt_out_available IS 0
  AND tools.source_urls IS '["https://www.tavily.com/terms","https://www.tavily.com/privacy"]'
  AND tools.verified IS 1
  AND tools.auto_published IS 0
  AND tools.shared_domain IS 0
  AND tools.sourced_from_archive IS 0
  AND tools.manual_override IS 1
  AND tools.last_checked_at IS '2026-12-25T11:30:00.000Z'
  AND EXISTS (SELECT 1 FROM tool_policy_facts f WHERE f.tool_id = tools.id AND f.trains_by_default IS 'yes'
  AND f.opt_out_method IS 'None found'
  AND f.opt_out_url IS NULL
  AND f.opt_out_available_on IS 'none'
  AND f.retention_period IS NULL
  AND f.retention_days IS NULL
  AND f.zero_data_retention_offered IS 'unclear'
  AND f.business_plan_differs IS 'unclear'
  AND f.business_plan_note IS NULL
  AND f.source_url IS 'https://www.tavily.com/terms'
  AND f.last_verified_at IS '2026-12-25'
  AND f.evidence IS '{"trains_by_default":{"quote":"submitted to the AI Functionality and Outputs generated by the AI Functionality for purposes of training,","url":["https://www.tavily.com/terms"],"checked":"2026-12-25","origin":"web-fetch-2026-12-25"}}')
  AND (SELECT COUNT(*) FROM tool_tier_facts x WHERE x.tool_id = tools.id) = 0
) THEN 'ok' ELSE 'FAIL' END AS result;
SELECT 'portkey.ai' AS check_name, CASE WHEN EXISTS (SELECT 1 FROM tools WHERE tools.name IS 'Portkey'
  AND tools.domain IS 'portkey.ai'
  AND tools.compliance_status IS 'unrated'
  AND tools.summary IS 'Policy unclear: no page read says whether customer data trains AI models. Portkey''s privacy policy (updated 9 September 2023) says: "We process your information to provide, improve, and administer our Services". Its data processing agreement also lets it use personal data to "provide, maintain, or improve the quality of the services." Neither mentions training, and no opt-out is described. Its documentation could not be read.'
  AND tools.data_retention IS NULL
  AND tools.trains_on_user_data IS NULL
  AND tools.gdpr_mentioned IS 1
  AND tools.opt_out_available IS NULL
  AND tools.source_urls IS '["https://portkey.ai/privacy-policy","https://portkey.ai/dpa"]'
  AND tools.verified IS 1
  AND tools.auto_published IS 0
  AND tools.shared_domain IS 0
  AND tools.sourced_from_archive IS 0
  AND tools.manual_override IS 1
  AND tools.last_checked_at IS '2026-12-25T11:30:00.000Z'
  AND EXISTS (SELECT 1 FROM tool_policy_facts f WHERE f.tool_id = tools.id AND f.trains_by_default IS 'unclear'
  AND f.opt_out_method IS NULL
  AND f.opt_out_url IS NULL
  AND f.opt_out_available_on IS 'unclear'
  AND f.retention_period IS NULL
  AND f.retention_days IS NULL
  AND f.zero_data_retention_offered IS 'unclear'
  AND f.business_plan_differs IS 'unclear'
  AND f.business_plan_note IS NULL
  AND f.source_url IS 'https://portkey.ai/privacy-policy'
  AND f.last_verified_at IS '2026-12-25'
  AND f.evidence IS '{}')
  AND (SELECT COUNT(*) FROM tool_tier_facts x WHERE x.tool_id = tools.id) = 0
) THEN 'ok' ELSE 'FAIL' END AS result;
SELECT 'braintrust.dev' AS check_name, CASE WHEN EXISTS (SELECT 1 FROM tools WHERE tools.name IS 'Braintrust'
  AND tools.domain IS 'braintrust.dev'
  AND tools.compliance_status IS 'compliant'
  AND tools.summary IS 'Braintrust''s data processing agreement (updated 20 November 2026) says: "Braintrust agrees that it will not use any Customer Data to train, develop, or improve artificial intelligence" "or machine learning models, algorithms, or systems." Its terms include that agreement where it applies. The terms themselves, and its privacy notice, don''t mention training.'
  AND tools.data_retention IS NULL
  AND tools.trains_on_user_data IS 0
  AND tools.gdpr_mentioned IS 1
  AND tools.opt_out_available IS 0
  AND tools.source_urls IS '["https://www.braintrust.dev/legal/dpa","https://www.braintrust.dev/legal/terms-of-service"]'
  AND tools.verified IS 1
  AND tools.auto_published IS 0
  AND tools.shared_domain IS 0
  AND tools.sourced_from_archive IS 0
  AND tools.manual_override IS 1
  AND tools.last_checked_at IS '2026-12-25T11:30:00.000Z'
  AND EXISTS (SELECT 1 FROM tool_policy_facts f WHERE f.tool_id = tools.id AND f.trains_by_default IS 'no'
  AND f.opt_out_method IS 'Not applicable (does not train by default)'
  AND f.opt_out_url IS NULL
  AND f.opt_out_available_on IS 'not_applicable'
  AND f.retention_period IS NULL
  AND f.retention_days IS NULL
  AND f.zero_data_retention_offered IS 'unclear'
  AND f.business_plan_differs IS 'unclear'
  AND f.business_plan_note IS NULL
  AND f.source_url IS 'https://www.braintrust.dev/legal/dpa'
  AND f.last_verified_at IS '2026-12-25'
  AND f.evidence IS '{"trains_by_default":{"quote":"Braintrust agrees that it will not use any Customer Data to train, develop, or improve artificial intelligence […] or machine learning models, algorithms, or systems.","url":["https://www.braintrust.dev/legal/dpa"],"checked":"2026-12-25","origin":"web-fetch-2026-12-25"}}')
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
  AND x.dpa_url IS 'https://www.braintrust.dev/legal/dpa'
  AND x.source_url IS 'https://www.braintrust.dev/legal/dpa'
  AND x.last_verified_at IS '2026-12-25'
  AND x.evidence IS '{"trains_by_default":{"quote":"Braintrust agrees that it will not use any Customer Data to train, develop, or improve artificial intelligence […] or machine learning models, algorithms, or systems.","url":["https://www.braintrust.dev/legal/dpa"],"checked":"2026-12-25","origin":"web-fetch-2026-12-25"},"opt_out_available":{"quote":"Braintrust agrees that it will not use any Customer Data to train, develop, or improve artificial intelligence […] or machine learning models, algorithms, or systems.","url":["https://www.braintrust.dev/legal/dpa"],"checked":"2026-12-25","origin":"web-fetch-2026-12-25"},"dpa_available":{"quote":"A Data Processing Addendum (DPA) is incorporated by reference where applicable","url":["https://www.braintrust.dev/legal/terms-of-service"],"checked":"2026-12-25","origin":"web-fetch-2026-12-25"},"dpa_url":{"quote":"Braintrust agrees that it will not use any Customer Data to train, develop, or improve artificial intelligence","url":["https://www.braintrust.dev/legal/dpa"],"checked":"2026-12-25","origin":"web-fetch-2026-12-25"}}')
  AND (SELECT COUNT(*) FROM tool_tier_facts x WHERE x.tool_id = tools.id) = 1
) THEN 'ok' ELSE 'FAIL' END AS result;
SELECT 'arize.com' AS check_name, CASE WHEN EXISTS (SELECT 1 FROM tools WHERE tools.name IS 'Arize AI'
  AND tools.domain IS 'arize.com'
  AND tools.compliance_status IS 'unrated'
  AND tools.summary IS 'Policy unclear: Arize rules out training for its AI features, but not for the traces and logs you send it. Its privacy policy (updated 11 August 2026) says: "We do not use your inputs to AI-powered features to train our models unless you separately consent to such use." For customer data in general, its terms allow use "to maintain, provide, enhance, and improve the Application and the Services", without saying whether that includes training.'
  AND tools.data_retention IS NULL
  AND tools.trains_on_user_data IS NULL
  AND tools.gdpr_mentioned IS 1
  AND tools.opt_out_available IS NULL
  AND tools.source_urls IS '["https://arize.com/privacy-policy/","https://arize.com/terms-of-service/"]'
  AND tools.verified IS 1
  AND tools.auto_published IS 0
  AND tools.shared_domain IS 0
  AND tools.sourced_from_archive IS 0
  AND tools.manual_override IS 1
  AND tools.last_checked_at IS '2026-12-25T11:30:00.000Z'
  AND EXISTS (SELECT 1 FROM tool_policy_facts f WHERE f.tool_id = tools.id AND f.trains_by_default IS 'unclear'
  AND f.opt_out_method IS NULL
  AND f.opt_out_url IS NULL
  AND f.opt_out_available_on IS 'unclear'
  AND f.retention_period IS NULL
  AND f.retention_days IS NULL
  AND f.zero_data_retention_offered IS 'unclear'
  AND f.business_plan_differs IS 'unclear'
  AND f.business_plan_note IS NULL
  AND f.source_url IS 'https://arize.com/privacy-policy/'
  AND f.last_verified_at IS '2026-12-25'
  AND f.evidence IS '{}')
  AND (SELECT COUNT(*) FROM tool_tier_facts x WHERE x.tool_id = tools.id) = 0
) THEN 'ok' ELSE 'FAIL' END AS result;
SELECT 'krea.ai' AS check_name, CASE WHEN EXISTS (SELECT 1 FROM tools WHERE tools.name IS 'Krea'
  AND tools.domain IS 'krea.ai'
  AND tools.compliance_status IS 'unrated'
  AND tools.summary IS 'Policy unclear for Free and individual paid plans: no page read says whether their prompts, uploads or images train AI models. Krea''s privacy policy lists only "Improving the Services, including testing, research, internal analytics and product development." Business plans are different: "Krea commits that it will NOT use your Inputs or Outputs to train its AI models or algorithms." Krea says the same of Enterprise.'
  AND tools.data_retention IS NULL
  AND tools.trains_on_user_data IS NULL
  AND tools.gdpr_mentioned IS 1
  AND tools.opt_out_available IS NULL
  AND tools.source_urls IS '["https://www.krea.ai/business-terms","https://www.krea.ai/privacy-policy"]'
  AND tools.verified IS 1
  AND tools.auto_published IS 0
  AND tools.shared_domain IS 0
  AND tools.sourced_from_archive IS 0
  AND tools.manual_override IS 1
  AND tools.last_checked_at IS '2026-12-25T11:30:00.000Z'
  AND EXISTS (SELECT 1 FROM tool_policy_facts f WHERE f.tool_id = tools.id AND f.trains_by_default IS 'unclear'
  AND f.opt_out_method IS NULL
  AND f.opt_out_url IS NULL
  AND f.opt_out_available_on IS 'unclear'
  AND f.retention_period IS NULL
  AND f.retention_days IS NULL
  AND f.zero_data_retention_offered IS 'unclear'
  AND f.business_plan_differs IS 'unclear'
  AND f.business_plan_note IS NULL
  AND f.source_url IS 'https://www.krea.ai/business-terms'
  AND f.last_verified_at IS '2026-12-25'
  AND f.evidence IS '{}')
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
  AND x.source_url IS 'https://www.krea.ai/business-terms'
  AND x.last_verified_at IS '2026-12-25'
  AND x.evidence IS '{"trains_by_default":{"quote":"Krea commits that it will NOT use your Inputs or Outputs to train its AI models or algorithms.","url":["https://www.krea.ai/business-terms"],"checked":"2026-12-25","origin":"web-fetch-2026-12-25"},"opt_out_available":{"quote":"Krea commits that it will NOT use your Inputs or Outputs to train its AI models or algorithms.","url":["https://www.krea.ai/business-terms"],"checked":"2026-12-25","origin":"web-fetch-2026-12-25"}}')
  AND (SELECT COUNT(*) FROM tool_tier_facts x WHERE x.tool_id = tools.id) = 1
) THEN 'ok' ELSE 'FAIL' END AS result;
SELECT 'framer.com' AS check_name, CASE WHEN EXISTS (SELECT 1 FROM tools WHERE tools.name IS 'Framer'
  AND tools.domain IS 'framer.com'
  AND tools.compliance_status IS 'compliant_with_caveats'
  AND tools.summary IS 'Rated on non-Enterprise plans. Framer''s AI Notice (effective 12 November 2026) says: "Unless AI model training is disabled in the applicable Workspace settings, Customers on a non-Enterprise plan grant Framer a worldwide, non-exclusive license to use their Inputs and Outputs to train and improve Framer''s AI models." Turning it off only covers use from then on. Enterprise is excluded: "Framer will not use the Inputs or Outputs of Customers on an Enterprise plan to train Framer''s AI models."'
  AND tools.data_retention IS NULL
  AND tools.trains_on_user_data IS 1
  AND tools.gdpr_mentioned IS 1
  AND tools.opt_out_available IS 1
  AND tools.source_urls IS '["https://www.framer.com/legal/ai-notice/"]'
  AND tools.verified IS 1
  AND tools.auto_published IS 0
  AND tools.shared_domain IS 0
  AND tools.sourced_from_archive IS 0
  AND tools.manual_override IS 1
  AND tools.last_checked_at IS '2026-12-25T11:30:00.000Z'
  AND EXISTS (SELECT 1 FROM tool_policy_facts f WHERE f.tool_id = tools.id AND f.trains_by_default IS 'yes'
  AND f.opt_out_method IS 'Turn off AI model training in Workspace settings'
  AND f.opt_out_url IS NULL
  AND f.opt_out_available_on IS 'free'
  AND f.retention_period IS NULL
  AND f.retention_days IS NULL
  AND f.zero_data_retention_offered IS 'unclear'
  AND f.business_plan_differs IS 'yes'
  AND f.business_plan_note IS 'Enterprise: inputs and outputs not used to train Framer''s AI models'
  AND f.source_url IS 'https://www.framer.com/legal/ai-notice/'
  AND f.last_verified_at IS '2026-12-25'
  AND f.evidence IS '{"trains_by_default":{"quote":"Unless AI model training is disabled in the applicable Workspace settings, Customers on a non-Enterprise plan grant Framer a worldwide, non-exclusive license to use their Inputs and Outputs to train and improve Framer''s AI models.","url":["https://www.framer.com/legal/ai-notice/"],"checked":"2026-12-25","origin":"web-fetch-2026-12-25"},"opt_out_method":{"quote":"Unless AI model training is disabled in the applicable Workspace settings, Customers on a non-Enterprise plan grant Framer a worldwide, non-exclusive license to use their Inputs and Outputs to train and improve Framer''s AI models. […] Where AI training is disabled in the applicable Workspace settings, Framer will not use Inputs or Outputs from that Workspace to train Framer''s AI models going forward.","url":["https://www.framer.com/legal/ai-notice/"],"checked":"2026-12-25","origin":"web-fetch-2026-12-25"},"opt_out_available_on":{"quote":"Unless AI model training is disabled in the applicable Workspace settings, Customers on a non-Enterprise plan grant Framer a worldwide, non-exclusive license to use their Inputs and Outputs to train and improve Framer''s AI models.","url":["https://www.framer.com/legal/ai-notice/"],"checked":"2026-12-25","origin":"web-fetch-2026-12-25"},"business_plan_differs":{"quote":"Framer will not use the Inputs or Outputs of Customers on an Enterprise plan to train Framer''s AI models.","url":["https://www.framer.com/legal/ai-notice/"],"checked":"2026-12-25","origin":"web-fetch-2026-12-25"},"business_plan_note":{"quote":"Framer will not use the Inputs or Outputs of Customers on an Enterprise plan to train Framer''s AI models.","url":["https://www.framer.com/legal/ai-notice/"],"checked":"2026-12-25","origin":"web-fetch-2026-12-25"}}')
  AND EXISTS (SELECT 1 FROM tool_tier_facts x WHERE x.tool_id = tools.id AND x.tier IS 'consumer_free'
  AND x.trains_by_default IS 'yes'
  AND x.opt_out_available IS 'yes'
  AND x.zero_data_retention IS 'unclear'
  AND x.dpa_available IS 'unclear'
  AND x.eu_data_residency IS 'unclear'
  AND x.opt_out_method IS 'Turn off AI model training in Workspace settings'
  AND x.opt_out_url IS NULL
  AND x.retention_days IS NULL
  AND x.retention_note IS NULL
  AND x.dpa_url IS NULL
  AND x.source_url IS 'https://www.framer.com/legal/ai-notice/'
  AND x.last_verified_at IS '2026-12-25'
  AND x.evidence IS '{"trains_by_default":{"quote":"Unless AI model training is disabled in the applicable Workspace settings, Customers on a non-Enterprise plan grant Framer a worldwide, non-exclusive license to use their Inputs and Outputs to train and improve Framer''s AI models.","url":["https://www.framer.com/legal/ai-notice/"],"checked":"2026-12-25","origin":"web-fetch-2026-12-25"},"opt_out_available":{"quote":"Unless AI model training is disabled in the applicable Workspace settings, Customers on a non-Enterprise plan grant Framer a worldwide, non-exclusive license to use their Inputs and Outputs to train and improve Framer''s AI models. […] Where AI training is disabled in the applicable Workspace settings, Framer will not use Inputs or Outputs from that Workspace to train Framer''s AI models going forward.","url":["https://www.framer.com/legal/ai-notice/"],"checked":"2026-12-25","origin":"web-fetch-2026-12-25"},"opt_out_method":{"quote":"Unless AI model training is disabled in the applicable Workspace settings, Customers on a non-Enterprise plan grant Framer a worldwide, non-exclusive license to use their Inputs and Outputs to train and improve Framer''s AI models. […] Where AI training is disabled in the applicable Workspace settings, Framer will not use Inputs or Outputs from that Workspace to train Framer''s AI models going forward.","url":["https://www.framer.com/legal/ai-notice/"],"checked":"2026-12-25","origin":"web-fetch-2026-12-25"}}')
  AND EXISTS (SELECT 1 FROM tool_tier_facts x WHERE x.tool_id = tools.id AND x.tier IS 'paid_personal'
  AND x.trains_by_default IS 'yes'
  AND x.opt_out_available IS 'yes'
  AND x.zero_data_retention IS 'unclear'
  AND x.dpa_available IS 'unclear'
  AND x.eu_data_residency IS 'unclear'
  AND x.opt_out_method IS 'Turn off AI model training in Workspace settings'
  AND x.opt_out_url IS NULL
  AND x.retention_days IS NULL
  AND x.retention_note IS NULL
  AND x.dpa_url IS NULL
  AND x.source_url IS 'https://www.framer.com/legal/ai-notice/'
  AND x.last_verified_at IS '2026-12-25'
  AND x.evidence IS '{"trains_by_default":{"quote":"Unless AI model training is disabled in the applicable Workspace settings, Customers on a non-Enterprise plan grant Framer a worldwide, non-exclusive license to use their Inputs and Outputs to train and improve Framer''s AI models.","url":["https://www.framer.com/legal/ai-notice/"],"checked":"2026-12-25","origin":"web-fetch-2026-12-25"},"opt_out_available":{"quote":"Unless AI model training is disabled in the applicable Workspace settings, Customers on a non-Enterprise plan grant Framer a worldwide, non-exclusive license to use their Inputs and Outputs to train and improve Framer''s AI models. […] Where AI training is disabled in the applicable Workspace settings, Framer will not use Inputs or Outputs from that Workspace to train Framer''s AI models going forward.","url":["https://www.framer.com/legal/ai-notice/"],"checked":"2026-12-25","origin":"web-fetch-2026-12-25"},"opt_out_method":{"quote":"Unless AI model training is disabled in the applicable Workspace settings, Customers on a non-Enterprise plan grant Framer a worldwide, non-exclusive license to use their Inputs and Outputs to train and improve Framer''s AI models. […] Where AI training is disabled in the applicable Workspace settings, Framer will not use Inputs or Outputs from that Workspace to train Framer''s AI models going forward.","url":["https://www.framer.com/legal/ai-notice/"],"checked":"2026-12-25","origin":"web-fetch-2026-12-25"}}')
  AND (SELECT COUNT(*) FROM tool_tier_facts x WHERE x.tool_id = tools.id) = 2
) THEN 'ok' ELSE 'FAIL' END AS result;
SELECT 'clickup.com' AS check_name, CASE WHEN EXISTS (SELECT 1 FROM tools WHERE tools.name IS 'ClickUp'
  AND tools.domain IS 'clickup.com'
  AND tools.compliance_status IS 'unrated'
  AND tools.summary IS 'Policy unclear: ClickUp rules out training by its AI partners, but no page read says whether ClickUp trains its own models. Its security page says: "ClickUp''s AI partners are prohibited from using your data for training their models." Its terms (effective 27 June 2025) say "we may access Content to determine how we can improve our Service", without mentioning training. No opt-out is described.'
  AND tools.data_retention IS NULL
  AND tools.trains_on_user_data IS NULL
  AND tools.gdpr_mentioned IS 1
  AND tools.opt_out_available IS NULL
  AND tools.source_urls IS '["https://clickup.com/security","https://clickup.com/terms"]'
  AND tools.verified IS 1
  AND tools.auto_published IS 0
  AND tools.shared_domain IS 0
  AND tools.sourced_from_archive IS 0
  AND tools.manual_override IS 1
  AND tools.last_checked_at IS '2026-12-25T11:30:00.000Z'
  AND EXISTS (SELECT 1 FROM tool_policy_facts f WHERE f.tool_id = tools.id AND f.trains_by_default IS 'unclear'
  AND f.opt_out_method IS NULL
  AND f.opt_out_url IS NULL
  AND f.opt_out_available_on IS 'unclear'
  AND f.retention_period IS NULL
  AND f.retention_days IS NULL
  AND f.zero_data_retention_offered IS 'unclear'
  AND f.business_plan_differs IS 'unclear'
  AND f.business_plan_note IS NULL
  AND f.source_url IS 'https://clickup.com/security'
  AND f.last_verified_at IS '2026-12-25'
  AND f.evidence IS '{}')
  AND EXISTS (SELECT 1 FROM tool_tier_facts x WHERE x.tool_id = tools.id AND x.tier IS 'business_team'
  AND x.trains_by_default IS 'unclear'
  AND x.opt_out_available IS 'unclear'
  AND x.zero_data_retention IS 'unclear'
  AND x.dpa_available IS 'unclear'
  AND x.eu_data_residency IS 'enterprise_only'
  AND x.opt_out_method IS NULL
  AND x.opt_out_url IS NULL
  AND x.retention_days IS NULL
  AND x.retention_note IS NULL
  AND x.dpa_url IS NULL
  AND x.source_url IS 'https://clickup.com/security'
  AND x.last_verified_at IS '2026-12-25'
  AND x.evidence IS '{"eu_data_residency":{"quote":"ClickUp customers who are on the Enterprise Plan have the option to host their core Workspace data in ClickUp’s US, European,","url":["https://clickup.com/security"],"checked":"2026-12-25","origin":"web-fetch-2026-12-25"}}')
  AND (SELECT COUNT(*) FROM tool_tier_facts x WHERE x.tool_id = tools.id) = 1
) THEN 'ok' ELSE 'FAIL' END AS result;
SELECT 'airtable.com' AS check_name, CASE WHEN EXISTS (SELECT 1 FROM tools WHERE tools.name IS 'Airtable'
  AND tools.domain IS 'airtable.com'
  AND tools.compliance_status IS 'compliant'
  AND tools.summary IS 'Airtable''s AI Terms (updated 23 July 2026) say: "Airtable will not use, or permit the Third-Party AI Providers or others to use, Input, Output, or any other Customer Data to train generative artificial intelligence models." That covers generative models only. On Free, Team, Pro and Plus plans, AI providers may keep inputs and outputs for up to 30 days for safety checks. On Business and Enterprise Scale, they don''t keep them.'
  AND tools.data_retention IS NULL
  AND tools.trains_on_user_data IS 0
  AND tools.gdpr_mentioned IS 1
  AND tools.opt_out_available IS 0
  AND tools.source_urls IS '["https://www.airtable.com/company/ai-terms"]'
  AND tools.verified IS 1
  AND tools.auto_published IS 0
  AND tools.shared_domain IS 0
  AND tools.sourced_from_archive IS 0
  AND tools.manual_override IS 1
  AND tools.last_checked_at IS '2026-12-25T11:30:00.000Z'
  AND EXISTS (SELECT 1 FROM tool_policy_facts f WHERE f.tool_id = tools.id AND f.trains_by_default IS 'no'
  AND f.opt_out_method IS 'Not applicable (does not train by default)'
  AND f.opt_out_url IS NULL
  AND f.opt_out_available_on IS 'not_applicable'
  AND f.retention_period IS 'AI providers may keep inputs and outputs for up to 30 days on Free, Team, Pro and Plus plans'
  AND f.retention_days IS 30
  AND f.zero_data_retention_offered IS 'unclear'
  AND f.business_plan_differs IS 'yes'
  AND f.business_plan_note IS 'Business and Enterprise Scale: AI providers don''t keep inputs or outputs'
  AND f.source_url IS 'https://www.airtable.com/company/ai-terms'
  AND f.last_verified_at IS '2026-12-25'
  AND f.evidence IS '{"trains_by_default":{"quote":"Airtable will not use, or permit the Third-Party AI Providers or others to use, Input, Output, or any other Customer Data to train generative artificial intelligence models.","url":["https://www.airtable.com/company/ai-terms"],"checked":"2026-12-25","origin":"web-fetch-2026-12-25"},"retention_period":{"quote":"Third-Party AI Providers may retain Input and Output for up to thirty (30) days for the purpose of safety and compliance moderation","url":["https://www.airtable.com/company/ai-terms"],"checked":"2026-12-25","origin":"web-fetch-2026-12-25"},"retention_days":{"quote":"Third-Party AI Providers may retain Input and Output for up to thirty (30) days for the purpose of safety and compliance moderation","url":["https://www.airtable.com/company/ai-terms"],"checked":"2026-12-25","origin":"web-fetch-2026-12-25"},"business_plan_differs":{"quote":"Third-Party AI Providers will not (a) log Input or Output for human review, or (b) save or retain Input or Output.","url":["https://www.airtable.com/company/ai-terms"],"checked":"2026-12-25","origin":"web-fetch-2026-12-25"},"business_plan_note":{"quote":"Third-Party AI Providers will not (a) log Input or Output for human review, or (b) save or retain Input or Output.","url":["https://www.airtable.com/company/ai-terms"],"checked":"2026-12-25","origin":"web-fetch-2026-12-25"}}')
  AND EXISTS (SELECT 1 FROM tool_tier_facts x WHERE x.tool_id = tools.id AND x.tier IS 'consumer_free'
  AND x.trains_by_default IS 'no'
  AND x.opt_out_available IS 'not_applicable'
  AND x.zero_data_retention IS 'unclear'
  AND x.dpa_available IS 'unclear'
  AND x.eu_data_residency IS 'unclear'
  AND x.opt_out_method IS NULL
  AND x.opt_out_url IS NULL
  AND x.retention_days IS 30
  AND x.retention_note IS 'AI providers may keep inputs and outputs for up to 30 days'
  AND x.dpa_url IS NULL
  AND x.source_url IS 'https://www.airtable.com/company/ai-terms'
  AND x.last_verified_at IS '2026-12-25'
  AND x.evidence IS '{"trains_by_default":{"quote":"Airtable will not use, or permit the Third-Party AI Providers or others to use, Input, Output, or any other Customer Data to train generative artificial intelligence models.","url":["https://www.airtable.com/company/ai-terms"],"checked":"2026-12-25","origin":"web-fetch-2026-12-25"},"opt_out_available":{"quote":"Airtable will not use, or permit the Third-Party AI Providers or others to use, Input, Output, or any other Customer Data to train generative artificial intelligence models.","url":["https://www.airtable.com/company/ai-terms"],"checked":"2026-12-25","origin":"web-fetch-2026-12-25"},"retention_days":{"quote":"Third-Party AI Providers may retain Input and Output for up to thirty (30) days for the purpose of safety and compliance moderation","url":["https://www.airtable.com/company/ai-terms"],"checked":"2026-12-25","origin":"web-fetch-2026-12-25"},"retention_note":{"quote":"Third-Party AI Providers may retain Input and Output for up to thirty (30) days for the purpose of safety and compliance moderation","url":["https://www.airtable.com/company/ai-terms"],"checked":"2026-12-25","origin":"web-fetch-2026-12-25"}}')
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
  AND x.source_url IS 'https://www.airtable.com/company/ai-terms'
  AND x.last_verified_at IS '2026-12-25'
  AND x.evidence IS '{"trains_by_default":{"quote":"Airtable will not use, or permit the Third-Party AI Providers or others to use, Input, Output, or any other Customer Data to train generative artificial intelligence models.","url":["https://www.airtable.com/company/ai-terms"],"checked":"2026-12-25","origin":"web-fetch-2026-12-25"},"opt_out_available":{"quote":"Airtable will not use, or permit the Third-Party AI Providers or others to use, Input, Output, or any other Customer Data to train generative artificial intelligence models.","url":["https://www.airtable.com/company/ai-terms"],"checked":"2026-12-25","origin":"web-fetch-2026-12-25"}}')
  AND (SELECT COUNT(*) FROM tool_tier_facts x WHERE x.tool_id = tools.id) = 2
) THEN 'ok' ELSE 'FAIL' END AS result;
SELECT 'one card per domain' AS check_name, CASE WHEN (
  SELECT COUNT(*) FROM tools WHERE lower(domain) IN ('atlassian.com', 'www.atlassian.com', 'loom.com', 'www.loom.com', 'coderabbit.ai', 'www.coderabbit.ai', 'cognition.ai', 'www.cognition.ai', 'augmentcode.com', 'www.augmentcode.com', 'e2b.dev', 'www.e2b.dev', 'browserbase.com', 'www.browserbase.com', 'firecrawl.dev', 'www.firecrawl.dev', 'exa.ai', 'www.exa.ai', 'tavily.com', 'www.tavily.com', 'portkey.ai', 'www.portkey.ai', 'braintrust.dev', 'www.braintrust.dev', 'arize.com', 'www.arize.com', 'krea.ai', 'www.krea.ai', 'framer.com', 'www.framer.com', 'clickup.com', 'www.clickup.com', 'airtable.com', 'www.airtable.com')
) = 17 THEN 'ok' ELSE 'FAIL' END AS result;
SELECT 'changelog' AS check_name, CASE WHEN (
  SELECT COUNT(DISTINCT t.id) FROM compliance_changelog c JOIN tools t ON t.id = c.tool_id
  WHERE t.domain IN ('atlassian.com', 'loom.com', 'coderabbit.ai', 'cognition.ai', 'augmentcode.com', 'e2b.dev', 'browserbase.com', 'firecrawl.dev', 'exa.ai', 'tavily.com', 'portkey.ai', 'braintrust.dev', 'arize.com', 'krea.ai', 'framer.com', 'clickup.com', 'airtable.com') AND c.old_status IS NULL AND c.new_status = t.compliance_status
) = 17 THEN 'ok' ELSE 'FAIL' END AS result;

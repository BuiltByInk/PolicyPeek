-- Read-only. Run after apply.sql. Every result must be 'ok'.
SELECT 'cards' AS check_name, CASE WHEN (
  SELECT COUNT(*) FROM tools WHERE (manual_override = 1 AND id = (SELECT id FROM tools WHERE domain = 'rev.com' AND shared_domain = 0
    AND compliance_status IS 'not_compliant'
    AND trains_on_user_data IS 1
    AND opt_out_available IS 0
    AND json(source_urls) = json('["https://www.rev.com/legal/terms","https://www.rev.com/legal/privacy"]')
    AND last_checked_at IS '2026-12-27T11:30:00.000Z'
    AND auto_published IS 0
    AND summary IS 'Rated on the Free plan. Rev''s terms (updated 16 December 2026) say: "If you subscribe to any of Rev’s speech-to-text services, your Customer Content will be analyzed by our ASR models and other Rev artificial intelligence models and may be used for continuous training of those models." They also say "Customer Content will not be used for any generative AI model training." No opt-out from the speech model training was found in the terms or privacy policy.'))
  OR (manual_override = 1 AND id = (SELECT id FROM tools WHERE domain = 'harvey.ai' AND shared_domain = 0
    AND compliance_status IS 'compliant'
    AND trains_on_user_data IS 0
    AND opt_out_available IS 0
    AND json(source_urls) = json('["https://www.harvey.ai/legal/platform-agreement","https://www.harvey.ai/legal/privacy-policy"]')
    AND last_checked_at IS '2026-12-27T11:30:00.000Z'
    AND auto_published IS 0
    AND summary IS 'Harvey''s platform agreement (updated 9 January 2026) says: "Harvey will not train any AI models using Your Content or Customer Data. Subprocessors will not train any AI models using Your Content or Customer Data." Its privacy policy says it does use "publicly available information (for example, judgments, decisions, public filings, etc.,) to develop, train, and improve our AI platform".'))
  OR (manual_override = 1 AND id = (SELECT id FROM tools WHERE domain = 'invideo.io' AND shared_domain = 0
    AND compliance_status IS 'compliant_with_caveats'
    AND trains_on_user_data IS 1
    AND opt_out_available IS 1
    AND json(source_urls) = json('["https://invideo.io/privacy-policy/"]')
    AND last_checked_at IS '2026-12-27T11:30:00.000Z'
    AND auto_published IS 0
    AND summary IS 'InVideo''s privacy policy (effective 19 November 2026) says it and its affiliates "may use your User Data" to "research, train, fine-tune, evaluate and otherwise develop and improve artificial intelligence and machine-learning models". In the EEA and UK this happens "only if you have turned on model training in your privacy settings". "Everywhere else, you can stop these uses at any time by turning off model training in your privacy settings, or by deleting your account." The choice does not cover training of its safety and moderation systems, or models already trained.'))
  OR (manual_override = 1 AND id = (SELECT id FROM tools WHERE domain = 'synthesia.io' AND shared_domain = 0
    AND compliance_status IS 'compliant'
    AND trains_on_user_data IS 0
    AND opt_out_available IS 0
    AND json(source_urls) = json('["https://www.synthesia.io/ai-governance","https://www.synthesia.io/legal/customer-terms-of-service"]')
    AND last_checked_at IS '2026-12-27T11:30:00.000Z'
    AND auto_published IS 0
    AND summary IS 'Rated on the free Basic plan. Synthesia''s AI governance page says: "Synthesia does not use customer data, including inputs or outputs, to pre-train its AI components and any processing of customer data that requires, or results in, the fine-tuning of AI components is based on the written instructions of customers". Its customer terms say it will "not use or process Customer Data for any purpose without Customer’s prior written instructions". Information about how you use the service may be used to improve it.'))
  OR (manual_override = 1 AND id = (SELECT id FROM tools WHERE domain = 'dust.tt' AND shared_domain = 0
    AND compliance_status IS 'compliant'
    AND trains_on_user_data IS 0
    AND opt_out_available IS 0
    AND json(source_urls) = json('["https://dust.tt/home/security","https://docs.dust.tt/docs/user-documentation/getting-started/faq/general-questions/how-does-dust-handle-user-data.md","https://dust.tt/home/platform-privacy"]')
    AND last_checked_at IS '2026-12-27T11:30:00.000Z'
    AND auto_published IS 0
    AND summary IS 'Dust''s security page says: "Your data is never used to train models." Its help pages say: "Dust doesn''t use your prompts or company data to train models." Its platform privacy policy lists "machine learning" among its internal development purposes, and says model providers "are prohibited from using any customer and personal data for model training".'))
  OR (manual_override = 1 AND id = (SELECT id FROM tools WHERE domain = 'supabase.com' AND shared_domain = 0
    AND compliance_status IS 'compliant'
    AND trains_on_user_data IS 0
    AND opt_out_available IS 0
    AND json(source_urls) = json('["https://supabase.com/terms","https://supabase.com/privacy"]')
    AND last_checked_at IS '2026-12-27T11:30:00.000Z'
    AND auto_published IS 0
    AND summary IS 'Rated on the Free plan. Supabase''s Terms of Service, which set no plan limit on this, say: "To the extent Supabase utilizes artificial intelligence to provide features to Customer via the Services, and in Supabase''s provision of the AI Tools, Supabase will not use, nor allow any third-party to use, Customer Data, Customer''s AI Input, or any AI Output to train, fine-tune, or otherwise improve any artificial intelligence or machine learning model, without Customer''s prior written consent." The privacy notice says queries to its AI tool are collected to improve the service, and does not mention model training.'))
  OR (manual_override = 1 AND id = (SELECT id FROM tools WHERE domain = 'cohere.com' AND shared_domain = 0
    AND compliance_status IS 'not_compliant'
    AND trains_on_user_data IS 1
    AND opt_out_available IS 0
    AND json(source_urls) = json('["https://cohere.com/privacy","https://cohere.com/enterprise-data-commitments"]')
    AND last_checked_at IS '2026-12-27T11:30:00.000Z'
    AND auto_published IS 0
    AND summary IS 'Rated on the free trial account. Cohere''s privacy policy (last updated 1 May 2026) says of trial users'' inputs and outputs: "We may use this input and output data to conduct research and development. This includes analyzing usage trends and using inputs/outputs to improve the performance and safety of Cohere Products." Its legal bases table says: "Analyzing usage patterns and using Trial or Research User Inputs/Outputs to improve the performance and safety of our AI models." No opt-out for trial accounts was found. Paid accounts differ: "You can opt out from your prompts and generations being used to train Cohere models in your dashboard settings at any time."'))
  OR (manual_override = 1 AND id = (SELECT id FROM tools WHERE domain = 'databricks.com' AND shared_domain = 0
    AND compliance_status IS 'not_compliant'
    AND trains_on_user_data IS 1
    AND opt_out_available IS 0
    AND json(source_urls) = json('["https://www.databricks.com/legal/databricks-free-edition","https://www.databricks.com/legal/service-specific-terms","https://www.databricks.com/legal/mcsa"]')
    AND last_checked_at IS '2026-12-27T11:30:00.000Z'
    AND auto_published IS 0
    AND summary IS 'Rated on Databricks Free Edition. Its terms grant Databricks a "perpetual, irrevocable, and worldwide license" to your content, and say: "This license allows us to do things such as operate and improve the Free Edition Services and other services, develop new technologies and services, train and improve AI models, market our products and services, and customize the services for you." No opt-out was found in those terms. Paid plans differ. Their terms (last updated 14 July 2026) say: "Databricks shall not use Customer Content, Inputs, or Outputs to train, re-train, or fine-tune GenAI Models that Databricks makes available for use by third parties."'))
  OR (manual_override = 1 AND id = (SELECT id FROM tools WHERE domain = 'replit.com' AND shared_domain = 0
    AND compliance_status IS 'not_compliant'
    AND trains_on_user_data IS 1
    AND opt_out_available IS 0
    AND json(source_urls) = json('["https://docs.replit.com/legal-and-security-info/model-improvement.md"]')
    AND last_checked_at IS '2026-12-27T11:30:00.000Z'
    AND auto_published IS 0
    AND summary IS 'Rated on the free plan. Replit''s model improvement page says: "We use content you provide, including your prompts, instructions, context, and responses generated for you, to help develop and improve our models and AI features." The page names no exception for free accounts. It offers an opt-out, but says: "This control is available to Pro users." For Enterprise it says: "For Enterprise users, Replit does not use customer content to train its models."'))
) = 9 THEN 'ok' ELSE 'FAIL' END AS result
UNION ALL
SELECT 'facts' AS check_name, CASE WHEN (
  SELECT COUNT(*) FROM tool_policy_facts f JOIN tools t ON t.id = f.tool_id
  WHERE (json_extract(f.evidence, '$.trains_by_default.origin') IN ('dev-catalog-deepening-2026-12-27:updated:manual-0', 'dev-catalog-deepening-2026-12-27:updated:manual-1') OR json_extract(f.evidence, '$.trains_by_default.origin') IN ('dev-catalog-deepening-2026-12-27:created:manual-0', 'dev-catalog-deepening-2026-12-27:created:manual-1'))
    AND length(json_extract(f.evidence, '$.trains_by_default.quote')) > 0
    AND ((t.domain = 'rev.com' AND f.trains_by_default IS 'yes'
    AND f.opt_out_method IS 'None found'
    AND f.opt_out_url IS NULL
    AND f.opt_out_available_on IS 'none'
    AND f.business_plan_differs IS 'unclear'
    AND f.business_plan_note IS NULL
    AND f.source_url IS 'https://www.rev.com/legal/terms'
    AND f.last_verified_at IS '2026-12-27'
    AND f.retention_period IS 'Call recordings and transcripts kept for 12 months'
    AND f.retention_days IS 365
    AND f.zero_data_retention_offered IS 'unclear')
  OR (t.domain = 'harvey.ai' AND f.trains_by_default IS 'no'
    AND f.opt_out_method IS 'Not applicable (does not train by default)'
    AND f.opt_out_url IS NULL
    AND f.opt_out_available_on IS 'not_applicable'
    AND f.business_plan_differs IS 'unclear'
    AND f.business_plan_note IS NULL
    AND f.source_url IS 'https://www.harvey.ai/legal/platform-agreement'
    AND f.last_verified_at IS '2026-12-27'
    AND f.retention_period IS NULL
    AND f.retention_days IS NULL
    AND f.zero_data_retention_offered IS 'unclear')
  OR (t.domain = 'invideo.io' AND f.trains_by_default IS 'yes'
    AND f.opt_out_method IS 'Turn off model training in privacy settings. Already off by default in the EEA and UK'
    AND f.opt_out_url IS 'https://invideo.io/privacy-policy/'
    AND f.opt_out_available_on IS 'free'
    AND f.business_plan_differs IS 'yes'
    AND f.business_plan_note IS 'Business and Enterprise plans are not used for training unless the workspace owner consents'
    AND f.source_url IS 'https://invideo.io/privacy-policy/'
    AND f.last_verified_at IS '2026-12-27'
    AND f.retention_period IS NULL
    AND f.retention_days IS NULL
    AND f.zero_data_retention_offered IS 'unclear')
  OR (t.domain = 'synthesia.io' AND f.trains_by_default IS 'no'
    AND f.opt_out_method IS 'Not applicable (does not train by default)'
    AND f.opt_out_url IS NULL
    AND f.opt_out_available_on IS 'not_applicable'
    AND f.business_plan_differs IS 'unclear'
    AND f.business_plan_note IS NULL
    AND f.source_url IS 'https://www.synthesia.io/ai-governance'
    AND f.last_verified_at IS '2026-12-27'
    AND f.retention_period IS NULL
    AND f.retention_days IS NULL
    AND f.zero_data_retention_offered IS 'unclear')
  OR (t.domain = 'dust.tt' AND f.trains_by_default IS 'no'
    AND f.opt_out_method IS 'Not applicable (does not train by default)'
    AND f.opt_out_url IS NULL
    AND f.opt_out_available_on IS 'not_applicable'
    AND f.business_plan_differs IS 'unclear'
    AND f.business_plan_note IS NULL
    AND f.source_url IS 'https://dust.tt/home/security'
    AND f.last_verified_at IS '2026-12-27'
    AND f.retention_period IS NULL
    AND f.retention_days IS NULL
    AND f.zero_data_retention_offered IS 'unclear')
  OR (t.domain = 'supabase.com' AND f.trains_by_default IS 'no'
    AND f.opt_out_method IS 'Not applicable (does not train by default)'
    AND f.opt_out_url IS NULL
    AND f.opt_out_available_on IS 'not_applicable'
    AND f.business_plan_differs IS 'unclear'
    AND f.business_plan_note IS NULL
    AND f.source_url IS 'https://supabase.com/terms'
    AND f.last_verified_at IS '2026-12-27'
    AND f.retention_period IS NULL
    AND f.retention_days IS NULL
    AND f.zero_data_retention_offered IS 'unclear')
  OR (t.domain = 'cohere.com' AND f.trains_by_default IS 'yes'
    AND f.opt_out_method IS 'Paid accounts only: Settings > Data Controls, set the toggle to Off'
    AND f.opt_out_url IS NULL
    AND f.opt_out_available_on IS 'paid'
    AND f.business_plan_differs IS 'yes'
    AND f.business_plan_note IS 'Paid accounts can opt out of training in the dashboard'
    AND f.source_url IS 'https://cohere.com/privacy'
    AND f.last_verified_at IS '2026-12-27'
    AND f.retention_period IS NULL
    AND f.retention_days IS NULL
    AND f.zero_data_retention_offered IS 'unclear')
  OR (t.domain = 'databricks.com' AND f.trains_by_default IS 'yes'
    AND f.opt_out_method IS 'None found'
    AND f.opt_out_url IS NULL
    AND f.opt_out_available_on IS 'none'
    AND f.business_plan_differs IS 'yes'
    AND f.business_plan_note IS 'Paid plans: customer content is not used to train generative AI models offered to third parties'
    AND f.source_url IS 'https://www.databricks.com/legal/databricks-free-edition'
    AND f.last_verified_at IS '2026-12-27'
    AND f.retention_period IS NULL
    AND f.retention_days IS NULL
    AND f.zero_data_retention_offered IS 'unclear')
  OR (t.domain = 'replit.com' AND f.trains_by_default IS 'yes'
    AND f.opt_out_method IS 'Pro plan only: Settings > Personalization, opt out of Model Improvement'
    AND f.opt_out_url IS 'https://replit.com/settings/personalization'
    AND f.opt_out_available_on IS 'paid'
    AND f.business_plan_differs IS 'yes'
    AND f.business_plan_note IS 'Pro users can opt out. Enterprise content is not used to train Replit''s models'
    AND f.source_url IS 'https://docs.replit.com/legal-and-security-info/model-improvement.md'
    AND f.last_verified_at IS '2026-12-27'
    AND f.retention_period IS NULL
    AND f.retention_days IS NULL
    AND f.zero_data_retention_offered IS 'unclear'))
) = 9 THEN 'ok' ELSE 'FAIL' END AS result
UNION ALL
SELECT 'changelog' AS check_name, CASE WHEN (
  SELECT COUNT(DISTINCT t.domain) FROM compliance_changelog c JOIN tools t ON t.id = c.tool_id
  WHERE (t.domain = 'rev.com' AND c.old_status = 'compliant' AND c.new_status = 'not_compliant')
  OR (t.domain = 'harvey.ai' AND c.old_status = 'not_compliant' AND c.new_status = 'compliant')
  OR (t.domain = 'invideo.io' AND c.old_status = 'not_compliant' AND c.new_status = 'compliant_with_caveats')
  OR (t.domain = 'synthesia.io' AND c.old_status = 'unrated' AND c.new_status = 'compliant')
  OR (t.domain = 'dust.tt' AND c.old_status = 'not_compliant' AND c.new_status = 'compliant')
  OR (t.domain = 'supabase.com' AND c.old_status = 'not_compliant' AND c.new_status = 'compliant')
  OR (t.domain = 'cohere.com' AND c.old_status = 'compliant' AND c.new_status = 'not_compliant')
  OR (t.domain = 'databricks.com' AND c.old_status = 'unrated' AND c.new_status = 'not_compliant')
  OR (t.domain = 'replit.com' AND c.old_status = 'unrated' AND c.new_status = 'not_compliant')
) = 9 THEN 'ok' ELSE 'FAIL' END AS result
UNION ALL
SELECT 'tier_rows' AS check_name, CASE WHEN (
  (SELECT COUNT(*) FROM tool_tier_facts
  WHERE EXISTS (SELECT 1 FROM json_each(tool_tier_facts.evidence) e WHERE json_extract(e.value, '$.origin') = 'dev-catalog-deepening-2026-12-27:tier') AND ((tool_id = (SELECT id FROM tools WHERE domain = 'rev.com') AND tier IS 'consumer_free'
    AND trains_by_default IS 'yes'
    AND opt_out_available IS 'unclear'
    AND source_url IS 'https://www.rev.com/legal/terms'
    AND last_verified_at IS '2026-12-27')
  OR (tool_id = (SELECT id FROM tools WHERE domain = 'invideo.io') AND tier IS 'consumer_free'
    AND trains_by_default IS 'yes'
    AND opt_out_available IS 'yes'
    AND opt_out_method IS 'Turn off model training in privacy settings. Already off by default in the EEA and UK'
    AND source_url IS 'https://invideo.io/privacy-policy/'
    AND last_verified_at IS '2026-12-27')
  OR (tool_id = (SELECT id FROM tools WHERE domain = 'synthesia.io') AND tier IS 'consumer_free'
    AND trains_by_default IS 'no'
    AND opt_out_available IS 'not_applicable'
    AND source_url IS 'https://www.synthesia.io/ai-governance'
    AND last_verified_at IS '2026-12-27')
  OR (tool_id = (SELECT id FROM tools WHERE domain = 'dust.tt') AND tier IS 'business_team'
    AND trains_by_default IS 'no'
    AND opt_out_available IS 'not_applicable'
    AND eu_data_residency IS 'yes'
    AND source_url IS 'https://dust.tt/home/security'
    AND last_verified_at IS '2026-12-27')
  OR (tool_id = (SELECT id FROM tools WHERE domain = 'replit.com') AND tier IS 'consumer_free'
    AND trains_by_default IS 'yes'
    AND opt_out_available IS 'no'
    AND source_url IS 'https://docs.replit.com/legal-and-security-info/model-improvement.md'
    AND last_verified_at IS '2026-12-27')
  OR (tool_id = (SELECT id FROM tools WHERE domain = 'replit.com') AND tier IS 'paid_personal'
    AND trains_by_default IS 'yes'
    AND opt_out_available IS 'no'
    AND source_url IS 'https://docs.replit.com/legal-and-security-info/model-improvement.md'
    AND last_verified_at IS '2026-12-27')
  OR (tool_id = (SELECT id FROM tools WHERE domain = 'supabase.com') AND tier IS 'consumer_free'
    AND trains_by_default IS 'no'
    AND opt_out_available IS 'not_applicable'
    AND dpa_available IS 'yes'
    AND eu_data_residency IS 'yes'
    AND source_url IS 'https://supabase.com/terms'
    AND last_verified_at IS '2026-12-27')
  OR (tool_id = (SELECT id FROM tools WHERE domain = 'cohere.com') AND tier IS 'consumer_free'
    AND trains_by_default IS 'yes'
    AND opt_out_available IS 'unclear'
    AND source_url IS 'https://cohere.com/privacy'
    AND last_verified_at IS '2026-12-27')
  OR (tool_id = (SELECT id FROM tools WHERE domain = 'cohere.com') AND tier IS 'business_team'
    AND trains_by_default IS 'yes'
    AND opt_out_available IS 'yes'
    AND opt_out_method IS 'Cohere dashboard > Settings > Data Controls: set the toggle to Off'
    AND zero_data_retention IS 'enterprise_only'
    AND retention_days IS 30
    AND retention_note IS 'Applies to logged prompts and generations. Legal, contract and abuse exceptions apply, and training data may be kept separately.'
    AND dpa_available IS 'yes'
    AND dpa_url IS 'https://cohere.com/dpa'
    AND source_url IS 'https://cohere.com/saas-agreement'
    AND last_verified_at IS '2026-12-27')
  OR (tool_id = (SELECT id FROM tools WHERE domain = 'databricks.com') AND tier IS 'consumer_free'
    AND trains_by_default IS 'yes'
    AND opt_out_available IS 'unclear'
    AND source_url IS 'https://www.databricks.com/legal/databricks-free-edition'
    AND last_verified_at IS '2026-12-27')
  OR (tool_id = (SELECT id FROM tools WHERE domain = 'databricks.com') AND tier IS 'business_team'
    AND trains_by_default IS 'unclear'
    AND opt_out_available IS 'unclear'
    AND dpa_available IS 'yes'
    AND source_url IS 'https://www.databricks.com/legal/mcsa'
    AND last_verified_at IS '2026-12-27')
  OR (tool_id = (SELECT id FROM tools WHERE domain = 'coderabbit.ai') AND tier IS 'business_team'
    AND trains_by_default IS 'no'
    AND opt_out_available IS 'not_applicable'
    AND dpa_available IS 'yes'
    AND dpa_url IS 'https://www.coderabbit.ai/dpa'
    AND source_url IS 'https://www.coderabbit.ai/legal/msa'
    AND last_verified_at IS '2026-12-27')
  OR (tool_id = (SELECT id FROM tools WHERE domain = 'github.com') AND tier IS 'business_team'
    AND trains_by_default IS 'no'
    AND opt_out_available IS 'not_applicable'
    AND dpa_available IS 'yes'
    AND source_url IS 'https://github.com/customer-terms/github-copilot-product-specific-terms'
    AND last_verified_at IS '2026-12-27')
  OR (tool_id = (SELECT id FROM tools WHERE domain = 'deepseek.com') AND tier IS 'api_sdk'
    AND trains_by_default IS 'unclear'
    AND opt_out_available IS 'unclear'
    AND eu_data_residency IS 'no'
    AND source_url IS 'https://cdn.deepseek.com/policies/en-US/deepseek-privacy-policy.html'
    AND last_verified_at IS '2026-12-27')
  OR (tool_id = (SELECT id FROM tools WHERE domain = 'e2b.dev') AND tier IS 'api_sdk'
    AND trains_by_default IS 'unclear'
    AND opt_out_available IS 'unclear'
    AND dpa_available IS 'yes'
    AND source_url IS 'https://e2b.dev/security'
    AND last_verified_at IS '2026-12-27')
  OR (tool_id = (SELECT id FROM tools WHERE domain = 'portkey.ai') AND tier IS 'api_sdk'
    AND trains_by_default IS 'unclear'
    AND opt_out_available IS 'unclear'
    AND dpa_available IS 'yes'
    AND dpa_url IS 'https://portkey.ai/dpa'
    AND source_url IS 'https://portkey.ai/dpa'
    AND last_verified_at IS '2026-12-27')
  OR (tool_id = (SELECT id FROM tools WHERE domain = 'arize.com') AND tier IS 'consumer_free'
    AND trains_by_default IS 'unclear'
    AND opt_out_available IS 'unclear'
    AND eu_data_residency IS 'yes'
    AND source_url IS 'https://arize.com/docs/ax/security-and-settings/compliance/data-regions'
    AND last_verified_at IS '2026-12-27')
  OR (tool_id = (SELECT id FROM tools WHERE domain = 'arize.com') AND tier IS 'business_team'
    AND trains_by_default IS 'unclear'
    AND opt_out_available IS 'unclear'
    AND eu_data_residency IS 'yes'
    AND source_url IS 'https://arize.com/docs/ax/security-and-settings/compliance/data-regions'
    AND last_verified_at IS '2026-12-27')
  OR (tool_id = (SELECT id FROM tools WHERE domain = 'qodo.ai') AND tier IS 'business_team'
    AND trains_by_default IS 'unclear'
    AND opt_out_available IS 'unclear'
    AND dpa_available IS 'enterprise_only'
    AND source_url IS 'https://www.qodo.ai/pricing/'
    AND last_verified_at IS '2026-12-27')
  OR (tool_id = (SELECT id FROM tools WHERE domain = 'datadoghq.com') AND tier IS 'business_team'
    AND trains_by_default IS 'unclear'
    AND opt_out_available IS 'unclear'
    AND dpa_available IS 'yes'
    AND dpa_url IS 'https://www.datadoghq.com/legal/data-processing-addendum/'
    AND eu_data_residency IS 'yes'
    AND source_url IS 'https://www.datadoghq.com/legal/msa/'
    AND last_verified_at IS '2026-12-27')
  OR (tool_id = (SELECT id FROM tools WHERE domain = 'snowflake.com') AND tier IS 'business_team'
    AND trains_by_default IS 'unclear'
    AND opt_out_available IS 'unclear'
    AND eu_data_residency IS 'yes'
    AND source_url IS 'https://docs.snowflake.com/en/user-guide/intro-regions'
    AND last_verified_at IS '2026-12-27')))
  + (SELECT COUNT(*) FROM tool_tier_facts
  WHERE EXISTS (SELECT 1 FROM json_each(tool_tier_facts.evidence) e WHERE json_extract(e.value, '$.origin') = 'dev-catalog-deepening-2026-12-27:tier-filled') AND ((tier = 'consumer_free' AND tool_id = (SELECT id FROM tools WHERE domain = 'elevenlabs.io')
    AND trains_by_default IS 'yes'
    AND opt_out_available IS 'yes'
    AND opt_out_method IS 'Turn off "Improve the models for everyone" under Terms and privacy > Data use'
    AND opt_out_url IS NULL
    AND zero_data_retention IS 'unclear'
    AND retention_days IS NULL
    AND retention_note IS NULL
    AND dpa_available IS 'unclear'
    AND dpa_url IS NULL
    AND eu_data_residency IS 'no'
    AND source_url IS 'https://elevenlabs.io/terms-of-use'
    AND last_verified_at IS '2026-12-24')
  OR (tier = 'paid_personal' AND tool_id = (SELECT id FROM tools WHERE domain = 'elevenlabs.io')
    AND trains_by_default IS 'yes'
    AND opt_out_available IS 'yes'
    AND opt_out_method IS 'Turn off "Improve the models for everyone" under Terms and privacy > Data use'
    AND opt_out_url IS NULL
    AND zero_data_retention IS 'unclear'
    AND retention_days IS NULL
    AND retention_note IS NULL
    AND dpa_available IS 'unclear'
    AND dpa_url IS NULL
    AND eu_data_residency IS 'no'
    AND source_url IS 'https://elevenlabs.io/terms-of-use'
    AND last_verified_at IS '2026-12-24')
  OR (tier = 'business_team' AND tool_id = (SELECT id FROM tools WHERE domain = 'elevenlabs.io')
    AND trains_by_default IS 'yes'
    AND opt_out_available IS 'yes'
    AND opt_out_method IS 'Turn off "Improve the models for everyone" under Terms and privacy > Data use. Off by default on Enterprise'
    AND opt_out_url IS NULL
    AND zero_data_retention IS 'enterprise_only'
    AND retention_days IS NULL
    AND retention_note IS NULL
    AND dpa_available IS 'yes'
    AND dpa_url IS NULL
    AND eu_data_residency IS 'enterprise_only'
    AND source_url IS 'https://elevenlabs.io/docs/help-center/legal/is-my-data-used-to-improve-eleven-labs-ai-models'
    AND last_verified_at IS '2026-12-24')
  OR (tier = 'api_sdk' AND tool_id = (SELECT id FROM tools WHERE domain = 'elevenlabs.io')
    AND trains_by_default IS 'yes'
    AND opt_out_available IS 'yes'
    AND opt_out_method IS 'Turn off "Improve the models for everyone" under Terms and privacy > Data use'
    AND opt_out_url IS NULL
    AND zero_data_retention IS 'enterprise_only'
    AND retention_days IS NULL
    AND retention_note IS NULL
    AND dpa_available IS 'unclear'
    AND dpa_url IS NULL
    AND eu_data_residency IS 'enterprise_only'
    AND source_url IS 'https://elevenlabs.io/terms-of-use'
    AND last_verified_at IS '2026-12-24')
  OR (tier = 'paid_personal' AND tool_id = (SELECT id FROM tools WHERE domain = 'supabase.com')
    AND trains_by_default IS 'no'
    AND opt_out_available IS 'not_applicable'
    AND opt_out_method IS NULL
    AND opt_out_url IS NULL
    AND zero_data_retention IS 'unclear'
    AND retention_days IS NULL
    AND retention_note IS NULL
    AND dpa_available IS 'yes'
    AND dpa_url IS NULL
    AND eu_data_residency IS 'yes'
    AND source_url IS 'https://supabase.com/terms'
    AND last_verified_at IS '2026-12-24')
  OR (tier = 'business_team' AND tool_id = (SELECT id FROM tools WHERE domain = 'supabase.com')
    AND trains_by_default IS 'no'
    AND opt_out_available IS 'not_applicable'
    AND opt_out_method IS NULL
    AND opt_out_url IS NULL
    AND zero_data_retention IS 'unclear'
    AND retention_days IS NULL
    AND retention_note IS NULL
    AND dpa_available IS 'yes'
    AND dpa_url IS NULL
    AND eu_data_residency IS 'yes'
    AND source_url IS 'https://supabase.com/terms'
    AND last_verified_at IS '2026-12-24')
  OR (tier = 'consumer_free' AND tool_id = (SELECT id FROM tools WHERE domain = 'deepseek.com')
    AND trains_by_default IS 'yes'
    AND opt_out_available IS 'yes'
    AND opt_out_method IS 'Turn off "Improve the model for everyone"'
    AND opt_out_url IS NULL
    AND zero_data_retention IS 'unclear'
    AND retention_days IS NULL
    AND retention_note IS NULL
    AND dpa_available IS 'unclear'
    AND dpa_url IS NULL
    AND eu_data_residency IS 'no'
    AND source_url IS 'https://cdn.deepseek.com/policies/en-US/deepseek-terms-of-use.html'
    AND last_verified_at IS '2026-12-24')
  OR (tier = 'business_team' AND tool_id = (SELECT id FROM tools WHERE domain = 'huggingface.co')
    AND trains_by_default IS 'unclear'
    AND opt_out_available IS 'unclear'
    AND opt_out_method IS NULL
    AND opt_out_url IS NULL
    AND zero_data_retention IS 'unclear'
    AND retention_days IS NULL
    AND retention_note IS NULL
    AND dpa_available IS 'enterprise_only'
    AND dpa_url IS NULL
    AND eu_data_residency IS 'yes'
    AND source_url IS 'https://huggingface.co/docs/hub/storage-regions'
    AND last_verified_at IS '2026-12-25')
  OR (tier = 'api_sdk' AND tool_id = (SELECT id FROM tools WHERE domain = 'firecrawl.dev')
    AND trains_by_default IS 'unclear'
    AND opt_out_available IS 'unclear'
    AND opt_out_method IS NULL
    AND opt_out_url IS NULL
    AND zero_data_retention IS 'enterprise_only'
    AND retention_days IS NULL
    AND retention_note IS NULL
    AND dpa_available IS 'yes'
    AND dpa_url IS NULL
    AND eu_data_residency IS 'no'
    AND source_url IS 'https://docs.firecrawl.dev/security.md'
    AND last_verified_at IS '2026-12-25')))
) = 30 THEN 'ok' ELSE 'FAIL' END AS result
UNION ALL
SELECT 'free_tier_matches_card' AS check_name, CASE WHEN (
  SELECT COUNT(*) FROM tool_tier_facts f JOIN tools t ON t.id = f.tool_id
  WHERE t.domain IN ('rev.com', 'harvey.ai', 'invideo.io', 'synthesia.io', 'dust.tt', 'supabase.com', 'cohere.com', 'databricks.com', 'replit.com') AND f.tier = 'consumer_free'
    AND t.compliance_status IS NOT CASE
      WHEN f.trains_by_default = 'no' THEN 'compliant'
      WHEN f.trains_by_default = 'yes' AND f.opt_out_available = 'yes' THEN 'compliant_with_caveats'
      WHEN f.trains_by_default = 'yes' THEN 'not_compliant'
      ELSE 'unrated' END
) = 0 THEN 'ok' ELSE 'FAIL' END AS result;

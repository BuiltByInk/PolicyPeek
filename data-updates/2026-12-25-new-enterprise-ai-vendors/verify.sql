-- Read-only. Run after apply.sql. Every result must be 'ok'.
SELECT 'linear.app' AS check_name, CASE WHEN EXISTS (
  SELECT t.id FROM tools t JOIN tool_policy_facts f ON f.tool_id = t.id
  WHERE t.name IS 'Linear'
    AND t.domain IS 'linear.app'
    AND t.compliance_status IS 'compliant'
    AND t.summary IS 'Linear''s AI Addendum, which sets no plan limit on this (effective 13 November 2026), says "Linear will not use Customer Data, including Prompts or Outputs, to train, fine-tune, or otherwise improve" its own AI models. It also says Linear''s agreements with AI providers "require that Customer Data not be used by such providers to train such providers’ own AI models". Aggregated and anonymised service data is treated separately: Linear''s terms leave it free to use.'
    AND t.data_retention IS 'We retain Personal Data about you for as long as you have an open account with us'
    AND t.trains_on_user_data IS 0
    AND t.gdpr_mentioned IS 1
    AND t.opt_out_available IS 0
    AND t.source_urls IS '["https://linear.app/legal/ai-addendum","https://linear.app/privacy","https://linear.app/terms"]'
    AND t.verified IS 1
    AND t.auto_published IS 0
    AND t.shared_domain IS 0
    AND t.sourced_from_archive IS 0
    AND t.last_checked_at IS '2026-12-25T08:00:00.000Z'
    AND t.manual_override IS 1
    AND f.trains_by_default IS 'no'
    AND f.opt_out_method IS 'Not applicable (does not train by default)'
    AND f.opt_out_url IS NULL
    AND f.opt_out_available_on IS 'not_applicable'
    AND f.retention_period IS NULL
    AND f.retention_days IS NULL
    AND f.zero_data_retention_offered IS 'unclear'
    AND f.business_plan_differs IS 'unclear'
    AND f.business_plan_note IS NULL
    AND f.source_url IS 'https://linear.app/legal/ai-addendum'
    AND f.last_verified_at IS '2026-12-25'
    AND f.evidence IS '{"trains_by_default":{"quote":"Linear will not use Customer Data, including Prompts or Outputs, to train, fine-tune, or otherwise improve","url":["https://linear.app/legal/ai-addendum"],"checked":"2026-12-25","origin":"web-fetch-2026-12-25"}}'
) THEN 'ok' ELSE 'FAIL' END AS result;
SELECT 'vercel.com' AS check_name, CASE WHEN EXISTS (
  SELECT t.id FROM tools t JOIN tool_policy_facts f ON f.tool_id = t.id
  WHERE t.name IS 'Vercel'
    AND t.domain IS 'vercel.com'
    AND t.compliance_status IS 'shared_domain_unverified'
    AND t.summary IS 'Policy text is shared across multiple company products — not verified as specific to this tool.'
    AND t.data_retention IS NULL
    AND t.trains_on_user_data IS 1
    AND t.gdpr_mentioned IS NULL
    AND t.opt_out_available IS 1
    AND t.source_urls IS '["https://vercel.com/legal/terms","https://vercel.com/changelog/updates-to-terms-of-service-march-2026"]'
    AND t.verified IS 1
    AND t.auto_published IS 0
    AND t.shared_domain IS 1
    AND t.sourced_from_archive IS 0
    AND t.last_checked_at IS '2026-12-25T08:00:00.000Z'
    AND t.manual_override IS 1
    AND f.trains_by_default IS 'unclear'
    AND f.opt_out_method IS NULL
    AND f.opt_out_url IS NULL
    AND f.opt_out_available_on IS 'unclear'
    AND f.retention_period IS NULL
    AND f.retention_days IS NULL
    AND f.zero_data_retention_offered IS 'unclear'
    AND f.business_plan_differs IS 'unclear'
    AND f.business_plan_note IS NULL
    AND f.source_url IS 'https://vercel.com/legal/terms'
    AND f.last_verified_at IS '2026-12-25'
    AND f.evidence IS '{}'
) THEN 'ok' ELSE 'FAIL' END AS result;
SELECT 'databricks.com' AS check_name, CASE WHEN EXISTS (
  SELECT t.id FROM tools t JOIN tool_policy_facts f ON f.tool_id = t.id
  WHERE t.name IS 'Databricks'
    AND t.domain IS 'databricks.com'
    AND t.compliance_status IS 'unrated'
    AND t.summary IS 'Policy unclear: Databricks rules out one kind of training, but does not say whether it trains its own internal models on customer data. Of its AI assistive features, its trust page says "Databricks does not use data, prompts, or responses submitted to or output from these features" and then "to train generative foundation models that Databricks makes available for use by third parties." Its customer agreement (last updated 20 February 2026) lets it use Usage Data "to develop, improve, operate, and support its products and services." and adds "Usage Data may contain queries entered by an Authorized User but not the results of those queries." No opt-out from training is described.'
    AND t.data_retention IS NULL
    AND t.trains_on_user_data IS NULL
    AND t.gdpr_mentioned IS 1
    AND t.opt_out_available IS NULL
    AND t.source_urls IS '["https://docs.databricks.com/aws/en/databricks-ai/databricks-ai-trust","https://www.databricks.com/legal/mcsa","https://www.databricks.com/legal/privacynotice"]'
    AND t.verified IS 1
    AND t.auto_published IS 0
    AND t.shared_domain IS 0
    AND t.sourced_from_archive IS 0
    AND t.last_checked_at IS '2026-12-25T08:00:00.000Z'
    AND t.manual_override IS 1
    AND f.trains_by_default IS 'unclear'
    AND f.opt_out_method IS NULL
    AND f.opt_out_url IS NULL
    AND f.opt_out_available_on IS 'unclear'
    AND f.retention_period IS NULL
    AND f.retention_days IS NULL
    AND f.zero_data_retention_offered IS 'unclear'
    AND f.business_plan_differs IS 'unclear'
    AND f.business_plan_note IS NULL
    AND f.source_url IS 'https://docs.databricks.com/aws/en/databricks-ai/databricks-ai-trust'
    AND f.last_verified_at IS '2026-12-25'
    AND f.evidence IS '{}'
) THEN 'ok' ELSE 'FAIL' END AS result;
SELECT 'snowflake.com' AS check_name, CASE WHEN EXISTS (
  SELECT t.id FROM tools t JOIN tool_policy_facts f ON f.tool_id = t.id
  WHERE t.name IS 'Snowflake Cortex AI'
    AND t.domain IS 'snowflake.com'
    AND t.compliance_status IS 'unrated'
    AND t.summary IS 'Policy unclear: the pages read do not say whether the questions you type are used for training. Snowflake''s AI overview says: "Snowflake never uses your Customer Data to train models made available to our customer base." Its Cortex Analyst page says: "Cortex Analyst does not train on Customer Data." But that page classes the questions you type as Usage Data, not Customer Data, and neither page says how Usage Data is handled. Snowflake''s AI terms and trust page could not be read.'
    AND t.data_retention IS NULL
    AND t.trains_on_user_data IS NULL
    AND t.gdpr_mentioned IS NULL
    AND t.opt_out_available IS NULL
    AND t.source_urls IS '["https://docs.snowflake.com/en/user-guide/snowflake-cortex/cortex-analyst","https://docs.snowflake.com/en/guides-overview-ai-features"]'
    AND t.verified IS 1
    AND t.auto_published IS 0
    AND t.shared_domain IS 0
    AND t.sourced_from_archive IS 0
    AND t.last_checked_at IS '2026-12-25T08:00:00.000Z'
    AND t.manual_override IS 1
    AND f.trains_by_default IS 'unclear'
    AND f.opt_out_method IS NULL
    AND f.opt_out_url IS NULL
    AND f.opt_out_available_on IS 'unclear'
    AND f.retention_period IS NULL
    AND f.retention_days IS NULL
    AND f.zero_data_retention_offered IS 'unclear'
    AND f.business_plan_differs IS 'unclear'
    AND f.business_plan_note IS NULL
    AND f.source_url IS 'https://docs.snowflake.com/en/user-guide/snowflake-cortex/cortex-analyst'
    AND f.last_verified_at IS '2026-12-25'
    AND f.evidence IS '{}'
) THEN 'ok' ELSE 'FAIL' END AS result;
SELECT 'posthog.com' AS check_name, CASE WHEN EXISTS (
  SELECT t.id FROM tools t JOIN tool_policy_facts f ON f.tool_id = t.id
  WHERE t.name IS 'PostHog'
    AND t.domain IS 'posthog.com'
    AND t.compliance_status IS 'compliant_with_caveats'
    AND t.summary IS 'Rated on US Cloud, where training is on by default. PostHog''s docs say: "Internal AI training is on by default for new organizations on US Cloud and off by default on EU Cloud." and "PostHog does train its own models on anonymized data." You can opt out: "You can opt out at any time via your org settings in PostHog (admin access required)." EU Cloud organisations are not included unless they opt in, and neither are customers whose agreement rules training out, such as a BAA.'
    AND t.data_retention IS NULL
    AND t.trains_on_user_data IS 1
    AND t.gdpr_mentioned IS NULL
    AND t.opt_out_available IS 1
    AND t.source_urls IS '["https://posthog.com/docs/posthog-ai/allow-access","https://posthog.com/docs/posthog-ai/faq","https://posthog.com/blog/training-ai-models"]'
    AND t.verified IS 1
    AND t.auto_published IS 0
    AND t.shared_domain IS 0
    AND t.sourced_from_archive IS 0
    AND t.last_checked_at IS '2026-12-25T08:00:00.000Z'
    AND t.manual_override IS 1
    AND f.trains_by_default IS 'yes'
    AND f.opt_out_method IS 'Organization settings: turn off ''Enable AI training on anonymized data'' (admin access required)'
    AND f.opt_out_url IS NULL
    AND f.opt_out_available_on IS 'unclear'
    AND f.retention_period IS NULL
    AND f.retention_days IS NULL
    AND f.zero_data_retention_offered IS 'no'
    AND f.business_plan_differs IS 'unclear'
    AND f.business_plan_note IS NULL
    AND f.source_url IS 'https://posthog.com/docs/posthog-ai/allow-access'
    AND f.last_verified_at IS '2026-12-25'
    AND f.evidence IS '{"trains_by_default":{"quote":"Internal AI training is on by default for new organizations on US Cloud and off by default on EU Cloud.","url":["https://posthog.com/docs/posthog-ai/allow-access"],"checked":"2026-12-25","origin":"web-fetch-2026-12-25"},"opt_out_method":{"quote":"You can opt out at any time via your org settings in PostHog (admin access required).","url":["https://posthog.com/blog/training-ai-models"],"checked":"2026-12-25","origin":"web-fetch-2026-12-25"},"zero_data_retention_offered":{"quote":"We can''t yet promise zero data retention (ZDR) on our AI features","url":["https://posthog.com/docs/posthog-ai/faq"],"checked":"2026-12-25","origin":"web-fetch-2026-12-25"}}'
) THEN 'ok' ELSE 'FAIL' END AS result;
SELECT 'sentry.io' AS check_name, CASE WHEN EXISTS (
  SELECT t.id FROM tools t JOIN tool_policy_facts f ON f.tool_id = t.id
  WHERE t.name IS 'Sentry'
    AND t.domain IS 'sentry.io'
    AND t.compliance_status IS 'not_compliant'
    AND t.summary IS 'Sentry trains its own models on non-identifying customer data by default, and no opt-out from that is described. For non-identifying data, the table on its data usage page asks "Will this data be used for training Sentry models?" and answers "Yes". Its terms say: "In addition to the rights granted above, Sentry may use Non-Identifying Data for Additional Uses." Identifying data is different and needs your permission: "By default, your data will not be used to train any generative AI models without your permission." Sentry says customer data does not train third-party models.'
    AND t.data_retention IS NULL
    AND t.trains_on_user_data IS 1
    AND t.gdpr_mentioned IS 1
    AND t.opt_out_available IS 0
    AND t.source_urls IS '["https://docs.sentry.io/security-legal-pii/security/ai-ml-policy/","https://sentry.io/terms/"]'
    AND t.verified IS 1
    AND t.auto_published IS 0
    AND t.shared_domain IS 0
    AND t.sourced_from_archive IS 0
    AND t.last_checked_at IS '2026-12-25T08:00:00.000Z'
    AND t.manual_override IS 1
    AND f.trains_by_default IS 'yes'
    AND f.opt_out_method IS 'None found'
    AND f.opt_out_url IS NULL
    AND f.opt_out_available_on IS 'none'
    AND f.retention_period IS NULL
    AND f.retention_days IS NULL
    AND f.zero_data_retention_offered IS 'unclear'
    AND f.business_plan_differs IS 'unclear'
    AND f.business_plan_note IS NULL
    AND f.source_url IS 'https://docs.sentry.io/security-legal-pii/security/ai-ml-policy/'
    AND f.last_verified_at IS '2026-12-25'
    AND f.evidence IS '{"trains_by_default":{"quote":"Non-identifying data […] Will this data be used for training Sentry models? […] Yes","url":["https://docs.sentry.io/security-legal-pii/security/ai-ml-policy/"],"checked":"2026-12-25","origin":"web-fetch-2026-12-25"}}'
) THEN 'ok' ELSE 'FAIL' END AS result;
SELECT 'datadoghq.com' AS check_name, CASE WHEN EXISTS (
  SELECT t.id FROM tools t JOIN tool_policy_facts f ON f.tool_id = t.id
  WHERE t.name IS 'Datadog'
    AND t.domain IS 'datadoghq.com'
    AND t.compliance_status IS 'unrated'
    AND t.summary IS 'Policy unclear: no page read says whether customer data trains AI models. Datadog''s master agreement (last updated 27 July 2023) says: "Customer agrees that Datadog may use aggregated or anonymized Customer Data and Usage Data for any business purpose". Its service terms say: "Datadog will have the right to use Generative AI Service output for quality control and service improvements." Neither mentions model training, and no opt-out is described.'
    AND t.data_retention IS NULL
    AND t.trains_on_user_data IS NULL
    AND t.gdpr_mentioned IS 1
    AND t.opt_out_available IS NULL
    AND t.source_urls IS '["https://www.datadoghq.com/legal/msa/","https://www.datadoghq.com/legal/service-terms/","https://www.datadoghq.com/legal/privacy/"]'
    AND t.verified IS 1
    AND t.auto_published IS 0
    AND t.shared_domain IS 0
    AND t.sourced_from_archive IS 0
    AND t.last_checked_at IS '2026-12-25T08:00:00.000Z'
    AND t.manual_override IS 1
    AND f.trains_by_default IS 'unclear'
    AND f.opt_out_method IS NULL
    AND f.opt_out_url IS NULL
    AND f.opt_out_available_on IS 'unclear'
    AND f.retention_period IS NULL
    AND f.retention_days IS NULL
    AND f.zero_data_retention_offered IS 'unclear'
    AND f.business_plan_differs IS 'unclear'
    AND f.business_plan_note IS NULL
    AND f.source_url IS 'https://www.datadoghq.com/legal/msa/'
    AND f.last_verified_at IS '2026-12-25'
    AND f.evidence IS '{}'
) THEN 'ok' ELSE 'FAIL' END AS result;
SELECT 'vapi.ai' AS check_name, CASE WHEN EXISTS (
  SELECT t.id FROM tools t JOIN tool_policy_facts f ON f.tool_id = t.id
  WHERE t.name IS 'Vapi'
    AND t.domain IS 'vapi.ai'
    AND t.compliance_status IS 'not_compliant'
    AND t.summary IS 'Vapi''s privacy policy (last updated 9 September 2023) says: "Call recordings, transcripts and logs may be retained to help train and improve the AI models". You can turn off call recordings, logs and transcripts for each assistant. Vapi''s docs say: "Select Audio Recording, Logging, and Transcript to enable or disable each artifact." Zero Data Retention goes further: "When ZDR is enabled, we do not store any call data", but "Plan availability depends on your package". Vapi does not describe any of these settings as an opt-out from training, and no other opt-out is described. Its terms (last updated 14 September 2026) add: "We do not share Your Content with third-party services for their independent model training purposes."'
    AND t.data_retention IS 'Retention periods depend on the customer''s configuration and data is deleted on request.'
    AND t.trains_on_user_data IS 1
    AND t.gdpr_mentioned IS 1
    AND t.opt_out_available IS 0
    AND t.source_urls IS '["https://vapi.ai/privacy","https://vapi.ai/terms-of-service","https://docs.vapi.ai/security-and-privacy/zero-data-retention","https://docs.vapi.ai/assistants/call-recording"]'
    AND t.verified IS 1
    AND t.auto_published IS 0
    AND t.shared_domain IS 0
    AND t.sourced_from_archive IS 0
    AND t.last_checked_at IS '2026-12-25T08:00:00.000Z'
    AND t.manual_override IS 1
    AND f.trains_by_default IS 'yes'
    AND f.opt_out_method IS 'None found'
    AND f.opt_out_url IS NULL
    AND f.opt_out_available_on IS 'none'
    AND f.retention_period IS NULL
    AND f.retention_days IS NULL
    AND f.zero_data_retention_offered IS 'yes'
    AND f.business_plan_differs IS 'unclear'
    AND f.business_plan_note IS NULL
    AND f.source_url IS 'https://vapi.ai/privacy'
    AND f.last_verified_at IS '2026-12-25'
    AND f.evidence IS '{"trains_by_default":{"quote":"Call recordings, transcripts and logs may be retained to help train and improve the AI models","url":["https://vapi.ai/privacy"],"checked":"2026-12-25","origin":"web-fetch-2026-12-25"},"zero_data_retention_offered":{"quote":"When ZDR is enabled, we do not store any call data","url":["https://vapi.ai/terms-of-service"],"checked":"2026-12-25","origin":"web-fetch-2026-12-25"}}'
) THEN 'ok' ELSE 'FAIL' END AS result;
SELECT 'retellai.com' AS check_name, CASE WHEN EXISTS (
  SELECT t.id FROM tools t JOIN tool_policy_facts f ON f.tool_id = t.id
  WHERE t.name IS 'Retell AI'
    AND t.domain IS 'retellai.com'
    AND t.compliance_status IS 'not_compliant'
    AND t.summary IS 'Retell''s terms (last updated 25 October 2026) say: "If you do not opt-out of recording, you give Retell AI permission to record calls made using the Service and process communication data (“Communications”) and User Content for offering AI-powered analytics and the development, training, and improvement of artificial intelligence and machine learning models that are included in the Service." They say the data is de-identified and aggregated first. Its privacy policy (last updated 11 December 2026) lists the same use of personal information: "to train the artificial intelligence models that support our Services". The pages read do not say how to opt out of recording, and describe no separate opt-out from training. A separate written agreement can change this.'
    AND t.data_retention IS 'Where we act as a service provider to a customer, our customer determines the retention period.'
    AND t.trains_on_user_data IS 1
    AND t.gdpr_mentioned IS 1
    AND t.opt_out_available IS 0
    AND t.source_urls IS '["https://www.retellai.com/legal/privacy-policy","https://www.retellai.com/legal/terms-of-service"]'
    AND t.verified IS 1
    AND t.auto_published IS 0
    AND t.shared_domain IS 0
    AND t.sourced_from_archive IS 0
    AND t.last_checked_at IS '2026-12-25T08:00:00.000Z'
    AND t.manual_override IS 1
    AND f.trains_by_default IS 'yes'
    AND f.opt_out_method IS 'None found'
    AND f.opt_out_url IS NULL
    AND f.opt_out_available_on IS 'none'
    AND f.retention_period IS NULL
    AND f.retention_days IS NULL
    AND f.zero_data_retention_offered IS 'unclear'
    AND f.business_plan_differs IS 'unclear'
    AND f.business_plan_note IS NULL
    AND f.source_url IS 'https://www.retellai.com/legal/terms-of-service'
    AND f.last_verified_at IS '2026-12-25'
    AND f.evidence IS '{"trains_by_default":{"quote":"If you do not opt-out of recording, you give Retell AI permission to record calls made using the Service and process communication data (“Communications”) and User Content for offering AI-powered analytics and the development, training, and improvement of artificial intelligence and machine learning models that are included in the Service.","url":["https://www.retellai.com/legal/terms-of-service"],"checked":"2026-12-25","origin":"web-fetch-2026-12-25"}}'
) THEN 'ok' ELSE 'FAIL' END AS result;
SELECT 'glean.com' AS check_name, CASE WHEN EXISTS (
  SELECT t.id FROM tools t JOIN tool_policy_facts f ON f.tool_id = t.id
  WHERE t.name IS 'Glean'
    AND t.domain IS 'glean.com'
    AND t.compliance_status IS 'unrated'
    AND t.summary IS 'Policy unclear: the pages read do not say whether Glean trains its own models on customer data. Its service agreement (last updated 17 May 2024) covers OpenAI and Azure OpenAI only, when Glean''s own key is used: "customer data will not be used to inform or train Azure OpenAI/OpenAI''s generative AI model." Glean''s privacy policy "does not apply to your use of our products and services", so it does not settle the question.'
    AND t.data_retention IS NULL
    AND t.trains_on_user_data IS NULL
    AND t.gdpr_mentioned IS 1
    AND t.opt_out_available IS NULL
    AND t.source_urls IS '["https://www.glean.com/website-terms","https://www.glean.com/privacy"]'
    AND t.verified IS 1
    AND t.auto_published IS 0
    AND t.shared_domain IS 0
    AND t.sourced_from_archive IS 0
    AND t.last_checked_at IS '2026-12-25T08:00:00.000Z'
    AND t.manual_override IS 1
    AND f.trains_by_default IS 'unclear'
    AND f.opt_out_method IS NULL
    AND f.opt_out_url IS NULL
    AND f.opt_out_available_on IS 'unclear'
    AND f.retention_period IS NULL
    AND f.retention_days IS NULL
    AND f.zero_data_retention_offered IS 'unclear'
    AND f.business_plan_differs IS 'unclear'
    AND f.business_plan_note IS NULL
    AND f.source_url IS 'https://www.glean.com/website-terms'
    AND f.last_verified_at IS '2026-12-25'
    AND f.evidence IS '{}'
) THEN 'ok' ELSE 'FAIL' END AS result;
SELECT 'qodo.ai' AS check_name, CASE WHEN EXISTS (
  SELECT t.id FROM tools t JOIN tool_policy_facts f ON f.tool_id = t.id
  WHERE t.name IS 'Qodo'
    AND t.domain IS 'qodo.ai'
    AND t.compliance_status IS 'unrated'
    AND t.summary IS 'Policy unclear: Qodo''s own pages contradict each other for Developer and Team plans. Its general terms (last updated 17 February 2025) license Customer Data "to train and improve the Platform’s, the Qodo Models and Services’ performance". Its pricing page answers "Do you train AI models on my code?" with "No. Qodo does not train models on your code." Enterprise plans have separate terms (last updated 7 January 2026): "Qodo shall not use the Customer Data to train, develop, improve or teach any AI model", apart from fine-tuning the customer asks for in writing.'
    AND t.data_retention IS NULL
    AND t.trains_on_user_data IS NULL
    AND t.gdpr_mentioned IS NULL
    AND t.opt_out_available IS NULL
    AND t.source_urls IS '["https://www.qodo.ai/terms/","https://www.qodo.ai/pricing/","https://www.qodo.ai/business-terms-of-service/"]'
    AND t.verified IS 1
    AND t.auto_published IS 0
    AND t.shared_domain IS 0
    AND t.sourced_from_archive IS 0
    AND t.last_checked_at IS '2026-12-25T08:00:00.000Z'
    AND t.manual_override IS 1
    AND f.trains_by_default IS 'unclear'
    AND f.opt_out_method IS NULL
    AND f.opt_out_url IS NULL
    AND f.opt_out_available_on IS 'unclear'
    AND f.retention_period IS NULL
    AND f.retention_days IS NULL
    AND f.zero_data_retention_offered IS 'unclear'
    AND f.business_plan_differs IS 'unclear'
    AND f.business_plan_note IS NULL
    AND f.source_url IS 'https://www.qodo.ai/terms/'
    AND f.last_verified_at IS '2026-12-25'
    AND f.evidence IS '{}'
) THEN 'ok' ELSE 'FAIL' END AS result;
SELECT 'hebbia.com' AS check_name, CASE WHEN EXISTS (
  SELECT t.id FROM tools t JOIN tool_policy_facts f ON f.tool_id = t.id
  WHERE t.name IS 'Hebbia'
    AND t.domain IS 'hebbia.com'
    AND t.compliance_status IS 'compliant'
    AND t.summary IS 'Hebbia''s security page says: "Your documents, prompts, and outputs are never used to train Hebbia''s models or any model provider we work with." Its services agreement (last updated 14 December 2026) says "Hebbia will not use, and will contractually require its third-party AI model providers not to use" customer materials, prompts or outputs "to train or fine-tune any artificial intelligence or machine learning model", unless the customer agrees in writing.'
    AND t.data_retention IS 'Hebbia will delete Customer Materials, Prompts, and Outputs within thirty (30) days after termination'
    AND t.trains_on_user_data IS 0
    AND t.gdpr_mentioned IS 1
    AND t.opt_out_available IS 0
    AND t.source_urls IS '["https://www.hebbia.com/security","https://www.hebbia.com/dpa/","https://www.hebbia.com/privacy"]'
    AND t.verified IS 1
    AND t.auto_published IS 0
    AND t.shared_domain IS 0
    AND t.sourced_from_archive IS 0
    AND t.last_checked_at IS '2026-12-25T08:00:00.000Z'
    AND t.manual_override IS 1
    AND f.trains_by_default IS 'no'
    AND f.opt_out_method IS 'Not applicable (does not train by default)'
    AND f.opt_out_url IS NULL
    AND f.opt_out_available_on IS 'not_applicable'
    AND f.retention_period IS 'Deleted within 30 days after termination'
    AND f.retention_days IS 30
    AND f.zero_data_retention_offered IS 'unclear'
    AND f.business_plan_differs IS 'unclear'
    AND f.business_plan_note IS NULL
    AND f.source_url IS 'https://www.hebbia.com/security'
    AND f.last_verified_at IS '2026-12-25'
    AND f.evidence IS '{"trains_by_default":{"quote":"Your documents, prompts, and outputs are never used to train Hebbia''s models or any model provider we work with.","url":["https://www.hebbia.com/security"],"checked":"2026-12-25","origin":"web-fetch-2026-12-25"},"retention_period":{"quote":"Hebbia will delete Customer Materials, Prompts, and Outputs within thirty (30) days after termination","url":["https://www.hebbia.com/dpa/"],"checked":"2026-12-25","origin":"web-fetch-2026-12-25"},"retention_days":{"quote":"Hebbia will delete Customer Materials, Prompts, and Outputs within thirty (30) days after termination","url":["https://www.hebbia.com/dpa/"],"checked":"2026-12-25","origin":"web-fetch-2026-12-25"}}'
) THEN 'ok' ELSE 'FAIL' END AS result;
SELECT 'changelog' AS check_name, CASE WHEN (
  SELECT COUNT(DISTINCT t.id) FROM compliance_changelog c JOIN tools t ON t.id = c.tool_id
  WHERE t.domain IN ('linear.app', 'vercel.com', 'databricks.com', 'snowflake.com', 'posthog.com', 'sentry.io', 'datadoghq.com', 'vapi.ai', 'retellai.com', 'glean.com', 'qodo.ai', 'hebbia.com') AND c.old_status IS NULL AND c.new_status = t.compliance_status
) = 12 THEN 'ok' ELSE 'FAIL' END AS result;

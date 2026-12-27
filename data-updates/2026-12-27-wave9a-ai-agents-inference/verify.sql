-- Read-only. Run after apply.sql. Every result must be 'ok'.
SELECT 'ollama.com' AS check_name, CASE WHEN EXISTS (SELECT 1 FROM tools WHERE tools.name IS 'Ollama'
  AND tools.domain IS 'ollama.com'
  AND tools.compliance_status IS 'compliant'
  AND tools.summary IS 'Ollama''s privacy policy (March 2026) says: "We do not use your inputs or outputs to train any AI models". Models you run locally keep everything on your device. For its cloud models, "this content is not stored beyond the time required to fulfill the request."'
  AND tools.data_retention IS NULL
  AND tools.trains_on_user_data IS 0
  AND tools.gdpr_mentioned IS 1
  AND tools.opt_out_available IS 0
  AND tools.source_urls IS '["https://ollama.com/privacy"]'
  AND tools.verified IS 1
  AND tools.auto_published IS 0
  AND tools.shared_domain IS 0
  AND tools.sourced_from_archive IS 0
  AND tools.manual_override IS 1
  AND tools.last_checked_at IS '2026-12-27T20:15:00.000Z'
  AND EXISTS (SELECT 1 FROM tool_policy_facts f WHERE f.tool_id = tools.id AND f.trains_by_default IS 'no'
  AND f.opt_out_method IS 'Not applicable (does not train by default)'
  AND f.opt_out_url IS NULL
  AND f.opt_out_available_on IS 'not_applicable'
  AND f.retention_period IS NULL
  AND f.retention_days IS NULL
  AND f.zero_data_retention_offered IS 'unclear'
  AND f.business_plan_differs IS 'unclear'
  AND f.business_plan_note IS NULL
  AND f.source_url IS 'https://ollama.com/privacy'
  AND f.last_verified_at IS '2026-12-27'
  AND f.evidence IS '{"trains_by_default":{"quote":"We do not use your inputs or outputs to train any AI models","url":["https://ollama.com/privacy"],"checked":"2026-12-27","origin":"live-page-2026-12-27"}}')
  AND EXISTS (SELECT 1 FROM tool_tier_facts x WHERE x.tool_id = tools.id AND x.tier IS 'consumer_free'
  AND x.trains_by_default IS 'no'
  AND x.opt_out_available IS 'not_applicable'
  AND x.zero_data_retention IS 'unclear'
  AND x.dpa_available IS 'unclear'
  AND x.eu_data_residency IS 'unclear'
  AND x.opt_out_method IS NULL
  AND x.opt_out_url IS NULL
  AND x.retention_days IS NULL
  AND x.retention_note IS 'Cloud prompts and responses are not stored beyond the time needed to answer the request'
  AND x.dpa_url IS NULL
  AND x.source_url IS 'https://ollama.com/privacy'
  AND x.last_verified_at IS '2026-12-27'
  AND x.evidence IS '{"trains_by_default":{"quote":"We do not use your inputs or outputs to train any AI models","url":["https://ollama.com/privacy"],"checked":"2026-12-27","origin":"live-page-2026-12-27"},"opt_out_available":{"quote":"We do not use your inputs or outputs to train any AI models","url":["https://ollama.com/privacy"],"checked":"2026-12-27","origin":"live-page-2026-12-27"},"retention_note":{"quote":"this content is not stored beyond the time required to fulfill the request.","url":["https://ollama.com/privacy"],"checked":"2026-12-27","origin":"live-page-2026-12-27"}}')
  AND EXISTS (SELECT 1 FROM tool_tier_facts x WHERE x.tool_id = tools.id AND x.tier IS 'paid_personal'
  AND x.trains_by_default IS 'no'
  AND x.opt_out_available IS 'not_applicable'
  AND x.zero_data_retention IS 'unclear'
  AND x.dpa_available IS 'unclear'
  AND x.eu_data_residency IS 'unclear'
  AND x.opt_out_method IS NULL
  AND x.opt_out_url IS NULL
  AND x.retention_days IS NULL
  AND x.retention_note IS 'Cloud prompts and responses are not stored beyond the time needed to answer the request'
  AND x.dpa_url IS NULL
  AND x.source_url IS 'https://ollama.com/privacy'
  AND x.last_verified_at IS '2026-12-27'
  AND x.evidence IS '{"trains_by_default":{"quote":"We do not use your inputs or outputs to train any AI models","url":["https://ollama.com/privacy"],"checked":"2026-12-27","origin":"live-page-2026-12-27"},"opt_out_available":{"quote":"We do not use your inputs or outputs to train any AI models","url":["https://ollama.com/privacy"],"checked":"2026-12-27","origin":"live-page-2026-12-27"},"retention_note":{"quote":"this content is not stored beyond the time required to fulfill the request.","url":["https://ollama.com/privacy"],"checked":"2026-12-27","origin":"live-page-2026-12-27"}}')
  AND (SELECT COUNT(*) FROM tool_tier_facts x WHERE x.tool_id = tools.id) = 2
) THEN 'ok' ELSE 'FAIL' END AS result;
SELECT 'lmstudio.ai' AS check_name, CASE WHEN EXISTS (SELECT 1 FROM tools WHERE tools.name IS 'LM Studio'
  AND tools.domain IS 'lmstudio.ai'
  AND tools.compliance_status IS 'compliant'
  AND tools.summary IS 'LM Studio''s app privacy policy (19 October 2026) says that with local models, nothing you type leaves your device. For its paid cloud features: "Your request and the generated response is not retained after the request completes, and your data is not used for training or any other purpose." The LM Studio Hub, for sharing publicly, has its own policy.'
  AND tools.data_retention IS NULL
  AND tools.trains_on_user_data IS 0
  AND tools.gdpr_mentioned IS 1
  AND tools.opt_out_available IS 0
  AND tools.source_urls IS '["https://lmstudio.ai/app-privacy"]'
  AND tools.verified IS 1
  AND tools.auto_published IS 0
  AND tools.shared_domain IS 0
  AND tools.sourced_from_archive IS 0
  AND tools.manual_override IS 1
  AND tools.last_checked_at IS '2026-12-27T20:15:00.000Z'
  AND EXISTS (SELECT 1 FROM tool_policy_facts f WHERE f.tool_id = tools.id AND f.trains_by_default IS 'no'
  AND f.opt_out_method IS 'Not applicable (does not train by default)'
  AND f.opt_out_url IS NULL
  AND f.opt_out_available_on IS 'not_applicable'
  AND f.retention_period IS NULL
  AND f.retention_days IS NULL
  AND f.zero_data_retention_offered IS 'yes'
  AND f.business_plan_differs IS 'unclear'
  AND f.business_plan_note IS NULL
  AND f.source_url IS 'https://lmstudio.ai/app-privacy'
  AND f.last_verified_at IS '2026-12-27'
  AND f.evidence IS '{"trains_by_default":{"quote":"If you download and run models locally, none of your messages, chat histories, and documents are ever transmitted from your system […] Your request and the generated response is not retained after the request completes, and your data is not used for training or any other purpose.","url":["https://lmstudio.ai/app-privacy"],"checked":"2026-12-27","origin":"live-page-2026-12-27"},"zero_data_retention_offered":{"quote":"All parties involved in processing your data operate under Zero Data Retention or substantially equivalent terms.","url":["https://lmstudio.ai/app-privacy"],"checked":"2026-12-27","origin":"live-page-2026-12-27"}}')
  AND EXISTS (SELECT 1 FROM tool_tier_facts x WHERE x.tool_id = tools.id AND x.tier IS 'consumer_free'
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
  AND x.source_url IS 'https://lmstudio.ai/app-privacy'
  AND x.last_verified_at IS '2026-12-27'
  AND x.evidence IS '{"trains_by_default":{"quote":"If you download and run models locally, none of your messages, chat histories, and documents are ever transmitted from your system","url":["https://lmstudio.ai/app-privacy"],"checked":"2026-12-27","origin":"live-page-2026-12-27"},"opt_out_available":{"quote":"If you download and run models locally, none of your messages, chat histories, and documents are ever transmitted from your system","url":["https://lmstudio.ai/app-privacy"],"checked":"2026-12-27","origin":"live-page-2026-12-27"}}')
  AND EXISTS (SELECT 1 FROM tool_tier_facts x WHERE x.tool_id = tools.id AND x.tier IS 'paid_personal'
  AND x.trains_by_default IS 'no'
  AND x.opt_out_available IS 'not_applicable'
  AND x.zero_data_retention IS 'yes'
  AND x.dpa_available IS 'unclear'
  AND x.eu_data_residency IS 'unclear'
  AND x.opt_out_method IS NULL
  AND x.opt_out_url IS NULL
  AND x.retention_days IS NULL
  AND x.retention_note IS NULL
  AND x.dpa_url IS NULL
  AND x.source_url IS 'https://lmstudio.ai/app-privacy'
  AND x.last_verified_at IS '2026-12-27'
  AND x.evidence IS '{"trains_by_default":{"quote":"Your request and the generated response is not retained after the request completes, and your data is not used for training or any other purpose.","url":["https://lmstudio.ai/app-privacy"],"checked":"2026-12-27","origin":"live-page-2026-12-27"},"opt_out_available":{"quote":"Your request and the generated response is not retained after the request completes, and your data is not used for training or any other purpose.","url":["https://lmstudio.ai/app-privacy"],"checked":"2026-12-27","origin":"live-page-2026-12-27"},"zero_data_retention":{"quote":"All parties involved in processing your data operate under Zero Data Retention or substantially equivalent terms.","url":["https://lmstudio.ai/app-privacy"],"checked":"2026-12-27","origin":"live-page-2026-12-27"}}')
  AND (SELECT COUNT(*) FROM tool_tier_facts x WHERE x.tool_id = tools.id) = 2
) THEN 'ok' ELSE 'FAIL' END AS result;
SELECT 'greptile.com' AS check_name, CASE WHEN EXISTS (SELECT 1 FROM tools WHERE tools.name IS 'Greptile'
  AND tools.domain IS 'greptile.com'
  AND tools.compliance_status IS 'compliant_with_caveats'
  AND tools.summary IS 'Greptile''s security page (16 December 2026) says it can anonymize customer data and "may use such data to train and improve artificial intelligence algorithms and models". To opt out, "an organization admin can open Organization Settings, go to Data & Privacy, and turn off Help us improve Greptile." Self-hosted customers are excluded unless they choose otherwise.'
  AND tools.data_retention IS NULL
  AND tools.trains_on_user_data IS 1
  AND tools.gdpr_mentioned IS 1
  AND tools.opt_out_available IS 1
  AND tools.source_urls IS '["https://www.greptile.com/security","https://www.greptile.com/security/dpa","https://www.greptile.com/pricing"]'
  AND tools.verified IS 1
  AND tools.auto_published IS 0
  AND tools.shared_domain IS 0
  AND tools.sourced_from_archive IS 0
  AND tools.manual_override IS 1
  AND tools.last_checked_at IS '2026-12-27T20:15:00.000Z'
  AND EXISTS (SELECT 1 FROM tool_policy_facts f WHERE f.tool_id = tools.id AND f.trains_by_default IS 'yes'
  AND f.opt_out_method IS 'An organization admin turns off "Help us improve Greptile" in Organization Settings, Data & Privacy'
  AND f.opt_out_url IS NULL
  AND f.opt_out_available_on IS 'paid'
  AND f.retention_period IS NULL
  AND f.retention_days IS NULL
  AND f.zero_data_retention_offered IS 'unclear'
  AND f.business_plan_differs IS 'unclear'
  AND f.business_plan_note IS NULL
  AND f.source_url IS 'https://www.greptile.com/security'
  AND f.last_verified_at IS '2026-12-27'
  AND f.evidence IS '{"trains_by_default":{"quote":"Greptile may aggregate and anonymize Customer Data […] may use such data to train and improve artificial intelligence algorithms and models","url":["https://www.greptile.com/security"],"checked":"2026-12-27","origin":"live-page-2026-12-27"},"opt_out_method":{"quote":"an organization admin can open Organization Settings, go to Data & Privacy, and turn off Help us improve Greptile.","url":["https://www.greptile.com/security"],"checked":"2026-12-27","origin":"live-page-2026-12-27"},"opt_out_available_on":{"quote":"an organization admin can open Organization Settings, go to Data & Privacy, and turn off Help us improve Greptile. […] Then pay as you go at $1 per credit","url":["https://www.greptile.com/security","https://www.greptile.com/pricing"],"checked":"2026-12-27","origin":"live-page-2026-12-27"}}')
  AND EXISTS (SELECT 1 FROM tool_tier_facts x WHERE x.tool_id = tools.id AND x.tier IS 'business_team'
  AND x.trains_by_default IS 'yes'
  AND x.opt_out_available IS 'yes'
  AND x.zero_data_retention IS 'unclear'
  AND x.dpa_available IS 'yes'
  AND x.eu_data_residency IS 'unclear'
  AND x.opt_out_method IS 'An organization admin turns off "Help us improve Greptile" in Organization Settings, Data & Privacy'
  AND x.opt_out_url IS NULL
  AND x.retention_days IS NULL
  AND x.retention_note IS NULL
  AND x.dpa_url IS 'https://www.greptile.com/security/dpa'
  AND x.source_url IS 'https://www.greptile.com/security'
  AND x.last_verified_at IS '2026-12-27'
  AND x.evidence IS '{"trains_by_default":{"quote":"Greptile may aggregate and anonymize Customer Data […] may use such data to train and improve artificial intelligence algorithms and models","url":["https://www.greptile.com/security"],"checked":"2026-12-27","origin":"live-page-2026-12-27"},"opt_out_available":{"quote":"an organization admin can open Organization Settings, go to Data & Privacy, and turn off Help us improve Greptile.","url":["https://www.greptile.com/security"],"checked":"2026-12-27","origin":"live-page-2026-12-27"},"opt_out_method":{"quote":"an organization admin can open Organization Settings, go to Data & Privacy, and turn off Help us improve Greptile.","url":["https://www.greptile.com/security"],"checked":"2026-12-27","origin":"live-page-2026-12-27"},"dpa_available":{"quote":"This DPA is incorporated into any master services agreement, subscription agreement, terms of service","url":["https://www.greptile.com/security/dpa"],"checked":"2026-12-27","origin":"live-page-2026-12-27"},"dpa_url":{"quote":"This DPA is incorporated into any master services agreement, subscription agreement, terms of service","url":["https://www.greptile.com/security/dpa"],"checked":"2026-12-27","origin":"live-page-2026-12-27"}}')
  AND (SELECT COUNT(*) FROM tool_tier_facts x WHERE x.tool_id = tools.id) = 1
) THEN 'ok' ELSE 'FAIL' END AS result;
SELECT 'graphite.com' AS check_name, CASE WHEN EXISTS (SELECT 1 FROM tools WHERE tools.name IS 'Graphite'
  AND tools.domain IS 'graphite.com'
  AND tools.compliance_status IS 'compliant'
  AND tools.summary IS 'Graphite''s privacy page says of its AI features: "These features are opt-in and do not store or train on your data." Its code indexing page adds: "Neither we nor our subprocessors use your code to train any AI models." Its terms (23 June 2025) also let it use content to improve its services, without mentioning training.'
  AND tools.data_retention IS NULL
  AND tools.trains_on_user_data IS 0
  AND tools.gdpr_mentioned IS NULL
  AND tools.opt_out_available IS 0
  AND tools.source_urls IS '["https://graphite.com/docs/privacy-and-security","https://graphite.com/docs/code-indexing-security","https://graphite.com/terms-of-service"]'
  AND tools.verified IS 1
  AND tools.auto_published IS 0
  AND tools.shared_domain IS 0
  AND tools.sourced_from_archive IS 0
  AND tools.manual_override IS 1
  AND tools.last_checked_at IS '2026-12-27T20:15:00.000Z'
  AND EXISTS (SELECT 1 FROM tool_policy_facts f WHERE f.tool_id = tools.id AND f.trains_by_default IS 'no'
  AND f.opt_out_method IS 'Not applicable (does not train by default)'
  AND f.opt_out_url IS NULL
  AND f.opt_out_available_on IS 'not_applicable'
  AND f.retention_period IS NULL
  AND f.retention_days IS NULL
  AND f.zero_data_retention_offered IS 'unclear'
  AND f.business_plan_differs IS 'unclear'
  AND f.business_plan_note IS NULL
  AND f.source_url IS 'https://graphite.com/docs/privacy-and-security'
  AND f.last_verified_at IS '2026-12-27'
  AND f.evidence IS '{"trains_by_default":{"quote":"These features are opt-in and do not store or train on your data. […] Neither we nor our subprocessors use your code to train any AI models.","url":["https://graphite.com/docs/privacy-and-security","https://graphite.com/docs/code-indexing-security"],"checked":"2026-12-27","origin":"live-page-2026-12-27"}}')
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
  AND x.dpa_url IS 'https://graphite.com/files/DPA.pdf'
  AND x.source_url IS 'https://graphite.com/docs/privacy-and-security'
  AND x.last_verified_at IS '2026-12-27'
  AND x.evidence IS '{"trains_by_default":{"quote":"These features are opt-in and do not store or train on your data. […] Neither we nor our subprocessors use your code to train any AI models.","url":["https://graphite.com/docs/privacy-and-security","https://graphite.com/docs/code-indexing-security"],"checked":"2026-12-27","origin":"live-page-2026-12-27"},"opt_out_available":{"quote":"These features are opt-in and do not store or train on your data. […] Neither we nor our subprocessors use your code to train any AI models.","url":["https://graphite.com/docs/privacy-and-security","https://graphite.com/docs/code-indexing-security"],"checked":"2026-12-27","origin":"live-page-2026-12-27"},"dpa_available":{"quote":"Data Processing Addendum available at https://graphite.com/files/DPA.pdf","url":["https://graphite.com/terms-of-service"],"checked":"2026-12-27","origin":"live-page-2026-12-27"},"dpa_url":{"quote":"Data Processing Addendum available at https://graphite.com/files/DPA.pdf","url":["https://graphite.com/terms-of-service"],"checked":"2026-12-27","origin":"live-page-2026-12-27"}}')
  AND (SELECT COUNT(*) FROM tool_tier_facts x WHERE x.tool_id = tools.id) = 1
) THEN 'ok' ELSE 'FAIL' END AS result;
SELECT 'mintlify.com' AS check_name, CASE WHEN EXISTS (SELECT 1 FROM tools WHERE tools.name IS 'Mintlify'
  AND tools.domain IS 'mintlify.com'
  AND tools.compliance_status IS 'compliant'
  AND tools.summary IS 'Mintlify''s terms (15 December 2026) say: "Mintlify will not use Customer Data to train, fine-tune, improve, or develop any large language models (LLMs), generative AI models, machine learning models, or other artificial intelligence systems". There is an exception for aggregated, de-identified data: the terms let Mintlify use that to improve its products, without saying whether that includes training.'
  AND tools.data_retention IS NULL
  AND tools.trains_on_user_data IS 0
  AND tools.gdpr_mentioned IS 1
  AND tools.opt_out_available IS 0
  AND tools.source_urls IS '["https://www.mintlify.com/legal/terms","https://www.mintlify.com/legal/privacy"]'
  AND tools.verified IS 1
  AND tools.auto_published IS 0
  AND tools.shared_domain IS 0
  AND tools.sourced_from_archive IS 0
  AND tools.manual_override IS 1
  AND tools.last_checked_at IS '2026-12-27T20:15:00.000Z'
  AND EXISTS (SELECT 1 FROM tool_policy_facts f WHERE f.tool_id = tools.id AND f.trains_by_default IS 'no'
  AND f.opt_out_method IS 'Not applicable (does not train by default)'
  AND f.opt_out_url IS NULL
  AND f.opt_out_available_on IS 'not_applicable'
  AND f.retention_period IS NULL
  AND f.retention_days IS NULL
  AND f.zero_data_retention_offered IS 'unclear'
  AND f.business_plan_differs IS 'unclear'
  AND f.business_plan_note IS NULL
  AND f.source_url IS 'https://www.mintlify.com/legal/terms'
  AND f.last_verified_at IS '2026-12-27'
  AND f.evidence IS '{"trains_by_default":{"quote":"Mintlify will not use Customer Data to train, fine-tune, improve, or develop any large language models (LLMs), generative AI models, machine learning models, or other artificial intelligence systems […] we do not use customer content or user data to train large language models","url":["https://www.mintlify.com/legal/terms","https://www.mintlify.com/legal/privacy"],"checked":"2026-12-27","origin":"live-page-2026-12-27"}}')
  AND EXISTS (SELECT 1 FROM tool_tier_facts x WHERE x.tool_id = tools.id AND x.tier IS 'business_team'
  AND x.trains_by_default IS 'no'
  AND x.opt_out_available IS 'not_applicable'
  AND x.zero_data_retention IS 'unclear'
  AND x.dpa_available IS 'enterprise_only'
  AND x.eu_data_residency IS 'unclear'
  AND x.opt_out_method IS NULL
  AND x.opt_out_url IS NULL
  AND x.retention_days IS NULL
  AND x.retention_note IS NULL
  AND x.dpa_url IS 'https://security.mintlify.com/'
  AND x.source_url IS 'https://www.mintlify.com/legal/terms'
  AND x.last_verified_at IS '2026-12-27'
  AND x.evidence IS '{"trains_by_default":{"quote":"Mintlify will not use Customer Data to train, fine-tune, improve, or develop any large language models (LLMs), generative AI models, machine learning models, or other artificial intelligence systems […] we do not use customer content or user data to train large language models","url":["https://www.mintlify.com/legal/terms","https://www.mintlify.com/legal/privacy"],"checked":"2026-12-27","origin":"live-page-2026-12-27"},"opt_out_available":{"quote":"Mintlify will not use Customer Data to train, fine-tune, improve, or develop any large language models (LLMs), generative AI models, machine learning models, or other artificial intelligence systems […] we do not use customer content or user data to train large language models","url":["https://www.mintlify.com/legal/terms","https://www.mintlify.com/legal/privacy"],"checked":"2026-12-27","origin":"live-page-2026-12-27"},"dpa_available":{"quote":"the Data Processing Addendum located at https://security.mintlify.com/ (the \"DPA\") is hereby included and incorporated into this Agreement.","url":["https://www.mintlify.com/legal/terms"],"checked":"2026-12-27","origin":"live-page-2026-12-27"},"dpa_url":{"quote":"the Data Processing Addendum located at https://security.mintlify.com/ (the \"DPA\") is hereby included and incorporated into this Agreement.","url":["https://www.mintlify.com/legal/terms"],"checked":"2026-12-27","origin":"live-page-2026-12-27"}}')
  AND (SELECT COUNT(*) FROM tool_tier_facts x WHERE x.tool_id = tools.id) = 1
) THEN 'ok' ELSE 'FAIL' END AS result;
SELECT 'gitbook.com' AS check_name, CASE WHEN EXISTS (SELECT 1 FROM tools WHERE tools.name IS 'GitBook'
  AND tools.domain IS 'gitbook.com'
  AND tools.compliance_status IS 'compliant'
  AND tools.summary IS 'GitBook''s AI policy says: "GitBook does not use customer data to train AI or machine learning models. GitBook will not do so without prior written consent." "It applies whether AI features are enabled or disabled." It keeps questions asked of its AI assistant, and the answers, indefinitely. Links that open a page in ChatGPT or Claude fall outside the promise.'
  AND tools.data_retention IS NULL
  AND tools.trains_on_user_data IS 0
  AND tools.gdpr_mentioned IS 1
  AND tools.opt_out_available IS 0
  AND tools.source_urls IS '["https://gitbook.com/docs/policies/policies/gitbook-ai-policy"]'
  AND tools.verified IS 1
  AND tools.auto_published IS 0
  AND tools.shared_domain IS 0
  AND tools.sourced_from_archive IS 0
  AND tools.manual_override IS 1
  AND tools.last_checked_at IS '2026-12-27T20:15:00.000Z'
  AND EXISTS (SELECT 1 FROM tool_policy_facts f WHERE f.tool_id = tools.id AND f.trains_by_default IS 'no'
  AND f.opt_out_method IS 'Not applicable (does not train by default)'
  AND f.opt_out_url IS NULL
  AND f.opt_out_available_on IS 'not_applicable'
  AND f.retention_period IS NULL
  AND f.retention_days IS NULL
  AND f.zero_data_retention_offered IS 'unclear'
  AND f.business_plan_differs IS 'unclear'
  AND f.business_plan_note IS NULL
  AND f.source_url IS 'https://gitbook.com/docs/policies/policies/gitbook-ai-policy'
  AND f.last_verified_at IS '2026-12-27'
  AND f.evidence IS '{"trains_by_default":{"quote":"GitBook does not use customer data to train AI or machine learning models. GitBook will not do so without prior written consent. […] It applies whether AI features are enabled or disabled.","url":["https://gitbook.com/docs/policies/policies/gitbook-ai-policy"],"checked":"2026-12-27","origin":"live-page-2026-12-27"}}')
  AND EXISTS (SELECT 1 FROM tool_tier_facts x WHERE x.tool_id = tools.id AND x.tier IS 'business_team'
  AND x.trains_by_default IS 'no'
  AND x.opt_out_available IS 'not_applicable'
  AND x.zero_data_retention IS 'unclear'
  AND x.dpa_available IS 'yes'
  AND x.eu_data_residency IS 'unclear'
  AND x.opt_out_method IS NULL
  AND x.opt_out_url IS NULL
  AND x.retention_days IS NULL
  AND x.retention_note IS 'AI assistant questions and answers are kept indefinitely'
  AND x.dpa_url IS NULL
  AND x.source_url IS 'https://gitbook.com/docs/policies/policies/gitbook-ai-policy'
  AND x.last_verified_at IS '2026-12-27'
  AND x.evidence IS '{"trains_by_default":{"quote":"GitBook does not use customer data to train AI or machine learning models. GitBook will not do so without prior written consent. […] It applies whether AI features are enabled or disabled.","url":["https://gitbook.com/docs/policies/policies/gitbook-ai-policy"],"checked":"2026-12-27","origin":"live-page-2026-12-27"},"opt_out_available":{"quote":"GitBook does not use customer data to train AI or machine learning models. GitBook will not do so without prior written consent. […] It applies whether AI features are enabled or disabled.","url":["https://gitbook.com/docs/policies/policies/gitbook-ai-policy"],"checked":"2026-12-27","origin":"live-page-2026-12-27"},"dpa_available":{"quote":"GitBook’s Data Processing Agreement covers AI data processing.","url":["https://gitbook.com/docs/policies/policies/gitbook-ai-policy"],"checked":"2026-12-27","origin":"live-page-2026-12-27"},"retention_note":{"quote":"GitBook stores the question, response, sources, and metadata for AI Insights. […] Question text and AI-generated response […] Indefinite","url":["https://gitbook.com/docs/policies/policies/gitbook-ai-policy"],"checked":"2026-12-27","origin":"live-page-2026-12-27"}}')
  AND (SELECT COUNT(*) FROM tool_tier_facts x WHERE x.tool_id = tools.id) = 1
) THEN 'ok' ELSE 'FAIL' END AS result;
SELECT 'dify.ai' AS check_name, CASE WHEN EXISTS (SELECT 1 FROM tools WHERE tools.name IS 'Dify'
  AND tools.domain IS 'dify.ai'
  AND tools.compliance_status IS 'compliant'
  AND tools.summary IS 'Dify''s privacy policy says: "We do not train AI models ourselves, and we will not use your AI interaction data for model training." For AI models Dify manages, the providers may not train on your data either. If you connect your own provider account, that provider''s terms decide.'
  AND tools.data_retention IS NULL
  AND tools.trains_on_user_data IS 0
  AND tools.gdpr_mentioned IS 1
  AND tools.opt_out_available IS 0
  AND tools.source_urls IS '["https://dify.ai/legal/privacy-policy"]'
  AND tools.verified IS 1
  AND tools.auto_published IS 0
  AND tools.shared_domain IS 0
  AND tools.sourced_from_archive IS 0
  AND tools.manual_override IS 1
  AND tools.last_checked_at IS '2026-12-27T20:15:00.000Z'
  AND EXISTS (SELECT 1 FROM tool_policy_facts f WHERE f.tool_id = tools.id AND f.trains_by_default IS 'no'
  AND f.opt_out_method IS 'Not applicable (does not train by default)'
  AND f.opt_out_url IS NULL
  AND f.opt_out_available_on IS 'not_applicable'
  AND f.retention_period IS NULL
  AND f.retention_days IS NULL
  AND f.zero_data_retention_offered IS 'unclear'
  AND f.business_plan_differs IS 'unclear'
  AND f.business_plan_note IS NULL
  AND f.source_url IS 'https://dify.ai/legal/privacy-policy'
  AND f.last_verified_at IS '2026-12-27'
  AND f.evidence IS '{"trains_by_default":{"quote":"We do not train AI models ourselves, and we will not use your AI interaction data for model training.","url":["https://dify.ai/legal/privacy-policy"],"checked":"2026-12-27","origin":"live-page-2026-12-27"}}')
  AND EXISTS (SELECT 1 FROM tool_tier_facts x WHERE x.tool_id = tools.id AND x.tier IS 'consumer_free'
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
  AND x.source_url IS 'https://dify.ai/legal/privacy-policy'
  AND x.last_verified_at IS '2026-12-27'
  AND x.evidence IS '{"trains_by_default":{"quote":"We do not train AI models ourselves, and we will not use your AI interaction data for model training. […] they are prohibited from using your data for model training or their own purposes.","url":["https://dify.ai/legal/privacy-policy"],"checked":"2026-12-27","origin":"live-page-2026-12-27"},"opt_out_available":{"quote":"We do not train AI models ourselves, and we will not use your AI interaction data for model training. […] they are prohibited from using your data for model training or their own purposes.","url":["https://dify.ai/legal/privacy-policy"],"checked":"2026-12-27","origin":"live-page-2026-12-27"}}')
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
  AND x.source_url IS 'https://dify.ai/legal/privacy-policy'
  AND x.last_verified_at IS '2026-12-27'
  AND x.evidence IS '{"trains_by_default":{"quote":"We do not train AI models ourselves, and we will not use your AI interaction data for model training. […] they are prohibited from using your data for model training or their own purposes.","url":["https://dify.ai/legal/privacy-policy"],"checked":"2026-12-27","origin":"live-page-2026-12-27"},"opt_out_available":{"quote":"We do not train AI models ourselves, and we will not use your AI interaction data for model training. […] they are prohibited from using your data for model training or their own purposes.","url":["https://dify.ai/legal/privacy-policy"],"checked":"2026-12-27","origin":"live-page-2026-12-27"}}')
  AND (SELECT COUNT(*) FROM tool_tier_facts x WHERE x.tool_id = tools.id) = 2
) THEN 'ok' ELSE 'FAIL' END AS result;
SELECT 'crewai.com' AS check_name, CASE WHEN EXISTS (SELECT 1 FROM tools WHERE tools.name IS 'CrewAI'
  AND tools.domain IS 'crewai.com'
  AND tools.compliance_status IS 'not_compliant'
  AND tools.summary IS 'CrewAI''s terms (29 November 2026) let it use data you put into its platform, and the outputs, to "improve and develop products and services, including by training and developing models and/or algorithms". No opt-out is described. Its privacy policy rules out training only for Google user data. This covers the hosted platform, not the open-source library.'
  AND tools.data_retention IS NULL
  AND tools.trains_on_user_data IS 1
  AND tools.gdpr_mentioned IS NULL
  AND tools.opt_out_available IS 0
  AND tools.source_urls IS '["https://crewai.com/terms-of-use","https://crewai.com/privacy-policy"]'
  AND tools.verified IS 1
  AND tools.auto_published IS 0
  AND tools.shared_domain IS 0
  AND tools.sourced_from_archive IS 0
  AND tools.manual_override IS 1
  AND tools.last_checked_at IS '2026-12-27T20:15:00.000Z'
  AND EXISTS (SELECT 1 FROM tool_policy_facts f WHERE f.tool_id = tools.id AND f.trains_by_default IS 'yes'
  AND f.opt_out_method IS 'None found'
  AND f.opt_out_url IS NULL
  AND f.opt_out_available_on IS 'none'
  AND f.retention_period IS NULL
  AND f.retention_days IS NULL
  AND f.zero_data_retention_offered IS 'unclear'
  AND f.business_plan_differs IS 'unclear'
  AND f.business_plan_note IS NULL
  AND f.source_url IS 'https://crewai.com/terms-of-use'
  AND f.last_verified_at IS '2026-12-27'
  AND f.evidence IS '{"trains_by_default":{"quote":"uploaded, input or otherwise made available by or on behalf of Customer […] improve and develop products and services, including by training and developing models and/or algorithms","url":["https://crewai.com/terms-of-use"],"checked":"2026-12-27","origin":"live-page-2026-12-27"}}')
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
  AND x.source_url IS 'https://crewai.com/terms-of-use'
  AND x.last_verified_at IS '2026-12-27'
  AND x.evidence IS '{"trains_by_default":{"quote":"uploaded, input or otherwise made available by or on behalf of Customer […] improve and develop products and services, including by training and developing models and/or algorithms","url":["https://crewai.com/terms-of-use"],"checked":"2026-12-27","origin":"live-page-2026-12-27"}}')
  AND (SELECT COUNT(*) FROM tool_tier_facts x WHERE x.tool_id = tools.id) = 1
) THEN 'ok' ELSE 'FAIL' END AS result;
SELECT 'mastra.ai' AS check_name, CASE WHEN EXISTS (SELECT 1 FROM tools WHERE tools.name IS 'Mastra'
  AND tools.domain IS 'mastra.ai'
  AND tools.compliance_status IS 'compliant'
  AND tools.summary IS 'Mastra''s terms (26 October 2026) say: "Mastra does not, and will not, use Customer Inputs or Customer Outputs to train, fine-tune, or otherwise improve any foundation model or other Model owned by Mastra or by any Model Provider", unless you opt in. They allow training on aggregated, de-identified usage data, which leaves out the content of your prompts and outputs.'
  AND tools.data_retention IS NULL
  AND tools.trains_on_user_data IS 0
  AND tools.gdpr_mentioned IS 1
  AND tools.opt_out_available IS 0
  AND tools.source_urls IS '["https://mastra.ai/terms-of-service","https://mastra.ai/legal/dpa"]'
  AND tools.verified IS 1
  AND tools.auto_published IS 0
  AND tools.shared_domain IS 0
  AND tools.sourced_from_archive IS 0
  AND tools.manual_override IS 1
  AND tools.last_checked_at IS '2026-12-27T20:15:00.000Z'
  AND EXISTS (SELECT 1 FROM tool_policy_facts f WHERE f.tool_id = tools.id AND f.trains_by_default IS 'no'
  AND f.opt_out_method IS 'Not applicable (does not train by default)'
  AND f.opt_out_url IS NULL
  AND f.opt_out_available_on IS 'not_applicable'
  AND f.retention_period IS NULL
  AND f.retention_days IS NULL
  AND f.zero_data_retention_offered IS 'unclear'
  AND f.business_plan_differs IS 'unclear'
  AND f.business_plan_note IS NULL
  AND f.source_url IS 'https://mastra.ai/terms-of-service'
  AND f.last_verified_at IS '2026-12-27'
  AND f.evidence IS '{"trains_by_default":{"quote":"Mastra does not, and will not, use Customer Inputs or Customer Outputs to train, fine-tune, or otherwise improve any foundation model or other Model owned by Mastra or by any Model Provider","url":["https://mastra.ai/terms-of-service"],"checked":"2026-12-27","origin":"live-page-2026-12-27"}}')
  AND EXISTS (SELECT 1 FROM tool_tier_facts x WHERE x.tool_id = tools.id AND x.tier IS 'api_sdk'
  AND x.trains_by_default IS 'no'
  AND x.opt_out_available IS 'not_applicable'
  AND x.zero_data_retention IS 'unclear'
  AND x.dpa_available IS 'yes'
  AND x.eu_data_residency IS 'unclear'
  AND x.opt_out_method IS NULL
  AND x.opt_out_url IS NULL
  AND x.retention_days IS NULL
  AND x.retention_note IS NULL
  AND x.dpa_url IS 'https://mastra.ai/legal/dpa'
  AND x.source_url IS 'https://mastra.ai/terms-of-service'
  AND x.last_verified_at IS '2026-12-27'
  AND x.evidence IS '{"trains_by_default":{"quote":"Mastra does not, and will not, use Customer Inputs or Customer Outputs to train, fine-tune, or otherwise improve any foundation model or other Model owned by Mastra or by any Model Provider","url":["https://mastra.ai/terms-of-service"],"checked":"2026-12-27","origin":"live-page-2026-12-27"},"opt_out_available":{"quote":"Mastra does not, and will not, use Customer Inputs or Customer Outputs to train, fine-tune, or otherwise improve any foundation model or other Model owned by Mastra or by any Model Provider","url":["https://mastra.ai/terms-of-service"],"checked":"2026-12-27","origin":"live-page-2026-12-27"},"dpa_available":{"quote":"This DPA forms part of the Agreement.","url":["https://mastra.ai/legal/dpa"],"checked":"2026-12-27","origin":"live-page-2026-12-27"},"dpa_url":{"quote":"This DPA forms part of the Agreement.","url":["https://mastra.ai/legal/dpa"],"checked":"2026-12-27","origin":"live-page-2026-12-27"}}')
  AND (SELECT COUNT(*) FROM tool_tier_facts x WHERE x.tool_id = tools.id) = 1
) THEN 'ok' ELSE 'FAIL' END AS result;
SELECT 'mem0.ai' AS check_name, CASE WHEN EXISTS (SELECT 1 FROM tools WHERE tools.name IS 'Mem0'
  AND tools.domain IS 'mem0.ai'
  AND tools.compliance_status IS 'compliant_with_caveats'
  AND tools.summary IS 'Rated on the Free Plan. Mem0''s privacy policy says: "We use certain information from our Free Plan users'' interactions with the Service to train our AI models and for other machine learning purposes." "We do not train our AI models on data from Paid Plan users." It says Free Plan users can withdraw consent to training at any time, but names no setting for it.'
  AND tools.data_retention IS NULL
  AND tools.trains_on_user_data IS 1
  AND tools.gdpr_mentioned IS 1
  AND tools.opt_out_available IS 1
  AND tools.source_urls IS '["https://mem0.ai/privacy-policy","https://mem0.ai/terms"]'
  AND tools.verified IS 1
  AND tools.auto_published IS 0
  AND tools.shared_domain IS 0
  AND tools.sourced_from_archive IS 0
  AND tools.manual_override IS 1
  AND tools.last_checked_at IS '2026-12-27T20:15:00.000Z'
  AND EXISTS (SELECT 1 FROM tool_policy_facts f WHERE f.tool_id = tools.id AND f.trains_by_default IS 'yes'
  AND f.opt_out_method IS 'Withdraw consent to training. The policy does not name a setting'
  AND f.opt_out_url IS NULL
  AND f.opt_out_available_on IS 'free'
  AND f.retention_period IS NULL
  AND f.retention_days IS NULL
  AND f.zero_data_retention_offered IS 'unclear'
  AND f.business_plan_differs IS 'yes'
  AND f.business_plan_note IS 'No training on data from paid plans'
  AND f.source_url IS 'https://mem0.ai/privacy-policy'
  AND f.last_verified_at IS '2026-12-27'
  AND f.evidence IS '{"trains_by_default":{"quote":"We use certain information from our Free Plan users'' interactions with the Service to train our AI models and for other machine learning purposes.","url":["https://mem0.ai/privacy-policy"],"checked":"2026-12-27","origin":"live-page-2026-12-27"},"opt_out_method":{"quote":"(for Free Plan users) use of inputs and user-generated content to train our AI models. You may withdraw consent at any time.","url":["https://mem0.ai/privacy-policy"],"checked":"2026-12-27","origin":"live-page-2026-12-27"},"opt_out_available_on":{"quote":"(for Free Plan users) use of inputs and user-generated content to train our AI models. You may withdraw consent at any time.","url":["https://mem0.ai/privacy-policy"],"checked":"2026-12-27","origin":"live-page-2026-12-27"},"business_plan_differs":{"quote":"We do not train our AI models on data from Paid Plan users.","url":["https://mem0.ai/privacy-policy"],"checked":"2026-12-27","origin":"live-page-2026-12-27"},"business_plan_note":{"quote":"We do not train our AI models on data from Paid Plan users.","url":["https://mem0.ai/privacy-policy"],"checked":"2026-12-27","origin":"live-page-2026-12-27"}}')
  AND EXISTS (SELECT 1 FROM tool_tier_facts x WHERE x.tool_id = tools.id AND x.tier IS 'consumer_free'
  AND x.trains_by_default IS 'yes'
  AND x.opt_out_available IS 'yes'
  AND x.zero_data_retention IS 'unclear'
  AND x.dpa_available IS 'unclear'
  AND x.eu_data_residency IS 'unclear'
  AND x.opt_out_method IS 'Withdraw consent to training. The policy does not name a setting'
  AND x.opt_out_url IS NULL
  AND x.retention_days IS NULL
  AND x.retention_note IS NULL
  AND x.dpa_url IS NULL
  AND x.source_url IS 'https://mem0.ai/privacy-policy'
  AND x.last_verified_at IS '2026-12-27'
  AND x.evidence IS '{"trains_by_default":{"quote":"We use certain information from our Free Plan users'' interactions with the Service to train our AI models and for other machine learning purposes.","url":["https://mem0.ai/privacy-policy"],"checked":"2026-12-27","origin":"live-page-2026-12-27"},"opt_out_available":{"quote":"(for Free Plan users) use of inputs and user-generated content to train our AI models. You may withdraw consent at any time.","url":["https://mem0.ai/privacy-policy"],"checked":"2026-12-27","origin":"live-page-2026-12-27"},"opt_out_method":{"quote":"(for Free Plan users) use of inputs and user-generated content to train our AI models. You may withdraw consent at any time.","url":["https://mem0.ai/privacy-policy"],"checked":"2026-12-27","origin":"live-page-2026-12-27"}}')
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
  AND x.source_url IS 'https://mem0.ai/privacy-policy'
  AND x.last_verified_at IS '2026-12-27'
  AND x.evidence IS '{"trains_by_default":{"quote":"We do not train our AI models on data from Paid Plan users.","url":["https://mem0.ai/privacy-policy"],"checked":"2026-12-27","origin":"live-page-2026-12-27"},"opt_out_available":{"quote":"We do not train our AI models on data from Paid Plan users.","url":["https://mem0.ai/privacy-policy"],"checked":"2026-12-27","origin":"live-page-2026-12-27"}}')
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
  AND x.source_url IS 'https://mem0.ai/privacy-policy'
  AND x.last_verified_at IS '2026-12-27'
  AND x.evidence IS '{"trains_by_default":{"quote":"We do not train our AI models on data from Paid Plan users.","url":["https://mem0.ai/privacy-policy"],"checked":"2026-12-27","origin":"live-page-2026-12-27"},"opt_out_available":{"quote":"We do not train our AI models on data from Paid Plan users.","url":["https://mem0.ai/privacy-policy"],"checked":"2026-12-27","origin":"live-page-2026-12-27"}}')
  AND (SELECT COUNT(*) FROM tool_tier_facts x WHERE x.tool_id = tools.id) = 3
) THEN 'ok' ELSE 'FAIL' END AS result;
SELECT 'getzep.com' AS check_name, CASE WHEN EXISTS (SELECT 1 FROM tools WHERE tools.name IS 'Zep'
  AND tools.domain IS 'getzep.com'
  AND tools.compliance_status IS 'not_compliant'
  AND tools.summary IS 'Zep''s terms (17 August 2026) give it a permanent, irrevocable licence to use customer data, including "to train and improve machine learning and artificial intelligence models". The licence isn''t limited to free accounts, and no opt-out is described.'
  AND tools.data_retention IS NULL
  AND tools.trains_on_user_data IS 1
  AND tools.gdpr_mentioned IS NULL
  AND tools.opt_out_available IS 0
  AND tools.source_urls IS '["https://www.getzep.com/legal/terms/"]'
  AND tools.verified IS 1
  AND tools.auto_published IS 0
  AND tools.shared_domain IS 0
  AND tools.sourced_from_archive IS 0
  AND tools.manual_override IS 1
  AND tools.last_checked_at IS '2026-12-27T20:15:00.000Z'
  AND EXISTS (SELECT 1 FROM tool_policy_facts f WHERE f.tool_id = tools.id AND f.trains_by_default IS 'yes'
  AND f.opt_out_method IS 'None found'
  AND f.opt_out_url IS NULL
  AND f.opt_out_available_on IS 'none'
  AND f.retention_period IS NULL
  AND f.retention_days IS NULL
  AND f.zero_data_retention_offered IS 'unclear'
  AND f.business_plan_differs IS 'unclear'
  AND f.business_plan_note IS NULL
  AND f.source_url IS 'https://www.getzep.com/legal/terms/'
  AND f.last_verified_at IS '2026-12-27'
  AND f.evidence IS '{"trains_by_default":{"quote":"Customer hereby grants to Zep a non-exclusive, worldwide, perpetual, irrevocable, royalty-free and fully paid-up license […] to train and improve machine learning and artificial intelligence models","url":["https://www.getzep.com/legal/terms/"],"checked":"2026-12-27","origin":"live-page-2026-12-27"}}')
  AND EXISTS (SELECT 1 FROM tool_tier_facts x WHERE x.tool_id = tools.id AND x.tier IS 'api_sdk'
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
  AND x.source_url IS 'https://www.getzep.com/legal/terms/'
  AND x.last_verified_at IS '2026-12-27'
  AND x.evidence IS '{"trains_by_default":{"quote":"Customer hereby grants to Zep a non-exclusive, worldwide, perpetual, irrevocable, royalty-free and fully paid-up license […] to train and improve machine learning and artificial intelligence models","url":["https://www.getzep.com/legal/terms/"],"checked":"2026-12-27","origin":"live-page-2026-12-27"}}')
  AND (SELECT COUNT(*) FROM tool_tier_facts x WHERE x.tool_id = tools.id) = 1
) THEN 'ok' ELSE 'FAIL' END AS result;
SELECT 'baseten.co' AS check_name, CASE WHEN EXISTS (SELECT 1 FROM tools WHERE tools.name IS 'Baseten'
  AND tools.domain IS 'baseten.co'
  AND tools.compliance_status IS 'compliant'
  AND tools.summary IS 'Baseten''s terms say: "Baseten will not use Customer Content, including Customer Models, Model Outputs, or inference logs, to train, fine-tune, or otherwise develop machine learning or artificial intelligence models." By default it doesn''t store what you send to its model APIs or dedicated inference. Queued (async) requests are kept for up to 72 hours.'
  AND tools.data_retention IS NULL
  AND tools.trains_on_user_data IS 0
  AND tools.gdpr_mentioned IS 1
  AND tools.opt_out_available IS 0
  AND tools.source_urls IS '["https://www.baseten.co/terms-and-conditions/","https://www.baseten.co/zdr-policy/","https://www.baseten.co/security/","https://www.baseten.co/dpa/"]'
  AND tools.verified IS 1
  AND tools.auto_published IS 0
  AND tools.shared_domain IS 0
  AND tools.sourced_from_archive IS 0
  AND tools.manual_override IS 1
  AND tools.last_checked_at IS '2026-12-27T20:15:00.000Z'
  AND EXISTS (SELECT 1 FROM tool_policy_facts f WHERE f.tool_id = tools.id AND f.trains_by_default IS 'no'
  AND f.opt_out_method IS 'Not applicable (does not train by default)'
  AND f.opt_out_url IS NULL
  AND f.opt_out_available_on IS 'not_applicable'
  AND f.retention_period IS NULL
  AND f.retention_days IS NULL
  AND f.zero_data_retention_offered IS 'yes'
  AND f.business_plan_differs IS 'unclear'
  AND f.business_plan_note IS NULL
  AND f.source_url IS 'https://www.baseten.co/terms-and-conditions/'
  AND f.last_verified_at IS '2026-12-27'
  AND f.evidence IS '{"trains_by_default":{"quote":"Baseten will not use Customer Content, including Customer Models, Model Outputs, or inference logs, to train, fine-tune, or otherwise develop machine learning or artificial intelligence models.","url":["https://www.baseten.co/terms-and-conditions/"],"checked":"2026-12-27","origin":"live-page-2026-12-27"},"zero_data_retention_offered":{"quote":"Model APIs and Dedicated Inference run in ZDR configurations by default.","url":["https://www.baseten.co/zdr-policy/"],"checked":"2026-12-27","origin":"live-page-2026-12-27"}}')
  AND EXISTS (SELECT 1 FROM tool_tier_facts x WHERE x.tool_id = tools.id AND x.tier IS 'api_sdk'
  AND x.trains_by_default IS 'no'
  AND x.opt_out_available IS 'not_applicable'
  AND x.zero_data_retention IS 'yes'
  AND x.dpa_available IS 'yes'
  AND x.eu_data_residency IS 'unclear'
  AND x.opt_out_method IS NULL
  AND x.opt_out_url IS NULL
  AND x.retention_days IS NULL
  AND x.retention_note IS 'Async inference inputs are kept for up to 72 hours. Outputs are not stored'
  AND x.dpa_url IS 'https://www.baseten.co/dpa/'
  AND x.source_url IS 'https://www.baseten.co/terms-and-conditions/'
  AND x.last_verified_at IS '2026-12-27'
  AND x.evidence IS '{"trains_by_default":{"quote":"Baseten will not use Customer Content, including Customer Models, Model Outputs, or inference logs, to train, fine-tune, or otherwise develop machine learning or artificial intelligence models.","url":["https://www.baseten.co/terms-and-conditions/"],"checked":"2026-12-27","origin":"live-page-2026-12-27"},"opt_out_available":{"quote":"Baseten will not use Customer Content, including Customer Models, Model Outputs, or inference logs, to train, fine-tune, or otherwise develop machine learning or artificial intelligence models.","url":["https://www.baseten.co/terms-and-conditions/"],"checked":"2026-12-27","origin":"live-page-2026-12-27"},"zero_data_retention":{"quote":"Model APIs and Dedicated Inference run in ZDR configurations by default.","url":["https://www.baseten.co/zdr-policy/"],"checked":"2026-12-27","origin":"live-page-2026-12-27"},"dpa_available":{"quote":"is incorporated into and forms part of the Baseten Terms and Conditions","url":["https://www.baseten.co/dpa/"],"checked":"2026-12-27","origin":"live-page-2026-12-27"},"dpa_url":{"quote":"is incorporated into and forms part of the Baseten Terms and Conditions","url":["https://www.baseten.co/dpa/"],"checked":"2026-12-27","origin":"live-page-2026-12-27"},"retention_note":{"quote":"Async inference inputs are temporarily stored until processing completes, for up to 72 hours, then deleted; outputs are not stored.","url":["https://www.baseten.co/security/"],"checked":"2026-12-27","origin":"live-page-2026-12-27"}}')
  AND (SELECT COUNT(*) FROM tool_tier_facts x WHERE x.tool_id = tools.id) = 1
) THEN 'ok' ELSE 'FAIL' END AS result;
SELECT 'anyscale.com' AS check_name, CASE WHEN EXISTS (SELECT 1 FROM tools WHERE tools.name IS 'Anyscale'
  AND tools.domain IS 'anyscale.com'
  AND tools.compliance_status IS 'compliant'
  AND tools.summary IS 'Anyscale''s terms (17 April 2026) say: "Anyscale shall not, nor shall it permit any AI Services to, use Customer Property to train, fine-tune, or improve any artificial intelligence or machine learning model, whether for Anyscale’s own use or for the benefit of any third party." That covers your code and data. Separate usage data, such as logs and metadata, can be used to improve its products.'
  AND tools.data_retention IS NULL
  AND tools.trains_on_user_data IS 0
  AND tools.gdpr_mentioned IS 1
  AND tools.opt_out_available IS 0
  AND tools.source_urls IS '["https://www.anyscale.com/terms","https://www.anyscale.com/privacy-policy"]'
  AND tools.verified IS 1
  AND tools.auto_published IS 0
  AND tools.shared_domain IS 0
  AND tools.sourced_from_archive IS 0
  AND tools.manual_override IS 1
  AND tools.last_checked_at IS '2026-12-27T20:15:00.000Z'
  AND EXISTS (SELECT 1 FROM tool_policy_facts f WHERE f.tool_id = tools.id AND f.trains_by_default IS 'no'
  AND f.opt_out_method IS 'Not applicable (does not train by default)'
  AND f.opt_out_url IS NULL
  AND f.opt_out_available_on IS 'not_applicable'
  AND f.retention_period IS NULL
  AND f.retention_days IS NULL
  AND f.zero_data_retention_offered IS 'unclear'
  AND f.business_plan_differs IS 'unclear'
  AND f.business_plan_note IS NULL
  AND f.source_url IS 'https://www.anyscale.com/terms'
  AND f.last_verified_at IS '2026-12-27'
  AND f.evidence IS '{"trains_by_default":{"quote":"Anyscale shall not, nor shall it permit any AI Services to, use Customer Property to train, fine-tune, or improve any artificial intelligence or machine learning model, whether for Anyscale’s own use or for the benefit of any third party.","url":["https://www.anyscale.com/terms"],"checked":"2026-12-27","origin":"live-page-2026-12-27"}}')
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
  AND x.source_url IS 'https://www.anyscale.com/terms'
  AND x.last_verified_at IS '2026-12-27'
  AND x.evidence IS '{"trains_by_default":{"quote":"Anyscale shall not, nor shall it permit any AI Services to, use Customer Property to train, fine-tune, or improve any artificial intelligence or machine learning model, whether for Anyscale’s own use or for the benefit of any third party.","url":["https://www.anyscale.com/terms"],"checked":"2026-12-27","origin":"live-page-2026-12-27"},"opt_out_available":{"quote":"Anyscale shall not, nor shall it permit any AI Services to, use Customer Property to train, fine-tune, or improve any artificial intelligence or machine learning model, whether for Anyscale’s own use or for the benefit of any third party.","url":["https://www.anyscale.com/terms"],"checked":"2026-12-27","origin":"live-page-2026-12-27"}}')
  AND (SELECT COUNT(*) FROM tool_tier_facts x WHERE x.tool_id = tools.id) = 1
) THEN 'ok' ELSE 'FAIL' END AS result;
SELECT 'runpod.io' AS check_name, CASE WHEN EXISTS (SELECT 1 FROM tools WHERE tools.name IS 'Runpod'
  AND tools.domain IS 'runpod.io'
  AND tools.compliance_status IS 'unrated'
  AND tools.summary IS 'Policy unclear: Runpod''s terms (24 March 2026) let it "use Your Content in an aggregated and anonymized form to update and improve the Service and Runpod''s related products and services." They don''t say whether that includes training AI, and neither does its privacy policy or data processing agreement. No opt-out is described.'
  AND tools.data_retention IS NULL
  AND tools.trains_on_user_data IS NULL
  AND tools.gdpr_mentioned IS 1
  AND tools.opt_out_available IS NULL
  AND tools.source_urls IS '["https://www.runpod.io/legal/terms-of-service","https://www.runpod.io/legal/privacy-policy"]'
  AND tools.verified IS 1
  AND tools.auto_published IS 0
  AND tools.shared_domain IS 0
  AND tools.sourced_from_archive IS 0
  AND tools.manual_override IS 1
  AND tools.last_checked_at IS '2026-12-27T20:15:00.000Z'
  AND EXISTS (SELECT 1 FROM tool_policy_facts f WHERE f.tool_id = tools.id AND f.trains_by_default IS 'unclear'
  AND f.opt_out_method IS NULL
  AND f.opt_out_url IS NULL
  AND f.opt_out_available_on IS 'unclear'
  AND f.retention_period IS NULL
  AND f.retention_days IS NULL
  AND f.zero_data_retention_offered IS 'unclear'
  AND f.business_plan_differs IS 'unclear'
  AND f.business_plan_note IS NULL
  AND f.source_url IS 'https://www.runpod.io/legal/terms-of-service'
  AND f.last_verified_at IS '2026-12-27'
  AND f.evidence IS '{}')
  AND (SELECT COUNT(*) FROM tool_tier_facts x WHERE x.tool_id = tools.id) = 0
) THEN 'ok' ELSE 'FAIL' END AS result;
SELECT 'lambda.com' AS check_name, CASE WHEN EXISTS (SELECT 1 FROM tools WHERE tools.name IS 'Lambda'
  AND tools.domain IS 'lambda.com'
  AND tools.compliance_status IS 'unrated'
  AND tools.summary IS 'Policy unclear: neither Lambda''s terms (August 2025) nor its privacy policy (1 January 2026) says whether it trains AI on customer data. The terms say "Lambda may use data concerning Customer’s or its Users’ use of the Services in an aggregated and anonymous manner", including for improving its services.'
  AND tools.data_retention IS NULL
  AND tools.trains_on_user_data IS NULL
  AND tools.gdpr_mentioned IS 1
  AND tools.opt_out_available IS NULL
  AND tools.source_urls IS '["https://lambda.com/legal/terms-of-service","https://lambda.com/legal/privacy-policy"]'
  AND tools.verified IS 1
  AND tools.auto_published IS 0
  AND tools.shared_domain IS 0
  AND tools.sourced_from_archive IS 0
  AND tools.manual_override IS 1
  AND tools.last_checked_at IS '2026-12-27T20:15:00.000Z'
  AND EXISTS (SELECT 1 FROM tool_policy_facts f WHERE f.tool_id = tools.id AND f.trains_by_default IS 'unclear'
  AND f.opt_out_method IS NULL
  AND f.opt_out_url IS NULL
  AND f.opt_out_available_on IS 'unclear'
  AND f.retention_period IS NULL
  AND f.retention_days IS NULL
  AND f.zero_data_retention_offered IS 'unclear'
  AND f.business_plan_differs IS 'unclear'
  AND f.business_plan_note IS NULL
  AND f.source_url IS 'https://lambda.com/legal/terms-of-service'
  AND f.last_verified_at IS '2026-12-27'
  AND f.evidence IS '{}')
  AND (SELECT COUNT(*) FROM tool_tier_facts x WHERE x.tool_id = tools.id) = 0
) THEN 'ok' ELSE 'FAIL' END AS result;
SELECT 'deepinfra.com' AS check_name, CASE WHEN EXISTS (SELECT 1 FROM tools WHERE tools.name IS 'DeepInfra'
  AND tools.domain IS 'deepinfra.com'
  AND tools.compliance_status IS 'compliant'
  AND tools.summary IS 'DeepInfra''s privacy policy (15 August 2026) says of API inputs and outputs: "We will not store, sell, or train using this data unless we have your explicit consent." Its docs make one exception: with Google or Anthropic models, that company''s own training policy applies.'
  AND tools.data_retention IS NULL
  AND tools.trains_on_user_data IS 0
  AND tools.gdpr_mentioned IS 1
  AND tools.opt_out_available IS 0
  AND tools.source_urls IS '["https://deepinfra.com/privacy","https://deepinfra.com/terms","https://docs.deepinfra.com/account/data-privacy"]'
  AND tools.verified IS 1
  AND tools.auto_published IS 0
  AND tools.shared_domain IS 0
  AND tools.sourced_from_archive IS 0
  AND tools.manual_override IS 1
  AND tools.last_checked_at IS '2026-12-27T20:15:00.000Z'
  AND EXISTS (SELECT 1 FROM tool_policy_facts f WHERE f.tool_id = tools.id AND f.trains_by_default IS 'no'
  AND f.opt_out_method IS 'Not applicable (does not train by default)'
  AND f.opt_out_url IS NULL
  AND f.opt_out_available_on IS 'not_applicable'
  AND f.retention_period IS NULL
  AND f.retention_days IS NULL
  AND f.zero_data_retention_offered IS 'yes'
  AND f.business_plan_differs IS 'unclear'
  AND f.business_plan_note IS NULL
  AND f.source_url IS 'https://deepinfra.com/privacy'
  AND f.last_verified_at IS '2026-12-27'
  AND f.evidence IS '{"trains_by_default":{"quote":"We will not store, sell, or train using this data unless we have your explicit consent. […] will not use Customer Data to train, fine-tune, or otherwise improve any model, except as necessary to provide the Services","url":["https://deepinfra.com/privacy","https://deepinfra.com/terms"],"checked":"2026-12-27","origin":"live-page-2026-12-27"},"zero_data_retention_offered":{"quote":"Zero Data Retention applies to models hosted by Provider","url":["https://deepinfra.com/terms"],"checked":"2026-12-27","origin":"live-page-2026-12-27"}}')
  AND EXISTS (SELECT 1 FROM tool_tier_facts x WHERE x.tool_id = tools.id AND x.tier IS 'api_sdk'
  AND x.trains_by_default IS 'no'
  AND x.opt_out_available IS 'not_applicable'
  AND x.zero_data_retention IS 'yes'
  AND x.dpa_available IS 'yes'
  AND x.eu_data_residency IS 'unclear'
  AND x.opt_out_method IS NULL
  AND x.opt_out_url IS NULL
  AND x.retention_days IS NULL
  AND x.retention_note IS NULL
  AND x.dpa_url IS 'https://trust.deepinfra.com'
  AND x.source_url IS 'https://deepinfra.com/privacy'
  AND x.last_verified_at IS '2026-12-27'
  AND x.evidence IS '{"trains_by_default":{"quote":"We will not store, sell, or train using this data unless we have your explicit consent. […] will not use Customer Data to train, fine-tune, or otherwise improve any model, except as necessary to provide the Services","url":["https://deepinfra.com/privacy","https://deepinfra.com/terms"],"checked":"2026-12-27","origin":"live-page-2026-12-27"},"opt_out_available":{"quote":"We will not store, sell, or train using this data unless we have your explicit consent. […] will not use Customer Data to train, fine-tune, or otherwise improve any model, except as necessary to provide the Services","url":["https://deepinfra.com/privacy","https://deepinfra.com/terms"],"checked":"2026-12-27","origin":"live-page-2026-12-27"},"zero_data_retention":{"quote":"Zero Data Retention applies to models hosted by Provider","url":["https://deepinfra.com/terms"],"checked":"2026-12-27","origin":"live-page-2026-12-27"},"dpa_available":{"quote":"Provider''s data processing agreement made available at https://trust.deepinfra.com","url":["https://deepinfra.com/terms"],"checked":"2026-12-27","origin":"live-page-2026-12-27"},"dpa_url":{"quote":"Provider''s data processing agreement made available at https://trust.deepinfra.com","url":["https://deepinfra.com/terms"],"checked":"2026-12-27","origin":"live-page-2026-12-27"}}')
  AND (SELECT COUNT(*) FROM tool_tier_facts x WHERE x.tool_id = tools.id) = 1
) THEN 'ok' ELSE 'FAIL' END AS result;
SELECT 'novita.ai' AS check_name, CASE WHEN EXISTS (SELECT 1 FROM tools WHERE tools.name IS 'Novita AI'
  AND tools.domain IS 'novita.ai'
  AND tools.compliance_status IS 'compliant'
  AND tools.summary IS 'Novita''s terms say: "By Default, Novita AI will not use your Content to train our own models or to improve the Services." That covers models Novita hosts. For models it passes to another company: "A Model Provider may log, retain, review, or use your Inputs and Outputs, including for model training, to the extent permitted by the applicable Model Terms."'
  AND tools.data_retention IS NULL
  AND tools.trains_on_user_data IS 0
  AND tools.gdpr_mentioned IS NULL
  AND tools.opt_out_available IS 0
  AND tools.source_urls IS '["https://novita.ai/legal/terms-of-service"]'
  AND tools.verified IS 1
  AND tools.auto_published IS 0
  AND tools.shared_domain IS 0
  AND tools.sourced_from_archive IS 0
  AND tools.manual_override IS 1
  AND tools.last_checked_at IS '2026-12-27T20:15:00.000Z'
  AND EXISTS (SELECT 1 FROM tool_policy_facts f WHERE f.tool_id = tools.id AND f.trains_by_default IS 'no'
  AND f.opt_out_method IS 'Not applicable (does not train by default)'
  AND f.opt_out_url IS NULL
  AND f.opt_out_available_on IS 'not_applicable'
  AND f.retention_period IS NULL
  AND f.retention_days IS NULL
  AND f.zero_data_retention_offered IS 'yes'
  AND f.business_plan_differs IS 'unclear'
  AND f.business_plan_note IS NULL
  AND f.source_url IS 'https://novita.ai/legal/terms-of-service'
  AND f.last_verified_at IS '2026-12-27'
  AND f.evidence IS '{"trains_by_default":{"quote":"By Default, Novita AI will not use your Content to train our own models or to improve the Services.","url":["https://novita.ai/legal/terms-of-service"],"checked":"2026-12-27","origin":"live-page-2026-12-27"},"zero_data_retention_offered":{"quote":"Novita AI''s Zero Data Retention commitment applies solely to Novita AI''s own handling of your Content in connection with Novita-Hosted Models.","url":["https://novita.ai/legal/terms-of-service"],"checked":"2026-12-27","origin":"live-page-2026-12-27"}}')
  AND EXISTS (SELECT 1 FROM tool_tier_facts x WHERE x.tool_id = tools.id AND x.tier IS 'api_sdk'
  AND x.trains_by_default IS 'no'
  AND x.opt_out_available IS 'not_applicable'
  AND x.zero_data_retention IS 'yes'
  AND x.dpa_available IS 'unclear'
  AND x.eu_data_residency IS 'unclear'
  AND x.opt_out_method IS NULL
  AND x.opt_out_url IS NULL
  AND x.retention_days IS NULL
  AND x.retention_note IS NULL
  AND x.dpa_url IS NULL
  AND x.source_url IS 'https://novita.ai/legal/terms-of-service'
  AND x.last_verified_at IS '2026-12-27'
  AND x.evidence IS '{"trains_by_default":{"quote":"By Default, Novita AI will not use your Content to train our own models or to improve the Services.","url":["https://novita.ai/legal/terms-of-service"],"checked":"2026-12-27","origin":"live-page-2026-12-27"},"opt_out_available":{"quote":"By Default, Novita AI will not use your Content to train our own models or to improve the Services.","url":["https://novita.ai/legal/terms-of-service"],"checked":"2026-12-27","origin":"live-page-2026-12-27"},"zero_data_retention":{"quote":"Novita AI''s Zero Data Retention commitment applies solely to Novita AI''s own handling of your Content in connection with Novita-Hosted Models.","url":["https://novita.ai/legal/terms-of-service"],"checked":"2026-12-27","origin":"live-page-2026-12-27"}}')
  AND (SELECT COUNT(*) FROM tool_tier_facts x WHERE x.tool_id = tools.id) = 1
) THEN 'ok' ELSE 'FAIL' END AS result;
SELECT 'lepton.ai' AS check_name, CASE WHEN EXISTS (SELECT 1 FROM tools WHERE tools.name IS 'Lepton AI (NVIDIA DGX Cloud Lepton)'
  AND tools.domain IS 'lepton.ai'
  AND tools.compliance_status IS 'shared_domain_unverified'
  AND tools.summary IS 'Policy text is shared across multiple company products — not verified as specific to this tool.'
  AND tools.data_retention IS NULL
  AND tools.trains_on_user_data IS NULL
  AND tools.gdpr_mentioned IS NULL
  AND tools.opt_out_available IS NULL
  AND tools.source_urls IS '["https://www.nvidia.com/en-us/data-center/dgx-cloud-lepton/","https://www.nvidia.com/en-us/about-nvidia/privacy-policy/"]'
  AND tools.verified IS 1
  AND tools.auto_published IS 0
  AND tools.shared_domain IS 1
  AND tools.sourced_from_archive IS 0
  AND tools.manual_override IS 1
  AND tools.last_checked_at IS '2026-12-27T20:15:00.000Z'
  AND EXISTS (SELECT 1 FROM tool_policy_facts f WHERE f.tool_id = tools.id AND f.trains_by_default IS 'unclear'
  AND f.opt_out_method IS NULL
  AND f.opt_out_url IS NULL
  AND f.opt_out_available_on IS 'unclear'
  AND f.retention_period IS NULL
  AND f.retention_days IS NULL
  AND f.zero_data_retention_offered IS 'unclear'
  AND f.business_plan_differs IS 'unclear'
  AND f.business_plan_note IS NULL
  AND f.source_url IS 'https://www.nvidia.com/en-us/data-center/dgx-cloud-lepton/'
  AND f.last_verified_at IS '2026-12-27'
  AND f.evidence IS '{}')
  AND (SELECT COUNT(*) FROM tool_tier_facts x WHERE x.tool_id = tools.id) = 0
) THEN 'ok' ELSE 'FAIL' END AS result;
SELECT 'one card per domain' AS check_name, CASE WHEN (
  SELECT COUNT(*) FROM tools WHERE lower(domain) IN ('ollama.com', 'www.ollama.com', 'lmstudio.ai', 'www.lmstudio.ai', 'greptile.com', 'www.greptile.com', 'graphite.com', 'www.graphite.com', 'graphite.dev', 'www.graphite.dev', 'mintlify.com', 'www.mintlify.com', 'gitbook.com', 'www.gitbook.com', 'dify.ai', 'www.dify.ai', 'crewai.com', 'www.crewai.com', 'mastra.ai', 'www.mastra.ai', 'mem0.ai', 'www.mem0.ai', 'getzep.com', 'www.getzep.com', 'baseten.co', 'www.baseten.co', 'anyscale.com', 'www.anyscale.com', 'runpod.io', 'www.runpod.io', 'lambda.com', 'www.lambda.com', 'lambda.ai', 'www.lambda.ai', 'deepinfra.com', 'www.deepinfra.com', 'novita.ai', 'www.novita.ai', 'lepton.ai', 'www.lepton.ai')
) = 18 THEN 'ok' ELSE 'FAIL' END AS result;
SELECT 'changelog' AS check_name, CASE WHEN (
  SELECT COUNT(DISTINCT t.id) FROM compliance_changelog c JOIN tools t ON t.id = c.tool_id
  WHERE t.domain IN ('ollama.com', 'lmstudio.ai', 'greptile.com', 'graphite.com', 'mintlify.com', 'gitbook.com', 'dify.ai', 'crewai.com', 'mastra.ai', 'mem0.ai', 'getzep.com', 'baseten.co', 'anyscale.com', 'runpod.io', 'lambda.com', 'deepinfra.com', 'novita.ai', 'lepton.ai') AND c.old_status IS NULL AND c.new_status = t.compliance_status
) = 18 THEN 'ok' ELSE 'FAIL' END AS result;

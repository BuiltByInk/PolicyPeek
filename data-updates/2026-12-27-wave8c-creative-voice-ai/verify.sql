-- Read-only. Run after apply.sql. Every result must be 'ok'.
SELECT 'murf.ai' AS check_name, CASE WHEN EXISTS (SELECT 1 FROM tools WHERE tools.name IS 'Murf AI'
  AND tools.domain IS 'murf.ai'
  AND tools.compliance_status IS 'unrated'
  AND tools.summary IS 'Policy unclear outside Enterprise. Of your data, Murf says they "do not use it for training our AI models in any way for our Enterprise customers." It doesn''t say the same for other plans. Its terms say: "We will use Your Information only for providing the Services", while its privacy policy also mentions improving its products. Neither says whether that includes AI training. No opt-out is described.'
  AND tools.data_retention IS NULL
  AND tools.trains_on_user_data IS NULL
  AND tools.gdpr_mentioned IS 1
  AND tools.opt_out_available IS NULL
  AND tools.source_urls IS '["https://murf.ai/legal/terms-of-service","https://murf.ai/ethical-ai","https://murf.ai/api/docs/enterprise"]'
  AND tools.verified IS 1
  AND tools.auto_published IS 0
  AND tools.shared_domain IS 0
  AND tools.sourced_from_archive IS 0
  AND tools.manual_override IS 1
  AND tools.last_checked_at IS '2026-12-27T12:00:00.000Z'
  AND EXISTS (SELECT 1 FROM tool_policy_facts f WHERE f.tool_id = tools.id AND f.trains_by_default IS 'unclear'
  AND f.opt_out_method IS NULL
  AND f.opt_out_url IS NULL
  AND f.opt_out_available_on IS 'unclear'
  AND f.retention_period IS NULL
  AND f.retention_days IS NULL
  AND f.zero_data_retention_offered IS 'unclear'
  AND f.business_plan_differs IS 'unclear'
  AND f.business_plan_note IS NULL
  AND f.source_url IS 'https://murf.ai/legal/terms-of-service'
  AND f.last_verified_at IS '2026-12-27'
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
  AND x.source_url IS 'https://murf.ai/ethical-ai'
  AND x.last_verified_at IS '2026-12-27'
  AND x.evidence IS '{"trains_by_default":{"quote":"do not use it for training our AI models in any way for our Enterprise customers. […] No-training covenant: your text or audio never feeds Murf model training.","url":["https://murf.ai/ethical-ai","https://murf.ai/api/docs/enterprise"],"checked":"2026-12-27","origin":"live-page-2026-12-27"},"opt_out_available":{"quote":"do not use it for training our AI models in any way for our Enterprise customers. […] No-training covenant: your text or audio never feeds Murf model training.","url":["https://murf.ai/ethical-ai","https://murf.ai/api/docs/enterprise"],"checked":"2026-12-27","origin":"live-page-2026-12-27"}}')
  AND (SELECT COUNT(*) FROM tool_tier_facts x WHERE x.tool_id = tools.id) = 1
) THEN 'ok' ELSE 'FAIL' END AS result;
SELECT 'speechify.com' AS check_name, CASE WHEN EXISTS (SELECT 1 FROM tools WHERE tools.name IS 'Speechify'
  AND tools.domain IS 'speechify.com'
  AND tools.compliance_status IS 'unrated'
  AND tools.summary IS 'Policy unclear: Speechify rules out training by its AI providers, but not by itself. Of the providers it says: "Each may use your data only to provide its service to Speechify, and none may use it to train its AI models." Of its own use, it says it may use data to "improve the features, algorithms, and usability of our Site, Software, and/or Services." It doesn''t say whether that includes training on your documents or voice. No opt-out is described.'
  AND tools.data_retention IS NULL
  AND tools.trains_on_user_data IS NULL
  AND tools.gdpr_mentioned IS 1
  AND tools.opt_out_available IS NULL
  AND tools.source_urls IS '["https://speechify.com/privacy/","https://speechify.com/terms/"]'
  AND tools.verified IS 1
  AND tools.auto_published IS 0
  AND tools.shared_domain IS 0
  AND tools.sourced_from_archive IS 0
  AND tools.manual_override IS 1
  AND tools.last_checked_at IS '2026-12-27T12:00:00.000Z'
  AND EXISTS (SELECT 1 FROM tool_policy_facts f WHERE f.tool_id = tools.id AND f.trains_by_default IS 'unclear'
  AND f.opt_out_method IS NULL
  AND f.opt_out_url IS NULL
  AND f.opt_out_available_on IS 'unclear'
  AND f.retention_period IS NULL
  AND f.retention_days IS NULL
  AND f.zero_data_retention_offered IS 'unclear'
  AND f.business_plan_differs IS 'unclear'
  AND f.business_plan_note IS NULL
  AND f.source_url IS 'https://speechify.com/privacy/'
  AND f.last_verified_at IS '2026-12-27'
  AND f.evidence IS '{}')
  AND (SELECT COUNT(*) FROM tool_tier_facts x WHERE x.tool_id = tools.id) = 0
) THEN 'ok' ELSE 'FAIL' END AS result;
SELECT 'd-id.com' AS check_name, CASE WHEN EXISTS (SELECT 1 FROM tools WHERE tools.name IS 'D-ID'
  AND tools.domain IS 'd-id.com'
  AND tools.compliance_status IS 'compliant'
  AND tools.summary IS 'D-ID says: "D-ID does not train models on customer content." Its privacy policy (September 2024) adds that while stored, "the Applicative Data is not accessed for any purpose, including not accessed for model training." Your content is held in the United States.'
  AND tools.data_retention IS NULL
  AND tools.trains_on_user_data IS 0
  AND tools.gdpr_mentioned IS 1
  AND tools.opt_out_available IS 0
  AND tools.source_urls IS '["https://www.d-id.com/ai-avatars/","https://www.d-id.com/privacy-policy/"]'
  AND tools.verified IS 1
  AND tools.auto_published IS 0
  AND tools.shared_domain IS 0
  AND tools.sourced_from_archive IS 0
  AND tools.manual_override IS 1
  AND tools.last_checked_at IS '2026-12-27T12:00:00.000Z'
  AND EXISTS (SELECT 1 FROM tool_policy_facts f WHERE f.tool_id = tools.id AND f.trains_by_default IS 'no'
  AND f.opt_out_method IS 'Not applicable (does not train by default)'
  AND f.opt_out_url IS NULL
  AND f.opt_out_available_on IS 'not_applicable'
  AND f.retention_period IS NULL
  AND f.retention_days IS NULL
  AND f.zero_data_retention_offered IS 'unclear'
  AND f.business_plan_differs IS 'unclear'
  AND f.business_plan_note IS NULL
  AND f.source_url IS 'https://www.d-id.com/ai-avatars/'
  AND f.last_verified_at IS '2026-12-27'
  AND f.evidence IS '{"trains_by_default":{"quote":"D-ID does not train models on customer content. […] the Applicative Data is not accessed for any purpose, including not accessed for model training.","url":["https://www.d-id.com/ai-avatars/","https://www.d-id.com/privacy-policy/"],"checked":"2026-12-27","origin":"live-page-2026-12-27"}}')
  AND EXISTS (SELECT 1 FROM tool_tier_facts x WHERE x.tool_id = tools.id AND x.tier IS 'business_team'
  AND x.trains_by_default IS 'no'
  AND x.opt_out_available IS 'not_applicable'
  AND x.zero_data_retention IS 'unclear'
  AND x.dpa_available IS 'yes'
  AND x.eu_data_residency IS 'no'
  AND x.opt_out_method IS NULL
  AND x.opt_out_url IS NULL
  AND x.retention_days IS NULL
  AND x.retention_note IS NULL
  AND x.dpa_url IS NULL
  AND x.source_url IS 'https://www.d-id.com/ai-avatars/'
  AND x.last_verified_at IS '2026-12-27'
  AND x.evidence IS '{"trains_by_default":{"quote":"D-ID does not train models on customer content.","url":["https://www.d-id.com/ai-avatars/"],"checked":"2026-12-27","origin":"live-page-2026-12-27"},"opt_out_available":{"quote":"D-ID does not train models on customer content.","url":["https://www.d-id.com/ai-avatars/"],"checked":"2026-12-27","origin":"live-page-2026-12-27"},"dpa_available":{"quote":"compliant and a Data Processing Agreement is available.","url":["https://www.d-id.com/ai-avatars/"],"checked":"2026-12-27","origin":"live-page-2026-12-27"},"eu_data_residency":{"quote":"AWS with servers located in Oregon, USA (with respect to the Software and Applicative Data).","url":["https://www.d-id.com/privacy-policy/"],"checked":"2026-12-27","origin":"live-page-2026-12-27"}}')
  AND (SELECT COUNT(*) FROM tool_tier_facts x WHERE x.tool_id = tools.id) = 1
) THEN 'ok' ELSE 'FAIL' END AS result;
SELECT 'kapwing.com' AS check_name, CASE WHEN EXISTS (SELECT 1 FROM tools WHERE tools.name IS 'Kapwing'
  AND tools.domain IS 'kapwing.com'
  AND tools.compliance_status IS 'compliant'
  AND tools.summary IS 'Kapwing''s help center (May 2026) says: "Kapwing does not train AI models on customer content or customer personal data." It guarantees the same from its AI providers only for Enterprise. If you clone your voice, its privacy policy says: "This recorded data is also stored for research and development purposes, including the analysis, maintenance, and enhancement of our tools." Data is held mainly in the United States.'
  AND tools.data_retention IS NULL
  AND tools.trains_on_user_data IS 0
  AND tools.gdpr_mentioned IS 1
  AND tools.opt_out_available IS 0
  AND tools.source_urls IS '["https://www.kapwing.com/help/security-and-data-privacy-faq/","https://www.kapwing.com/policies/privacy"]'
  AND tools.verified IS 1
  AND tools.auto_published IS 0
  AND tools.shared_domain IS 0
  AND tools.sourced_from_archive IS 0
  AND tools.manual_override IS 1
  AND tools.last_checked_at IS '2026-12-27T12:00:00.000Z'
  AND EXISTS (SELECT 1 FROM tool_policy_facts f WHERE f.tool_id = tools.id AND f.trains_by_default IS 'no'
  AND f.opt_out_method IS 'Not applicable (does not train by default)'
  AND f.opt_out_url IS NULL
  AND f.opt_out_available_on IS 'not_applicable'
  AND f.retention_period IS NULL
  AND f.retention_days IS NULL
  AND f.zero_data_retention_offered IS 'unclear'
  AND f.business_plan_differs IS 'unclear'
  AND f.business_plan_note IS NULL
  AND f.source_url IS 'https://www.kapwing.com/help/security-and-data-privacy-faq/'
  AND f.last_verified_at IS '2026-12-27'
  AND f.evidence IS '{"trains_by_default":{"quote":"Kapwing does not train AI models on customer content or customer personal data.","url":["https://www.kapwing.com/help/security-and-data-privacy-faq/"],"checked":"2026-12-27","origin":"live-page-2026-12-27"}}')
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
  AND x.source_url IS 'https://www.kapwing.com/help/security-and-data-privacy-faq/'
  AND x.last_verified_at IS '2026-12-27'
  AND x.evidence IS '{"trains_by_default":{"quote":"Kapwing does not train AI models on customer content or customer personal data.","url":["https://www.kapwing.com/help/security-and-data-privacy-faq/"],"checked":"2026-12-27","origin":"live-page-2026-12-27"},"opt_out_available":{"quote":"Kapwing does not train AI models on customer content or customer personal data.","url":["https://www.kapwing.com/help/security-and-data-privacy-faq/"],"checked":"2026-12-27","origin":"live-page-2026-12-27"}}')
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
  AND x.source_url IS 'https://www.kapwing.com/help/security-and-data-privacy-faq/'
  AND x.last_verified_at IS '2026-12-27'
  AND x.evidence IS '{"trains_by_default":{"quote":"Kapwing does not train AI models on customer content or customer personal data.","url":["https://www.kapwing.com/help/security-and-data-privacy-faq/"],"checked":"2026-12-27","origin":"live-page-2026-12-27"},"opt_out_available":{"quote":"Kapwing does not train AI models on customer content or customer personal data.","url":["https://www.kapwing.com/help/security-and-data-privacy-faq/"],"checked":"2026-12-27","origin":"live-page-2026-12-27"}}')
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
  AND x.dpa_url IS NULL
  AND x.source_url IS 'https://www.kapwing.com/help/security-and-data-privacy-faq/'
  AND x.last_verified_at IS '2026-12-27'
  AND x.evidence IS '{"trains_by_default":{"quote":"Kapwing does not train AI models on customer content or customer personal data.","url":["https://www.kapwing.com/help/security-and-data-privacy-faq/"],"checked":"2026-12-27","origin":"live-page-2026-12-27"},"opt_out_available":{"quote":"Kapwing does not train AI models on customer content or customer personal data.","url":["https://www.kapwing.com/help/security-and-data-privacy-faq/"],"checked":"2026-12-27","origin":"live-page-2026-12-27"},"dpa_available":{"quote":"Data Processing Agreement: Available for Enterprise customers","url":["https://www.kapwing.com/help/security-and-data-privacy-faq/"],"checked":"2026-12-27","origin":"live-page-2026-12-27"}}')
  AND (SELECT COUNT(*) FROM tool_tier_facts x WHERE x.tool_id = tools.id) = 3
) THEN 'ok' ELSE 'FAIL' END AS result;
SELECT 'opus.pro' AS check_name, CASE WHEN EXISTS (SELECT 1 FROM tools WHERE tools.name IS 'OpusClip'
  AND tools.domain IS 'opus.pro'
  AND tools.compliance_status IS 'not_compliant'
  AND tools.summary IS 'Rated on individual accounts. OpusClip says: "For individual (non-enterprise) users, we may use your data to improve our AI models and enhance the quality of our services." It adds that "any data used for training is carefully selected and stripped of personally identifiable information." No opt-out is described: anyone wanting more control is told to contact sales. "For enterprise customers, we do not use your data to train AI models."'
  AND tools.data_retention IS NULL
  AND tools.trains_on_user_data IS 1
  AND tools.gdpr_mentioned IS 1
  AND tools.opt_out_available IS 0
  AND tools.source_urls IS '["https://help.opus.pro/docs/article/opusclip-data-training","https://www.opus.pro/privacy-policy"]'
  AND tools.verified IS 1
  AND tools.auto_published IS 0
  AND tools.shared_domain IS 0
  AND tools.sourced_from_archive IS 0
  AND tools.manual_override IS 1
  AND tools.last_checked_at IS '2026-12-27T12:00:00.000Z'
  AND EXISTS (SELECT 1 FROM tool_policy_facts f WHERE f.tool_id = tools.id AND f.trains_by_default IS 'yes'
  AND f.opt_out_method IS 'None found'
  AND f.opt_out_url IS NULL
  AND f.opt_out_available_on IS 'none'
  AND f.retention_period IS NULL
  AND f.retention_days IS NULL
  AND f.zero_data_retention_offered IS 'unclear'
  AND f.business_plan_differs IS 'yes'
  AND f.business_plan_note IS 'Enterprise: no training on customer data'
  AND f.source_url IS 'https://help.opus.pro/docs/article/opusclip-data-training'
  AND f.last_verified_at IS '2026-12-27'
  AND f.evidence IS '{"trains_by_default":{"quote":"For individual (non-enterprise) users, we may use your data to improve our AI models and enhance the quality of our services.","url":["https://help.opus.pro/docs/article/opusclip-data-training"],"checked":"2026-12-27","origin":"live-page-2026-12-27"},"business_plan_differs":{"quote":"For enterprise customers, we do not use your data to train AI models.","url":["https://help.opus.pro/docs/article/opusclip-data-training"],"checked":"2026-12-27","origin":"live-page-2026-12-27"},"business_plan_note":{"quote":"For enterprise customers, we do not use your data to train AI models.","url":["https://help.opus.pro/docs/article/opusclip-data-training"],"checked":"2026-12-27","origin":"live-page-2026-12-27"}}')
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
  AND x.source_url IS 'https://help.opus.pro/docs/article/opusclip-data-training'
  AND x.last_verified_at IS '2026-12-27'
  AND x.evidence IS '{"trains_by_default":{"quote":"For individual (non-enterprise) users, we may use your data to improve our AI models and enhance the quality of our services.","url":["https://help.opus.pro/docs/article/opusclip-data-training"],"checked":"2026-12-27","origin":"live-page-2026-12-27"}}')
  AND EXISTS (SELECT 1 FROM tool_tier_facts x WHERE x.tool_id = tools.id AND x.tier IS 'paid_personal'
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
  AND x.source_url IS 'https://help.opus.pro/docs/article/opusclip-data-training'
  AND x.last_verified_at IS '2026-12-27'
  AND x.evidence IS '{"trains_by_default":{"quote":"For individual (non-enterprise) users, we may use your data to improve our AI models and enhance the quality of our services.","url":["https://help.opus.pro/docs/article/opusclip-data-training"],"checked":"2026-12-27","origin":"live-page-2026-12-27"}}')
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
  AND x.source_url IS 'https://help.opus.pro/docs/article/opusclip-data-training'
  AND x.last_verified_at IS '2026-12-27'
  AND x.evidence IS '{"trains_by_default":{"quote":"For enterprise customers, we do not use your data to train AI models.","url":["https://help.opus.pro/docs/article/opusclip-data-training"],"checked":"2026-12-27","origin":"live-page-2026-12-27"},"opt_out_available":{"quote":"For enterprise customers, we do not use your data to train AI models.","url":["https://help.opus.pro/docs/article/opusclip-data-training"],"checked":"2026-12-27","origin":"live-page-2026-12-27"}}')
  AND (SELECT COUNT(*) FROM tool_tier_facts x WHERE x.tool_id = tools.id) = 3
) THEN 'ok' ELSE 'FAIL' END AS result;
SELECT 'submagic.co' AS check_name, CASE WHEN EXISTS (SELECT 1 FROM tools WHERE tools.name IS 'Submagic'
  AND tools.domain IS 'submagic.co'
  AND tools.compliance_status IS 'unrated'
  AND tools.summary IS 'Policy unclear: neither the privacy notice nor the terms say whether Submagic trains AI on your videos. When a feature uses an outside AI service, your data goes to that service, "which processes it only to provide that feature." Its terms say "you grant TURBO STUDIO a worldwide, non-exclusive license to use, modify, reproduce, and distribute such Content on and through the Platform." No opt-out from training is described.'
  AND tools.data_retention IS NULL
  AND tools.trains_on_user_data IS NULL
  AND tools.gdpr_mentioned IS 1
  AND tools.opt_out_available IS NULL
  AND tools.source_urls IS '["https://www.submagic.co/privacy","https://www.submagic.co/terms-of-use"]'
  AND tools.verified IS 1
  AND tools.auto_published IS 0
  AND tools.shared_domain IS 0
  AND tools.sourced_from_archive IS 0
  AND tools.manual_override IS 1
  AND tools.last_checked_at IS '2026-12-27T12:00:00.000Z'
  AND EXISTS (SELECT 1 FROM tool_policy_facts f WHERE f.tool_id = tools.id AND f.trains_by_default IS 'unclear'
  AND f.opt_out_method IS NULL
  AND f.opt_out_url IS NULL
  AND f.opt_out_available_on IS 'unclear'
  AND f.retention_period IS NULL
  AND f.retention_days IS NULL
  AND f.zero_data_retention_offered IS 'unclear'
  AND f.business_plan_differs IS 'unclear'
  AND f.business_plan_note IS NULL
  AND f.source_url IS 'https://www.submagic.co/privacy'
  AND f.last_verified_at IS '2026-12-27'
  AND f.evidence IS '{}')
  AND (SELECT COUNT(*) FROM tool_tier_facts x WHERE x.tool_id = tools.id) = 0
) THEN 'ok' ELSE 'FAIL' END AS result;
SELECT 'hedra.com' AS check_name, CASE WHEN EXISTS (SELECT 1 FROM tools WHERE tools.name IS 'Hedra'
  AND tools.domain IS 'hedra.com'
  AND tools.compliance_status IS 'not_compliant'
  AND tools.summary IS 'Hedra''s privacy policy (4 September 2026) says: "We may use this aggregated, de-identified and/or anonymized data and share it with third parties for our lawful business purposes, including to analyze and improve the Service and promote our business and to train our AI models and for other machine learning purposes." Its API terms allow "improving and training any algorithmic models underpinning the Solution" using customer content. No opt-out from training is described.'
  AND tools.data_retention IS NULL
  AND tools.trains_on_user_data IS 1
  AND tools.gdpr_mentioned IS 1
  AND tools.opt_out_available IS 0
  AND tools.source_urls IS '["https://www.hedra.com/privacy","https://www.hedra.com/api-terms"]'
  AND tools.verified IS 1
  AND tools.auto_published IS 0
  AND tools.shared_domain IS 0
  AND tools.sourced_from_archive IS 0
  AND tools.manual_override IS 1
  AND tools.last_checked_at IS '2026-12-27T12:00:00.000Z'
  AND EXISTS (SELECT 1 FROM tool_policy_facts f WHERE f.tool_id = tools.id AND f.trains_by_default IS 'yes'
  AND f.opt_out_method IS 'None found'
  AND f.opt_out_url IS NULL
  AND f.opt_out_available_on IS 'none'
  AND f.retention_period IS NULL
  AND f.retention_days IS NULL
  AND f.zero_data_retention_offered IS 'unclear'
  AND f.business_plan_differs IS 'unclear'
  AND f.business_plan_note IS NULL
  AND f.source_url IS 'https://www.hedra.com/privacy'
  AND f.last_verified_at IS '2026-12-27'
  AND f.evidence IS '{"trains_by_default":{"quote":"We may use this aggregated, de-identified and/or anonymized data and share it with third parties for our lawful business purposes, including to analyze and improve the Service and promote our business and to train our AI models and for other machine learning purposes. […] improving and training any algorithmic models underpinning the Solution","url":["https://www.hedra.com/privacy","https://www.hedra.com/api-terms"],"checked":"2026-12-27","origin":"live-page-2026-12-27"}}')
  AND EXISTS (SELECT 1 FROM tool_tier_facts x WHERE x.tool_id = tools.id AND x.tier IS 'paid_personal'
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
  AND x.source_url IS 'https://www.hedra.com/privacy'
  AND x.last_verified_at IS '2026-12-27'
  AND x.evidence IS '{"trains_by_default":{"quote":"We may use this aggregated, de-identified and/or anonymized data and share it with third parties for our lawful business purposes, including to analyze and improve the Service and promote our business and to train our AI models and for other machine learning purposes.","url":["https://www.hedra.com/privacy"],"checked":"2026-12-27","origin":"live-page-2026-12-27"}}')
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
  AND x.source_url IS 'https://www.hedra.com/api-terms'
  AND x.last_verified_at IS '2026-12-27'
  AND x.evidence IS '{"trains_by_default":{"quote":"improving and training any algorithmic models underpinning the Solution","url":["https://www.hedra.com/api-terms"],"checked":"2026-12-27","origin":"live-page-2026-12-27"}}')
  AND (SELECT COUNT(*) FROM tool_tier_facts x WHERE x.tool_id = tools.id) = 2
) THEN 'ok' ELSE 'FAIL' END AS result;
SELECT 'minimax.io' AS check_name, CASE WHEN EXISTS (SELECT 1 FROM tools WHERE tools.name IS 'MiniMax'
  AND tools.domain IS 'minimax.io'
  AND tools.compliance_status IS 'shared_domain_unverified'
  AND tools.summary IS 'One domain, several products, each with its own policy, so no single rating fits. The API policy says "we do not use your input personal data to infer characteristics about an individual, nor use personal data for training to profile or target consumers." It also says "we have the right to mine, analyze and utilize the database commercially." The MiniMax Audio policy doesn''t mention training. The MiniMax Agent policy was not read. Check the policy for the product you use.'
  AND tools.data_retention IS NULL
  AND tools.trains_on_user_data IS NULL
  AND tools.gdpr_mentioned IS 1
  AND tools.opt_out_available IS NULL
  AND tools.source_urls IS '["https://platform.minimax.io/protocol/privacy-policy","https://www.minimax.io/audio/doc/privacy-policy.html"]'
  AND tools.verified IS 1
  AND tools.auto_published IS 0
  AND tools.shared_domain IS 1
  AND tools.sourced_from_archive IS 0
  AND tools.manual_override IS 1
  AND tools.last_checked_at IS '2026-12-27T12:00:00.000Z'
  AND EXISTS (SELECT 1 FROM tool_policy_facts f WHERE f.tool_id = tools.id AND f.trains_by_default IS 'unclear'
  AND f.opt_out_method IS NULL
  AND f.opt_out_url IS NULL
  AND f.opt_out_available_on IS 'unclear'
  AND f.retention_period IS NULL
  AND f.retention_days IS NULL
  AND f.zero_data_retention_offered IS 'unclear'
  AND f.business_plan_differs IS 'unclear'
  AND f.business_plan_note IS NULL
  AND f.source_url IS 'https://platform.minimax.io/protocol/privacy-policy'
  AND f.last_verified_at IS '2026-12-27'
  AND f.evidence IS '{}')
  AND (SELECT COUNT(*) FROM tool_tier_facts x WHERE x.tool_id = tools.id) = 0
) THEN 'ok' ELSE 'FAIL' END AS result;
SELECT 'hailuoai.video' AS check_name, CASE WHEN EXISTS (SELECT 1 FROM tools WHERE tools.name IS 'Hailuo AI'
  AND tools.domain IS 'hailuoai.video'
  AND tools.compliance_status IS 'unrated'
  AND tools.summary IS 'Policy unclear: neither the terms nor the privacy policy says whether your uploads or videos train its AI. The terms take "a royalty-free, perpetual, irrevocable, worldwide, non-exclusive right (including any moral rights) and license to use" what you upload and create. For photos, the privacy policy says "both the uploaded photos and all derived facial data are permanently deleted from our systems." No opt-out is described.'
  AND tools.data_retention IS NULL
  AND tools.trains_on_user_data IS NULL
  AND tools.gdpr_mentioned IS NULL
  AND tools.opt_out_available IS NULL
  AND tools.source_urls IS '["https://hailuoai.video/doc/terms-of-service.html","https://hailuoai.video/doc/privacy-policy.html"]'
  AND tools.verified IS 1
  AND tools.auto_published IS 0
  AND tools.shared_domain IS 0
  AND tools.sourced_from_archive IS 0
  AND tools.manual_override IS 1
  AND tools.last_checked_at IS '2026-12-27T12:00:00.000Z'
  AND EXISTS (SELECT 1 FROM tool_policy_facts f WHERE f.tool_id = tools.id AND f.trains_by_default IS 'unclear'
  AND f.opt_out_method IS NULL
  AND f.opt_out_url IS NULL
  AND f.opt_out_available_on IS 'unclear'
  AND f.retention_period IS NULL
  AND f.retention_days IS NULL
  AND f.zero_data_retention_offered IS 'unclear'
  AND f.business_plan_differs IS 'unclear'
  AND f.business_plan_note IS NULL
  AND f.source_url IS 'https://hailuoai.video/doc/terms-of-service.html'
  AND f.last_verified_at IS '2026-12-27'
  AND f.evidence IS '{}')
  AND (SELECT COUNT(*) FROM tool_tier_facts x WHERE x.tool_id = tools.id) = 0
) THEN 'ok' ELSE 'FAIL' END AS result;
SELECT 'civitai.com' AS check_name, CASE WHEN EXISTS (SELECT 1 FROM tools WHERE tools.name IS 'Civitai'
  AND tools.domain IS 'civitai.com'
  AND tools.compliance_status IS 'unrated'
  AND tools.summary IS 'Policy unclear: Civitai''s terms (14 December 2026) and privacy policy don''t say whether it trains its own AI on what you post. Its licence lets it "create derivative works as authorized in these Terms". Public posts can also be reused by other users through the site, unless you choose another licence. No opt-out from training is described.'
  AND tools.data_retention IS NULL
  AND tools.trains_on_user_data IS NULL
  AND tools.gdpr_mentioned IS NULL
  AND tools.opt_out_available IS NULL
  AND tools.source_urls IS '["https://civitai.com/content/tos","https://civitai.com/content/privacy"]'
  AND tools.verified IS 1
  AND tools.auto_published IS 0
  AND tools.shared_domain IS 0
  AND tools.sourced_from_archive IS 0
  AND tools.manual_override IS 1
  AND tools.last_checked_at IS '2026-12-27T12:00:00.000Z'
  AND EXISTS (SELECT 1 FROM tool_policy_facts f WHERE f.tool_id = tools.id AND f.trains_by_default IS 'unclear'
  AND f.opt_out_method IS NULL
  AND f.opt_out_url IS NULL
  AND f.opt_out_available_on IS 'unclear'
  AND f.retention_period IS NULL
  AND f.retention_days IS NULL
  AND f.zero_data_retention_offered IS 'unclear'
  AND f.business_plan_differs IS 'unclear'
  AND f.business_plan_note IS NULL
  AND f.source_url IS 'https://civitai.com/content/tos'
  AND f.last_verified_at IS '2026-12-27'
  AND f.evidence IS '{}')
  AND (SELECT COUNT(*) FROM tool_tier_facts x WHERE x.tool_id = tools.id) = 0
) THEN 'ok' ELSE 'FAIL' END AS result;
SELECT 'magnific.ai' AS check_name, CASE WHEN EXISTS (SELECT 1 FROM tools WHERE tools.name IS 'Magnific'
  AND tools.domain IS 'magnific.ai'
  AND tools.compliance_status IS 'shared_domain_unverified'
  AND tools.summary IS 'magnific.ai now opens magnific.com, the new name for Freepik. One policy covers its AI tools and its stock library, with different rules. For AI tools: "Under no circumstances will we use your images or voices, or those of third parties that you upload to our platform, to train or improve our artificial intelligence models or those of third-party providers." People shown in stock content are told their image or voice may be used to train AI.'
  AND tools.data_retention IS NULL
  AND tools.trains_on_user_data IS NULL
  AND tools.gdpr_mentioned IS 1
  AND tools.opt_out_available IS NULL
  AND tools.source_urls IS '["https://www.magnific.com/legal/privacy","https://www.magnific.com/"]'
  AND tools.verified IS 1
  AND tools.auto_published IS 0
  AND tools.shared_domain IS 1
  AND tools.sourced_from_archive IS 0
  AND tools.manual_override IS 1
  AND tools.last_checked_at IS '2026-12-27T12:00:00.000Z'
  AND EXISTS (SELECT 1 FROM tool_policy_facts f WHERE f.tool_id = tools.id AND f.trains_by_default IS 'unclear'
  AND f.opt_out_method IS NULL
  AND f.opt_out_url IS NULL
  AND f.opt_out_available_on IS 'unclear'
  AND f.retention_period IS NULL
  AND f.retention_days IS NULL
  AND f.zero_data_retention_offered IS 'unclear'
  AND f.business_plan_differs IS 'unclear'
  AND f.business_plan_note IS NULL
  AND f.source_url IS 'https://www.magnific.com/legal/privacy'
  AND f.last_verified_at IS '2026-12-27'
  AND f.evidence IS '{}')
  AND (SELECT COUNT(*) FROM tool_tier_facts x WHERE x.tool_id = tools.id) = 0
) THEN 'ok' ELSE 'FAIL' END AS result;
SELECT 'freepik.com' AS check_name, CASE WHEN EXISTS (SELECT 1 FROM tools WHERE tools.name IS 'Freepik (now Magnific)'
  AND tools.domain IS 'freepik.com'
  AND tools.compliance_status IS 'shared_domain_unverified'
  AND tools.summary IS 'Freepik is now Magnific, and one policy covers its AI tools and its stock library, with different rules. For AI tools: "Under no circumstances will we use your images or voices, or those of third parties that you upload to our platform, to train or improve our artificial intelligence models or those of third-party providers." People shown in stock content are told their image or voice may be used to train AI.'
  AND tools.data_retention IS NULL
  AND tools.trains_on_user_data IS NULL
  AND tools.gdpr_mentioned IS 1
  AND tools.opt_out_available IS NULL
  AND tools.source_urls IS '["https://www.magnific.com/legal/privacy","https://www.magnific.com/"]'
  AND tools.verified IS 1
  AND tools.auto_published IS 0
  AND tools.shared_domain IS 1
  AND tools.sourced_from_archive IS 0
  AND tools.manual_override IS 1
  AND tools.last_checked_at IS '2026-12-27T12:00:00.000Z'
  AND EXISTS (SELECT 1 FROM tool_policy_facts f WHERE f.tool_id = tools.id AND f.trains_by_default IS 'unclear'
  AND f.opt_out_method IS NULL
  AND f.opt_out_url IS NULL
  AND f.opt_out_available_on IS 'unclear'
  AND f.retention_period IS NULL
  AND f.retention_days IS NULL
  AND f.zero_data_retention_offered IS 'unclear'
  AND f.business_plan_differs IS 'unclear'
  AND f.business_plan_note IS NULL
  AND f.source_url IS 'https://www.magnific.com/legal/privacy'
  AND f.last_verified_at IS '2026-12-27'
  AND f.evidence IS '{}')
  AND (SELECT COUNT(*) FROM tool_tier_facts x WHERE x.tool_id = tools.id) = 0
) THEN 'ok' ELSE 'FAIL' END AS result;
SELECT 'gamma.app' AS check_name, CASE WHEN EXISTS (SELECT 1 FROM tools WHERE tools.name IS 'Gamma'
  AND tools.domain IS 'gamma.app'
  AND tools.compliance_status IS 'compliant_with_caveats'
  AND tools.summary IS 'Rated on individual plans. Gamma''s help center says: "Individuals (Free, Plus, Pro, and Ultra): Data is allowed to be used to train AI models." "You can opt-out any time." Use Settings, then Data control. "Opting out applies going forward." "Organizations (Enterprise, Business and Teams): always off."'
  AND tools.data_retention IS NULL
  AND tools.trains_on_user_data IS 1
  AND tools.gdpr_mentioned IS NULL
  AND tools.opt_out_available IS 1
  AND tools.source_urls IS '["https://help.gamma.app/en/articles/12281928-does-gamma-use-my-content-to-train-its-ai-features","https://gamma.app/terms"]'
  AND tools.verified IS 1
  AND tools.auto_published IS 0
  AND tools.shared_domain IS 0
  AND tools.sourced_from_archive IS 0
  AND tools.manual_override IS 1
  AND tools.last_checked_at IS '2026-12-27T12:00:00.000Z'
  AND EXISTS (SELECT 1 FROM tool_policy_facts f WHERE f.tool_id = tools.id AND f.trains_by_default IS 'yes'
  AND f.opt_out_method IS 'Settings > Data control > turn off AI training'
  AND f.opt_out_url IS 'https://help.gamma.app/en/articles/12281928-does-gamma-use-my-content-to-train-its-ai-features'
  AND f.opt_out_available_on IS 'free'
  AND f.retention_period IS NULL
  AND f.retention_days IS NULL
  AND f.zero_data_retention_offered IS 'unclear'
  AND f.business_plan_differs IS 'yes'
  AND f.business_plan_note IS 'Team, Business and Enterprise: never used for training'
  AND f.source_url IS 'https://help.gamma.app/en/articles/12281928-does-gamma-use-my-content-to-train-its-ai-features'
  AND f.last_verified_at IS '2026-12-27'
  AND f.evidence IS '{"trains_by_default":{"quote":"Individuals (Free, Plus, Pro, and Ultra): Data is allowed to be used to train AI models.","url":["https://help.gamma.app/en/articles/12281928-does-gamma-use-my-content-to-train-its-ai-features"],"checked":"2026-12-27","origin":"live-page-2026-12-27"},"opt_out_method":{"quote":"You can opt-out any time. […] select Settings, then open the Data control tab.","url":["https://help.gamma.app/en/articles/12281928-does-gamma-use-my-content-to-train-its-ai-features"],"checked":"2026-12-27","origin":"live-page-2026-12-27"},"opt_out_url":{"quote":"You can opt-out any time. […] select Settings, then open the Data control tab.","url":["https://help.gamma.app/en/articles/12281928-does-gamma-use-my-content-to-train-its-ai-features"],"checked":"2026-12-27","origin":"live-page-2026-12-27"},"opt_out_available_on":{"quote":"Individuals (Free, Plus, Pro, and Ultra): Data is allowed to be used to train AI models. […] You can opt-out any time.","url":["https://help.gamma.app/en/articles/12281928-does-gamma-use-my-content-to-train-its-ai-features"],"checked":"2026-12-27","origin":"live-page-2026-12-27"},"business_plan_differs":{"quote":"Organizations (Enterprise, Business and Teams): always off. […] If you are on a Team or Business plan, we do not train on Your Content.","url":["https://help.gamma.app/en/articles/12281928-does-gamma-use-my-content-to-train-its-ai-features","https://gamma.app/terms"],"checked":"2026-12-27","origin":"live-page-2026-12-27"},"business_plan_note":{"quote":"Organizations (Enterprise, Business and Teams): always off. […] If you are on a Team or Business plan, we do not train on Your Content.","url":["https://help.gamma.app/en/articles/12281928-does-gamma-use-my-content-to-train-its-ai-features","https://gamma.app/terms"],"checked":"2026-12-27","origin":"live-page-2026-12-27"}}')
  AND EXISTS (SELECT 1 FROM tool_tier_facts x WHERE x.tool_id = tools.id AND x.tier IS 'consumer_free'
  AND x.trains_by_default IS 'yes'
  AND x.opt_out_available IS 'yes'
  AND x.zero_data_retention IS 'unclear'
  AND x.dpa_available IS 'unclear'
  AND x.eu_data_residency IS 'unclear'
  AND x.opt_out_method IS 'Settings > Data control > turn off AI training'
  AND x.opt_out_url IS 'https://help.gamma.app/en/articles/12281928-does-gamma-use-my-content-to-train-its-ai-features'
  AND x.retention_days IS NULL
  AND x.retention_note IS NULL
  AND x.dpa_url IS NULL
  AND x.source_url IS 'https://help.gamma.app/en/articles/12281928-does-gamma-use-my-content-to-train-its-ai-features'
  AND x.last_verified_at IS '2026-12-27'
  AND x.evidence IS '{"trains_by_default":{"quote":"Individuals (Free, Plus, Pro, and Ultra): Data is allowed to be used to train AI models.","url":["https://help.gamma.app/en/articles/12281928-does-gamma-use-my-content-to-train-its-ai-features"],"checked":"2026-12-27","origin":"live-page-2026-12-27"},"opt_out_available":{"quote":"You can opt-out any time.","url":["https://help.gamma.app/en/articles/12281928-does-gamma-use-my-content-to-train-its-ai-features"],"checked":"2026-12-27","origin":"live-page-2026-12-27"},"opt_out_method":{"quote":"You can opt-out any time. […] select Settings, then open the Data control tab.","url":["https://help.gamma.app/en/articles/12281928-does-gamma-use-my-content-to-train-its-ai-features"],"checked":"2026-12-27","origin":"live-page-2026-12-27"},"opt_out_url":{"quote":"You can opt-out any time. […] select Settings, then open the Data control tab.","url":["https://help.gamma.app/en/articles/12281928-does-gamma-use-my-content-to-train-its-ai-features"],"checked":"2026-12-27","origin":"live-page-2026-12-27"}}')
  AND EXISTS (SELECT 1 FROM tool_tier_facts x WHERE x.tool_id = tools.id AND x.tier IS 'paid_personal'
  AND x.trains_by_default IS 'yes'
  AND x.opt_out_available IS 'yes'
  AND x.zero_data_retention IS 'unclear'
  AND x.dpa_available IS 'unclear'
  AND x.eu_data_residency IS 'unclear'
  AND x.opt_out_method IS 'Settings > Data control > turn off AI training'
  AND x.opt_out_url IS 'https://help.gamma.app/en/articles/12281928-does-gamma-use-my-content-to-train-its-ai-features'
  AND x.retention_days IS NULL
  AND x.retention_note IS NULL
  AND x.dpa_url IS NULL
  AND x.source_url IS 'https://help.gamma.app/en/articles/12281928-does-gamma-use-my-content-to-train-its-ai-features'
  AND x.last_verified_at IS '2026-12-27'
  AND x.evidence IS '{"trains_by_default":{"quote":"Individuals (Free, Plus, Pro, and Ultra): Data is allowed to be used to train AI models.","url":["https://help.gamma.app/en/articles/12281928-does-gamma-use-my-content-to-train-its-ai-features"],"checked":"2026-12-27","origin":"live-page-2026-12-27"},"opt_out_available":{"quote":"You can opt-out any time.","url":["https://help.gamma.app/en/articles/12281928-does-gamma-use-my-content-to-train-its-ai-features"],"checked":"2026-12-27","origin":"live-page-2026-12-27"},"opt_out_method":{"quote":"You can opt-out any time. […] select Settings, then open the Data control tab.","url":["https://help.gamma.app/en/articles/12281928-does-gamma-use-my-content-to-train-its-ai-features"],"checked":"2026-12-27","origin":"live-page-2026-12-27"},"opt_out_url":{"quote":"You can opt-out any time. […] select Settings, then open the Data control tab.","url":["https://help.gamma.app/en/articles/12281928-does-gamma-use-my-content-to-train-its-ai-features"],"checked":"2026-12-27","origin":"live-page-2026-12-27"}}')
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
  AND x.dpa_url IS 'https://gamma.app/dpa'
  AND x.source_url IS 'https://help.gamma.app/en/articles/12281928-does-gamma-use-my-content-to-train-its-ai-features'
  AND x.last_verified_at IS '2026-12-27'
  AND x.evidence IS '{"trains_by_default":{"quote":"Organizations (Enterprise, Business and Teams): always off. […] If you are on a Team or Business plan, we do not train on Your Content.","url":["https://help.gamma.app/en/articles/12281928-does-gamma-use-my-content-to-train-its-ai-features","https://gamma.app/terms"],"checked":"2026-12-27","origin":"live-page-2026-12-27"},"opt_out_available":{"quote":"Organizations (Enterprise, Business and Teams): always off. […] If you are on a Team or Business plan, we do not train on Your Content.","url":["https://help.gamma.app/en/articles/12281928-does-gamma-use-my-content-to-train-its-ai-features","https://gamma.app/terms"],"checked":"2026-12-27","origin":"live-page-2026-12-27"},"dpa_available":{"quote":"the parties shall comply with their obligations under the Data Processing Addendum located at","url":["https://gamma.app/terms"],"checked":"2026-12-27","origin":"live-page-2026-12-27"},"dpa_url":{"quote":"the parties shall comply with their obligations under the Data Processing Addendum located at","url":["https://gamma.app/terms"],"checked":"2026-12-27","origin":"live-page-2026-12-27"}}')
  AND (SELECT COUNT(*) FROM tool_tier_facts x WHERE x.tool_id = tools.id) = 3
) THEN 'ok' ELSE 'FAIL' END AS result;
SELECT 'beautiful.ai' AS check_name, CASE WHEN EXISTS (SELECT 1 FROM tools WHERE tools.name IS 'Beautiful.ai'
  AND tools.domain IS 'beautiful.ai'
  AND tools.compliance_status IS 'compliant'
  AND tools.summary IS 'Beautiful.ai''s help center says: "Anything you input into Beautiful.ai is never used to train the AI models." Its security page adds: "Data processed by our AI models will not be used to train public LLM models." Its AI providers may keep requests for up to 30 days to check for abuse.'
  AND tools.data_retention IS NULL
  AND tools.trains_on_user_data IS 0
  AND tools.gdpr_mentioned IS 1
  AND tools.opt_out_available IS 0
  AND tools.source_urls IS '["https://support.beautiful.ai/hc/en-us/articles/37567933064973-What-Powers-Beautiful-ai-s-Generative-AI","https://www.beautiful.ai/security"]'
  AND tools.verified IS 1
  AND tools.auto_published IS 0
  AND tools.shared_domain IS 0
  AND tools.sourced_from_archive IS 0
  AND tools.manual_override IS 1
  AND tools.last_checked_at IS '2026-12-27T12:00:00.000Z'
  AND EXISTS (SELECT 1 FROM tool_policy_facts f WHERE f.tool_id = tools.id AND f.trains_by_default IS 'no'
  AND f.opt_out_method IS 'Not applicable (does not train by default)'
  AND f.opt_out_url IS NULL
  AND f.opt_out_available_on IS 'not_applicable'
  AND f.retention_period IS NULL
  AND f.retention_days IS NULL
  AND f.zero_data_retention_offered IS 'unclear'
  AND f.business_plan_differs IS 'unclear'
  AND f.business_plan_note IS NULL
  AND f.source_url IS 'https://support.beautiful.ai/hc/en-us/articles/37567933064973-What-Powers-Beautiful-ai-s-Generative-AI'
  AND f.last_verified_at IS '2026-12-27'
  AND f.evidence IS '{"trains_by_default":{"quote":"Anything you input into Beautiful.ai is never used to train the AI models.","url":["https://support.beautiful.ai/hc/en-us/articles/37567933064973-What-Powers-Beautiful-ai-s-Generative-AI"],"checked":"2026-12-27","origin":"live-page-2026-12-27"}}')
  AND EXISTS (SELECT 1 FROM tool_tier_facts x WHERE x.tool_id = tools.id AND x.tier IS 'paid_personal'
  AND x.trains_by_default IS 'no'
  AND x.opt_out_available IS 'not_applicable'
  AND x.zero_data_retention IS 'unclear'
  AND x.dpa_available IS 'unclear'
  AND x.eu_data_residency IS 'unclear'
  AND x.opt_out_method IS NULL
  AND x.opt_out_url IS NULL
  AND x.retention_days IS 30
  AND x.retention_note IS 'AI providers may keep requests this long to check for abuse'
  AND x.dpa_url IS NULL
  AND x.source_url IS 'https://support.beautiful.ai/hc/en-us/articles/37567933064973-What-Powers-Beautiful-ai-s-Generative-AI'
  AND x.last_verified_at IS '2026-12-27'
  AND x.evidence IS '{"trains_by_default":{"quote":"Anything you input into Beautiful.ai is never used to train the AI models.","url":["https://support.beautiful.ai/hc/en-us/articles/37567933064973-What-Powers-Beautiful-ai-s-Generative-AI"],"checked":"2026-12-27","origin":"live-page-2026-12-27"},"opt_out_available":{"quote":"Anything you input into Beautiful.ai is never used to train the AI models.","url":["https://support.beautiful.ai/hc/en-us/articles/37567933064973-What-Powers-Beautiful-ai-s-Generative-AI"],"checked":"2026-12-27","origin":"live-page-2026-12-27"},"retention_days":{"quote":"Data will be retained for a maximum of 30 days to mitigate against abuse.","url":["https://www.beautiful.ai/security"],"checked":"2026-12-27","origin":"live-page-2026-12-27"},"retention_note":{"quote":"Data will be retained for a maximum of 30 days to mitigate against abuse.","url":["https://www.beautiful.ai/security"],"checked":"2026-12-27","origin":"live-page-2026-12-27"}}')
  AND EXISTS (SELECT 1 FROM tool_tier_facts x WHERE x.tool_id = tools.id AND x.tier IS 'business_team'
  AND x.trains_by_default IS 'no'
  AND x.opt_out_available IS 'not_applicable'
  AND x.zero_data_retention IS 'unclear'
  AND x.dpa_available IS 'yes'
  AND x.eu_data_residency IS 'unclear'
  AND x.opt_out_method IS NULL
  AND x.opt_out_url IS NULL
  AND x.retention_days IS 30
  AND x.retention_note IS 'AI providers may keep requests this long to check for abuse'
  AND x.dpa_url IS NULL
  AND x.source_url IS 'https://support.beautiful.ai/hc/en-us/articles/37567933064973-What-Powers-Beautiful-ai-s-Generative-AI'
  AND x.last_verified_at IS '2026-12-27'
  AND x.evidence IS '{"trains_by_default":{"quote":"Anything you input into Beautiful.ai is never used to train the AI models.","url":["https://support.beautiful.ai/hc/en-us/articles/37567933064973-What-Powers-Beautiful-ai-s-Generative-AI"],"checked":"2026-12-27","origin":"live-page-2026-12-27"},"opt_out_available":{"quote":"Anything you input into Beautiful.ai is never used to train the AI models.","url":["https://support.beautiful.ai/hc/en-us/articles/37567933064973-What-Powers-Beautiful-ai-s-Generative-AI"],"checked":"2026-12-27","origin":"live-page-2026-12-27"},"retention_days":{"quote":"Data will be retained for a maximum of 30 days to mitigate against abuse.","url":["https://www.beautiful.ai/security"],"checked":"2026-12-27","origin":"live-page-2026-12-27"},"retention_note":{"quote":"Data will be retained for a maximum of 30 days to mitigate against abuse.","url":["https://www.beautiful.ai/security"],"checked":"2026-12-27","origin":"live-page-2026-12-27"},"dpa_available":{"quote":"Data Processing Agreement (DPA)","url":["https://www.beautiful.ai/security"],"checked":"2026-12-27","origin":"live-page-2026-12-27"}}')
  AND (SELECT COUNT(*) FROM tool_tier_facts x WHERE x.tool_id = tools.id) = 2
) THEN 'ok' ELSE 'FAIL' END AS result;
SELECT 'quillbot.com' AS check_name, CASE WHEN EXISTS (SELECT 1 FROM tools WHERE tools.name IS 'QuillBot'
  AND tools.domain IS 'quillbot.com'
  AND tools.compliance_status IS 'compliant_with_caveats'
  AND tools.summary IS 'Rated on individual accounts. QuillBot says: "Your inputs and usage data are also used for both (1) training to improve the services generally and (2) personalizing the service to you." You can opt out only in the browser extension (version 4.37.0 or later), and only with an account. It has promised the same for its desktop apps later. No opt-out is described for the website. "We do not train on any text inputs from Team Plan users."'
  AND tools.data_retention IS NULL
  AND tools.trains_on_user_data IS 1
  AND tools.gdpr_mentioned IS NULL
  AND tools.opt_out_available IS 1
  AND tools.source_urls IS '["https://help.quillbot.com/hc/en-us/articles/360056530894-How-does-Quillbot-use-my-data","https://help.quillbot.com/hc/en-us/articles/35449639832983-About-the-November-8-2025-Privacy-Policy-Update"]'
  AND tools.verified IS 1
  AND tools.auto_published IS 0
  AND tools.shared_domain IS 0
  AND tools.sourced_from_archive IS 0
  AND tools.manual_override IS 1
  AND tools.last_checked_at IS '2026-12-27T12:00:00.000Z'
  AND EXISTS (SELECT 1 FROM tool_policy_facts f WHERE f.tool_id = tools.id AND f.trains_by_default IS 'yes'
  AND f.opt_out_method IS 'Browser extension only: Extension Settings > Data and Privacy > turn off training (needs an account)'
  AND f.opt_out_url IS 'https://help.quillbot.com/hc/en-us/articles/360056530894-How-does-Quillbot-use-my-data'
  AND f.opt_out_available_on IS 'free'
  AND f.retention_period IS NULL
  AND f.retention_days IS NULL
  AND f.zero_data_retention_offered IS 'unclear'
  AND f.business_plan_differs IS 'yes'
  AND f.business_plan_note IS 'Team Plan: text is not used for training'
  AND f.source_url IS 'https://help.quillbot.com/hc/en-us/articles/360056530894-How-does-Quillbot-use-my-data'
  AND f.last_verified_at IS '2026-12-27'
  AND f.evidence IS '{"trains_by_default":{"quote":"Your inputs and usage data are also used for both (1) training to improve the services generally and (2) personalizing the service to you.","url":["https://help.quillbot.com/hc/en-us/articles/360056530894-How-does-Quillbot-use-my-data"],"checked":"2026-12-27","origin":"live-page-2026-12-27"},"opt_out_method":{"quote":"For extensions users on versions 4.37.0 or above, we offer two data controls to opt out of: (1) allowing Quillbot to store text inputs (all users) and (2) allowing Quillbot to use text inputs to train the models that power our AI tools (available to account-holders).","url":["https://help.quillbot.com/hc/en-us/articles/360056530894-How-does-Quillbot-use-my-data"],"checked":"2026-12-27","origin":"live-page-2026-12-27"},"opt_out_url":{"quote":"For extensions users on versions 4.37.0 or above, we offer two data controls to opt out of: (1) allowing Quillbot to store text inputs (all users) and (2) allowing Quillbot to use text inputs to train the models that power our AI tools (available to account-holders).","url":["https://help.quillbot.com/hc/en-us/articles/360056530894-How-does-Quillbot-use-my-data"],"checked":"2026-12-27","origin":"live-page-2026-12-27"},"opt_out_available_on":{"quote":"For extensions users on versions 4.37.0 or above, we offer two data controls to opt out of: (1) allowing Quillbot to store text inputs (all users) and (2) allowing Quillbot to use text inputs to train the models that power our AI tools (available to account-holders).","url":["https://help.quillbot.com/hc/en-us/articles/360056530894-How-does-Quillbot-use-my-data"],"checked":"2026-12-27","origin":"live-page-2026-12-27"},"business_plan_differs":{"quote":"We do not train on any text inputs from Team Plan users.","url":["https://help.quillbot.com/hc/en-us/articles/360056530894-How-does-Quillbot-use-my-data"],"checked":"2026-12-27","origin":"live-page-2026-12-27"},"business_plan_note":{"quote":"We do not train on any text inputs from Team Plan users.","url":["https://help.quillbot.com/hc/en-us/articles/360056530894-How-does-Quillbot-use-my-data"],"checked":"2026-12-27","origin":"live-page-2026-12-27"}}')
  AND EXISTS (SELECT 1 FROM tool_tier_facts x WHERE x.tool_id = tools.id AND x.tier IS 'consumer_free'
  AND x.trains_by_default IS 'yes'
  AND x.opt_out_available IS 'yes'
  AND x.zero_data_retention IS 'unclear'
  AND x.dpa_available IS 'unclear'
  AND x.eu_data_residency IS 'unclear'
  AND x.opt_out_method IS 'Browser extension only: Extension Settings > Data and Privacy > turn off training (needs an account)'
  AND x.opt_out_url IS 'https://help.quillbot.com/hc/en-us/articles/360056530894-How-does-Quillbot-use-my-data'
  AND x.retention_days IS NULL
  AND x.retention_note IS NULL
  AND x.dpa_url IS NULL
  AND x.source_url IS 'https://help.quillbot.com/hc/en-us/articles/360056530894-How-does-Quillbot-use-my-data'
  AND x.last_verified_at IS '2026-12-27'
  AND x.evidence IS '{"trains_by_default":{"quote":"Your inputs and usage data are also used for both (1) training to improve the services generally and (2) personalizing the service to you.","url":["https://help.quillbot.com/hc/en-us/articles/360056530894-How-does-Quillbot-use-my-data"],"checked":"2026-12-27","origin":"live-page-2026-12-27"},"opt_out_available":{"quote":"For extensions users on versions 4.37.0 or above, we offer two data controls to opt out of: (1) allowing Quillbot to store text inputs (all users) and (2) allowing Quillbot to use text inputs to train the models that power our AI tools (available to account-holders).","url":["https://help.quillbot.com/hc/en-us/articles/360056530894-How-does-Quillbot-use-my-data"],"checked":"2026-12-27","origin":"live-page-2026-12-27"},"opt_out_method":{"quote":"For extensions users on versions 4.37.0 or above, we offer two data controls to opt out of: (1) allowing Quillbot to store text inputs (all users) and (2) allowing Quillbot to use text inputs to train the models that power our AI tools (available to account-holders).","url":["https://help.quillbot.com/hc/en-us/articles/360056530894-How-does-Quillbot-use-my-data"],"checked":"2026-12-27","origin":"live-page-2026-12-27"},"opt_out_url":{"quote":"For extensions users on versions 4.37.0 or above, we offer two data controls to opt out of: (1) allowing Quillbot to store text inputs (all users) and (2) allowing Quillbot to use text inputs to train the models that power our AI tools (available to account-holders).","url":["https://help.quillbot.com/hc/en-us/articles/360056530894-How-does-Quillbot-use-my-data"],"checked":"2026-12-27","origin":"live-page-2026-12-27"}}')
  AND EXISTS (SELECT 1 FROM tool_tier_facts x WHERE x.tool_id = tools.id AND x.tier IS 'paid_personal'
  AND x.trains_by_default IS 'yes'
  AND x.opt_out_available IS 'yes'
  AND x.zero_data_retention IS 'unclear'
  AND x.dpa_available IS 'unclear'
  AND x.eu_data_residency IS 'unclear'
  AND x.opt_out_method IS 'Browser extension only: Extension Settings > Data and Privacy > turn off training (needs an account)'
  AND x.opt_out_url IS 'https://help.quillbot.com/hc/en-us/articles/360056530894-How-does-Quillbot-use-my-data'
  AND x.retention_days IS NULL
  AND x.retention_note IS NULL
  AND x.dpa_url IS NULL
  AND x.source_url IS 'https://help.quillbot.com/hc/en-us/articles/360056530894-How-does-Quillbot-use-my-data'
  AND x.last_verified_at IS '2026-12-27'
  AND x.evidence IS '{"trains_by_default":{"quote":"Your inputs and usage data are also used for both (1) training to improve the services generally and (2) personalizing the service to you.","url":["https://help.quillbot.com/hc/en-us/articles/360056530894-How-does-Quillbot-use-my-data"],"checked":"2026-12-27","origin":"live-page-2026-12-27"},"opt_out_available":{"quote":"For extensions users on versions 4.37.0 or above, we offer two data controls to opt out of: (1) allowing Quillbot to store text inputs (all users) and (2) allowing Quillbot to use text inputs to train the models that power our AI tools (available to account-holders).","url":["https://help.quillbot.com/hc/en-us/articles/360056530894-How-does-Quillbot-use-my-data"],"checked":"2026-12-27","origin":"live-page-2026-12-27"},"opt_out_method":{"quote":"For extensions users on versions 4.37.0 or above, we offer two data controls to opt out of: (1) allowing Quillbot to store text inputs (all users) and (2) allowing Quillbot to use text inputs to train the models that power our AI tools (available to account-holders).","url":["https://help.quillbot.com/hc/en-us/articles/360056530894-How-does-Quillbot-use-my-data"],"checked":"2026-12-27","origin":"live-page-2026-12-27"},"opt_out_url":{"quote":"For extensions users on versions 4.37.0 or above, we offer two data controls to opt out of: (1) allowing Quillbot to store text inputs (all users) and (2) allowing Quillbot to use text inputs to train the models that power our AI tools (available to account-holders).","url":["https://help.quillbot.com/hc/en-us/articles/360056530894-How-does-Quillbot-use-my-data"],"checked":"2026-12-27","origin":"live-page-2026-12-27"}}')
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
  AND x.source_url IS 'https://help.quillbot.com/hc/en-us/articles/360056530894-How-does-Quillbot-use-my-data'
  AND x.last_verified_at IS '2026-12-27'
  AND x.evidence IS '{"trains_by_default":{"quote":"We do not train on any text inputs from Team Plan users.","url":["https://help.quillbot.com/hc/en-us/articles/360056530894-How-does-Quillbot-use-my-data"],"checked":"2026-12-27","origin":"live-page-2026-12-27"},"opt_out_available":{"quote":"We do not train on any text inputs from Team Plan users.","url":["https://help.quillbot.com/hc/en-us/articles/360056530894-How-does-Quillbot-use-my-data"],"checked":"2026-12-27","origin":"live-page-2026-12-27"}}')
  AND (SELECT COUNT(*) FROM tool_tier_facts x WHERE x.tool_id = tools.id) = 3
) THEN 'ok' ELSE 'FAIL' END AS result;
SELECT 'languagetool.org' AS check_name, CASE WHEN EXISTS (SELECT 1 FROM tools WHERE tools.name IS 'LanguageTool'
  AND tools.domain IS 'languagetool.org'
  AND tools.compliance_status IS 'compliant'
  AND tools.summary IS 'LanguageTool''s terms (21 August 2026) say: "We do not use any of your User Content to train our artificial intelligence models." The privacy policy of its owner, Learneo, says the same for individual and team users: "This is a default setting in LanguageTool that does not require an opt-out or any action by the user."'
  AND tools.data_retention IS NULL
  AND tools.trains_on_user_data IS 0
  AND tools.gdpr_mentioned IS NULL
  AND tools.opt_out_available IS 0
  AND tools.source_urls IS '["https://languagetool.org/legal/terms","https://languagetool.org/legal/privacy"]'
  AND tools.verified IS 1
  AND tools.auto_published IS 0
  AND tools.shared_domain IS 0
  AND tools.sourced_from_archive IS 0
  AND tools.manual_override IS 1
  AND tools.last_checked_at IS '2026-12-27T12:00:00.000Z'
  AND EXISTS (SELECT 1 FROM tool_policy_facts f WHERE f.tool_id = tools.id AND f.trains_by_default IS 'no'
  AND f.opt_out_method IS 'Not applicable (does not train by default)'
  AND f.opt_out_url IS NULL
  AND f.opt_out_available_on IS 'not_applicable'
  AND f.retention_period IS NULL
  AND f.retention_days IS NULL
  AND f.zero_data_retention_offered IS 'unclear'
  AND f.business_plan_differs IS 'unclear'
  AND f.business_plan_note IS NULL
  AND f.source_url IS 'https://languagetool.org/legal/terms'
  AND f.last_verified_at IS '2026-12-27'
  AND f.evidence IS '{"trains_by_default":{"quote":"We do not use any of your User Content to train our artificial intelligence models. […] Learneo does not use inputs from any LanguageTool user (Individual or Team Plan) to train its language algorithms or models.","url":["https://languagetool.org/legal/terms","https://languagetool.org/legal/privacy"],"checked":"2026-12-27","origin":"live-page-2026-12-27"}}')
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
  AND x.source_url IS 'https://languagetool.org/legal/terms'
  AND x.last_verified_at IS '2026-12-27'
  AND x.evidence IS '{"trains_by_default":{"quote":"We do not use any of your User Content to train our artificial intelligence models. […] Learneo does not use inputs from any LanguageTool user (Individual or Team Plan) to train its language algorithms or models.","url":["https://languagetool.org/legal/terms","https://languagetool.org/legal/privacy"],"checked":"2026-12-27","origin":"live-page-2026-12-27"},"opt_out_available":{"quote":"We do not use any of your User Content to train our artificial intelligence models. […] Learneo does not use inputs from any LanguageTool user (Individual or Team Plan) to train its language algorithms or models.","url":["https://languagetool.org/legal/terms","https://languagetool.org/legal/privacy"],"checked":"2026-12-27","origin":"live-page-2026-12-27"}}')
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
  AND x.source_url IS 'https://languagetool.org/legal/terms'
  AND x.last_verified_at IS '2026-12-27'
  AND x.evidence IS '{"trains_by_default":{"quote":"We do not use any of your User Content to train our artificial intelligence models. […] Learneo does not use inputs from any LanguageTool user (Individual or Team Plan) to train its language algorithms or models.","url":["https://languagetool.org/legal/terms","https://languagetool.org/legal/privacy"],"checked":"2026-12-27","origin":"live-page-2026-12-27"},"opt_out_available":{"quote":"We do not use any of your User Content to train our artificial intelligence models. […] Learneo does not use inputs from any LanguageTool user (Individual or Team Plan) to train its language algorithms or models.","url":["https://languagetool.org/legal/terms","https://languagetool.org/legal/privacy"],"checked":"2026-12-27","origin":"live-page-2026-12-27"}}')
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
  AND x.source_url IS 'https://languagetool.org/legal/privacy'
  AND x.last_verified_at IS '2026-12-27'
  AND x.evidence IS '{"trains_by_default":{"quote":"Learneo does not use inputs from any LanguageTool user (Individual or Team Plan) to train its language algorithms or models.","url":["https://languagetool.org/legal/privacy"],"checked":"2026-12-27","origin":"live-page-2026-12-27"},"opt_out_available":{"quote":"Learneo does not use inputs from any LanguageTool user (Individual or Team Plan) to train its language algorithms or models.","url":["https://languagetool.org/legal/privacy"],"checked":"2026-12-27","origin":"live-page-2026-12-27"}}')
  AND EXISTS (SELECT 1 FROM tool_tier_facts x WHERE x.tool_id = tools.id AND x.tier IS 'api_sdk'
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
  AND x.source_url IS 'https://languagetool.org/legal/terms'
  AND x.last_verified_at IS '2026-12-27'
  AND x.evidence IS '{"trains_by_default":{"quote":"We do not use any of your User Content to train our artificial intelligence models.","url":["https://languagetool.org/legal/terms"],"checked":"2026-12-27","origin":"live-page-2026-12-27"},"opt_out_available":{"quote":"We do not use any of your User Content to train our artificial intelligence models.","url":["https://languagetool.org/legal/terms"],"checked":"2026-12-27","origin":"live-page-2026-12-27"}}')
  AND (SELECT COUNT(*) FROM tool_tier_facts x WHERE x.tool_id = tools.id) = 4
) THEN 'ok' ELSE 'FAIL' END AS result;
SELECT 'one card per domain' AS check_name, CASE WHEN (
  SELECT COUNT(*) FROM tools WHERE lower(domain) IN ('murf.ai', 'www.murf.ai', 'speechify.com', 'www.speechify.com', 'd-id.com', 'www.d-id.com', 'kapwing.com', 'www.kapwing.com', 'opus.pro', 'www.opus.pro', 'submagic.co', 'www.submagic.co', 'hedra.com', 'www.hedra.com', 'minimax.io', 'www.minimax.io', 'hailuoai.video', 'www.hailuoai.video', 'civitai.com', 'www.civitai.com', 'magnific.ai', 'www.magnific.ai', 'freepik.com', 'www.freepik.com', 'gamma.app', 'www.gamma.app', 'beautiful.ai', 'www.beautiful.ai', 'quillbot.com', 'www.quillbot.com', 'languagetool.org', 'www.languagetool.org')
) = 16 THEN 'ok' ELSE 'FAIL' END AS result;
SELECT 'changelog' AS check_name, CASE WHEN (
  SELECT COUNT(DISTINCT t.id) FROM compliance_changelog c JOIN tools t ON t.id = c.tool_id
  WHERE t.domain IN ('murf.ai', 'speechify.com', 'd-id.com', 'kapwing.com', 'opus.pro', 'submagic.co', 'hedra.com', 'minimax.io', 'hailuoai.video', 'civitai.com', 'magnific.ai', 'freepik.com', 'gamma.app', 'beautiful.ai', 'quillbot.com', 'languagetool.org') AND c.old_status IS NULL AND c.new_status = t.compliance_status
) = 16 THEN 'ok' ELSE 'FAIL' END AS result;

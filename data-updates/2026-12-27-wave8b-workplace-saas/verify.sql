-- Read-only. Run after apply.sql. Every result must be 'ok'.
SELECT 'fathom.video' AS check_name, CASE WHEN EXISTS (SELECT 1 FROM tools WHERE tools.name IS 'Fathom'
  AND tools.domain IS 'fathom.video'
  AND tools.compliance_status IS 'compliant_with_caveats'
  AND tools.summary IS 'Fathom''s privacy policy (16 August 2026) says: "we may use and create de-identified data generated from Meeting Content Information to improve our Service by training, improving, and customizing our in-house artificial intelligence models." "You can opt out from this use of your data in your account settings." Outside AI companies may not train on it. Team, Business and Enterprise accounts are covered by a data processing agreement.'
  AND tools.data_retention IS NULL
  AND tools.trains_on_user_data IS 1
  AND tools.gdpr_mentioned IS NULL
  AND tools.opt_out_available IS 1
  AND tools.source_urls IS '["https://www.fathom.ai/privacy"]'
  AND tools.verified IS 1
  AND tools.auto_published IS 0
  AND tools.shared_domain IS 0
  AND tools.sourced_from_archive IS 0
  AND tools.manual_override IS 1
  AND tools.last_checked_at IS '2026-12-27T12:00:00.000Z'
  AND EXISTS (SELECT 1 FROM tool_policy_facts f WHERE f.tool_id = tools.id AND f.trains_by_default IS 'yes'
  AND f.opt_out_method IS 'Turn it off in account settings'
  AND f.opt_out_url IS NULL
  AND f.opt_out_available_on IS 'free'
  AND f.retention_period IS NULL
  AND f.retention_days IS NULL
  AND f.zero_data_retention_offered IS 'unclear'
  AND f.business_plan_differs IS 'unclear'
  AND f.business_plan_note IS NULL
  AND f.source_url IS 'https://www.fathom.ai/privacy'
  AND f.last_verified_at IS '2026-12-27'
  AND f.evidence IS '{"trains_by_default":{"quote":"we may use and create de-identified data generated from Meeting Content Information to improve our Service by training, improving, and customizing our in-house artificial intelligence models.","url":["https://www.fathom.ai/privacy"],"checked":"2026-12-27","origin":"live-page-2026-12-27"},"opt_out_method":{"quote":"You can opt out from this use of your data in your account settings.","url":["https://www.fathom.ai/privacy"],"checked":"2026-12-27","origin":"live-page-2026-12-27"},"opt_out_available_on":{"quote":"You can opt out from this use of your data in your account settings.","url":["https://www.fathom.ai/privacy"],"checked":"2026-12-27","origin":"live-page-2026-12-27"}}')
  AND EXISTS (SELECT 1 FROM tool_tier_facts x WHERE x.tool_id = tools.id AND x.tier IS 'consumer_free'
  AND x.trains_by_default IS 'yes'
  AND x.opt_out_available IS 'yes'
  AND x.zero_data_retention IS 'unclear'
  AND x.dpa_available IS 'unclear'
  AND x.eu_data_residency IS 'unclear'
  AND x.opt_out_method IS 'Turn it off in account settings'
  AND x.opt_out_url IS NULL
  AND x.retention_days IS NULL
  AND x.retention_note IS NULL
  AND x.dpa_url IS NULL
  AND x.source_url IS 'https://www.fathom.ai/privacy'
  AND x.last_verified_at IS '2026-12-27'
  AND x.evidence IS '{"trains_by_default":{"quote":"we may use and create de-identified data generated from Meeting Content Information to improve our Service by training, improving, and customizing our in-house artificial intelligence models.","url":["https://www.fathom.ai/privacy"],"checked":"2026-12-27","origin":"live-page-2026-12-27"},"opt_out_available":{"quote":"You can opt out from this use of your data in your account settings.","url":["https://www.fathom.ai/privacy"],"checked":"2026-12-27","origin":"live-page-2026-12-27"},"opt_out_method":{"quote":"You can opt out from this use of your data in your account settings.","url":["https://www.fathom.ai/privacy"],"checked":"2026-12-27","origin":"live-page-2026-12-27"}}')
  AND EXISTS (SELECT 1 FROM tool_tier_facts x WHERE x.tool_id = tools.id AND x.tier IS 'paid_personal'
  AND x.trains_by_default IS 'yes'
  AND x.opt_out_available IS 'yes'
  AND x.zero_data_retention IS 'unclear'
  AND x.dpa_available IS 'unclear'
  AND x.eu_data_residency IS 'unclear'
  AND x.opt_out_method IS 'Turn it off in account settings'
  AND x.opt_out_url IS NULL
  AND x.retention_days IS NULL
  AND x.retention_note IS NULL
  AND x.dpa_url IS NULL
  AND x.source_url IS 'https://www.fathom.ai/privacy'
  AND x.last_verified_at IS '2026-12-27'
  AND x.evidence IS '{"trains_by_default":{"quote":"we may use and create de-identified data generated from Meeting Content Information to improve our Service by training, improving, and customizing our in-house artificial intelligence models.","url":["https://www.fathom.ai/privacy"],"checked":"2026-12-27","origin":"live-page-2026-12-27"},"opt_out_available":{"quote":"You can opt out from this use of your data in your account settings.","url":["https://www.fathom.ai/privacy"],"checked":"2026-12-27","origin":"live-page-2026-12-27"},"opt_out_method":{"quote":"You can opt out from this use of your data in your account settings.","url":["https://www.fathom.ai/privacy"],"checked":"2026-12-27","origin":"live-page-2026-12-27"}}')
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
  AND x.dpa_url IS 'https://fathom.ai/dpa'
  AND x.source_url IS 'https://www.fathom.ai/privacy'
  AND x.last_verified_at IS '2026-12-27'
  AND x.evidence IS '{"dpa_available":{"quote":"We obtain and process your personal information only on behalf of and at the instructions of our Customers in accordance with a Data Processing Agreement available at https://fathom.ai/dpa or other data processing addendum.","url":["https://www.fathom.ai/privacy"],"checked":"2026-12-27","origin":"live-page-2026-12-27"},"dpa_url":{"quote":"We obtain and process your personal information only on behalf of and at the instructions of our Customers in accordance with a Data Processing Agreement available at https://fathom.ai/dpa or other data processing addendum.","url":["https://www.fathom.ai/privacy"],"checked":"2026-12-27","origin":"live-page-2026-12-27"}}')
  AND (SELECT COUNT(*) FROM tool_tier_facts x WHERE x.tool_id = tools.id) = 3
) THEN 'ok' ELSE 'FAIL' END AS result;
SELECT 'krisp.ai' AS check_name, CASE WHEN EXISTS (SELECT 1 FROM tools WHERE tools.name IS 'Krisp'
  AND tools.domain IS 'krisp.ai'
  AND tools.compliance_status IS 'compliant'
  AND tools.summary IS 'Krisp''s home page says "customer data is not used for model training." Its security page adds: "Meeting content is used only to deliver the features you turned on." and "Krisp has opted out of model training with every third-party AI provider."'
  AND tools.data_retention IS NULL
  AND tools.trains_on_user_data IS 0
  AND tools.gdpr_mentioned IS 1
  AND tools.opt_out_available IS 0
  AND tools.source_urls IS '["https://krisp.ai/","https://krisp.ai/security-for-ai-meeting-assistant/","https://krisp.ai/privacy-policy/","https://krisp.ai/terms-of-use/"]'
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
  AND f.source_url IS 'https://krisp.ai/'
  AND f.last_verified_at IS '2026-12-27'
  AND f.evidence IS '{"trains_by_default":{"quote":"customer data is not used for model training. […] Meeting content is used only to deliver the features you turned on.","url":["https://krisp.ai/","https://krisp.ai/security-for-ai-meeting-assistant/"],"checked":"2026-12-27","origin":"live-page-2026-12-27"}}')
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
  AND x.dpa_url IS 'https://krisp.ai/Krisp-DPA-MA.pdf'
  AND x.source_url IS 'https://krisp.ai/'
  AND x.last_verified_at IS '2026-12-27'
  AND x.evidence IS '{"trains_by_default":{"quote":"customer data is not used for model training. […] Meeting content is used only to deliver the features you turned on.","url":["https://krisp.ai/","https://krisp.ai/security-for-ai-meeting-assistant/"],"checked":"2026-12-27","origin":"live-page-2026-12-27"},"opt_out_available":{"quote":"customer data is not used for model training. […] Meeting content is used only to deliver the features you turned on.","url":["https://krisp.ai/","https://krisp.ai/security-for-ai-meeting-assistant/"],"checked":"2026-12-27","origin":"live-page-2026-12-27"},"dpa_available":{"quote":"COMPANY WILL PROCESS SUCH PERSONAL DATA SUBJECT TO ITS DATA PROCESSING ADDENDUM","url":["https://krisp.ai/terms-of-use/"],"checked":"2026-12-27","origin":"live-page-2026-12-27"},"dpa_url":{"quote":"COMPANY WILL PROCESS SUCH PERSONAL DATA SUBJECT TO ITS DATA PROCESSING ADDENDUM","url":["https://krisp.ai/terms-of-use/"],"checked":"2026-12-27","origin":"live-page-2026-12-27"}}')
  AND (SELECT COUNT(*) FROM tool_tier_facts x WHERE x.tool_id = tools.id) = 1
) THEN 'ok' ELSE 'FAIL' END AS result;
SELECT 'notta.ai' AS check_name, CASE WHEN EXISTS (SELECT 1 FROM tools WHERE tools.name IS 'Notta'
  AND tools.domain IS 'notta.ai'
  AND tools.compliance_status IS 'unrated'
  AND tools.summary IS 'Policy unclear: Notta''s privacy policy (1 December 2026) lets it use information "to evaluate and improve the Notta Service." It doesn''t say whether that includes training AI on recordings or transcripts. It rules out training only for some data, such as voice samples: "We do not use enrollment recordings or enrolled voiceprints to train AI models." No opt-out is described.'
  AND tools.data_retention IS NULL
  AND tools.trains_on_user_data IS NULL
  AND tools.gdpr_mentioned IS 1
  AND tools.opt_out_available IS NULL
  AND tools.source_urls IS '["https://www.notta.ai/en/privacy"]'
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
  AND f.source_url IS 'https://www.notta.ai/en/privacy'
  AND f.last_verified_at IS '2026-12-27'
  AND f.evidence IS '{}')
  AND (SELECT COUNT(*) FROM tool_tier_facts x WHERE x.tool_id = tools.id) = 0
) THEN 'ok' ELSE 'FAIL' END AS result;
SELECT 'superhuman.com' AS check_name, CASE WHEN EXISTS (SELECT 1 FROM tools WHERE tools.name IS 'Superhuman'
  AND tools.domain IS 'superhuman.com'
  AND tools.compliance_status IS 'shared_domain_unverified'
  AND tools.summary IS 'Policy text is shared across multiple company products — not verified as specific to this tool.'
  AND tools.data_retention IS NULL
  AND tools.trains_on_user_data IS 1
  AND tools.gdpr_mentioned IS NULL
  AND tools.opt_out_available IS 1
  AND tools.source_urls IS '["https://superhuman.com/legal/privacy-policy","https://help.superhuman.com/hc/en-us/articles/46005588676237-Superhuman-AI-Overview"]'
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
  AND f.source_url IS 'https://superhuman.com/legal/privacy-policy'
  AND f.last_verified_at IS '2026-12-27'
  AND f.evidence IS '{}')
  AND (SELECT COUNT(*) FROM tool_tier_facts x WHERE x.tool_id = tools.id) = 0
) THEN 'ok' ELSE 'FAIL' END AS result;
SELECT 'front.com' AS check_name, CASE WHEN EXISTS (SELECT 1 FROM tools WHERE tools.name IS 'Front'
  AND tools.domain IS 'front.com'
  AND tools.compliance_status IS 'unrated'
  AND tools.summary IS 'Policy unclear: Front''s AI FAQ says it may use what you share with its AI features "to improve the services we provide to you as well." It doesn''t say whether that means training its own models. To avoid it, "you can turn off the AI Features in your settings at any time." Its terms (12 June 2026) cover outside providers: "Front prohibits Subprocessors to use Customer Data to train foundation models."'
  AND tools.data_retention IS NULL
  AND tools.trains_on_user_data IS NULL
  AND tools.gdpr_mentioned IS NULL
  AND tools.opt_out_available IS NULL
  AND tools.source_urls IS '["https://help.front.com/en/articles/2729408","https://front.com/legal/supplemental-terms"]'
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
  AND f.source_url IS 'https://help.front.com/en/articles/2729408'
  AND f.last_verified_at IS '2026-12-27'
  AND f.evidence IS '{}')
  AND (SELECT COUNT(*) FROM tool_tier_facts x WHERE x.tool_id = tools.id) = 0
) THEN 'ok' ELSE 'FAIL' END AS result;
SELECT 'helpscout.com' AS check_name, CASE WHEN EXISTS (SELECT 1 FROM tools WHERE tools.name IS 'Help Scout'
  AND tools.domain IS 'helpscout.com'
  AND tools.compliance_status IS 'compliant_with_caveats'
  AND tools.summary IS 'Help Scout''s terms (June 2026) let it build training datasets from de-identified customer data, "to train and develop Help Scout’s artificial intelligence offerings." There is an opt-out: "Customer may opt out of having Customer Data used for creating Training Datasets at any time by emailing help@helpscout.com." Customers with a signed HIPAA agreement (BAA) are opted out automatically.'
  AND tools.data_retention IS NULL
  AND tools.trains_on_user_data IS 1
  AND tools.gdpr_mentioned IS NULL
  AND tools.opt_out_available IS 1
  AND tools.source_urls IS '["https://www.helpscout.com/company/legal/terms-of-service/","https://www.helpscout.com/company/legal/ai-transparency/"]'
  AND tools.verified IS 1
  AND tools.auto_published IS 0
  AND tools.shared_domain IS 0
  AND tools.sourced_from_archive IS 0
  AND tools.manual_override IS 1
  AND tools.last_checked_at IS '2026-12-27T12:00:00.000Z'
  AND EXISTS (SELECT 1 FROM tool_policy_facts f WHERE f.tool_id = tools.id AND f.trains_by_default IS 'yes'
  AND f.opt_out_method IS 'Email help@helpscout.com'
  AND f.opt_out_url IS 'https://www.helpscout.com/company/legal/terms-of-service/'
  AND f.opt_out_available_on IS 'free'
  AND f.retention_period IS NULL
  AND f.retention_days IS NULL
  AND f.zero_data_retention_offered IS 'unclear'
  AND f.business_plan_differs IS 'unclear'
  AND f.business_plan_note IS NULL
  AND f.source_url IS 'https://www.helpscout.com/company/legal/terms-of-service/'
  AND f.last_verified_at IS '2026-12-27'
  AND f.evidence IS '{"trains_by_default":{"quote":"Customer authorizes Help Scout to aggregate a de-identified version of Customer Data with similar de-identified data from other companies to create training datasets […] to train and develop Help Scout’s artificial intelligence offerings.","url":["https://www.helpscout.com/company/legal/terms-of-service/"],"checked":"2026-12-27","origin":"live-page-2026-12-27"},"opt_out_method":{"quote":"Customer may opt out of having Customer Data used for creating Training Datasets at any time by emailing help@helpscout.com.","url":["https://www.helpscout.com/company/legal/terms-of-service/"],"checked":"2026-12-27","origin":"live-page-2026-12-27"},"opt_out_url":{"quote":"Customer may opt out of having Customer Data used for creating Training Datasets at any time by emailing help@helpscout.com.","url":["https://www.helpscout.com/company/legal/terms-of-service/"],"checked":"2026-12-27","origin":"live-page-2026-12-27"},"opt_out_available_on":{"quote":"Customer may opt out of having Customer Data used for creating Training Datasets at any time by emailing help@helpscout.com.","url":["https://www.helpscout.com/company/legal/terms-of-service/"],"checked":"2026-12-27","origin":"live-page-2026-12-27"}}')
  AND EXISTS (SELECT 1 FROM tool_tier_facts x WHERE x.tool_id = tools.id AND x.tier IS 'business_team'
  AND x.trains_by_default IS 'yes'
  AND x.opt_out_available IS 'yes'
  AND x.zero_data_retention IS 'unclear'
  AND x.dpa_available IS 'yes'
  AND x.eu_data_residency IS 'unclear'
  AND x.opt_out_method IS 'Email help@helpscout.com'
  AND x.opt_out_url IS 'https://www.helpscout.com/company/legal/terms-of-service/'
  AND x.retention_days IS NULL
  AND x.retention_note IS NULL
  AND x.dpa_url IS 'https://www.helpscout.com/company/legal/dpa/'
  AND x.source_url IS 'https://www.helpscout.com/company/legal/terms-of-service/'
  AND x.last_verified_at IS '2026-12-27'
  AND x.evidence IS '{"trains_by_default":{"quote":"Customer authorizes Help Scout to aggregate a de-identified version of Customer Data with similar de-identified data from other companies to create training datasets […] to train and develop Help Scout’s artificial intelligence offerings.","url":["https://www.helpscout.com/company/legal/terms-of-service/"],"checked":"2026-12-27","origin":"live-page-2026-12-27"},"opt_out_available":{"quote":"Customer may opt out of having Customer Data used for creating Training Datasets at any time by emailing help@helpscout.com.","url":["https://www.helpscout.com/company/legal/terms-of-service/"],"checked":"2026-12-27","origin":"live-page-2026-12-27"},"opt_out_method":{"quote":"Customer may opt out of having Customer Data used for creating Training Datasets at any time by emailing help@helpscout.com.","url":["https://www.helpscout.com/company/legal/terms-of-service/"],"checked":"2026-12-27","origin":"live-page-2026-12-27"},"opt_out_url":{"quote":"Customer may opt out of having Customer Data used for creating Training Datasets at any time by emailing help@helpscout.com.","url":["https://www.helpscout.com/company/legal/terms-of-service/"],"checked":"2026-12-27","origin":"live-page-2026-12-27"},"dpa_available":{"quote":"Help Scout shall safeguard the Customer Data in accordance with the Help Scout Data Processing Amendment, available at https://www.helpscout.com/company/legal/dpa/","url":["https://www.helpscout.com/company/legal/terms-of-service/"],"checked":"2026-12-27","origin":"live-page-2026-12-27"},"dpa_url":{"quote":"Help Scout shall safeguard the Customer Data in accordance with the Help Scout Data Processing Amendment, available at https://www.helpscout.com/company/legal/dpa/","url":["https://www.helpscout.com/company/legal/terms-of-service/"],"checked":"2026-12-27","origin":"live-page-2026-12-27"}}')
  AND (SELECT COUNT(*) FROM tool_tier_facts x WHERE x.tool_id = tools.id) = 1
) THEN 'ok' ELSE 'FAIL' END AS result;
SELECT 'make.com' AS check_name, CASE WHEN EXISTS (SELECT 1 FROM tools WHERE tools.name IS 'Make'
  AND tools.domain IS 'make.com'
  AND tools.compliance_status IS 'unrated'
  AND tools.summary IS 'Policy unclear: the only clear statement found covers one app, the Make AI Toolkit: "Make does not store your data and your data is not used to train the AI." No page read says the same for Make''s other AI features or for the data your scenarios process.'
  AND tools.data_retention IS NULL
  AND tools.trains_on_user_data IS NULL
  AND tools.gdpr_mentioned IS NULL
  AND tools.opt_out_available IS NULL
  AND tools.source_urls IS '["https://apps.make.com/ai-tools"]'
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
  AND f.source_url IS 'https://apps.make.com/ai-tools'
  AND f.last_verified_at IS '2026-12-27'
  AND f.evidence IS '{}')
  AND (SELECT COUNT(*) FROM tool_tier_facts x WHERE x.tool_id = tools.id) = 0
) THEN 'ok' ELSE 'FAIL' END AS result;
SELECT 'reclaim.ai' AS check_name, CASE WHEN EXISTS (SELECT 1 FROM tools WHERE tools.name IS 'Reclaim.ai'
  AND tools.domain IS 'reclaim.ai'
  AND tools.compliance_status IS 'compliant'
  AND tools.summary IS 'Reclaim''s home page says: "No AI training on your data". Its privacy policy says it won''t use personal data, including calendars, "to train any large language or other generative AI models unless we have separately and explicitly obtained your prior consent". It also uses classic machine learning, which the policy doesn''t cover separately. All data is hosted in the USA.'
  AND tools.data_retention IS NULL
  AND tools.trains_on_user_data IS 0
  AND tools.gdpr_mentioned IS 1
  AND tools.opt_out_available IS 0
  AND tools.source_urls IS '["https://reclaim.ai/","https://reclaim.ai/privacy","https://reclaim.ai/security","https://help.reclaim.ai/en/articles/13178785-reclaim-ai-disclosure"]'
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
  AND f.source_url IS 'https://reclaim.ai/'
  AND f.last_verified_at IS '2026-12-27'
  AND f.evidence IS '{"trains_by_default":{"quote":"No AI training on your data […] to train any large language or other generative AI models unless we have separately and explicitly obtained your prior consent","url":["https://reclaim.ai/","https://reclaim.ai/privacy"],"checked":"2026-12-27","origin":"live-page-2026-12-27"}}')
  AND EXISTS (SELECT 1 FROM tool_tier_facts x WHERE x.tool_id = tools.id AND x.tier IS 'consumer_free'
  AND x.trains_by_default IS 'no'
  AND x.opt_out_available IS 'not_applicable'
  AND x.zero_data_retention IS 'unclear'
  AND x.dpa_available IS 'unclear'
  AND x.eu_data_residency IS 'no'
  AND x.opt_out_method IS NULL
  AND x.opt_out_url IS NULL
  AND x.retention_days IS NULL
  AND x.retention_note IS NULL
  AND x.dpa_url IS NULL
  AND x.source_url IS 'https://reclaim.ai/'
  AND x.last_verified_at IS '2026-12-27'
  AND x.evidence IS '{"trains_by_default":{"quote":"No AI training on your data […] to train any large language or other generative AI models unless we have separately and explicitly obtained your prior consent […] 100% free forever plan","url":["https://reclaim.ai/","https://reclaim.ai/privacy"],"checked":"2026-12-27","origin":"live-page-2026-12-27"},"opt_out_available":{"quote":"No AI training on your data […] to train any large language or other generative AI models unless we have separately and explicitly obtained your prior consent […] 100% free forever plan","url":["https://reclaim.ai/","https://reclaim.ai/privacy"],"checked":"2026-12-27","origin":"live-page-2026-12-27"},"eu_data_residency":{"quote":"All data is hosted in the USA, with redundancy between us-east-1 and us-east-2 regions.","url":["https://reclaim.ai/security"],"checked":"2026-12-27","origin":"live-page-2026-12-27"}}')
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
  AND x.dpa_url IS 'https://reclaim.ai/dpa'
  AND x.source_url IS 'https://reclaim.ai/'
  AND x.last_verified_at IS '2026-12-27'
  AND x.evidence IS '{"trains_by_default":{"quote":"No AI training on your data […] to train any large language or other generative AI models unless we have separately and explicitly obtained your prior consent","url":["https://reclaim.ai/","https://reclaim.ai/privacy"],"checked":"2026-12-27","origin":"live-page-2026-12-27"},"opt_out_available":{"quote":"No AI training on your data […] to train any large language or other generative AI models unless we have separately and explicitly obtained your prior consent","url":["https://reclaim.ai/","https://reclaim.ai/privacy"],"checked":"2026-12-27","origin":"live-page-2026-12-27"},"dpa_available":{"quote":"A copy of our Data Processing Addendum can be found at: https://reclaim.ai/dpa","url":["https://reclaim.ai/privacy"],"checked":"2026-12-27","origin":"live-page-2026-12-27"},"dpa_url":{"quote":"A copy of our Data Processing Addendum can be found at: https://reclaim.ai/dpa","url":["https://reclaim.ai/privacy"],"checked":"2026-12-27","origin":"live-page-2026-12-27"},"eu_data_residency":{"quote":"All data is hosted in the USA, with redundancy between us-east-1 and us-east-2 regions.","url":["https://reclaim.ai/security"],"checked":"2026-12-27","origin":"live-page-2026-12-27"}}')
  AND (SELECT COUNT(*) FROM tool_tier_facts x WHERE x.tool_id = tools.id) = 2
) THEN 'ok' ELSE 'FAIL' END AS result;
SELECT 'usemotion.com' AS check_name, CASE WHEN EXISTS (SELECT 1 FROM tools WHERE tools.name IS 'Motion'
  AND tools.domain IS 'usemotion.com'
  AND tools.compliance_status IS 'unrated'
  AND tools.summary IS 'Policy unclear: Motion''s pages disagree. Its security page says: "Motion does not—and never will—train AI models using your data." Its subscription agreement (14 October 2025) says: "Motion may also use Service Data in an anonymized manner, such as conversion to numerical value, for the training of the machine learning models to support certain features and functionality within the Services." No opt-out is described.'
  AND tools.data_retention IS NULL
  AND tools.trains_on_user_data IS NULL
  AND tools.gdpr_mentioned IS NULL
  AND tools.opt_out_available IS NULL
  AND tools.source_urls IS '["https://www.usemotion.com/security","https://www.usemotion.com/legal/master-subscription-agreement"]'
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
  AND f.source_url IS 'https://www.usemotion.com/security'
  AND f.last_verified_at IS '2026-12-27'
  AND f.evidence IS '{}')
  AND EXISTS (SELECT 1 FROM tool_tier_facts x WHERE x.tool_id = tools.id AND x.tier IS 'business_team'
  AND x.trains_by_default IS 'unclear'
  AND x.opt_out_available IS 'unclear'
  AND x.zero_data_retention IS 'unclear'
  AND x.dpa_available IS 'unclear'
  AND x.eu_data_residency IS 'no'
  AND x.opt_out_method IS NULL
  AND x.opt_out_url IS NULL
  AND x.retention_days IS NULL
  AND x.retention_note IS NULL
  AND x.dpa_url IS NULL
  AND x.source_url IS 'https://www.usemotion.com/security'
  AND x.last_verified_at IS '2026-12-27'
  AND x.evidence IS '{"eu_data_residency":{"quote":"Data is not stored in the European Union","url":["https://www.usemotion.com/security"],"checked":"2026-12-27","origin":"live-page-2026-12-27"}}')
  AND (SELECT COUNT(*) FROM tool_tier_facts x WHERE x.tool_id = tools.id) = 1
) THEN 'ok' ELSE 'FAIL' END AS result;
SELECT 'obsidian.md' AS check_name, CASE WHEN EXISTS (SELECT 1 FROM tools WHERE tools.name IS 'Obsidian'
  AND tools.domain IS 'obsidian.md'
  AND tools.compliance_status IS 'unrated'
  AND tools.summary IS 'Obsidian''s privacy policy (November 2023) doesn''t mention AI or training, so it can''t be rated. It does limit what Obsidian receives: "All data is saved locally on your device and is never sent to our servers." "With Obsidian Sync, your data, including file names, is end-to-end encrypted." "We do not collect any telemetry data."'
  AND tools.data_retention IS NULL
  AND tools.trains_on_user_data IS NULL
  AND tools.gdpr_mentioned IS NULL
  AND tools.opt_out_available IS NULL
  AND tools.source_urls IS '["https://obsidian.md/privacy"]'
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
  AND f.source_url IS 'https://obsidian.md/privacy'
  AND f.last_verified_at IS '2026-12-27'
  AND f.evidence IS '{}')
  AND (SELECT COUNT(*) FROM tool_tier_facts x WHERE x.tool_id = tools.id) = 0
) THEN 'ok' ELSE 'FAIL' END AS result;
SELECT 'craft.do' AS check_name, CASE WHEN EXISTS (SELECT 1 FROM tools WHERE tools.name IS 'Craft'
  AND tools.domain IS 'craft.do'
  AND tools.compliance_status IS 'compliant'
  AND tools.summary IS 'Craft''s terms (10 November 2025) say: "Craft does not use your User Content, and does not permit any of its service providers or subprocessors to use your User Content, to train, fine-tune, or otherwise improve any artificial intelligence or machine learning models used to provide the Service or any AI feature within it." The one exception is feedback you choose to send about an AI feature.'
  AND tools.data_retention IS NULL
  AND tools.trains_on_user_data IS 0
  AND tools.gdpr_mentioned IS NULL
  AND tools.opt_out_available IS 0
  AND tools.source_urls IS '["https://www.craft.do/terms"]'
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
  AND f.source_url IS 'https://www.craft.do/terms'
  AND f.last_verified_at IS '2026-12-27'
  AND f.evidence IS '{"trains_by_default":{"quote":"Craft does not use your User Content, and does not permit any of its service providers or subprocessors to use your User Content, to train, fine-tune, or otherwise improve any artificial intelligence or machine learning models used to provide the Service or any AI feature within it.","url":["https://www.craft.do/terms"],"checked":"2026-12-27","origin":"live-page-2026-12-27"}}')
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
  AND x.source_url IS 'https://www.craft.do/terms'
  AND x.last_verified_at IS '2026-12-27'
  AND x.evidence IS '{"trains_by_default":{"quote":"Craft does not use your User Content, and does not permit any of its service providers or subprocessors to use your User Content, to train, fine-tune, or otherwise improve any artificial intelligence or machine learning models used to provide the Service or any AI feature within it.","url":["https://www.craft.do/terms"],"checked":"2026-12-27","origin":"live-page-2026-12-27"},"opt_out_available":{"quote":"Craft does not use your User Content, and does not permit any of its service providers or subprocessors to use your User Content, to train, fine-tune, or otherwise improve any artificial intelligence or machine learning models used to provide the Service or any AI feature within it.","url":["https://www.craft.do/terms"],"checked":"2026-12-27","origin":"live-page-2026-12-27"}}')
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
  AND x.source_url IS 'https://www.craft.do/terms'
  AND x.last_verified_at IS '2026-12-27'
  AND x.evidence IS '{"trains_by_default":{"quote":"Craft does not use your User Content, and does not permit any of its service providers or subprocessors to use your User Content, to train, fine-tune, or otherwise improve any artificial intelligence or machine learning models used to provide the Service or any AI feature within it.","url":["https://www.craft.do/terms"],"checked":"2026-12-27","origin":"live-page-2026-12-27"},"opt_out_available":{"quote":"Craft does not use your User Content, and does not permit any of its service providers or subprocessors to use your User Content, to train, fine-tune, or otherwise improve any artificial intelligence or machine learning models used to provide the Service or any AI feature within it.","url":["https://www.craft.do/terms"],"checked":"2026-12-27","origin":"live-page-2026-12-27"}}')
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
  AND x.source_url IS 'https://www.craft.do/terms'
  AND x.last_verified_at IS '2026-12-27'
  AND x.evidence IS '{"trains_by_default":{"quote":"Craft does not use your User Content, and does not permit any of its service providers or subprocessors to use your User Content, to train, fine-tune, or otherwise improve any artificial intelligence or machine learning models used to provide the Service or any AI feature within it.","url":["https://www.craft.do/terms"],"checked":"2026-12-27","origin":"live-page-2026-12-27"},"opt_out_available":{"quote":"Craft does not use your User Content, and does not permit any of its service providers or subprocessors to use your User Content, to train, fine-tune, or otherwise improve any artificial intelligence or machine learning models used to provide the Service or any AI feature within it.","url":["https://www.craft.do/terms"],"checked":"2026-12-27","origin":"live-page-2026-12-27"}}')
  AND (SELECT COUNT(*) FROM tool_tier_facts x WHERE x.tool_id = tools.id) = 3
) THEN 'ok' ELSE 'FAIL' END AS result;
SELECT 'pipedrive.com' AS check_name, CASE WHEN EXISTS (SELECT 1 FROM tools WHERE tools.name IS 'Pipedrive'
  AND tools.domain IS 'pipedrive.com'
  AND tools.compliance_status IS 'compliant'
  AND tools.summary IS 'Pipedrive''s AI help page (10 September 2026) says: "Pipedrive does not permit third parties to use client data to improve or train AI models, nor do we use client data to train our models without your permission." New accounts in the EU are normally stored in the EU.'
  AND tools.data_retention IS NULL
  AND tools.trains_on_user_data IS 0
  AND tools.gdpr_mentioned IS NULL
  AND tools.opt_out_available IS 0
  AND tools.source_urls IS '["https://support.pipedrive.com/en/article/nova-faq"]'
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
  AND f.source_url IS 'https://support.pipedrive.com/en/article/nova-faq'
  AND f.last_verified_at IS '2026-12-27'
  AND f.evidence IS '{"trains_by_default":{"quote":"Pipedrive does not permit third parties to use client data to improve or train AI models, nor do we use client data to train our models without your permission.","url":["https://support.pipedrive.com/en/article/nova-faq"],"checked":"2026-12-27","origin":"live-page-2026-12-27"}}')
  AND EXISTS (SELECT 1 FROM tool_tier_facts x WHERE x.tool_id = tools.id AND x.tier IS 'business_team'
  AND x.trains_by_default IS 'no'
  AND x.opt_out_available IS 'not_applicable'
  AND x.zero_data_retention IS 'unclear'
  AND x.dpa_available IS 'yes'
  AND x.eu_data_residency IS 'yes'
  AND x.opt_out_method IS NULL
  AND x.opt_out_url IS NULL
  AND x.retention_days IS NULL
  AND x.retention_note IS 'Deleted within 180 days of closing the account (60 days for free trials). Backups are kept 90 days longer.'
  AND x.dpa_url IS 'https://www.pipedrive.com/en/privacy/dpa'
  AND x.source_url IS 'https://support.pipedrive.com/en/article/nova-faq'
  AND x.last_verified_at IS '2026-12-27'
  AND x.evidence IS '{"trains_by_default":{"quote":"Pipedrive does not permit third parties to use client data to improve or train AI models, nor do we use client data to train our models without your permission.","url":["https://support.pipedrive.com/en/article/nova-faq"],"checked":"2026-12-27","origin":"live-page-2026-12-27"},"opt_out_available":{"quote":"Pipedrive does not permit third parties to use client data to improve or train AI models, nor do we use client data to train our models without your permission.","url":["https://support.pipedrive.com/en/article/nova-faq"],"checked":"2026-12-27","origin":"live-page-2026-12-27"},"dpa_available":{"quote":"DPA, Section 8 and Annex 2 (Technical and Organizational Measures): https://www.pipedrive.com/en/privacy/dpa","url":["https://support.pipedrive.com/en/article/nova-faq"],"checked":"2026-12-27","origin":"live-page-2026-12-27"},"dpa_url":{"quote":"DPA, Section 8 and Annex 2 (Technical and Organizational Measures): https://www.pipedrive.com/en/privacy/dpa","url":["https://support.pipedrive.com/en/article/nova-faq"],"checked":"2026-12-27","origin":"live-page-2026-12-27"},"eu_data_residency":{"quote":"New accounts are routed to the nearest regional data center based on your location: EU for EU clients","url":["https://support.pipedrive.com/en/article/nova-faq"],"checked":"2026-12-27","origin":"live-page-2026-12-27"},"retention_note":{"quote":"After an account is closed, content is deleted within 180 days (60 days for free trial accounts). Server archival backups are kept for 90 days after that.","url":["https://support.pipedrive.com/en/article/nova-faq"],"checked":"2026-12-27","origin":"live-page-2026-12-27"}}')
  AND (SELECT COUNT(*) FROM tool_tier_facts x WHERE x.tool_id = tools.id) = 1
) THEN 'ok' ELSE 'FAIL' END AS result;
SELECT 'calendly.com' AS check_name, CASE WHEN EXISTS (SELECT 1 FROM tools WHERE tools.name IS 'Calendly'
  AND tools.domain IS 'calendly.com'
  AND tools.compliance_status IS 'compliant'
  AND tools.summary IS 'Calendly''s help page (17 December 2026) says: "Calendly doesn''t use your data to train AI models. Third-party AI companies also don''t train on your data. This applies to all Calendly AI features." All data is stored in the USA.'
  AND tools.data_retention IS NULL
  AND tools.trains_on_user_data IS 0
  AND tools.gdpr_mentioned IS NULL
  AND tools.opt_out_available IS 0
  AND tools.source_urls IS '["https://calendly.com/help/where-is-my-callie-data-stored-and-how-is-it-protected"]'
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
  AND f.source_url IS 'https://calendly.com/help/where-is-my-callie-data-stored-and-how-is-it-protected'
  AND f.last_verified_at IS '2026-12-27'
  AND f.evidence IS '{"trains_by_default":{"quote":"Calendly doesn''t use your data to train AI models. Third-party AI companies also don''t train on your data. This applies to all Calendly AI features.","url":["https://calendly.com/help/where-is-my-callie-data-stored-and-how-is-it-protected"],"checked":"2026-12-27","origin":"live-page-2026-12-27"}}')
  AND EXISTS (SELECT 1 FROM tool_tier_facts x WHERE x.tool_id = tools.id AND x.tier IS 'business_team'
  AND x.trains_by_default IS 'no'
  AND x.opt_out_available IS 'not_applicable'
  AND x.zero_data_retention IS 'unclear'
  AND x.dpa_available IS 'unclear'
  AND x.eu_data_residency IS 'no'
  AND x.opt_out_method IS NULL
  AND x.opt_out_url IS NULL
  AND x.retention_days IS NULL
  AND x.retention_note IS NULL
  AND x.dpa_url IS NULL
  AND x.source_url IS 'https://calendly.com/help/where-is-my-callie-data-stored-and-how-is-it-protected'
  AND x.last_verified_at IS '2026-12-27'
  AND x.evidence IS '{"trains_by_default":{"quote":"Calendly doesn''t use your data to train AI models. Third-party AI companies also don''t train on your data. This applies to all Calendly AI features.","url":["https://calendly.com/help/where-is-my-callie-data-stored-and-how-is-it-protected"],"checked":"2026-12-27","origin":"live-page-2026-12-27"},"opt_out_available":{"quote":"Calendly doesn''t use your data to train AI models. Third-party AI companies also don''t train on your data. This applies to all Calendly AI features.","url":["https://calendly.com/help/where-is-my-callie-data-stored-and-how-is-it-protected"],"checked":"2026-12-27","origin":"live-page-2026-12-27"},"eu_data_residency":{"quote":"Calendly stores all data in secure, US-based data centers","url":["https://calendly.com/help/where-is-my-callie-data-stored-and-how-is-it-protected"],"checked":"2026-12-27","origin":"live-page-2026-12-27"}}')
  AND (SELECT COUNT(*) FROM tool_tier_facts x WHERE x.tool_id = tools.id) = 1
) THEN 'ok' ELSE 'FAIL' END AS result;
SELECT 'lucid.co' AS check_name, CASE WHEN EXISTS (SELECT 1 FROM tools WHERE tools.name IS 'Lucid (Lucidchart, Lucidspark)'
  AND tools.domain IS 'lucid.co'
  AND tools.compliance_status IS 'unrated'
  AND tools.summary IS 'Policy unclear: Lucid''s promise about its own models has a condition: "Lucid does not use customer data to train models in a way that breaches the confidentiality of our customers'' data." That leaves room for training that keeps data confidential. Outside AI providers may not train on it. "Admin on Team and Enterprise accounts can disable AI for their accounts."'
  AND tools.data_retention IS NULL
  AND tools.trains_on_user_data IS NULL
  AND tools.gdpr_mentioned IS NULL
  AND tools.opt_out_available IS NULL
  AND tools.source_urls IS '["https://help.lucid.co/hc/en-us/articles/31463501699476-AI-in-Lucid-overview","https://lucid.co/supplemental-AI-terms"]'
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
  AND f.source_url IS 'https://help.lucid.co/hc/en-us/articles/31463501699476-AI-in-Lucid-overview'
  AND f.last_verified_at IS '2026-12-27'
  AND f.evidence IS '{}')
  AND (SELECT COUNT(*) FROM tool_tier_facts x WHERE x.tool_id = tools.id) = 0
) THEN 'ok' ELSE 'FAIL' END AS result;
SELECT 'smartsheet.com' AS check_name, CASE WHEN EXISTS (SELECT 1 FROM tools WHERE tools.name IS 'Smartsheet'
  AND tools.domain IS 'smartsheet.com'
  AND tools.compliance_status IS 'compliant'
  AND tools.summary IS 'Smartsheet''s security page asks "Does Smartsheet use customer data to train AI models?" and answers: "No, we do not." It adds: "Smartsheet will never use your information to train our LLM providers’ models, nor do we aggregate or share your data across customers." Its Trust Center covers only outside companies'' models. You can choose to store data in the US, EU or Australia.'
  AND tools.data_retention IS NULL
  AND tools.trains_on_user_data IS 0
  AND tools.gdpr_mentioned IS 1
  AND tools.opt_out_available IS 0
  AND tools.source_urls IS '["https://www.smartsheet.com/enterprise-grade-security","https://www.smartsheet.com/trust"]'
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
  AND f.source_url IS 'https://www.smartsheet.com/enterprise-grade-security'
  AND f.last_verified_at IS '2026-12-27'
  AND f.evidence IS '{"trains_by_default":{"quote":"Does Smartsheet use customer data to train AI models? […] No, we do not. […] Smartsheet will never use your information to train our LLM providers’ models, nor do we aggregate or share your data across customers.","url":["https://www.smartsheet.com/enterprise-grade-security"],"checked":"2026-12-27","origin":"live-page-2026-12-27"}}')
  AND EXISTS (SELECT 1 FROM tool_tier_facts x WHERE x.tool_id = tools.id AND x.tier IS 'business_team'
  AND x.trains_by_default IS 'no'
  AND x.opt_out_available IS 'not_applicable'
  AND x.zero_data_retention IS 'unclear'
  AND x.dpa_available IS 'unclear'
  AND x.eu_data_residency IS 'yes'
  AND x.opt_out_method IS NULL
  AND x.opt_out_url IS NULL
  AND x.retention_days IS NULL
  AND x.retention_note IS NULL
  AND x.dpa_url IS NULL
  AND x.source_url IS 'https://www.smartsheet.com/enterprise-grade-security'
  AND x.last_verified_at IS '2026-12-27'
  AND x.evidence IS '{"trains_by_default":{"quote":"Does Smartsheet use customer data to train AI models? […] No, we do not. […] Smartsheet will never use your information to train our LLM providers’ models, nor do we aggregate or share your data across customers.","url":["https://www.smartsheet.com/enterprise-grade-security"],"checked":"2026-12-27","origin":"live-page-2026-12-27"},"opt_out_available":{"quote":"Does Smartsheet use customer data to train AI models? […] No, we do not. […] Smartsheet will never use your information to train our LLM providers’ models, nor do we aggregate or share your data across customers.","url":["https://www.smartsheet.com/enterprise-grade-security"],"checked":"2026-12-27","origin":"live-page-2026-12-27"},"eu_data_residency":{"quote":"Smartsheet Regions lets you choose — US, EU, or Australia","url":["https://www.smartsheet.com/trust"],"checked":"2026-12-27","origin":"live-page-2026-12-27"}}')
  AND (SELECT COUNT(*) FROM tool_tier_facts x WHERE x.tool_id = tools.id) = 1
) THEN 'ok' ELSE 'FAIL' END AS result;
SELECT 'braze.com' AS check_name, CASE WHEN EXISTS (SELECT 1 FROM tools WHERE tools.name IS 'Braze'
  AND tools.domain IS 'braze.com'
  AND tools.compliance_status IS 'unrated'
  AND tools.summary IS 'Policy unclear: Braze''s promise covers its generative AI only: "Data sent to a Braze-provided model is not used to train or improve it." Its predictive features work differently: "Features that learn find patterns in outcomes across many users, or across one user’s own history." The page doesn''t say whether what they learn stays within your account.'
  AND tools.data_retention IS NULL
  AND tools.trains_on_user_data IS NULL
  AND tools.gdpr_mentioned IS NULL
  AND tools.opt_out_available IS NULL
  AND tools.source_urls IS '["https://www.braze.com/docs/user_guide/brazeai"]'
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
  AND f.source_url IS 'https://www.braze.com/docs/user_guide/brazeai'
  AND f.last_verified_at IS '2026-12-27'
  AND f.evidence IS '{}')
  AND (SELECT COUNT(*) FROM tool_tier_facts x WHERE x.tool_id = tools.id) = 0
) THEN 'ok' ELSE 'FAIL' END AS result;
SELECT 'klaviyo.com' AS check_name, CASE WHEN EXISTS (SELECT 1 FROM tools WHERE tools.name IS 'Klaviyo'
  AND tools.domain IS 'klaviyo.com'
  AND tools.compliance_status IS 'not_compliant'
  AND tools.summary IS 'Klaviyo''s AI FAQ (29 June 2026) says: "To improve and train our proprietary models, Klaviyo uses aggregated or de-identified data." It adds: "Klaviyo does not train AI models that allow other customers to replicate your proprietary content, brand voice, or strategy." You can choose not to use its generative AI features, but no opt-out from the training itself is described.'
  AND tools.data_retention IS NULL
  AND tools.trains_on_user_data IS 1
  AND tools.gdpr_mentioned IS NULL
  AND tools.opt_out_available IS 0
  AND tools.source_urls IS '["https://www.klaviyo.com/legal/ai-faqs"]'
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
  AND f.source_url IS 'https://www.klaviyo.com/legal/ai-faqs'
  AND f.last_verified_at IS '2026-12-27'
  AND f.evidence IS '{"trains_by_default":{"quote":"To improve and train our proprietary models, Klaviyo uses aggregated or de-identified data.","url":["https://www.klaviyo.com/legal/ai-faqs"],"checked":"2026-12-27","origin":"live-page-2026-12-27"}}')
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
  AND x.source_url IS 'https://www.klaviyo.com/legal/ai-faqs'
  AND x.last_verified_at IS '2026-12-27'
  AND x.evidence IS '{"trains_by_default":{"quote":"To improve and train our proprietary models, Klaviyo uses aggregated or de-identified data.","url":["https://www.klaviyo.com/legal/ai-faqs"],"checked":"2026-12-27","origin":"live-page-2026-12-27"}}')
  AND (SELECT COUNT(*) FROM tool_tier_facts x WHERE x.tool_id = tools.id) = 1
) THEN 'ok' ELSE 'FAIL' END AS result;
SELECT 'segment.com' AS check_name, CASE WHEN EXISTS (SELECT 1 FROM tools WHERE tools.name IS 'Segment (Twilio)'
  AND tools.domain IS 'segment.com'
  AND tools.compliance_status IS 'shared_domain_unverified'
  AND tools.summary IS 'Policy text is shared across multiple company products — not verified as specific to this tool.'
  AND tools.data_retention IS NULL
  AND tools.trains_on_user_data IS NULL
  AND tools.gdpr_mentioned IS NULL
  AND tools.opt_out_available IS NULL
  AND tools.source_urls IS '["https://www.twilio.com/en-us/legal/privacy","https://www.twilio.com/docs/segment/unify/traits/predictions/predictions-nutrition-facts"]'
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
  AND f.source_url IS 'https://www.twilio.com/en-us/legal/privacy'
  AND f.last_verified_at IS '2026-12-27'
  AND f.evidence IS '{}')
  AND (SELECT COUNT(*) FROM tool_tier_facts x WHERE x.tool_id = tools.id) = 0
) THEN 'ok' ELSE 'FAIL' END AS result;
SELECT 'amplitude.com' AS check_name, CASE WHEN EXISTS (SELECT 1 FROM tools WHERE tools.name IS 'Amplitude'
  AND tools.domain IS 'amplitude.com'
  AND tools.compliance_status IS 'compliant'
  AND tools.summary IS 'Amplitude''s Agent Analytics FAQ says: "Amplitude does not use your data to train AI models." Its AI privacy page says: "Amplitude applies privacy, isolation, and no-training controls to every AI feature, including Agents." Its contracts stop its AI providers training on your data too. Organisations set up in its EU data centre keep their data in the EU.'
  AND tools.data_retention IS NULL
  AND tools.trains_on_user_data IS 0
  AND tools.gdpr_mentioned IS NULL
  AND tools.opt_out_available IS 0
  AND tools.source_urls IS '["https://amplitude.com/docs/amplitude-ai/agent-analytics/faq","https://amplitude.com/docs/amplitude-ai/privacy-and-security"]'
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
  AND f.source_url IS 'https://amplitude.com/docs/amplitude-ai/agent-analytics/faq'
  AND f.last_verified_at IS '2026-12-27'
  AND f.evidence IS '{"trains_by_default":{"quote":"Amplitude does not use your data to train AI models. […] Amplitude applies privacy, isolation, and no-training controls to every AI feature, including Agents.","url":["https://amplitude.com/docs/amplitude-ai/agent-analytics/faq","https://amplitude.com/docs/amplitude-ai/privacy-and-security"],"checked":"2026-12-27","origin":"live-page-2026-12-27"}}')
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
  AND x.dpa_url IS NULL
  AND x.source_url IS 'https://amplitude.com/docs/amplitude-ai/agent-analytics/faq'
  AND x.last_verified_at IS '2026-12-27'
  AND x.evidence IS '{"trains_by_default":{"quote":"Amplitude does not use your data to train AI models. […] Amplitude applies privacy, isolation, and no-training controls to every AI feature, including Agents.","url":["https://amplitude.com/docs/amplitude-ai/agent-analytics/faq","https://amplitude.com/docs/amplitude-ai/privacy-and-security"],"checked":"2026-12-27","origin":"live-page-2026-12-27"},"opt_out_available":{"quote":"Amplitude does not use your data to train AI models. […] Amplitude applies privacy, isolation, and no-training controls to every AI feature, including Agents.","url":["https://amplitude.com/docs/amplitude-ai/agent-analytics/faq","https://amplitude.com/docs/amplitude-ai/privacy-and-security"],"checked":"2026-12-27","origin":"live-page-2026-12-27"},"dpa_available":{"quote":"the broader platform remains covered by Amplitude’s Data Processing Addendum (DPA) and independent audits.","url":["https://amplitude.com/docs/amplitude-ai/privacy-and-security"],"checked":"2026-12-27","origin":"live-page-2026-12-27"},"eu_data_residency":{"quote":"If Amplitude provisions your organization in Amplitude’s EU data center, your data never leaves the EU when you use Amplitude’s AI features, including Agents.","url":["https://amplitude.com/docs/amplitude-ai/privacy-and-security"],"checked":"2026-12-27","origin":"live-page-2026-12-27"}}')
  AND (SELECT COUNT(*) FROM tool_tier_facts x WHERE x.tool_id = tools.id) = 1
) THEN 'ok' ELSE 'FAIL' END AS result;
SELECT 'mixpanel.com' AS check_name, CASE WHEN EXISTS (SELECT 1 FROM tools WHERE tools.name IS 'Mixpanel'
  AND tools.domain IS 'mixpanel.com'
  AND tools.compliance_status IS 'compliant'
  AND tools.summary IS 'Mixpanel''s AI terms (2 June 2026) say: "Mixpanel will not use Inputs or Outputs to train or fine-tune the AI Features, except solely for the benefit of Customer." It may use de-identified inputs and outputs to improve its AI features in other ways, but not to train generative AI. Its AI providers may not train on them either.'
  AND tools.data_retention IS NULL
  AND tools.trains_on_user_data IS 0
  AND tools.gdpr_mentioned IS NULL
  AND tools.opt_out_available IS 0
  AND tools.source_urls IS '["https://mixpanel.com/legal/supplemental-terms/"]'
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
  AND f.source_url IS 'https://mixpanel.com/legal/supplemental-terms/'
  AND f.last_verified_at IS '2026-12-27'
  AND f.evidence IS '{"trains_by_default":{"quote":"Mixpanel will not use Inputs or Outputs to train or fine-tune the AI Features, except solely for the benefit of Customer.","url":["https://mixpanel.com/legal/supplemental-terms/"],"checked":"2026-12-27","origin":"live-page-2026-12-27"}}')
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
  AND x.source_url IS 'https://mixpanel.com/legal/supplemental-terms/'
  AND x.last_verified_at IS '2026-12-27'
  AND x.evidence IS '{"trains_by_default":{"quote":"Mixpanel will not use Inputs or Outputs to train or fine-tune the AI Features, except solely for the benefit of Customer.","url":["https://mixpanel.com/legal/supplemental-terms/"],"checked":"2026-12-27","origin":"live-page-2026-12-27"},"opt_out_available":{"quote":"Mixpanel will not use Inputs or Outputs to train or fine-tune the AI Features, except solely for the benefit of Customer.","url":["https://mixpanel.com/legal/supplemental-terms/"],"checked":"2026-12-27","origin":"live-page-2026-12-27"}}')
  AND (SELECT COUNT(*) FROM tool_tier_facts x WHERE x.tool_id = tools.id) = 1
) THEN 'ok' ELSE 'FAIL' END AS result;
SELECT 'one card per domain' AS check_name, CASE WHEN (
  SELECT COUNT(*) FROM tools WHERE lower(domain) IN ('fathom.video', 'www.fathom.video', 'fathom.ai', 'www.fathom.ai', 'krisp.ai', 'www.krisp.ai', 'notta.ai', 'www.notta.ai', 'superhuman.com', 'www.superhuman.com', 'front.com', 'www.front.com', 'helpscout.com', 'www.helpscout.com', 'make.com', 'www.make.com', 'reclaim.ai', 'www.reclaim.ai', 'usemotion.com', 'www.usemotion.com', 'obsidian.md', 'www.obsidian.md', 'craft.do', 'www.craft.do', 'pipedrive.com', 'www.pipedrive.com', 'calendly.com', 'www.calendly.com', 'lucid.co', 'www.lucid.co', 'smartsheet.com', 'www.smartsheet.com', 'braze.com', 'www.braze.com', 'klaviyo.com', 'www.klaviyo.com', 'segment.com', 'www.segment.com', 'amplitude.com', 'www.amplitude.com', 'mixpanel.com', 'www.mixpanel.com')
) = 20 THEN 'ok' ELSE 'FAIL' END AS result;
SELECT 'changelog' AS check_name, CASE WHEN (
  SELECT COUNT(DISTINCT t.id) FROM compliance_changelog c JOIN tools t ON t.id = c.tool_id
  WHERE t.domain IN ('fathom.video', 'krisp.ai', 'notta.ai', 'superhuman.com', 'front.com', 'helpscout.com', 'make.com', 'reclaim.ai', 'usemotion.com', 'obsidian.md', 'craft.do', 'pipedrive.com', 'calendly.com', 'lucid.co', 'smartsheet.com', 'braze.com', 'klaviyo.com', 'segment.com', 'amplitude.com', 'mixpanel.com') AND c.old_status IS NULL AND c.new_status = t.compliance_status
) = 20 THEN 'ok' ELSE 'FAIL' END AS result;

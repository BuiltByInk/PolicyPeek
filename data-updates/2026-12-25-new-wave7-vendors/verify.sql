-- Read-only. Run after apply.sql. Every result must be 'ok'.
SELECT 'continue.dev' AS check_name, CASE WHEN EXISTS (SELECT 1 FROM tools WHERE tools.name IS 'Continue'
  AND tools.domain IS 'continue.dev'
  AND tools.compliance_status IS 'unrated'
  AND tools.summary IS 'Policy unclear, and the service has closed. Its home page says: "Continue was acquired by Cursor." It adds that user data has been deleted, with some legal and business exceptions. The terms still online (October 2025) let it use output "for our business purposes, including improvement of our products and services", without saying whether that includes training. The open-source code is still available.'
  AND tools.data_retention IS NULL
  AND tools.trains_on_user_data IS NULL
  AND tools.gdpr_mentioned IS NULL
  AND tools.opt_out_available IS NULL
  AND tools.source_urls IS '["https://continue.dev/","https://continue.dev/terms-conditions/"]'
  AND tools.verified IS 1
  AND tools.auto_published IS 0
  AND tools.shared_domain IS 0
  AND tools.sourced_from_archive IS 0
  AND tools.manual_override IS 1
  AND tools.last_checked_at IS '2026-12-25T12:45:00.000Z'
  AND EXISTS (SELECT 1 FROM tool_policy_facts f WHERE f.tool_id = tools.id AND f.trains_by_default IS 'unclear'
  AND f.opt_out_method IS NULL
  AND f.opt_out_url IS NULL
  AND f.opt_out_available_on IS 'unclear'
  AND f.retention_period IS NULL
  AND f.retention_days IS NULL
  AND f.zero_data_retention_offered IS 'unclear'
  AND f.business_plan_differs IS 'unclear'
  AND f.business_plan_note IS NULL
  AND f.source_url IS 'https://continue.dev/'
  AND f.last_verified_at IS '2026-12-25'
  AND f.evidence IS '{}')
  AND (SELECT COUNT(*) FROM tool_tier_facts x WHERE x.tool_id = tools.id) = 0
) THEN 'ok' ELSE 'FAIL' END AS result;
SELECT 'docusign.com' AS check_name, CASE WHEN EXISTS (SELECT 1 FROM tools WHERE tools.name IS 'Docusign'
  AND tools.domain IS 'docusign.com'
  AND tools.compliance_status IS 'compliant_with_caveats'
  AND tools.summary IS 'Rated on plans bought online since 8 July 2026. Docusign says: "When customers purchase an IAM or eSignature plan on the Docusign website, they consent to sharing anonymized data for AI improvement in their Docusign service agreement." Administrators can switch it off: "This setting can be turned off at any time by your account administrator." That covers later use only. Customers who bought eSignature online earlier, or alone under a Master Services Agreement, have not agreed to training.'
  AND tools.data_retention IS NULL
  AND tools.trains_on_user_data IS 1
  AND tools.gdpr_mentioned IS NULL
  AND tools.opt_out_available IS 1
  AND tools.source_urls IS '["https://support.docusign.com/s/document-item?language=en_US&bundleId=fzd1707173174972&topicId=dcs1708531444159.html&_LANG=enus","https://www.docusign.com/legal/terms-and-conditions/ai-attachment-docusign-services"]'
  AND tools.verified IS 1
  AND tools.auto_published IS 0
  AND tools.shared_domain IS 0
  AND tools.sourced_from_archive IS 0
  AND tools.manual_override IS 1
  AND tools.last_checked_at IS '2026-12-25T12:45:00.000Z'
  AND EXISTS (SELECT 1 FROM tool_policy_facts f WHERE f.tool_id = tools.id AND f.trains_by_default IS 'yes'
  AND f.opt_out_method IS 'Admin > AI Control Settings > turn off AI data controls (administrators only)'
  AND f.opt_out_url IS 'https://support.docusign.com/s/document-item?language=en_US&bundleId=fzd1707173174972&topicId=dcs1708531444159.html&_LANG=enus'
  AND f.opt_out_available_on IS 'paid'
  AND f.retention_period IS NULL
  AND f.retention_days IS NULL
  AND f.zero_data_retention_offered IS 'unclear'
  AND f.business_plan_differs IS 'yes'
  AND f.business_plan_note IS 'eSignature alone under a Master Services Agreement: no consent to AI training'
  AND f.source_url IS 'https://support.docusign.com/s/document-item?language=en_US&bundleId=fzd1707173174972&topicId=dcs1708531444159.html&_LANG=enus'
  AND f.last_verified_at IS '2026-12-25'
  AND f.evidence IS '{"trains_by_default":{"quote":"When customers purchase an IAM or eSignature plan on the Docusign website, they consent to sharing anonymized data for AI improvement in their Docusign service agreement. […] If your organization has consented to sharing data, the AI data controls setting is turned on by default. […] training artificial intelligence and computational algorithms, machine learning models","url":["https://support.docusign.com/s/document-item?language=en_US&bundleId=fzd1707173174972&topicId=dcs1708531444159.html&_LANG=enus","https://www.docusign.com/legal/terms-and-conditions/ai-attachment-docusign-services"],"checked":"2026-12-25","origin":"live-page-2026-12-25"},"opt_out_method":{"quote":"This setting can be turned off at any time by your account administrator. […] The AI data controls setting (toggle) is located on the AI Control Settings page under the Admin menu:","url":["https://support.docusign.com/s/document-item?language=en_US&bundleId=fzd1707173174972&topicId=dcs1708531444159.html&_LANG=enus"],"checked":"2026-12-25","origin":"live-page-2026-12-25"},"opt_out_url":{"quote":"This setting can be turned off at any time by your account administrator. […] The AI data controls setting (toggle) is located on the AI Control Settings page under the Admin menu:","url":["https://support.docusign.com/s/document-item?language=en_US&bundleId=fzd1707173174972&topicId=dcs1708531444159.html&_LANG=enus"],"checked":"2026-12-25","origin":"live-page-2026-12-25"},"opt_out_available_on":{"quote":"When customers purchase an IAM or eSignature plan on the Docusign website, they consent to sharing anonymized data for AI improvement in their Docusign service agreement. […] This setting can be turned off at any time by your account administrator.","url":["https://support.docusign.com/s/document-item?language=en_US&bundleId=fzd1707173174972&topicId=dcs1708531444159.html&_LANG=enus"],"checked":"2026-12-25","origin":"live-page-2026-12-25"},"business_plan_differs":{"quote":"For Docusign eSignature customers with a Master Services Agreement, when used as a standalone service, Section 4 below will not apply","url":["https://www.docusign.com/legal/terms-and-conditions/ai-attachment-docusign-services"],"checked":"2026-12-25","origin":"live-page-2026-12-25"},"business_plan_note":{"quote":"For Docusign eSignature customers with a Master Services Agreement, when used as a standalone service, Section 4 below will not apply","url":["https://www.docusign.com/legal/terms-and-conditions/ai-attachment-docusign-services"],"checked":"2026-12-25","origin":"live-page-2026-12-25"}}')
  AND EXISTS (SELECT 1 FROM tool_tier_facts x WHERE x.tool_id = tools.id AND x.tier IS 'paid_personal'
  AND x.trains_by_default IS 'yes'
  AND x.opt_out_available IS 'yes'
  AND x.zero_data_retention IS 'unclear'
  AND x.dpa_available IS 'unclear'
  AND x.eu_data_residency IS 'unclear'
  AND x.opt_out_method IS 'Admin > AI Control Settings > turn off AI data controls (administrators only)'
  AND x.opt_out_url IS 'https://support.docusign.com/s/document-item?language=en_US&bundleId=fzd1707173174972&topicId=dcs1708531444159.html&_LANG=enus'
  AND x.retention_days IS NULL
  AND x.retention_note IS NULL
  AND x.dpa_url IS NULL
  AND x.source_url IS 'https://support.docusign.com/s/document-item?language=en_US&bundleId=fzd1707173174972&topicId=dcs1708531444159.html&_LANG=enus'
  AND x.last_verified_at IS '2026-12-25'
  AND x.evidence IS '{"trains_by_default":{"quote":"When customers purchase an IAM or eSignature plan on the Docusign website, they consent to sharing anonymized data for AI improvement in their Docusign service agreement. […] If your organization has consented to sharing data, the AI data controls setting is turned on by default.","url":["https://support.docusign.com/s/document-item?language=en_US&bundleId=fzd1707173174972&topicId=dcs1708531444159.html&_LANG=enus"],"checked":"2026-12-25","origin":"live-page-2026-12-25"},"opt_out_available":{"quote":"This setting can be turned off at any time by your account administrator.","url":["https://support.docusign.com/s/document-item?language=en_US&bundleId=fzd1707173174972&topicId=dcs1708531444159.html&_LANG=enus"],"checked":"2026-12-25","origin":"live-page-2026-12-25"},"opt_out_method":{"quote":"This setting can be turned off at any time by your account administrator. […] The AI data controls setting (toggle) is located on the AI Control Settings page under the Admin menu:","url":["https://support.docusign.com/s/document-item?language=en_US&bundleId=fzd1707173174972&topicId=dcs1708531444159.html&_LANG=enus"],"checked":"2026-12-25","origin":"live-page-2026-12-25"},"opt_out_url":{"quote":"This setting can be turned off at any time by your account administrator. […] The AI data controls setting (toggle) is located on the AI Control Settings page under the Admin menu:","url":["https://support.docusign.com/s/document-item?language=en_US&bundleId=fzd1707173174972&topicId=dcs1708531444159.html&_LANG=enus"],"checked":"2026-12-25","origin":"live-page-2026-12-25"}}')
  AND (SELECT COUNT(*) FROM tool_tier_facts x WHERE x.tool_id = tools.id) = 1
) THEN 'ok' ELSE 'FAIL' END AS result;
SELECT 'dropbox.com' AS check_name, CASE WHEN EXISTS (SELECT 1 FROM tools WHERE tools.name IS 'Dropbox'
  AND tools.domain IS 'dropbox.com'
  AND tools.compliance_status IS 'not_compliant'
  AND tools.summary IS 'Dropbox''s privacy FAQ says: "We may build models that identify keywords and topics from a given document." "These models may be trained on your documents and metadata, and power features within Dropbox". No opt-out from that is described. Generative AI is different: "We will not build generative AI models using customer content without consent." For Dropbox Dash, a separate opt-out covers data about how you use the product.'
  AND tools.data_retention IS NULL
  AND tools.trains_on_user_data IS 1
  AND tools.gdpr_mentioned IS NULL
  AND tools.opt_out_available IS 0
  AND tools.source_urls IS '["https://help.dropbox.com/security/privacy-policy-faq","https://www.dropbox.com/ai-principles","https://aem.dropbox.com/cms/content/dam/dropbox/warp/en-us/dash/Dash-Security-Architecture-Overview_Whitepaper.pdf"]'
  AND tools.verified IS 1
  AND tools.auto_published IS 0
  AND tools.shared_domain IS 0
  AND tools.sourced_from_archive IS 0
  AND tools.manual_override IS 1
  AND tools.last_checked_at IS '2026-12-25T12:45:00.000Z'
  AND EXISTS (SELECT 1 FROM tool_policy_facts f WHERE f.tool_id = tools.id AND f.trains_by_default IS 'yes'
  AND f.opt_out_method IS 'None found'
  AND f.opt_out_url IS NULL
  AND f.opt_out_available_on IS 'none'
  AND f.retention_period IS NULL
  AND f.retention_days IS NULL
  AND f.zero_data_retention_offered IS 'unclear'
  AND f.business_plan_differs IS 'unclear'
  AND f.business_plan_note IS NULL
  AND f.source_url IS 'https://help.dropbox.com/security/privacy-policy-faq'
  AND f.last_verified_at IS '2026-12-25'
  AND f.evidence IS '{"trains_by_default":{"quote":"We may build models that identify keywords and topics from a given document. […] These models may be trained on your documents and metadata, and power features within Dropbox","url":["https://help.dropbox.com/security/privacy-policy-faq"],"checked":"2026-12-25","origin":"live-page-2026-12-25"}}')
  AND (SELECT COUNT(*) FROM tool_tier_facts x WHERE x.tool_id = tools.id) = 0
) THEN 'ok' ELSE 'FAIL' END AS result;
SELECT 'box.com' AS check_name, CASE WHEN EXISTS (SELECT 1 FROM tools WHERE tools.name IS 'Box'
  AND tools.domain IS 'box.com'
  AND tools.compliance_status IS 'compliant'
  AND tools.summary IS 'Box''s AI help page says: "Box also does not train AI models based on customer data." It says the same of its AI providers: "Box’s model providers do not train on any data that they receive from Box." Any future custom training would need the customer''s approval. Box''s terms and privacy policy could not be read.'
  AND tools.data_retention IS NULL
  AND tools.trains_on_user_data IS 0
  AND tools.gdpr_mentioned IS NULL
  AND tools.opt_out_available IS 0
  AND tools.source_urls IS '["https://support.box.com/hc/en-us/articles/45720614801171-Box-AI-Frequently-Asked-Questions","https://support.box.com/hc/en-us/articles/55414179268243-Admin-model-controls-for-the-Box-Agent-Sept-2026"]'
  AND tools.verified IS 1
  AND tools.auto_published IS 0
  AND tools.shared_domain IS 0
  AND tools.sourced_from_archive IS 0
  AND tools.manual_override IS 1
  AND tools.last_checked_at IS '2026-12-25T12:45:00.000Z'
  AND EXISTS (SELECT 1 FROM tool_policy_facts f WHERE f.tool_id = tools.id AND f.trains_by_default IS 'no'
  AND f.opt_out_method IS 'Not applicable (does not train by default)'
  AND f.opt_out_url IS NULL
  AND f.opt_out_available_on IS 'not_applicable'
  AND f.retention_period IS NULL
  AND f.retention_days IS NULL
  AND f.zero_data_retention_offered IS 'unclear'
  AND f.business_plan_differs IS 'unclear'
  AND f.business_plan_note IS NULL
  AND f.source_url IS 'https://support.box.com/hc/en-us/articles/45720614801171-Box-AI-Frequently-Asked-Questions'
  AND f.last_verified_at IS '2026-12-25'
  AND f.evidence IS '{"trains_by_default":{"quote":"Box also does not train AI models based on customer data. […] Enterprise files are never used to train or improve Box or third-party AI models.","url":["https://support.box.com/hc/en-us/articles/45720614801171-Box-AI-Frequently-Asked-Questions","https://support.box.com/hc/en-us/articles/55414179268243-Admin-model-controls-for-the-Box-Agent-Sept-2026"],"checked":"2026-12-25","origin":"live-page-2026-12-25"}}')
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
  AND x.source_url IS 'https://support.box.com/hc/en-us/articles/45720614801171-Box-AI-Frequently-Asked-Questions'
  AND x.last_verified_at IS '2026-12-25'
  AND x.evidence IS '{"trains_by_default":{"quote":"Box also does not train AI models based on customer data. […] Enterprise files are never used to train or improve Box or third-party AI models.","url":["https://support.box.com/hc/en-us/articles/45720614801171-Box-AI-Frequently-Asked-Questions","https://support.box.com/hc/en-us/articles/55414179268243-Admin-model-controls-for-the-Box-Agent-Sept-2026"],"checked":"2026-12-25","origin":"live-page-2026-12-25"},"opt_out_available":{"quote":"Box also does not train AI models based on customer data. […] Enterprise files are never used to train or improve Box or third-party AI models.","url":["https://support.box.com/hc/en-us/articles/45720614801171-Box-AI-Frequently-Asked-Questions","https://support.box.com/hc/en-us/articles/55414179268243-Admin-model-controls-for-the-Box-Agent-Sept-2026"],"checked":"2026-12-25","origin":"live-page-2026-12-25"}}')
  AND (SELECT COUNT(*) FROM tool_tier_facts x WHERE x.tool_id = tools.id) = 1
) THEN 'ok' ELSE 'FAIL' END AS result;
SELECT 'gong.io' AS check_name, CASE WHEN EXISTS (SELECT 1 FROM tools WHERE tools.name IS 'Gong'
  AND tools.domain IS 'gong.io'
  AND tools.compliance_status IS 'unrated'
  AND tools.summary IS 'Policy unclear: Gong rules out training generative AI, but not other kinds of model. Its trust page says to "trust that your data is never used to train generative models." Its privacy policy says it uses personal data to improve its services, "including through the utilization and optimization of Artificial Intelligence and Machine Learning capabilities". It doesn''t say whether that means training on calls or messages. No opt-out is described.'
  AND tools.data_retention IS NULL
  AND tools.trains_on_user_data IS NULL
  AND tools.gdpr_mentioned IS 1
  AND tools.opt_out_available IS NULL
  AND tools.source_urls IS '["https://www.gong.io/platform/trust","https://www.gong.io/legal/privacy-policy"]'
  AND tools.verified IS 1
  AND tools.auto_published IS 0
  AND tools.shared_domain IS 0
  AND tools.sourced_from_archive IS 0
  AND tools.manual_override IS 1
  AND tools.last_checked_at IS '2026-12-25T12:45:00.000Z'
  AND EXISTS (SELECT 1 FROM tool_policy_facts f WHERE f.tool_id = tools.id AND f.trains_by_default IS 'unclear'
  AND f.opt_out_method IS NULL
  AND f.opt_out_url IS NULL
  AND f.opt_out_available_on IS 'unclear'
  AND f.retention_period IS NULL
  AND f.retention_days IS NULL
  AND f.zero_data_retention_offered IS 'unclear'
  AND f.business_plan_differs IS 'unclear'
  AND f.business_plan_note IS NULL
  AND f.source_url IS 'https://www.gong.io/platform/trust'
  AND f.last_verified_at IS '2026-12-25'
  AND f.evidence IS '{}')
  AND (SELECT COUNT(*) FROM tool_tier_facts x WHERE x.tool_id = tools.id) = 0
) THEN 'ok' ELSE 'FAIL' END AS result;
SELECT 'clay.com' AS check_name, CASE WHEN EXISTS (SELECT 1 FROM tools WHERE tools.name IS 'Clay'
  AND tools.domain IS 'clay.com'
  AND tools.compliance_status IS 'compliant'
  AND tools.summary IS 'Clay''s terms (updated 1 November 2026) say: "Clay will not use Customer Data, including Inputs and Outputs, to train or fine-tune any AI model without the prior express approval of Customer, except to train, fine-tune, or provide context or memory to a model solely for Customer’s benefit and use within Customer’s Clay Workspace." Its AI guide says its contracts with AI providers "strictly prohibit using customer data to train their models."'
  AND tools.data_retention IS NULL
  AND tools.trains_on_user_data IS 0
  AND tools.gdpr_mentioned IS 1
  AND tools.opt_out_available IS 0
  AND tools.source_urls IS '["https://www.clay.com/legal/terms-of-service","https://university.clay.com/docs/ai-in-clay"]'
  AND tools.verified IS 1
  AND tools.auto_published IS 0
  AND tools.shared_domain IS 0
  AND tools.sourced_from_archive IS 0
  AND tools.manual_override IS 1
  AND tools.last_checked_at IS '2026-12-25T12:45:00.000Z'
  AND EXISTS (SELECT 1 FROM tool_policy_facts f WHERE f.tool_id = tools.id AND f.trains_by_default IS 'no'
  AND f.opt_out_method IS 'Not applicable (does not train by default)'
  AND f.opt_out_url IS NULL
  AND f.opt_out_available_on IS 'not_applicable'
  AND f.retention_period IS NULL
  AND f.retention_days IS NULL
  AND f.zero_data_retention_offered IS 'unclear'
  AND f.business_plan_differs IS 'unclear'
  AND f.business_plan_note IS NULL
  AND f.source_url IS 'https://www.clay.com/legal/terms-of-service'
  AND f.last_verified_at IS '2026-12-25'
  AND f.evidence IS '{"trains_by_default":{"quote":"Clay will not use Customer Data, including Inputs and Outputs, to train or fine-tune any AI model without the prior express approval of Customer, except to train, fine-tune, or provide context or memory to a model solely for Customer’s benefit and use within Customer’s Clay Workspace.","url":["https://www.clay.com/legal/terms-of-service"],"checked":"2026-12-25","origin":"live-page-2026-12-25"}}')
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
  AND x.dpa_url IS 'https://www.clay.com/dpa'
  AND x.source_url IS 'https://www.clay.com/legal/terms-of-service'
  AND x.last_verified_at IS '2026-12-25'
  AND x.evidence IS '{"trains_by_default":{"quote":"Clay will not use Customer Data, including Inputs and Outputs, to train or fine-tune any AI model without the prior express approval of Customer, except to train, fine-tune, or provide context or memory to a model solely for Customer’s benefit and use within Customer’s Clay Workspace.","url":["https://www.clay.com/legal/terms-of-service"],"checked":"2026-12-25","origin":"live-page-2026-12-25"},"opt_out_available":{"quote":"Clay will not use Customer Data, including Inputs and Outputs, to train or fine-tune any AI model without the prior express approval of Customer, except to train, fine-tune, or provide context or memory to a model solely for Customer’s benefit and use within Customer’s Clay Workspace.","url":["https://www.clay.com/legal/terms-of-service"],"checked":"2026-12-25","origin":"live-page-2026-12-25"},"dpa_available":{"quote":"The Data Processing Agreement located at https://www.clay.com/dpa (“DPA”) is incorporated into this Agreement by reference.","url":["https://www.clay.com/legal/terms-of-service"],"checked":"2026-12-25","origin":"live-page-2026-12-25"},"dpa_url":{"quote":"The Data Processing Agreement located at https://www.clay.com/dpa (“DPA”) is incorporated into this Agreement by reference.","url":["https://www.clay.com/legal/terms-of-service"],"checked":"2026-12-25","origin":"live-page-2026-12-25"}}')
  AND (SELECT COUNT(*) FROM tool_tier_facts x WHERE x.tool_id = tools.id) = 1
) THEN 'ok' ELSE 'FAIL' END AS result;
SELECT 'coda.io' AS check_name, CASE WHEN EXISTS (SELECT 1 FROM tools WHERE tools.name IS 'Coda (Superhuman Docs)'
  AND tools.domain IS 'coda.io'
  AND tools.compliance_status IS 'compliant_with_caveats'
  AND tools.summary IS 'Rated on individual accounts. Coda is now Superhuman Docs, under Superhuman''s privacy policy (16 November 2026): "We also use information we collect to train our AI models." "You can decide whether Superhuman can use your user content to train our AI models by adjusting the available training control(s) in your account settings." Business contracts differ: Superhuman "will not use Customer Data to train any generative artificial intelligence models without Customer’s prior written consent."'
  AND tools.data_retention IS NULL
  AND tools.trains_on_user_data IS 1
  AND tools.gdpr_mentioned IS 1
  AND tools.opt_out_available IS 1
  AND tools.source_urls IS '["https://superhuman.com/legal/privacy-policy","https://superhuman.com/legal/terms/customer-business-agreement"]'
  AND tools.verified IS 1
  AND tools.auto_published IS 0
  AND tools.shared_domain IS 0
  AND tools.sourced_from_archive IS 0
  AND tools.manual_override IS 1
  AND tools.last_checked_at IS '2026-12-25T12:45:00.000Z'
  AND EXISTS (SELECT 1 FROM tool_policy_facts f WHERE f.tool_id = tools.id AND f.trains_by_default IS 'yes'
  AND f.opt_out_method IS 'Turn off the AI training control in account settings'
  AND f.opt_out_url IS NULL
  AND f.opt_out_available_on IS 'free'
  AND f.retention_period IS NULL
  AND f.retention_days IS NULL
  AND f.zero_data_retention_offered IS 'unclear'
  AND f.business_plan_differs IS 'yes'
  AND f.business_plan_note IS 'Customer Business Agreement: no generative AI training without prior written consent'
  AND f.source_url IS 'https://superhuman.com/legal/privacy-policy'
  AND f.last_verified_at IS '2026-12-25'
  AND f.evidence IS '{"trains_by_default":{"quote":"We also use information we collect to train our AI models.","url":["https://superhuman.com/legal/privacy-policy"],"checked":"2026-12-25","origin":"live-page-2026-12-25"},"opt_out_method":{"quote":"You can decide whether Superhuman can use your user content to train our AI models by adjusting the available training control(s) in your account settings.","url":["https://superhuman.com/legal/privacy-policy"],"checked":"2026-12-25","origin":"live-page-2026-12-25"},"opt_out_available_on":{"quote":"You can decide whether Superhuman can use your user content to train our AI models by adjusting the available training control(s) in your account settings.","url":["https://superhuman.com/legal/privacy-policy"],"checked":"2026-12-25","origin":"live-page-2026-12-25"},"business_plan_differs":{"quote":"will not use Customer Data to train any generative artificial intelligence models without Customer’s prior written consent.","url":["https://superhuman.com/legal/terms/customer-business-agreement"],"checked":"2026-12-25","origin":"live-page-2026-12-25"},"business_plan_note":{"quote":"will not use Customer Data to train any generative artificial intelligence models without Customer’s prior written consent.","url":["https://superhuman.com/legal/terms/customer-business-agreement"],"checked":"2026-12-25","origin":"live-page-2026-12-25"}}')
  AND EXISTS (SELECT 1 FROM tool_tier_facts x WHERE x.tool_id = tools.id AND x.tier IS 'consumer_free'
  AND x.trains_by_default IS 'yes'
  AND x.opt_out_available IS 'yes'
  AND x.zero_data_retention IS 'unclear'
  AND x.dpa_available IS 'unclear'
  AND x.eu_data_residency IS 'unclear'
  AND x.opt_out_method IS 'Turn off the AI training control in account settings'
  AND x.opt_out_url IS NULL
  AND x.retention_days IS NULL
  AND x.retention_note IS NULL
  AND x.dpa_url IS NULL
  AND x.source_url IS 'https://superhuman.com/legal/privacy-policy'
  AND x.last_verified_at IS '2026-12-25'
  AND x.evidence IS '{"trains_by_default":{"quote":"We also use information we collect to train our AI models.","url":["https://superhuman.com/legal/privacy-policy"],"checked":"2026-12-25","origin":"live-page-2026-12-25"},"opt_out_available":{"quote":"You can decide whether Superhuman can use your user content to train our AI models by adjusting the available training control(s) in your account settings.","url":["https://superhuman.com/legal/privacy-policy"],"checked":"2026-12-25","origin":"live-page-2026-12-25"},"opt_out_method":{"quote":"You can decide whether Superhuman can use your user content to train our AI models by adjusting the available training control(s) in your account settings.","url":["https://superhuman.com/legal/privacy-policy"],"checked":"2026-12-25","origin":"live-page-2026-12-25"}}')
  AND EXISTS (SELECT 1 FROM tool_tier_facts x WHERE x.tool_id = tools.id AND x.tier IS 'paid_personal'
  AND x.trains_by_default IS 'yes'
  AND x.opt_out_available IS 'yes'
  AND x.zero_data_retention IS 'unclear'
  AND x.dpa_available IS 'unclear'
  AND x.eu_data_residency IS 'unclear'
  AND x.opt_out_method IS 'Turn off the AI training control in account settings'
  AND x.opt_out_url IS NULL
  AND x.retention_days IS NULL
  AND x.retention_note IS NULL
  AND x.dpa_url IS NULL
  AND x.source_url IS 'https://superhuman.com/legal/privacy-policy'
  AND x.last_verified_at IS '2026-12-25'
  AND x.evidence IS '{"trains_by_default":{"quote":"We also use information we collect to train our AI models.","url":["https://superhuman.com/legal/privacy-policy"],"checked":"2026-12-25","origin":"live-page-2026-12-25"},"opt_out_available":{"quote":"You can decide whether Superhuman can use your user content to train our AI models by adjusting the available training control(s) in your account settings.","url":["https://superhuman.com/legal/privacy-policy"],"checked":"2026-12-25","origin":"live-page-2026-12-25"},"opt_out_method":{"quote":"You can decide whether Superhuman can use your user content to train our AI models by adjusting the available training control(s) in your account settings.","url":["https://superhuman.com/legal/privacy-policy"],"checked":"2026-12-25","origin":"live-page-2026-12-25"}}')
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
  AND x.source_url IS 'https://superhuman.com/legal/terms/customer-business-agreement'
  AND x.last_verified_at IS '2026-12-25'
  AND x.evidence IS '{"trains_by_default":{"quote":"will not use Customer Data to train any generative artificial intelligence models without Customer’s prior written consent.","url":["https://superhuman.com/legal/terms/customer-business-agreement"],"checked":"2026-12-25","origin":"live-page-2026-12-25"},"opt_out_available":{"quote":"will not use Customer Data to train any generative artificial intelligence models without Customer’s prior written consent.","url":["https://superhuman.com/legal/terms/customer-business-agreement"],"checked":"2026-12-25","origin":"live-page-2026-12-25"}}')
  AND (SELECT COUNT(*) FROM tool_tier_facts x WHERE x.tool_id = tools.id) = 3
) THEN 'ok' ELSE 'FAIL' END AS result;
SELECT 'webflow.com' AS check_name, CASE WHEN EXISTS (SELECT 1 FROM tools WHERE tools.name IS 'Webflow'
  AND tools.domain IS 'webflow.com'
  AND tools.compliance_status IS 'compliant'
  AND tools.summary IS 'Webflow''s AI Terms (11 May 2026) say of AI inputs and outputs: "Webflow will not (and will not permit its subcontractors to) use them to train, improve, or fine-tune the AI Offerings or any underlying models without Customer’s prior consent." The Webflow Optimize add-on is separate. It is a machine learning tool, and Webflow may use visitor data to improve it, but not to train generative AI.'
  AND tools.data_retention IS NULL
  AND tools.trains_on_user_data IS 0
  AND tools.gdpr_mentioned IS 1
  AND tools.opt_out_available IS 0
  AND tools.source_urls IS '["https://webflow.com/legal/ai-terms","https://webflow.com/legal/product-terms"]'
  AND tools.verified IS 1
  AND tools.auto_published IS 0
  AND tools.shared_domain IS 0
  AND tools.sourced_from_archive IS 0
  AND tools.manual_override IS 1
  AND tools.last_checked_at IS '2026-12-25T12:45:00.000Z'
  AND EXISTS (SELECT 1 FROM tool_policy_facts f WHERE f.tool_id = tools.id AND f.trains_by_default IS 'no'
  AND f.opt_out_method IS 'Not applicable (does not train by default)'
  AND f.opt_out_url IS NULL
  AND f.opt_out_available_on IS 'not_applicable'
  AND f.retention_period IS NULL
  AND f.retention_days IS NULL
  AND f.zero_data_retention_offered IS 'unclear'
  AND f.business_plan_differs IS 'unclear'
  AND f.business_plan_note IS NULL
  AND f.source_url IS 'https://webflow.com/legal/ai-terms'
  AND f.last_verified_at IS '2026-12-25'
  AND f.evidence IS '{"trains_by_default":{"quote":"Webflow will not (and will not permit its subcontractors to) use them to train, improve, or fine-tune the AI Offerings or any underlying models without Customer’s prior consent.","url":["https://webflow.com/legal/ai-terms"],"checked":"2026-12-25","origin":"live-page-2026-12-25"}}')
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
  AND x.source_url IS 'https://webflow.com/legal/ai-terms'
  AND x.last_verified_at IS '2026-12-25'
  AND x.evidence IS '{"trains_by_default":{"quote":"Webflow will not (and will not permit its subcontractors to) use them to train, improve, or fine-tune the AI Offerings or any underlying models without Customer’s prior consent.","url":["https://webflow.com/legal/ai-terms"],"checked":"2026-12-25","origin":"live-page-2026-12-25"},"opt_out_available":{"quote":"Webflow will not (and will not permit its subcontractors to) use them to train, improve, or fine-tune the AI Offerings or any underlying models without Customer’s prior consent.","url":["https://webflow.com/legal/ai-terms"],"checked":"2026-12-25","origin":"live-page-2026-12-25"}}')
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
  AND x.source_url IS 'https://webflow.com/legal/ai-terms'
  AND x.last_verified_at IS '2026-12-25'
  AND x.evidence IS '{"trains_by_default":{"quote":"Webflow will not (and will not permit its subcontractors to) use them to train, improve, or fine-tune the AI Offerings or any underlying models without Customer’s prior consent.","url":["https://webflow.com/legal/ai-terms"],"checked":"2026-12-25","origin":"live-page-2026-12-25"},"opt_out_available":{"quote":"Webflow will not (and will not permit its subcontractors to) use them to train, improve, or fine-tune the AI Offerings or any underlying models without Customer’s prior consent.","url":["https://webflow.com/legal/ai-terms"],"checked":"2026-12-25","origin":"live-page-2026-12-25"}}')
  AND (SELECT COUNT(*) FROM tool_tier_facts x WHERE x.tool_id = tools.id) = 2
) THEN 'ok' ELSE 'FAIL' END AS result;
SELECT 'typeform.com' AS check_name, CASE WHEN EXISTS (SELECT 1 FROM tools WHERE tools.name IS 'Typeform'
  AND tools.domain IS 'typeform.com'
  AND tools.compliance_status IS 'unrated'
  AND tools.summary IS 'Policy unclear: Typeform''s launch post says its AI was "trained on insights from over 1 billion anonymized responses", but no policy page read says whether customer data still trains it. Its terms let it use form responses "solely for the limited purposes of providing and improving the Services", in aggregate for improvements, without mentioning training. No opt-out is described. Its AI help page could not be read.'
  AND tools.data_retention IS NULL
  AND tools.trains_on_user_data IS NULL
  AND tools.gdpr_mentioned IS 1
  AND tools.opt_out_available IS NULL
  AND tools.source_urls IS '["https://www.typeform.com/blog/typeform-launches-ai-engagement-platform","https://www.typeform.com/legal/service-terms-and-conditions"]'
  AND tools.verified IS 1
  AND tools.auto_published IS 0
  AND tools.shared_domain IS 0
  AND tools.sourced_from_archive IS 0
  AND tools.manual_override IS 1
  AND tools.last_checked_at IS '2026-12-25T12:45:00.000Z'
  AND EXISTS (SELECT 1 FROM tool_policy_facts f WHERE f.tool_id = tools.id AND f.trains_by_default IS 'unclear'
  AND f.opt_out_method IS NULL
  AND f.opt_out_url IS NULL
  AND f.opt_out_available_on IS 'unclear'
  AND f.retention_period IS NULL
  AND f.retention_days IS NULL
  AND f.zero_data_retention_offered IS 'unclear'
  AND f.business_plan_differs IS 'unclear'
  AND f.business_plan_note IS NULL
  AND f.source_url IS 'https://www.typeform.com/blog/typeform-launches-ai-engagement-platform'
  AND f.last_verified_at IS '2026-12-25'
  AND f.evidence IS '{}')
  AND (SELECT COUNT(*) FROM tool_tier_facts x WHERE x.tool_id = tools.id) = 0
) THEN 'ok' ELSE 'FAIL' END AS result;
SELECT 'one card per domain' AS check_name, CASE WHEN (
  SELECT COUNT(*) FROM tools WHERE lower(domain) IN ('continue.dev', 'www.continue.dev', 'docusign.com', 'www.docusign.com', 'dropbox.com', 'www.dropbox.com', 'box.com', 'www.box.com', 'gong.io', 'www.gong.io', 'clay.com', 'www.clay.com', 'coda.io', 'www.coda.io', 'webflow.com', 'www.webflow.com', 'typeform.com', 'www.typeform.com')
) = 9 THEN 'ok' ELSE 'FAIL' END AS result;
SELECT 'changelog' AS check_name, CASE WHEN (
  SELECT COUNT(DISTINCT t.id) FROM compliance_changelog c JOIN tools t ON t.id = c.tool_id
  WHERE t.domain IN ('continue.dev', 'docusign.com', 'dropbox.com', 'box.com', 'gong.io', 'clay.com', 'coda.io', 'webflow.com', 'typeform.com') AND c.old_status IS NULL AND c.new_status = t.compliance_status
) = 9 THEN 'ok' ELSE 'FAIL' END AS result;

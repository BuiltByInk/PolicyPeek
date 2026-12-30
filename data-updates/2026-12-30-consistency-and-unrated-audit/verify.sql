-- Read-only. Run after apply.sql. Every result must be 'ok'.
SELECT 'cards_and_facts' AS check_name, CASE WHEN ((
  SELECT COUNT(*) FROM tools t JOIN tool_policy_facts f ON f.tool_id = t.id
  WHERE (t.domain = 'cursor.com' AND t.shared_domain = 0
    AND t.manual_override = 1
    AND t.compliance_status IS 'compliant'
    AND t.trains_on_user_data IS 0
    AND t.opt_out_available IS 0
    AND json(t.source_urls) = json('["https://cursor.com/terms-of-service","https://cursor.com/privacy","https://cursor.com/data-use","https://docs.grok.com/build/agents-window/help/security-and-privacy/privacy"]')
    AND t.last_checked_at IS '2026-12-30T10:00:00.000Z'
    AND t.summary IS 'Cursor is now the Grok Build desktop app. Its terms (updated 3 September 2026) say: "ANYSPHERE WILL NOT USE CONTENT TO TRAIN, OR ALLOW ANY THIRD PARTY TO TRAIN, ANY AI MODELS, UNLESS YOU’VE EXPLICITLY AGREED TO THE USE OF CONTENT FOR TRAINING." Its privacy policy (updated 6 November 2026) says inputs and suggestions are not used for training unless "(1) they are flagged for security review", "(2) you explicitly report them to us", or "(3) you’ve explicitly agreed to their use for such training purposes." Check your own setting: the data use page says that with Privacy Mode turned off, Cursor may use code and prompts to "improve our AI features and train our models." No page we read says whether Privacy Mode starts on for individual accounts. For teams, "Privacy Mode is enabled by default for all team members." To turn it on, open Grok Build Settings (Cmd+Shift+J / Ctrl+Shift+J), click General, then toggle Privacy Mode on.'
    AND f.trains_by_default IS 'no'
    AND f.opt_out_method IS 'Not applicable (does not train by default)'
    AND f.opt_out_url IS NULL
    AND f.opt_out_available_on IS 'not_applicable'
    AND f.source_url IS 'https://cursor.com/terms-of-service'
    AND f.last_verified_at IS '2026-12-30'
    AND json_extract(f.evidence, '$.trains_by_default.quote') IS 'ANYSPHERE WILL NOT USE CONTENT TO TRAIN, OR ALLOW ANY THIRD PARTY TO TRAIN, ANY AI MODELS, UNLESS YOU’VE EXPLICITLY AGREED TO THE USE OF CONTENT FOR TRAINING. […] We do not use Inputs or Suggestions to train our models, or permit third parties to use them for training, unless: (1) they are flagged for security review (in which case we may analyze them to improve our ability to detect and enforce our Terms of Service), (2) you explicitly report them to us (for example, as Feedback), or (3) you’ve explicitly agreed to their use for such training purposes.'
    AND json_extract(f.evidence, '$.opt_out_method.quote') IS NULL
    AND json_extract(f.evidence, '$.opt_out_available_on.quote') IS NULL)
  OR (t.domain = 'elevenlabs.io' AND t.shared_domain = 0
    AND t.compliance_status IS 'compliant_with_caveats'
    AND t.trains_on_user_data IS 1
    AND t.opt_out_available IS 1
    AND json(t.source_urls) = json('["https://elevenlabs.io/privacy-policy","https://elevenlabs.io/terms-of-use"]')
    AND t.last_checked_at IS '2026-12-30T10:00:00.000Z'
    AND t.summary IS 'ElevenLabs'' privacy policy (updated 19 December 2026) says: "We use your personal information to research, build, train, test and improve our AI models." You can switch this off: "you can opt out of our use of your personal information for training at any time by navigating to the ''Data use'' menu in the ''Terms and Privacy'' section of your ElevenLabs account." Its terms give the same opt-out to free and paid users. It covers training after you opt out, not before.'
    AND f.trains_by_default IS 'yes'
    AND f.opt_out_method IS '''Data use'' menu in the ''Terms and Privacy'' section of your account'
    AND f.opt_out_url IS 'https://elevenlabs.io/privacy-policy'
    AND f.opt_out_available_on IS 'free'
    AND f.source_url IS 'https://elevenlabs.io/privacy-policy'
    AND f.last_verified_at IS '2026-12-30'
    AND json_extract(f.evidence, '$.trains_by_default.quote') IS 'We use your personal information to research, build, train, test and improve our AI models.'
    AND json_extract(f.evidence, '$.opt_out_method.quote') IS 'you can opt out of our use of your personal information for training at any time by navigating to the ''Data use'' menu in the ''Terms and Privacy'' section of your ElevenLabs account.'
    AND json_extract(f.evidence, '$.opt_out_available_on.quote') IS 'if you access or use our Services free of charge (such a user, a “Free User”) […] you may opt out of our use of your Content for training at any time by navigating to the ''Data use'' menu in the ''Terms and Privacy'' section of your ElevenLabs account.')
  OR (t.domain = 'freshdesk.com' AND t.shared_domain = 0
    AND t.compliance_status IS 'compliant_with_caveats'
    AND t.trains_on_user_data IS 1
    AND t.opt_out_available IS 1
    AND json(t.source_urls) = json('["https://www.freshworks.com/terms/supplemental-terms/"]')
    AND t.last_checked_at IS '2026-12-30T10:00:00.000Z'
    AND t.summary IS 'Freshworks'' Supplemental Terms (effective 14 December 2026) cover Freshdesk and its Freddy AI. They say: "Unless the Customer opts out, as further set forth below, Customer expressly consents to its Customer Data being used and processed by or on behalf of Freshworks for purposes of: (i) providing the Services and performing obligations under the Agreement; (ii) de-identification in order to train Custom Models; (iii) de-identification and aggregation in order to train Collaborative Models and/or create Synthetic Data." Customers can opt out of training for shared (Collaborative) models only, or of everything: they "may do so by emailing support@freshworks.com and indicating they wish to opt out of all AI Training." Freshworks says training stops within seven business days, and de-identified data left in its models is deleted within 90 days after that. "Synthetic Data will not be deleted", and has its own opt-out by email. Opting out may make the AI features work less well, or not at all. The Freshworks customer has to opt out, not the people who contact its helpdesk. Outside generative AI is ruled out: "Freshworks will not use or permit Customer Data to train third-party hosted generative AI models".'
    AND f.trains_by_default IS 'yes'
    AND f.opt_out_method IS 'Email support@freshworks.com asking to opt out of all AI Training'
    AND f.opt_out_url IS 'https://www.freshworks.com/terms/supplemental-terms/'
    AND f.opt_out_available_on IS 'business'
    AND f.source_url IS 'https://www.freshworks.com/terms/supplemental-terms/'
    AND f.last_verified_at IS '2026-12-30'
    AND json_extract(f.evidence, '$.trains_by_default.quote') IS 'Unless the Customer opts out, as further set forth below, Customer expressly consents to its Customer Data being used and processed by or on behalf of Freshworks for purposes of: (i) providing the Services and performing obligations under the Agreement; (ii) de-identification in order to train Custom Models; (iii) de-identification and aggregation in order to train Collaborative Models and/or create Synthetic Data.'
    AND json_extract(f.evidence, '$.opt_out_method.quote') IS 'may do so by emailing support@freshworks.com and indicating they wish to opt out of all AI Training.'
    AND json_extract(f.evidence, '$.opt_out_available_on.quote') IS 'Customers who wish to opt out of their Customer Data being used to train both Collaborative Models and Custom Models may do so by emailing support@freshworks.com […] You can then select a plan and pay by credit card to continue using the product. If you choose not to continue, your account will be suspended.')
  OR (t.domain = 'heygen.com' AND t.shared_domain = 0
    AND t.compliance_status IS 'compliant_with_caveats'
    AND t.trains_on_user_data IS 1
    AND t.opt_out_available IS 1
    AND json(t.source_urls) = json('["https://www.heygen.com/terms","https://www.heygen.com/privacy"]')
    AND t.last_checked_at IS '2026-12-30T10:00:00.000Z'
    AND t.summary IS 'Rated on paid plans. HeyGen''s terms (updated 22 December 2026) let it use paid-plan content to "develop, train, fine-tune, evaluate, test, improve or otherwise modify HeyGen’s artificial intelligence and machine learning models". You can opt out by email: "You may opt out of the use for Training Purposes of Your Content uploaded or generated under a Paid Plan by emailing privacy@heygen.com". On the Free Plan the terms name no opt-out. They let HeyGen train on eligible free content, pass it to third parties to train their own models, and keep that right even if you later upgrade or close your account. HeyGen''s privacy policy, updated the same day, offers a training opt-out by email without naming a plan, so the two pages do not agree about free accounts.'
    AND f.trains_by_default IS 'yes'
    AND f.opt_out_method IS 'Email privacy@heygen.com (the terms name paid plans only)'
    AND f.opt_out_url IS 'https://www.heygen.com/privacy'
    AND f.opt_out_available_on IS 'paid'
    AND f.source_url IS 'https://www.heygen.com/terms'
    AND f.last_verified_at IS '2026-12-30'
    AND json_extract(f.evidence, '$.trains_by_default.quote') IS 'by uploading or generating Your Content under a Paid Plan, you grant us a license to access, use, host, cache, store, reproduce, transmit, display, publish, distribute, and modify that content to operate, improve, promote and provide the Services and to develop new services and products, including to develop, train, fine-tune, evaluate, test, improve or otherwise modify HeyGen’s artificial intelligence and machine learning models'
    AND json_extract(f.evidence, '$.opt_out_method.quote') IS 'You may opt out of the use for Training Purposes of Your Content uploaded or generated under a Paid Plan by emailing privacy@heygen.com'
    AND json_extract(f.evidence, '$.opt_out_available_on.quote') IS 'You may opt out of the use for Training Purposes of Your Content uploaded or generated under a Paid Plan by emailing privacy@heygen.com')
  OR (t.domain = 'hubspot.com' AND t.shared_domain = 0
    AND t.compliance_status IS 'compliant_with_caveats'
    AND t.trains_on_user_data IS 1
    AND t.opt_out_available IS 1
    AND json(t.source_urls) = json('["https://knowledge.hubspot.com/account-management/hubspot-ai-mode-training","https://knowledge.hubspot.com/account-management/manage-your-ai-settings"]')
    AND t.last_checked_at IS '2026-12-30T10:00:00.000Z'
    AND t.summary IS 'HubSpot "may use customer data ... to train and improve HubSpot''s own AI models." "By default, the setting will be turned on." "Super Admins can opt out of AI model training at any time". Same terms on the free CRM.'
    AND f.trains_by_default IS 'yes'
    AND f.opt_out_method IS 'Super Admins switch off AI model training in AI settings'
    AND f.opt_out_url IS 'https://knowledge.hubspot.com/account-management/hubspot-ai-mode-training'
    AND f.opt_out_available_on IS 'free'
    AND f.source_url IS 'https://knowledge.hubspot.com/account-management/hubspot-ai-mode-training'
    AND f.last_verified_at IS '2026-12-30'
    AND json_extract(f.evidence, '$.trains_by_default.quote') IS 'HubSpot may use customer data, as defined in the HubSpot Customer Terms of Service, to train and improve HubSpot’s own AI models. […] Toggle the AI Model Training switch on or off. By default, this setting will be toggled on.'
    AND json_extract(f.evidence, '$.opt_out_method.quote') IS 'Super Admins can opt out of AI model training at any time by configuring the AI model training option in your AI settings.'
    AND json_extract(f.evidence, '$.opt_out_available_on.quote') IS 'All products and plans […] Toggle the AI Model Training switch on or off. By default, this setting will be toggled on.')
  OR (t.domain = 'intercom.com' AND t.shared_domain = 0
    AND t.compliance_status IS 'compliant_with_caveats'
    AND t.trains_on_user_data IS 1
    AND t.opt_out_available IS 1
    AND json(t.source_urls) = json('["https://www.intercom.com/help/en/articles/11993352-ai-model-training-and-fine-tuning"]')
    AND t.last_checked_at IS '2026-12-30T10:00:00.000Z'
    AND t.summary IS '"The Fin CX Models are trained using de-identified customer data (as described below) from production Fin conversation logs." "Conversations between our customers'' human agents and their end-users are not used for training." "If you want to opt out of AI model training and fine-tuning, you can request an opt-out through Settings > Workspace > Security > AI model training and fine-tuning." "We will process all customer opt-out requests within 30 days of the submission of your request." Training on Fin conversation content is on by default for standard workspaces (with listed exclusions such as signed BAA, EU/AU regionally hosted workspaces, earlier opt-outs, negotiated contracts signed before September 2025, and trial accounts). The opt-out is workspace-level. Source: Intercom help article dated 8 September 2026.'
    AND f.trains_by_default IS 'yes'
    AND f.opt_out_method IS 'Settings > Workspace > Security > AI model training and fine-tuning'
    AND f.opt_out_url IS 'https://www.intercom.com/help/en/articles/11993352-ai-model-training-and-fine-tuning'
    AND f.opt_out_available_on IS 'business'
    AND f.source_url IS 'https://www.intercom.com/help/en/articles/11993352-ai-model-training-and-fine-tuning'
    AND f.last_verified_at IS '2026-12-30'
    AND json_extract(f.evidence, '$.trains_by_default.quote') IS 'The Fin CX Models are trained using de-identified customer data (as described below) from production Fin conversation logs.'
    AND json_extract(f.evidence, '$.opt_out_method.quote') IS 'If you want to opt out of AI model training and fine-tuning, you can request an opt-out through Settings > Workspace > Security > AI model training and fine-tuning.'
    AND json_extract(f.evidence, '$.opt_out_available_on.quote') IS 'we offer an opt-out which Customers can request at any time […] You pay per teammate based on your plan (Essential, Advanced, Expert)')
  OR (t.domain = 'posthog.com' AND t.shared_domain = 0
    AND t.compliance_status IS 'compliant_with_caveats'
    AND t.trains_on_user_data IS 1
    AND t.opt_out_available IS 1
    AND json(t.source_urls) = json('["https://posthog.com/docs/posthog-ai/allow-access","https://posthog.com/docs/posthog-ai/faq","https://posthog.com/blog/training-ai-models"]')
    AND t.last_checked_at IS '2026-12-30T10:00:00.000Z'
    AND t.summary IS 'Rated on US Cloud, where training is on by default. PostHog''s docs say: "Internal AI training is on by default for new organizations on US Cloud and off by default on EU Cloud." and "PostHog does train its own models on anonymized data." You can opt out: "You can opt out at any time via your org settings in PostHog (admin access required)." EU Cloud organisations are not included unless they opt in, and neither are customers whose agreement rules training out, such as a BAA.'
    AND f.trains_by_default IS 'yes'
    AND f.opt_out_method IS 'Organization settings: turn off ''Enable AI training on anonymized data'' (admin access required)'
    AND f.opt_out_url IS NULL
    AND f.opt_out_available_on IS 'free'
    AND f.source_url IS 'https://posthog.com/docs/posthog-ai/allow-access'
    AND f.last_verified_at IS '2026-12-30'
    AND json_extract(f.evidence, '$.trains_by_default.quote') IS 'Internal AI training is on by default for new organizations on US Cloud and off by default on EU Cloud.'
    AND json_extract(f.evidence, '$.opt_out_method.quote') IS 'You can opt out at any time via your org settings in PostHog (admin access required)'
    AND json_extract(f.evidence, '$.opt_out_available_on.quote') IS 'All other users on our US cloud instance are opted in by default […] You can opt out at any time via your org settings in PostHog (admin access required) […] The free plan includes one project')
)) = 7 THEN 'ok' ELSE 'FAIL' END AS result
UNION ALL
SELECT 'evidence' AS check_name, CASE WHEN (
  SELECT COUNT(*) FROM tool_policy_facts f JOIN tools t ON t.id = f.tool_id
  WHERE t.domain IN ('cursor.com', 'elevenlabs.io', 'freshdesk.com', 'heygen.com', 'hubspot.com', 'intercom.com', 'posthog.com') AND json_valid(f.evidence)
    AND json_extract(f.evidence, '$.trains_by_default.origin') = 'consistency-and-unrated-audit-2026-12-30:live-page-2026-12-30'
    AND json_extract(f.evidence, '$.trains_by_default.url[0]') LIKE 'https://%'
) = 7 THEN 'ok' ELSE 'FAIL' END AS result
UNION ALL
SELECT 'changelog' AS check_name, CASE WHEN (
  SELECT COUNT(DISTINCT t.domain) FROM compliance_changelog c JOIN tools t ON t.id = c.tool_id
  WHERE (t.domain = 'cursor.com' AND c.old_status = 'unrated' AND c.new_status = 'compliant')
) = 1 THEN 'ok' ELSE 'FAIL' END AS result
UNION ALL
SELECT 'no_plan_row_contradicts_cursor' AS check_name, CASE WHEN (
  SELECT COUNT(*) FROM tool_tier_facts f JOIN tools t ON t.id = f.tool_id
  WHERE t.domain = 'cursor.com' AND f.trains_by_default <> 'no'
) = 0 THEN 'ok' ELSE 'FAIL' END AS result;

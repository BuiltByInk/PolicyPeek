-- Read-only. Run after apply.sql. 22 results, and every one must be 'ok'.
SELECT 'claude.com' AS check_name, CASE WHEN (
  SELECT COUNT(*) FROM tools t JOIN tool_policy_facts f ON f.tool_id = t.id
  WHERE t.domain = 'claude.com' AND t.shared_domain = 0
    AND t.compliance_status IS 'compliant_with_caveats'
    AND t.trains_on_user_data IS 1
    AND t.opt_out_available IS 1
    AND json(t.source_urls) = json('["https://www.anthropic.com/legal/privacy","https://www.anthropic.com/legal/commercial-terms"]')
    AND t.last_checked_at IS '2026-12-30T10:45:00.000Z'
    AND t.summary IS 'We may use your Inputs and Outputs to train and improve Anthropic AI models, unless you opt out through your account settings. This Privacy Policy does not apply to content that we process on behalf of customers of our business offerings, such as our Enterprise accounts.'
    AND t.data_retention IS 'You also are able to delete individual conversations, which will be removed immediately from your conversation history and automatically deleted from our back-end within 30 days.'
    AND f.trains_by_default IS 'yes'
    AND f.opt_out_method IS 'Opt out in account settings'
    AND f.opt_out_url IS 'https://www.anthropic.com/legal/privacy'
    AND f.opt_out_available_on IS 'free'
    AND f.retention_period IS 'Deleted conversations are removed from the back-end within 30 days'
    AND f.retention_days IS 30
    AND f.zero_data_retention_offered IS 'unclear'
    AND f.business_plan_differs IS 'yes'
    AND f.business_plan_note IS 'Commercial Terms: no training on Customer Content'
    AND f.source_url IS 'https://www.anthropic.com/legal/privacy'
    AND f.last_verified_at IS '2026-12-30'
    AND json_extract(f.evidence, '$.trains_by_default.quote') IS 'We may use your Inputs and Outputs to train and improve Anthropic AI models, unless you opt out through your account settings.'
    AND json_extract(f.evidence, '$.trains_by_default.checked') IS '2026-12-30'
    AND json_extract(f.evidence, '$.opt_out_method.quote') IS 'We may use your Inputs and Outputs to train and improve Anthropic AI models, unless you opt out through your account settings.'
    AND json_extract(f.evidence, '$.opt_out_method.checked') IS '2026-12-30'
    AND json_extract(f.evidence, '$.opt_out_available_on.quote') IS 'This Privacy Policy explains how we collect, use, disclose, and process your personal data when you use our website, Claude.ai, or other Anthropic products and services (the “Services”). This Privacy Policy does not apply to content that we process on behalf of customers of our business offerings, such as our Enterprise accounts.'
    AND json_extract(f.evidence, '$.opt_out_available_on.checked') IS '2026-12-30'
    AND json_extract(f.evidence, '$.retention_period.quote') IS 'You also are able to delete individual conversations, which will be removed immediately from your conversation history and automatically deleted from our back-end within 30 days.'
    AND json_extract(f.evidence, '$.retention_period.checked') IS '2026-12-30'
    AND json_extract(f.evidence, '$.zero_data_retention_offered.quote') IS NULL
    AND json_extract(f.evidence, '$.zero_data_retention_offered.checked') IS NULL
    AND json_extract(f.evidence, '$.business_plan_differs.quote') IS 'Anthropic may not train models on Customer Content from Services.'
    AND json_extract(f.evidence, '$.business_plan_differs.checked') IS '2026-12-30'
) = 1 THEN 'ok' ELSE 'FAIL' END AS result;

SELECT 'github.com' AS check_name, CASE WHEN (
  SELECT COUNT(*) FROM tools t JOIN tool_policy_facts f ON f.tool_id = t.id
  WHERE t.domain = 'github.com' AND t.shared_domain = 0
    AND t.compliance_status IS 'compliant_with_caveats'
    AND t.trains_on_user_data IS 1
    AND t.opt_out_available IS 1
    AND json(t.source_urls) = json('["https://docs.github.com/en/copilot/how-tos/manage-your-account/manage-policies","https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement"]')
    AND t.last_checked_at IS '2026-12-30T10:45:00.000Z'
    AND t.summary IS 'Rated on Copilot''s individual plans. GitHub''s Copilot settings page says: "Starting on April 24, 2026, if you have a Copilot Free, Copilot Pro, Copilot Pro+, or Copilot Max plan, GitHub may use your interactions with GitHub features and services—including inputs, outputs, code snippets, and associated context—to train and improve AI models." To opt out, open Copilot settings and set "Allow GitHub to use my data for AI model training" to Disabled. Students and teachers who get Copilot Pro free through GitHub Education "aren’t affected by this change and don’t need to opt out." Business plans: "GitHub does not use Copilot Business or Copilot Enterprise customer data to train AI models."'
    AND t.data_retention IS NULL
    AND f.trains_by_default IS 'yes'
    AND f.opt_out_method IS 'Copilot settings: set "Allow GitHub to use my data for AI model training" to Disabled'
    AND f.opt_out_url IS 'https://docs.github.com/en/copilot/how-tos/manage-your-account/manage-policies'
    AND f.opt_out_available_on IS 'free'
    AND f.retention_period IS NULL
    AND f.retention_days IS NULL
    AND f.zero_data_retention_offered IS 'unclear'
    AND f.business_plan_differs IS 'yes'
    AND f.business_plan_note IS 'Copilot Business and Copilot Enterprise customer data is not used to train AI models'
    AND f.source_url IS 'https://docs.github.com/en/copilot/how-tos/manage-your-account/manage-policies'
    AND f.last_verified_at IS '2026-12-30'
    AND json_extract(f.evidence, '$.trains_by_default.quote') IS 'Starting on April 24, 2026, if you have a Copilot Free, Copilot Pro, Copilot Pro+, or Copilot Max plan, GitHub may use your interactions with GitHub features and services—including inputs, outputs, code snippets, and associated context—to train and improve AI models.'
    AND json_extract(f.evidence, '$.trains_by_default.checked') IS '2026-12-30'
    AND json_extract(f.evidence, '$.opt_out_method.quote') IS 'Select the "Allow GitHub to use my data for AI model training" dropdown menu and click Disabled.'
    AND json_extract(f.evidence, '$.opt_out_method.checked') IS '2026-12-30'
    AND json_extract(f.evidence, '$.opt_out_available_on.quote') IS 'Starting on April 24, 2026, if you have a Copilot Free, Copilot Pro, Copilot Pro+, or Copilot Max plan, GitHub may use your interactions with GitHub features and services—including inputs, outputs, code snippets, and associated context—to train and improve AI models.'
    AND json_extract(f.evidence, '$.opt_out_available_on.checked') IS '2026-12-30'
    AND json_extract(f.evidence, '$.retention_period.quote') IS NULL
    AND json_extract(f.evidence, '$.retention_period.checked') IS NULL
    AND json_extract(f.evidence, '$.zero_data_retention_offered.quote') IS NULL
    AND json_extract(f.evidence, '$.zero_data_retention_offered.checked') IS NULL
    AND json_extract(f.evidence, '$.business_plan_differs.quote') IS 'GitHub does not use Copilot Business or Copilot Enterprise customer data to train AI models.'
    AND json_extract(f.evidence, '$.business_plan_differs.checked') IS '2026-12-30'
) = 1 THEN 'ok' ELSE 'FAIL' END AS result;

SELECT 'notion.com' AS check_name, CASE WHEN (
  SELECT COUNT(*) FROM tools t JOIN tool_policy_facts f ON f.tool_id = t.id
  WHERE t.domain = 'notion.com' AND t.shared_domain = 0
    AND t.compliance_status IS 'compliant'
    AND t.trains_on_user_data IS 0
    AND t.opt_out_available IS NULL
    AND json(t.source_urls) = json('["https://www.notion.com/help/notion-ai-security-practices"]')
    AND t.last_checked_at IS '2026-12-30T10:45:00.000Z'
    AND t.summary IS 'By default, neither Notion nor our AI providers use your Customer Data to train any models.'
    AND t.data_retention IS NULL
    AND f.trains_by_default IS 'no'
    AND f.opt_out_method IS 'Not applicable (does not train by default)'
    AND f.opt_out_url IS NULL
    AND f.opt_out_available_on IS 'not_applicable'
    AND f.retention_period IS 'Free, Plus and Business: the AI provider keeps data for 30 days or fewer, then deletes it'
    AND f.retention_days IS 30
    AND f.zero_data_retention_offered IS 'yes'
    AND f.business_plan_differs IS 'yes'
    AND f.business_plan_note IS 'Training is the same on every plan; AI-provider retention differs (Enterprise: mostly zero data retention)'
    AND f.source_url IS 'https://www.notion.com/help/notion-ai-security-practices'
    AND f.last_verified_at IS '2026-12-30'
    AND json_extract(f.evidence, '$.trains_by_default.quote') IS 'By default, neither Notion nor our AI providers use your Customer Data to train any models.'
    AND json_extract(f.evidence, '$.trains_by_default.checked') IS '2026-12-30'
    AND json_extract(f.evidence, '$.opt_out_method.quote') IS NULL
    AND json_extract(f.evidence, '$.opt_out_method.checked') IS NULL
    AND json_extract(f.evidence, '$.opt_out_available_on.quote') IS NULL
    AND json_extract(f.evidence, '$.opt_out_available_on.checked') IS NULL
    AND json_extract(f.evidence, '$.retention_period.quote') IS 'Free, Plus, and Business: AI provider retains your data for 30 days or fewer, then deletes it.'
    AND json_extract(f.evidence, '$.retention_period.checked') IS '2026-12-30'
    AND json_extract(f.evidence, '$.zero_data_retention_offered.quote') IS 'Most models we use offer zero data retention (ZDR), meaning they process your data only to generate a response and keep nothing afterward.'
    AND json_extract(f.evidence, '$.zero_data_retention_offered.checked') IS '2026-12-30'
    AND json_extract(f.evidence, '$.business_plan_differs.quote') IS 'Most models we use offer zero data retention (ZDR), meaning they process your data only to generate a response and keep nothing afterward.'
    AND json_extract(f.evidence, '$.business_plan_differs.checked') IS '2026-12-30'
) = 1 THEN 'ok' ELSE 'FAIL' END AS result;

SELECT 'figma.com' AS check_name, CASE WHEN (
  SELECT COUNT(*) FROM tools t JOIN tool_policy_facts f ON f.tool_id = t.id
  WHERE t.domain = 'figma.com' AND t.shared_domain = 0
    AND t.compliance_status IS 'compliant_with_caveats'
    AND t.trains_on_user_data IS 1
    AND t.opt_out_available IS 1
    AND json(t.source_urls) = json('["https://help.figma.com/hc/en-us/articles/17725942479127-Manage-AI-settings-and-content-training-for-your-team-or-organization","https://www.figma.com/legal/privacy/"]')
    AND t.last_checked_at IS '2026-12-30T10:45:00.000Z'
    AND t.summary IS 'Rated on the free Starter plan: "By default, content training is turned on for Starter teams. Admins of a Starter team can toggle off content training at any time in the team''s settings." The paid Professional plan starts the same way: "By default, content training is turned on for Professional teams. Admins of a Professional team can toggle off content training at any time in the team''s settings." Higher plans: "By default, content training is turned off on Organization and Enterprise plans."'
    AND t.data_retention IS NULL
    AND f.trains_by_default IS 'yes'
    AND f.opt_out_method IS 'Starter team admins switch off content training in team settings'
    AND f.opt_out_url IS 'https://help.figma.com/hc/en-us/articles/17725942479127-Manage-AI-settings-and-content-training-for-your-team-or-organization'
    AND f.opt_out_available_on IS 'free'
    AND f.retention_period IS NULL
    AND f.retention_days IS NULL
    AND f.zero_data_retention_offered IS 'unclear'
    AND f.business_plan_differs IS 'yes'
    AND f.business_plan_note IS 'Content training is off by default on Organization and Enterprise plans'
    AND f.source_url IS 'https://help.figma.com/hc/en-us/articles/17725942479127-Manage-AI-settings-and-content-training-for-your-team-or-organization'
    AND f.last_verified_at IS '2026-12-30'
    AND json_extract(f.evidence, '$.trains_by_default.quote') IS 'By default, content training is turned on for Starter teams. Admins of a Starter team can toggle off content training at any time in the team''s settings.'
    AND json_extract(f.evidence, '$.trains_by_default.checked') IS '2026-12-30'
    AND json_extract(f.evidence, '$.opt_out_method.quote') IS 'Admins of a Starter team can toggle off content training at any time in the team''s settings.'
    AND json_extract(f.evidence, '$.opt_out_method.checked') IS '2026-12-30'
    AND json_extract(f.evidence, '$.opt_out_available_on.quote') IS 'By default, content training is turned on for Starter teams. Admins of a Starter team can toggle off content training at any time in the team''s settings.'
    AND json_extract(f.evidence, '$.opt_out_available_on.checked') IS '2026-12-30'
    AND json_extract(f.evidence, '$.retention_period.quote') IS NULL
    AND json_extract(f.evidence, '$.retention_period.checked') IS NULL
    AND json_extract(f.evidence, '$.zero_data_retention_offered.quote') IS NULL
    AND json_extract(f.evidence, '$.zero_data_retention_offered.checked') IS NULL
    AND json_extract(f.evidence, '$.business_plan_differs.quote') IS 'By default, content training is turned off on Organization and Enterprise plans.'
    AND json_extract(f.evidence, '$.business_plan_differs.checked') IS '2026-12-30'
) = 1 THEN 'ok' ELSE 'FAIL' END AS result;

SELECT 'grammarly.com' AS check_name, CASE WHEN (
  SELECT COUNT(*) FROM tools t JOIN tool_policy_facts f ON f.tool_id = t.id
  WHERE t.domain = 'grammarly.com' AND t.shared_domain = 0
    AND t.compliance_status IS 'compliant_with_caveats'
    AND t.trains_on_user_data IS 1
    AND t.opt_out_available IS 1
    AND json(t.source_urls) = json('["https://support.grammarly.com/hc/en-us/articles/25555503115277-Data-Training-Control","https://superhuman.com/legal/privacy-policy"]')
    AND t.last_checked_at IS '2026-12-30T10:45:00.000Z'
    AND t.summary IS 'Grammarly has renamed this setting "Data Training". Its help page says: "Data Training is on for individual users by default." To switch it off on Free and Premium, use the Data Training toggle at account.grammarly.com/security/privacy. On Pro with one user, it is at account.grammarly.com/admin/data_settings. "Only admins can change the Data Training setting for multi-user accounts." With it off, your content "will not be used for data training", but "We may still collect non-content data, such as writing statistics (total words written, types of suggestions accepted, mistakes made, etc.), and may use that data for training." On accounts bought through Grammarly''s sales team and Grammarly for Education accounts, "Data Training is off by default".'
    AND t.data_retention IS 'We retain personal data for as long as necessary to provide our products to you, to complete the transactions you have requested, to comply with our legal obligations, to resolve disputes, and for other legitimate business purposes. We retain the data we collect for different periods of time depending on what it is, how it’s used, and how you configure your settings.'
    AND f.trains_by_default IS 'yes'
    AND f.opt_out_method IS 'Switch off the Data Training toggle at account.grammarly.com/security/privacy'
    AND f.opt_out_url IS 'https://support.grammarly.com/hc/en-us/articles/25555503115277-Data-Training-Control'
    AND f.opt_out_available_on IS 'free'
    AND f.retention_period IS NULL
    AND f.retention_days IS NULL
    AND f.zero_data_retention_offered IS 'unclear'
    AND f.business_plan_differs IS 'unclear'
    AND f.business_plan_note IS NULL
    AND f.source_url IS 'https://support.grammarly.com/hc/en-us/articles/25555503115277-Data-Training-Control'
    AND f.last_verified_at IS '2026-12-30'
    AND json_extract(f.evidence, '$.trains_by_default.quote') IS 'Data Training is on for individual users by default.'
    AND json_extract(f.evidence, '$.trains_by_default.checked') IS '2026-12-30'
    AND json_extract(f.evidence, '$.opt_out_method.quote') IS 'Go to your account’s privacy settings at account.grammarly.com/security/privacy. […] Click the “Data Training” toggle to change its setting.'
    AND json_extract(f.evidence, '$.opt_out_method.checked') IS '2026-12-30'
    AND json_extract(f.evidence, '$.opt_out_available_on.quote') IS 'The Data Training control allows users of Grammarly Free, Premium, and Pro accounts to opt out of allowing us to use their content to train our AI models.'
    AND json_extract(f.evidence, '$.opt_out_available_on.checked') IS '2026-12-30'
    AND json_extract(f.evidence, '$.retention_period.quote') IS NULL
    AND json_extract(f.evidence, '$.retention_period.checked') IS NULL
    AND json_extract(f.evidence, '$.zero_data_retention_offered.quote') IS NULL
    AND json_extract(f.evidence, '$.zero_data_retention_offered.checked') IS NULL
    AND json_extract(f.evidence, '$.business_plan_differs.quote') IS NULL
    AND json_extract(f.evidence, '$.business_plan_differs.checked') IS NULL
) = 1 THEN 'ok' ELSE 'FAIL' END AS result;

SELECT 'perplexity.ai' AS check_name, CASE WHEN (
  SELECT COUNT(*) FROM tools t JOIN tool_policy_facts f ON f.tool_id = t.id
  WHERE t.domain = 'perplexity.ai' AND t.shared_domain = 0
    AND t.compliance_status IS 'compliant_with_caveats'
    AND t.trains_on_user_data IS 1
    AND t.opt_out_available IS 1
    AND json(t.source_urls) = json('["https://www.perplexity.ai/help-center/en/articles/11564572-data-collection-at-perplexity","https://www.perplexity.ai/help-center/en/articles/10352990-account-settings"]')
    AND t.last_checked_at IS '2026-12-30T10:45:00.000Z'
    AND t.summary IS '"For Free, Perplexity Pro and Perplexity Max users, AI Data Retention is enabled by default. However, these users can control whether their data is used for AI model training." To opt out, open your settings, then: "Go to the Preferences page", "Under Artificial Intelligence, locate the AI data retention toggle", "Toggle off to opt out of AI training data collection". "Opt-outs only apply to data collected after the opt-out date". "Previously collected training data cannot be deleted or removed". "Enterprise customers’ data is never used or retained for training AI models". After opting out, "Data may still be processed for service operation, legal compliance, and product improvement". Source: Data Collection at Perplexity (last modified 20 November 2026).'
    AND t.data_retention IS NULL
    AND f.trains_by_default IS 'yes'
    AND f.opt_out_method IS 'Account settings > Preferences: switch off the AI data retention toggle'
    AND f.opt_out_url IS NULL
    AND f.opt_out_available_on IS 'free'
    AND f.retention_period IS NULL
    AND f.retention_days IS NULL
    AND f.zero_data_retention_offered IS 'unclear'
    AND f.business_plan_differs IS 'yes'
    AND f.business_plan_note IS 'Enterprise data is never used for AI training'
    AND f.source_url IS 'https://www.perplexity.ai/help-center/en/articles/11564572-data-collection-at-perplexity'
    AND f.last_verified_at IS '2026-12-30'
    AND json_extract(f.evidence, '$.trains_by_default.quote') IS 'For Free, Perplexity Pro and Perplexity Max users, AI Data Retention is enabled by default. However, these users can control whether their data is used for AI model training.'
    AND json_extract(f.evidence, '$.trains_by_default.checked') IS '2026-12-30'
    AND json_extract(f.evidence, '$.opt_out_method.quote') IS 'Go to the Preferences page […] Under Artificial Intelligence, locate the AI data retention toggle […] Toggle off to opt out of AI training data collection'
    AND json_extract(f.evidence, '$.opt_out_method.checked') IS '2026-12-30'
    AND json_extract(f.evidence, '$.opt_out_available_on.quote') IS 'For Free, Perplexity Pro and Perplexity Max users, AI Data Retention is enabled by default. However, these users can control whether their data is used for AI model training.'
    AND json_extract(f.evidence, '$.opt_out_available_on.checked') IS '2026-12-30'
    AND json_extract(f.evidence, '$.retention_period.quote') IS NULL
    AND json_extract(f.evidence, '$.retention_period.checked') IS NULL
    AND json_extract(f.evidence, '$.zero_data_retention_offered.quote') IS NULL
    AND json_extract(f.evidence, '$.zero_data_retention_offered.checked') IS NULL
    AND json_extract(f.evidence, '$.business_plan_differs.quote') IS 'As a Perplexity Enterprise user, your data is never used for AI training purposes.'
    AND json_extract(f.evidence, '$.business_plan_differs.checked') IS '2026-12-30'
) = 1 THEN 'ok' ELSE 'FAIL' END AS result;

SELECT 'runway.com' AS check_name, CASE WHEN (
  SELECT COUNT(*) FROM tools t JOIN tool_policy_facts f ON f.tool_id = t.id
  WHERE t.domain = 'runway.com' AND t.shared_domain = 0
    AND t.compliance_status IS 'not_compliant'
    AND t.trains_on_user_data IS 1
    AND t.opt_out_available IS 0
    AND json(t.source_urls) = json('["https://runway.com/terms-of-use"]')
    AND t.last_checked_at IS '2026-12-30T10:45:00.000Z'
    AND t.summary IS 'Terms of use: "You acknowledge that Inputs and Outputs may be used by the Company to train and improve its AI models, algorithms and related technology, products and services (including for labeling, classification, content moderation and model training purposes)." The only opt-out in the terms is from arbitration; no training opt-out found.'
    AND t.data_retention IS NULL
    AND f.trains_by_default IS 'yes'
    AND f.opt_out_method IS 'None found'
    AND f.opt_out_url IS NULL
    AND f.opt_out_available_on IS 'none'
    AND f.retention_period IS NULL
    AND f.retention_days IS NULL
    AND f.zero_data_retention_offered IS 'unclear'
    AND f.business_plan_differs IS 'unclear'
    AND f.business_plan_note IS NULL
    AND f.source_url IS 'https://runway.com/terms-of-use'
    AND f.last_verified_at IS '2026-12-30'
    AND json_extract(f.evidence, '$.trains_by_default.quote') IS 'You acknowledge that Inputs and Outputs may be used by the Company to train and improve its AI models, algorithms and related technology, products and services (including for labeling, classification, content moderation and model training purposes).'
    AND json_extract(f.evidence, '$.trains_by_default.checked') IS '2026-12-30'
    AND json_extract(f.evidence, '$.opt_out_method.quote') IS NULL
    AND json_extract(f.evidence, '$.opt_out_method.checked') IS '2026-12-30'
    AND json_extract(f.evidence, '$.opt_out_available_on.quote') IS NULL
    AND json_extract(f.evidence, '$.opt_out_available_on.checked') IS '2026-12-30'
    AND json_extract(f.evidence, '$.retention_period.quote') IS NULL
    AND json_extract(f.evidence, '$.retention_period.checked') IS NULL
    AND json_extract(f.evidence, '$.zero_data_retention_offered.quote') IS NULL
    AND json_extract(f.evidence, '$.zero_data_retention_offered.checked') IS NULL
    AND json_extract(f.evidence, '$.business_plan_differs.quote') IS NULL
    AND json_extract(f.evidence, '$.business_plan_differs.checked') IS NULL
) = 1 THEN 'ok' ELSE 'FAIL' END AS result;

SELECT 'slack.com' AS check_name, CASE WHEN (
  SELECT COUNT(*) FROM tools t JOIN tool_policy_facts f ON f.tool_id = t.id
  WHERE t.domain = 'slack.com' AND t.shared_domain = 0
    AND t.compliance_status IS 'compliant_with_caveats'
    AND t.trains_on_user_data IS 1
    AND t.opt_out_available IS 1
    AND json(t.source_urls) = json('["https://slack.com/intl/en-gb/trust/data-management/privacy-principles","https://slack.com/intl/en-gb/help/articles/28310650165907-Security-for-AI-features-in-Slack"]')
    AND t.last_checked_at IS '2026-12-30T10:45:00.000Z'
    AND t.summary IS '"We do not develop generative AI models using Customer Data. To develop predictive models for features such as emoji and channel recommendations, our systems analyse Customer Data (e.g. messages, content and files) submitted to Slack as well as Other Information (including usage information)" "If you want to exclude your Customer Data from helping to train Slack global models, you can opt out." "To opt out, please have your org, workspace owners or primary owner contact our Customer Experience team at feedback@slack.com with your workspace/org URL and the subject line ''Slack global model opt-out request''." "Slack will not use Customer Data to train generative AI models unless Customer provides affirmative opt-in consent." "Slack aggregates and disassociates Customer Data such that Slack''s use of Customer Data to update the Services will never identify any of our customers or individuals as the source of any of these improvements to any third party, other than to Slack''s affiliates or sub-processors." Security for AI features in Slack: "Customer data never leaves Slack-controlled infrastructure and is never used to train large language models (LLMs)." Global predictive-model training is on by default; the workspace-level opt-out must be requested by an owner. Slack does not distinguish free vs paid here. The two pages have no page date; both were read on 30 December 2026.'
    AND t.data_retention IS NULL
    AND f.trains_by_default IS 'yes'
    AND f.opt_out_method IS 'Workspace or org owner emails feedback@slack.com with the subject ''Slack global model opt-out request'''
    AND f.opt_out_url IS 'https://slack.com/intl/en-gb/trust/data-management/privacy-principles'
    AND f.opt_out_available_on IS 'unclear'
    AND f.retention_period IS NULL
    AND f.retention_days IS NULL
    AND f.zero_data_retention_offered IS 'unclear'
    AND f.business_plan_differs IS 'unclear'
    AND f.business_plan_note IS NULL
    AND f.source_url IS 'https://slack.com/intl/en-gb/trust/data-management/privacy-principles'
    AND f.last_verified_at IS '2026-12-30'
    AND json_extract(f.evidence, '$.trains_by_default.quote') IS 'If you want to exclude your Customer Data from helping to train Slack global models, you can opt out.'
    AND json_extract(f.evidence, '$.trains_by_default.checked') IS '2026-12-30'
    AND json_extract(f.evidence, '$.opt_out_method.quote') IS 'To opt out, please have your org, workspace owners or primary owner contact our Customer Experience team at feedback@slack.com with your workspace/org URL and the subject line ''Slack global model opt-out request''.'
    AND json_extract(f.evidence, '$.opt_out_method.checked') IS '2026-12-30'
    AND json_extract(f.evidence, '$.opt_out_available_on.quote') IS NULL
    AND json_extract(f.evidence, '$.opt_out_available_on.checked') IS NULL
    AND json_extract(f.evidence, '$.retention_period.quote') IS NULL
    AND json_extract(f.evidence, '$.retention_period.checked') IS NULL
    AND json_extract(f.evidence, '$.zero_data_retention_offered.quote') IS NULL
    AND json_extract(f.evidence, '$.zero_data_retention_offered.checked') IS NULL
    AND json_extract(f.evidence, '$.business_plan_differs.quote') IS NULL
    AND json_extract(f.evidence, '$.business_plan_differs.checked') IS NULL
) = 1 THEN 'ok' ELSE 'FAIL' END AS result;

SELECT 'copy.ai' AS check_name, CASE WHEN (
  SELECT COUNT(*) FROM tools t JOIN tool_policy_facts f ON f.tool_id = t.id
  WHERE t.domain = 'copy.ai' AND t.shared_domain = 0
    AND t.compliance_status IS 'unrated'
    AND t.trains_on_user_data IS NULL
    AND t.opt_out_available IS NULL
    AND json(t.source_urls) = json('["https://www.copy.ai/privacy-notice"]')
    AND t.last_checked_at IS '2026-12-30T10:45:00.000Z'
    AND t.summary IS 'We retain different types of Personal Data for different periods, depending on the purposes for processing the information, our legitimate business purposes as well as pursuant to legal requirements.'
    AND t.data_retention IS 'We retain different types of Personal Data for different periods, depending on the purposes for processing the information, our legitimate business purposes as well as pursuant to legal requirements.'
    AND f.trains_by_default IS 'unclear'
    AND f.opt_out_method IS NULL
    AND f.opt_out_url IS NULL
    AND f.opt_out_available_on IS 'unclear'
    AND f.retention_period IS NULL
    AND f.retention_days IS NULL
    AND f.zero_data_retention_offered IS 'unclear'
    AND f.business_plan_differs IS 'unclear'
    AND f.business_plan_note IS NULL
    AND f.source_url IS 'https://www.copy.ai/privacy-notice'
    AND f.last_verified_at IS '2026-12-30'
    AND json_extract(f.evidence, '$.trains_by_default.quote') IS NULL
    AND json_extract(f.evidence, '$.trains_by_default.checked') IS NULL
    AND json_extract(f.evidence, '$.opt_out_method.quote') IS NULL
    AND json_extract(f.evidence, '$.opt_out_method.checked') IS NULL
    AND json_extract(f.evidence, '$.opt_out_available_on.quote') IS NULL
    AND json_extract(f.evidence, '$.opt_out_available_on.checked') IS NULL
    AND json_extract(f.evidence, '$.retention_period.quote') IS NULL
    AND json_extract(f.evidence, '$.retention_period.checked') IS NULL
    AND json_extract(f.evidence, '$.zero_data_retention_offered.quote') IS NULL
    AND json_extract(f.evidence, '$.zero_data_retention_offered.checked') IS NULL
    AND json_extract(f.evidence, '$.business_plan_differs.quote') IS NULL
    AND json_extract(f.evidence, '$.business_plan_differs.checked') IS NULL
) = 1 THEN 'ok' ELSE 'FAIL' END AS result;

SELECT 'ideogram.ai' AS check_name, CASE WHEN (
  SELECT COUNT(*) FROM tools t JOIN tool_policy_facts f ON f.tool_id = t.id
  WHERE t.domain = 'ideogram.ai' AND t.shared_domain = 0
    AND t.compliance_status IS 'not_compliant'
    AND t.trains_on_user_data IS 1
    AND t.opt_out_available IS 0
    AND json(t.source_urls) = json('["https://ideogram.ai/legal/privacy"]')
    AND t.last_checked_at IS '2026-12-30T10:45:00.000Z'
    AND t.summary IS 'User information is used "as a matter of our legitimate interests, including ... training the models that power our Services"; the policy lists opt-outs only for marketing and analytics, not training.'
    AND t.data_retention IS 'We retain your information for as long as is reasonably necessary for the purposes specified in this Privacy Policy. When determining the length of time to retain information, we consider various criteria, including whether we need the information to continue to administer your account, provide the Services, resolve a dispute, enforce our contractual agreements, prevent harm'
    AND f.trains_by_default IS 'yes'
    AND f.opt_out_method IS 'None found'
    AND f.opt_out_url IS NULL
    AND f.opt_out_available_on IS 'none'
    AND f.retention_period IS NULL
    AND f.retention_days IS NULL
    AND f.zero_data_retention_offered IS 'unclear'
    AND f.business_plan_differs IS 'unclear'
    AND f.business_plan_note IS NULL
    AND f.source_url IS 'https://ideogram.ai/legal/privacy'
    AND f.last_verified_at IS '2026-12-30'
    AND json_extract(f.evidence, '$.trains_by_default.quote') IS 'as a matter of our legitimate interests, including ... training the models that power our Services'
    AND json_extract(f.evidence, '$.trains_by_default.checked') IS '2026-12-30'
    AND json_extract(f.evidence, '$.opt_out_method.quote') IS NULL
    AND json_extract(f.evidence, '$.opt_out_method.checked') IS '2026-12-30'
    AND json_extract(f.evidence, '$.opt_out_available_on.quote') IS NULL
    AND json_extract(f.evidence, '$.opt_out_available_on.checked') IS '2026-12-30'
    AND json_extract(f.evidence, '$.retention_period.quote') IS NULL
    AND json_extract(f.evidence, '$.retention_period.checked') IS NULL
    AND json_extract(f.evidence, '$.zero_data_retention_offered.quote') IS NULL
    AND json_extract(f.evidence, '$.zero_data_retention_offered.checked') IS NULL
    AND json_extract(f.evidence, '$.business_plan_differs.quote') IS NULL
    AND json_extract(f.evidence, '$.business_plan_differs.checked') IS NULL
) = 1 THEN 'ok' ELSE 'FAIL' END AS result;

SELECT 'granola.ai' AS check_name, CASE WHEN (
  SELECT COUNT(*) FROM tools t JOIN tool_policy_facts f ON f.tool_id = t.id
  WHERE t.domain = 'granola.ai' AND t.shared_domain = 0
    AND t.compliance_status IS 'compliant_with_caveats'
    AND t.trains_on_user_data IS 1
    AND t.opt_out_available IS 1
    AND json(t.source_urls) = json('["https://docs.granola.ai/help-center/policies/privacy-policy","https://docs.granola.ai/help-center/consent-security-privacy/model-training"]')
    AND t.last_checked_at IS '2026-12-30T10:45:00.000Z'
    AND t.summary IS 'We only use de-identified data to train AI models, which you can opt-out of within your Granola account settings.'
    AND t.data_retention IS NULL
    AND f.trains_by_default IS 'yes'
    AND f.opt_out_method IS 'Opt out in Granola account settings'
    AND f.opt_out_url IS 'https://docs.granola.ai/help-center/consent-security-privacy/model-training'
    AND f.opt_out_available_on IS 'free'
    AND f.retention_period IS NULL
    AND f.retention_days IS NULL
    AND f.zero_data_retention_offered IS 'unclear'
    AND f.business_plan_differs IS 'unclear'
    AND f.business_plan_note IS NULL
    AND f.source_url IS 'https://docs.granola.ai/help-center/policies/privacy-policy'
    AND f.last_verified_at IS '2026-12-30'
    AND json_extract(f.evidence, '$.trains_by_default.quote') IS 'We only use de-identified data to train AI models, which you can opt-out of within your Granola account settings'
    AND json_extract(f.evidence, '$.trains_by_default.checked') IS '2026-12-30'
    AND json_extract(f.evidence, '$.opt_out_method.quote') IS 'On Basic and Business plans, you can opt out at any time:'
    AND json_extract(f.evidence, '$.opt_out_method.checked') IS '2026-12-30'
    AND json_extract(f.evidence, '$.opt_out_available_on.quote') IS 'Granola may use anonymized data to improve our services on Basic and Business plans, unless you opt out.'
    AND json_extract(f.evidence, '$.opt_out_available_on.checked') IS '2026-12-30'
    AND json_extract(f.evidence, '$.retention_period.quote') IS NULL
    AND json_extract(f.evidence, '$.retention_period.checked') IS NULL
    AND json_extract(f.evidence, '$.zero_data_retention_offered.quote') IS NULL
    AND json_extract(f.evidence, '$.zero_data_retention_offered.checked') IS NULL
    AND json_extract(f.evidence, '$.business_plan_differs.quote') IS NULL
    AND json_extract(f.evidence, '$.business_plan_differs.checked') IS NULL
) = 1 THEN 'ok' ELSE 'FAIL' END AS result;

SELECT 'lovable.dev' AS check_name, CASE WHEN (
  SELECT COUNT(*) FROM tools t JOIN tool_policy_facts f ON f.tool_id = t.id
  WHERE t.domain = 'lovable.dev' AND t.shared_domain = 0
    AND t.compliance_status IS 'compliant_with_caveats'
    AND t.trains_on_user_data IS 1
    AND t.opt_out_available IS 1
    AND json(t.source_urls) = json('["https://lovable.dev/privacy"]')
    AND t.last_checked_at IS '2026-12-30T10:45:00.000Z'
    AND t.summary IS 'Trains on Customer Content; "You can opt out of model training at any time in your account settings, on any plan, at no cost". Business/Enterprise content is not trained on.'
    AND t.data_retention IS NULL
    AND f.trains_by_default IS 'yes'
    AND f.opt_out_method IS 'Opt out in account settings, on any plan'
    AND f.opt_out_url IS 'https://lovable.dev/privacy'
    AND f.opt_out_available_on IS 'free'
    AND f.retention_period IS NULL
    AND f.retention_days IS NULL
    AND f.zero_data_retention_offered IS 'unclear'
    AND f.business_plan_differs IS 'unclear'
    AND f.business_plan_note IS NULL
    AND f.source_url IS 'https://lovable.dev/privacy'
    AND f.last_verified_at IS '2026-12-30'
    AND json_extract(f.evidence, '$.trains_by_default.quote') IS 'We use Customer Content and Usage Data — which may include Personal Data — to train, develop, fine-tune, and improve our AI models and AI-powered features'
    AND json_extract(f.evidence, '$.trains_by_default.checked') IS '2026-12-30'
    AND json_extract(f.evidence, '$.opt_out_method.quote') IS 'You can opt out of model training at any time in your account settings, on any plan, at no cost'
    AND json_extract(f.evidence, '$.opt_out_method.checked') IS '2026-12-30'
    AND json_extract(f.evidence, '$.opt_out_available_on.quote') IS 'You can opt out of model training at any time in your account settings, on any plan, at no cost'
    AND json_extract(f.evidence, '$.opt_out_available_on.checked') IS '2026-12-30'
    AND json_extract(f.evidence, '$.retention_period.quote') IS NULL
    AND json_extract(f.evidence, '$.retention_period.checked') IS NULL
    AND json_extract(f.evidence, '$.zero_data_retention_offered.quote') IS NULL
    AND json_extract(f.evidence, '$.zero_data_retention_offered.checked') IS NULL
    AND json_extract(f.evidence, '$.business_plan_differs.quote') IS NULL
    AND json_extract(f.evidence, '$.business_plan_differs.checked') IS NULL
) = 1 THEN 'ok' ELSE 'FAIL' END AS result;

SELECT 'semrush.com' AS check_name, CASE WHEN (
  SELECT COUNT(*) FROM tools t JOIN tool_policy_facts f ON f.tool_id = t.id
  WHERE t.domain = 'semrush.com' AND t.shared_domain = 0
    AND t.compliance_status IS 'compliant'
    AND t.trains_on_user_data IS 0
    AND t.opt_out_available IS NULL
    AND json(t.source_urls) = json('["https://www.semrush.com/company/legal/semrush-artificial-intelligence-services-terms/"]')
    AND t.last_checked_at IS '2026-12-30T10:45:00.000Z'
    AND t.summary IS '"Semrush does not train or develop its models, and does not allow its third-party providers to train or develop its models on User Input."'
    AND t.data_retention IS NULL
    AND f.trains_by_default IS 'no'
    AND f.opt_out_method IS 'Not applicable (does not train by default)'
    AND f.opt_out_url IS NULL
    AND f.opt_out_available_on IS 'not_applicable'
    AND f.retention_period IS NULL
    AND f.retention_days IS NULL
    AND f.zero_data_retention_offered IS 'unclear'
    AND f.business_plan_differs IS 'unclear'
    AND f.business_plan_note IS NULL
    AND f.source_url IS 'https://www.semrush.com/company/legal/semrush-artificial-intelligence-services-terms/'
    AND f.last_verified_at IS '2026-12-30'
    AND json_extract(f.evidence, '$.trains_by_default.quote') IS 'Semrush does not train or develop its models, and does not allow its third-party providers to train or develop its models on User Input.'
    AND json_extract(f.evidence, '$.trains_by_default.checked') IS '2026-12-30'
    AND json_extract(f.evidence, '$.opt_out_method.quote') IS NULL
    AND json_extract(f.evidence, '$.opt_out_method.checked') IS NULL
    AND json_extract(f.evidence, '$.opt_out_available_on.quote') IS NULL
    AND json_extract(f.evidence, '$.opt_out_available_on.checked') IS NULL
    AND json_extract(f.evidence, '$.retention_period.quote') IS NULL
    AND json_extract(f.evidence, '$.retention_period.checked') IS NULL
    AND json_extract(f.evidence, '$.zero_data_retention_offered.quote') IS NULL
    AND json_extract(f.evidence, '$.zero_data_retention_offered.checked') IS NULL
    AND json_extract(f.evidence, '$.business_plan_differs.quote') IS NULL
    AND json_extract(f.evidence, '$.business_plan_differs.checked') IS NULL
) = 1 THEN 'ok' ELSE 'FAIL' END AS result;

SELECT 'zapier.com' AS check_name, CASE WHEN (
  SELECT COUNT(*) FROM tools t JOIN tool_policy_facts f ON f.tool_id = t.id
  WHERE t.domain = 'zapier.com' AND t.shared_domain = 0
    AND t.compliance_status IS 'compliant_with_caveats'
    AND t.trains_on_user_data IS 1
    AND t.opt_out_available IS 1
    AND json(t.source_urls) = json('["https://zapier.com/legal/automation-platform-information","https://zapier.com/legal/terms-of-service"]')
    AND t.last_checked_at IS '2026-12-30T10:45:00.000Z'
    AND t.summary IS '"Enterprise customers are automatically opted out of Zapier using their content for model training and improvement purposes. All other customers may opt out at any time."'
    AND t.data_retention IS NULL
    AND f.trains_by_default IS 'yes'
    AND f.opt_out_method IS NULL
    AND f.opt_out_url IS NULL
    AND f.opt_out_available_on IS 'unclear'
    AND f.retention_period IS NULL
    AND f.retention_days IS NULL
    AND f.zero_data_retention_offered IS 'unclear'
    AND f.business_plan_differs IS 'yes'
    AND f.business_plan_note IS 'Enterprise customers are opted out automatically'
    AND f.source_url IS 'https://zapier.com/legal/automation-platform-information'
    AND f.last_verified_at IS '2026-12-30'
    AND json_extract(f.evidence, '$.trains_by_default.quote') IS 'All other customers may opt out at any time.'
    AND json_extract(f.evidence, '$.trains_by_default.checked') IS '2026-12-30'
    AND json_extract(f.evidence, '$.opt_out_method.quote') IS NULL
    AND json_extract(f.evidence, '$.opt_out_method.checked') IS NULL
    AND json_extract(f.evidence, '$.opt_out_available_on.quote') IS NULL
    AND json_extract(f.evidence, '$.opt_out_available_on.checked') IS NULL
    AND json_extract(f.evidence, '$.retention_period.quote') IS NULL
    AND json_extract(f.evidence, '$.retention_period.checked') IS NULL
    AND json_extract(f.evidence, '$.zero_data_retention_offered.quote') IS NULL
    AND json_extract(f.evidence, '$.zero_data_retention_offered.checked') IS NULL
    AND json_extract(f.evidence, '$.business_plan_differs.quote') IS 'Enterprise customers are automatically opted out of Zapier using their content for model training and improvement purposes.'
    AND json_extract(f.evidence, '$.business_plan_differs.checked') IS '2026-12-30'
) = 1 THEN 'ok' ELSE 'FAIL' END AS result;

SELECT 'deepseek.com' AS check_name, CASE WHEN (
  SELECT COUNT(*) FROM tools t JOIN tool_policy_facts f ON f.tool_id = t.id
  WHERE t.domain = 'deepseek.com' AND t.shared_domain = 0
    AND t.compliance_status IS 'compliant_with_caveats'
    AND t.trains_on_user_data IS 1
    AND t.opt_out_available IS 1
    AND json(t.source_urls) = json('["https://cdn.deepseek.com/policies/en-US/deepseek-terms-of-use.html"]')
    AND t.last_checked_at IS '2026-12-30T10:45:00.000Z'
    AND t.summary IS 'Uses Inputs and Outputs to improve its services; "you can opt out by turning off "Improve the model for everyone"."'
    AND t.data_retention IS NULL
    AND f.trains_by_default IS 'yes'
    AND f.opt_out_method IS 'Turn off "Improve the model for everyone"'
    AND f.opt_out_url IS 'https://cdn.deepseek.com/policies/en-US/deepseek-terms-of-use.html'
    AND f.opt_out_available_on IS 'unclear'
    AND f.retention_period IS NULL
    AND f.retention_days IS NULL
    AND f.zero_data_retention_offered IS 'unclear'
    AND f.business_plan_differs IS 'unclear'
    AND f.business_plan_note IS NULL
    AND f.source_url IS 'https://cdn.deepseek.com/policies/en-US/deepseek-terms-of-use.html'
    AND f.last_verified_at IS '2026-12-30'
    AND json_extract(f.evidence, '$.trains_by_default.quote') IS 'we may, to a minimal extent, use Inputs and Outputs to provide, maintain, operate, develop or improve the Services or the underlying technologies supporting the Services.'
    AND json_extract(f.evidence, '$.trains_by_default.checked') IS '2026-12-30'
    AND json_extract(f.evidence, '$.opt_out_method.quote') IS 'you can opt out by turning off "Improve the model for everyone".'
    AND json_extract(f.evidence, '$.opt_out_method.checked') IS '2026-12-30'
    AND json_extract(f.evidence, '$.opt_out_available_on.quote') IS NULL
    AND json_extract(f.evidence, '$.opt_out_available_on.checked') IS NULL
    AND json_extract(f.evidence, '$.retention_period.quote') IS NULL
    AND json_extract(f.evidence, '$.retention_period.checked') IS NULL
    AND json_extract(f.evidence, '$.zero_data_retention_offered.quote') IS NULL
    AND json_extract(f.evidence, '$.zero_data_retention_offered.checked') IS NULL
    AND json_extract(f.evidence, '$.business_plan_differs.quote') IS NULL
    AND json_extract(f.evidence, '$.business_plan_differs.checked') IS NULL
) = 1 THEN 'ok' ELSE 'FAIL' END AS result;

SELECT 'poe.com' AS check_name, CASE WHEN (
  SELECT COUNT(*) FROM tools t JOIN tool_policy_facts f ON f.tool_id = t.id
  WHERE t.domain = 'poe.com' AND t.shared_domain = 0
    AND t.compliance_status IS 'not_compliant'
    AND t.trains_on_user_data IS 1
    AND t.opt_out_available IS 0
    AND json(t.source_urls) = json('["https://poe.com/pages/privacy"]')
    AND t.last_checked_at IS '2026-12-30T10:45:00.000Z'
    AND t.summary IS '"Developers that create bots and apps on Poe using APIs may view and store your chats on their servers to train their models." Poe account settings cover model providers, not developers; no opt-out for developer training.'
    AND t.data_retention IS NULL
    AND f.trains_by_default IS 'yes'
    AND f.opt_out_method IS 'None found'
    AND f.opt_out_url IS NULL
    AND f.opt_out_available_on IS 'none'
    AND f.retention_period IS NULL
    AND f.retention_days IS NULL
    AND f.zero_data_retention_offered IS 'unclear'
    AND f.business_plan_differs IS 'unclear'
    AND f.business_plan_note IS NULL
    AND f.source_url IS 'https://poe.com/pages/privacy'
    AND f.last_verified_at IS '2026-12-30'
    AND json_extract(f.evidence, '$.trains_by_default.quote') IS 'Developers that create bots and apps on Poe using APIs may view and store your chats on their servers to train their models.'
    AND json_extract(f.evidence, '$.trains_by_default.checked') IS '2026-12-30'
    AND json_extract(f.evidence, '$.opt_out_method.quote') IS NULL
    AND json_extract(f.evidence, '$.opt_out_method.checked') IS '2026-12-30'
    AND json_extract(f.evidence, '$.opt_out_available_on.quote') IS NULL
    AND json_extract(f.evidence, '$.opt_out_available_on.checked') IS '2026-12-30'
    AND json_extract(f.evidence, '$.retention_period.quote') IS NULL
    AND json_extract(f.evidence, '$.retention_period.checked') IS NULL
    AND json_extract(f.evidence, '$.zero_data_retention_offered.quote') IS NULL
    AND json_extract(f.evidence, '$.zero_data_retention_offered.checked') IS NULL
    AND json_extract(f.evidence, '$.business_plan_differs.quote') IS NULL
    AND json_extract(f.evidence, '$.business_plan_differs.checked') IS NULL
) = 1 THEN 'ok' ELSE 'FAIL' END AS result;

SELECT 'suno.com' AS check_name, CASE WHEN (
  SELECT COUNT(*) FROM tools t JOIN tool_policy_facts f ON f.tool_id = t.id
  WHERE t.domain = 'suno.com' AND t.shared_domain = 0
    AND t.compliance_status IS 'not_compliant'
    AND t.trains_on_user_data IS 1
    AND t.opt_out_available IS 0
    AND json(t.source_urls) = json('["https://suno.com/privacy"]')
    AND t.last_checked_at IS '2026-12-30T10:45:00.000Z'
    AND t.summary IS 'Uses Submissions and other Content "to train and enhance the models that power our Services". No training opt-out is stated.'
    AND t.data_retention IS NULL
    AND f.trains_by_default IS 'yes'
    AND f.opt_out_method IS 'None found'
    AND f.opt_out_url IS NULL
    AND f.opt_out_available_on IS 'none'
    AND f.retention_period IS NULL
    AND f.retention_days IS NULL
    AND f.zero_data_retention_offered IS 'unclear'
    AND f.business_plan_differs IS 'unclear'
    AND f.business_plan_note IS NULL
    AND f.source_url IS 'https://suno.com/privacy'
    AND f.last_verified_at IS '2026-12-30'
    AND json_extract(f.evidence, '$.trains_by_default.quote') IS 'to train and enhance the models that power our Services'
    AND json_extract(f.evidence, '$.trains_by_default.checked') IS '2026-12-30'
    AND json_extract(f.evidence, '$.opt_out_method.quote') IS NULL
    AND json_extract(f.evidence, '$.opt_out_method.checked') IS '2026-12-30'
    AND json_extract(f.evidence, '$.opt_out_available_on.quote') IS NULL
    AND json_extract(f.evidence, '$.opt_out_available_on.checked') IS '2026-12-30'
    AND json_extract(f.evidence, '$.retention_period.quote') IS NULL
    AND json_extract(f.evidence, '$.retention_period.checked') IS NULL
    AND json_extract(f.evidence, '$.zero_data_retention_offered.quote') IS NULL
    AND json_extract(f.evidence, '$.zero_data_retention_offered.checked') IS NULL
    AND json_extract(f.evidence, '$.business_plan_differs.quote') IS NULL
    AND json_extract(f.evidence, '$.business_plan_differs.checked') IS NULL
) = 1 THEN 'ok' ELSE 'FAIL' END AS result;

SELECT 'ahrefs.com' AS check_name, CASE WHEN (
  SELECT COUNT(*) FROM tools t JOIN tool_policy_facts f ON f.tool_id = t.id
  WHERE t.domain = 'ahrefs.com' AND t.shared_domain = 0
    AND t.compliance_status IS 'not_compliant'
    AND t.trains_on_user_data IS 1
    AND t.opt_out_available IS 0
    AND json(t.source_urls) = json('["https://ahrefs.com/legal/terms"]')
    AND t.last_checked_at IS '2026-12-30T10:45:00.000Z'
    AND t.summary IS 'Terms say "we may use User Content, including any content you provide to us in connection with your use of AI Tools, to train our machine learning models"; no opt-out found.'
    AND t.data_retention IS NULL
    AND f.trains_by_default IS 'yes'
    AND f.opt_out_method IS 'None found'
    AND f.opt_out_url IS NULL
    AND f.opt_out_available_on IS 'none'
    AND f.retention_period IS NULL
    AND f.retention_days IS NULL
    AND f.zero_data_retention_offered IS 'unclear'
    AND f.business_plan_differs IS 'unclear'
    AND f.business_plan_note IS NULL
    AND f.source_url IS 'https://ahrefs.com/legal/terms'
    AND f.last_verified_at IS '2026-12-30'
    AND json_extract(f.evidence, '$.trains_by_default.quote') IS 'we may use User Content, including any content you provide to us in connection with your use of AI Tools, to train our machine learning models'
    AND json_extract(f.evidence, '$.trains_by_default.checked') IS '2026-12-30'
    AND json_extract(f.evidence, '$.opt_out_method.quote') IS NULL
    AND json_extract(f.evidence, '$.opt_out_method.checked') IS '2026-12-30'
    AND json_extract(f.evidence, '$.opt_out_available_on.quote') IS NULL
    AND json_extract(f.evidence, '$.opt_out_available_on.checked') IS '2026-12-30'
    AND json_extract(f.evidence, '$.retention_period.quote') IS NULL
    AND json_extract(f.evidence, '$.retention_period.checked') IS NULL
    AND json_extract(f.evidence, '$.zero_data_retention_offered.quote') IS NULL
    AND json_extract(f.evidence, '$.zero_data_retention_offered.checked') IS NULL
    AND json_extract(f.evidence, '$.business_plan_differs.quote') IS NULL
    AND json_extract(f.evidence, '$.business_plan_differs.checked') IS NULL
) = 1 THEN 'ok' ELSE 'FAIL' END AS result;

SELECT 'mistral.ai' AS check_name, CASE WHEN (
  SELECT COUNT(*) FROM tools t JOIN tool_policy_facts f ON f.tool_id = t.id
  WHERE t.domain = 'mistral.ai' AND t.shared_domain = 0
    AND t.compliance_status IS 'compliant_with_caveats'
    AND t.trains_on_user_data IS 1
    AND t.opt_out_available IS 1
    AND json(t.source_urls) = json('["https://help.mistral.ai/en/articles/455207-can-i-opt-out-of-my-input-or-output-data-being-used-for-training"]')
    AND t.last_checked_at IS '2026-12-30T10:45:00.000Z'
    AND t.summary IS '"your input and output data (such as conversations, documents, and other user-provided content) may be included in Mistral''s model training programs." "Vibe: users are not opted out by default and can opt out at any time in their settings."'
    AND t.data_retention IS NULL
    AND f.trains_by_default IS 'yes'
    AND f.opt_out_method IS 'Vibe: opt out in your settings; Teams admins can switch it off organisation-wide'
    AND f.opt_out_url IS 'https://help.mistral.ai/en/articles/455207-can-i-opt-out-of-my-input-or-output-data-being-used-for-training'
    AND f.opt_out_available_on IS 'free'
    AND f.retention_period IS NULL
    AND f.retention_days IS NULL
    AND f.zero_data_retention_offered IS 'unclear'
    AND f.business_plan_differs IS 'yes'
    AND f.business_plan_note IS 'Vibe Enterprise is opted out of training by default'
    AND f.source_url IS 'https://help.mistral.ai/en/articles/455207-can-i-opt-out-of-my-input-or-output-data-being-used-for-training'
    AND f.last_verified_at IS '2026-12-30'
    AND json_extract(f.evidence, '$.trains_by_default.quote') IS 'your input and output data (such as conversations, documents, and other user-provided content) may be included in Mistral''s model training programs.'
    AND json_extract(f.evidence, '$.trains_by_default.checked') IS '2026-12-30'
    AND json_extract(f.evidence, '$.opt_out_method.quote') IS 'Vibe: users are not opted out by default and can opt out at any time in their settings.'
    AND json_extract(f.evidence, '$.opt_out_method.checked') IS '2026-12-30'
    AND json_extract(f.evidence, '$.opt_out_available_on.quote') IS 'Vibe: users are not opted out by default and can opt out at any time in their settings.'
    AND json_extract(f.evidence, '$.opt_out_available_on.checked') IS '2026-12-30'
    AND json_extract(f.evidence, '$.retention_period.quote') IS NULL
    AND json_extract(f.evidence, '$.retention_period.checked') IS NULL
    AND json_extract(f.evidence, '$.zero_data_retention_offered.quote') IS NULL
    AND json_extract(f.evidence, '$.zero_data_retention_offered.checked') IS NULL
    AND json_extract(f.evidence, '$.business_plan_differs.quote') IS 'Vibe (Enterprise): customers are opted out of training by default'
    AND json_extract(f.evidence, '$.business_plan_differs.checked') IS '2026-12-30'
) = 1 THEN 'ok' ELSE 'FAIL' END AS result;

SELECT 'jetbrains.com' AS check_name, CASE WHEN (
  SELECT COUNT(*) FROM tools t JOIN tool_policy_facts f ON f.tool_id = t.id
  WHERE t.domain = 'jetbrains.com' AND t.shared_domain = 0
    AND t.compliance_status IS 'compliant_with_caveats'
    AND t.trains_on_user_data IS 1
    AND t.opt_out_available IS 1
    AND json(t.source_urls) = json('["https://www.jetbrains.com/legal/docs/terms/product_data_collection/","https://www.jetbrains.com/legal/docs/terms/jetbrains-ai-platform/"]')
    AND t.last_checked_at IS '2026-12-30T10:45:00.000Z'
    AND t.summary IS 'Rated on the free Non-commercial licence. JetBrains'' data collection notice (version 1.6, updated 7 July 2026) says: "Detailed code-related data can be used for product improvement and training AI models." For that licence: "We may collect analytics as specified above by default based on our legitimate interest. You may opt out in the product settings." Individual commercial licences are asked first: "We start collecting analytics only with your explicit consent." JetBrains'' AI terms (effective 15 December 2026) separately say it will not use inputs or outputs to train language models that could reveal them, "unless You expressly agree to it."'
    AND t.data_retention IS NULL
    AND f.trains_by_default IS 'yes'
    AND f.opt_out_method IS 'Opt out in the product settings'
    AND f.opt_out_url IS NULL
    AND f.opt_out_available_on IS 'free'
    AND f.retention_period IS NULL
    AND f.retention_days IS NULL
    AND f.zero_data_retention_offered IS 'unclear'
    AND f.business_plan_differs IS 'unclear'
    AND f.business_plan_note IS NULL
    AND f.source_url IS 'https://www.jetbrains.com/legal/docs/terms/product_data_collection/'
    AND f.last_verified_at IS '2026-12-30'
    AND json_extract(f.evidence, '$.trains_by_default.quote') IS 'Detailed code-related data can be used for product improvement and training AI models.'
    AND json_extract(f.evidence, '$.trains_by_default.checked') IS '2026-12-30'
    AND json_extract(f.evidence, '$.opt_out_method.quote') IS 'You may opt out in the product settings.'
    AND json_extract(f.evidence, '$.opt_out_method.checked') IS '2026-12-30'
    AND json_extract(f.evidence, '$.opt_out_available_on.quote') IS 'We may collect analytics as specified above by default based on our legitimate interest. You may opt out in the product settings.'
    AND json_extract(f.evidence, '$.opt_out_available_on.checked') IS '2026-12-30'
    AND json_extract(f.evidence, '$.retention_period.quote') IS NULL
    AND json_extract(f.evidence, '$.retention_period.checked') IS NULL
    AND json_extract(f.evidence, '$.zero_data_retention_offered.quote') IS NULL
    AND json_extract(f.evidence, '$.zero_data_retention_offered.checked') IS NULL
    AND json_extract(f.evidence, '$.business_plan_differs.quote') IS NULL
    AND json_extract(f.evidence, '$.business_plan_differs.checked') IS NULL
) = 1 THEN 'ok' ELSE 'FAIL' END AS result;

SELECT 'evidence' AS check_name, CASE WHEN (
  SELECT COUNT(*) FROM tool_policy_facts f JOIN tools t ON t.id = f.tool_id, json_each(f.evidence) e
  WHERE t.domain IN ('claude.com', 'github.com', 'notion.com', 'figma.com', 'grammarly.com', 'perplexity.ai', 'runway.com', 'slack.com', 'copy.ai', 'ideogram.ai', 'granola.ai', 'lovable.dev', 'semrush.com', 'zapier.com', 'deepseek.com', 'poe.com', 'suno.com', 'ahrefs.com', 'mistral.ai', 'jetbrains.com')
    AND json_extract(e.value, '$.origin') = 'flagship-freshness-refresh-2026-12-30:live-page-2026-12-30' AND json_extract(e.value, '$.url[0]') LIKE 'https://%'
) = 59 THEN 'ok' ELSE 'FAIL' END AS result;

SELECT 'held_out_cards_untouched' AS check_name, CASE WHEN (
  SELECT COUNT(*) FROM tools WHERE domain IN ('stability.ai', 'remove.bg') AND last_checked_at = '2026-12-30T10:45:00.000Z'
) = 0 THEN 'ok' ELSE 'FAIL' END AS result;

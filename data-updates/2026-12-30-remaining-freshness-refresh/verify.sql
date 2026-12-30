-- Read-only. Run after apply.sql. 27 results, and every one must be 'ok'.
SELECT 'stability.ai' AS check_name, CASE WHEN (
  SELECT COUNT(*) FROM tools t JOIN tool_policy_facts f ON f.tool_id = t.id
  WHERE t.domain = 'stability.ai' AND t.shared_domain = 0
    AND t.name IS 'Stability AI'
    AND t.compliance_status IS 'compliant_with_caveats'
    AND t.trains_on_user_data IS 1
    AND t.opt_out_available IS 1
    AND json(t.source_urls) = json('["https://stability.ai/privacypolicy","https://stability.ai/terms-of-service","https://stability.ai/privacy-center"]')
    AND t.last_checked_at IS '2026-12-30T15:00:00.000Z'
    AND t.summary IS 'Rated on Stability AI''s company privacy policy (effective 30 September 2026), which covers its apps "such as Brand Studio or Stable Audio" and its API. It lists this use of your data: "To conduct research and development, including to train, fine-tune, and evaluate machine learning models. When we use your Inputs and Outputs to train our models, you can opt-out of our use of this personal data for these training purposes." To opt out: "If we use your information for training our models, you can opt-out from your Account Settings." The setting is called "Training: Improve the Model for Everyone", and each product has its own. For Stable Audio, uploads aren''t used for training, but "the generated audio resulting from your interactions (not your uploaded audio) may be used to improve and train the model." DreamStudio''s web addresses now redirect to Brand Studio. The old DreamStudio policy is still online and doesn''t mention training.'
    AND t.data_retention IS 'Stability retains your personal data for as long as reasonably necessary for the purposes outlined in this Privacy Policy, including for as long as your account is active and the data is needed to provide our Services to you.'
    AND f.trains_by_default IS 'yes'
    AND f.opt_out_method IS 'Account settings: turn off "Training: Improve the Model for Everyone" in each product'
    AND f.opt_out_url IS 'https://stability.ai/privacy-center'
    AND f.opt_out_available_on IS 'unclear'
    AND f.retention_period IS NULL
    AND f.retention_days IS NULL
    AND f.zero_data_retention_offered IS 'unclear'
    AND f.business_plan_differs IS 'unclear'
    AND f.business_plan_note IS NULL
    AND f.source_url IS 'https://stability.ai/privacypolicy'
    AND f.last_verified_at IS '2026-12-30'
    AND json_extract(f.evidence, '$.trains_by_default.quote') IS 'To conduct research and development, including to train, fine-tune, and evaluate machine learning models. When we use your Inputs and Outputs to train our models, you can opt-out of our use of this personal data for these training purposes.'
    AND json_extract(f.evidence, '$.trains_by_default.checked') IS '2026-12-30'
    AND json_extract(f.evidence, '$.opt_out_method.quote') IS 'If we use your information for training our models, you can opt-out from your Account Settings. […] Under that heading, view the “Training: Improve the Model for Everyone” and toggle to “Off.”'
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

SELECT 'hancocyber.com' AS check_name, CASE WHEN (
  SELECT COUNT(*) FROM tools t JOIN tool_policy_facts f ON f.tool_id = t.id
  WHERE t.domain = 'hancocyber.com' AND t.shared_domain = 0
    AND t.name IS 'hancocyber.com'
    AND t.compliance_status IS 'not_ai_tool'
    AND t.trains_on_user_data IS NULL
    AND t.opt_out_available IS 1
    AND json(t.source_urls) = json('["https://hancocyber.com/privacy-policy/"]')
    AND t.last_checked_at IS '2026-12-30T15:00:00.000Z'
    AND t.summary IS 'If you leave a comment, the comment and its metadata are retained indefinitely.'
    AND t.data_retention IS 'Comments and metadata retained indefinitely; comment opt-in cookies last one year; login cookies last two days; screen options cookies last one year; ''Remember Me'' login persists two weeks; post edit cookie expires after 1 day'
    AND f.trains_by_default IS 'unclear'
    AND f.opt_out_method IS NULL
    AND f.opt_out_url IS NULL
    AND f.opt_out_available_on IS 'unclear'
    AND f.retention_period IS NULL
    AND f.retention_days IS NULL
    AND f.zero_data_retention_offered IS 'unclear'
    AND f.business_plan_differs IS 'unclear'
    AND f.business_plan_note IS NULL
    AND f.source_url IS 'https://hancocyber.com/privacy-policy/'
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

SELECT 'tabnine.com' AS check_name, CASE WHEN (
  SELECT COUNT(*) FROM tools t JOIN tool_policy_facts f ON f.tool_id = t.id
  WHERE t.domain = 'tabnine.com' AND t.shared_domain = 0
    AND t.name IS 'Tabnine'
    AND t.compliance_status IS 'compliant'
    AND t.trains_on_user_data IS 0
    AND t.opt_out_available IS NULL
    AND json(t.source_urls) = json('["https://docs.tabnine.com/main/welcome/readme/privacy.md"]')
    AND t.last_checked_at IS '2026-12-30T15:00:00.000Z'
    AND t.summary IS '"Tabnine has a *no-train-no-retain* policy." and "Tabnine does not train on your code."'
    AND t.data_retention IS 'Context window deleted immediately after server returns answer. Operational metrics and logs retained for one week.'
    AND f.trains_by_default IS 'no'
    AND f.opt_out_method IS 'Not applicable (does not train by default)'
    AND f.opt_out_url IS NULL
    AND f.opt_out_available_on IS 'not_applicable'
    AND f.retention_period IS NULL
    AND f.retention_days IS NULL
    AND f.zero_data_retention_offered IS 'yes'
    AND f.business_plan_differs IS 'unclear'
    AND f.business_plan_note IS NULL
    AND f.source_url IS 'https://docs.tabnine.com/main/welcome/readme/privacy.md'
    AND f.last_verified_at IS '2026-12-30'
    AND json_extract(f.evidence, '$.trains_by_default.quote') IS 'Tabnine does not train on your code.'
    AND json_extract(f.evidence, '$.trains_by_default.checked') IS '2026-12-30'
    AND json_extract(f.evidence, '$.opt_out_method.quote') IS NULL
    AND json_extract(f.evidence, '$.opt_out_method.checked') IS NULL
    AND json_extract(f.evidence, '$.opt_out_available_on.quote') IS NULL
    AND json_extract(f.evidence, '$.opt_out_available_on.checked') IS NULL
    AND json_extract(f.evidence, '$.retention_period.quote') IS NULL
    AND json_extract(f.evidence, '$.retention_period.checked') IS NULL
    AND json_extract(f.evidence, '$.zero_data_retention_offered.quote') IS 'Tabnine has a *no-train-no-retain* policy.'
    AND json_extract(f.evidence, '$.zero_data_retention_offered.checked') IS '2026-12-30'
    AND json_extract(f.evidence, '$.business_plan_differs.quote') IS NULL
    AND json_extract(f.evidence, '$.business_plan_differs.checked') IS NULL
) = 1 THEN 'ok' ELSE 'FAIL' END AS result;

SELECT 'writesonic.com' AS check_name, CASE WHEN (
  SELECT COUNT(*) FROM tools t JOIN tool_policy_facts f ON f.tool_id = t.id
  WHERE t.domain = 'writesonic.com' AND t.shared_domain = 0
    AND t.name IS 'Writesonic'
    AND t.compliance_status IS 'compliant'
    AND t.trains_on_user_data IS 0
    AND t.opt_out_available IS 1
    AND json(t.source_urls) = json('["https://writesonic.com/legal/terms"]')
    AND t.last_checked_at IS '2026-12-30T15:00:00.000Z'
    AND t.summary IS '"Writesonic does not use Customer Data to train or fine-tune any general-purpose, foundation, or large-language model offered by Writesonic or by any Model Provider, except where Customer has expressly opted into a separate training, feedback, or improvement program." This "applies equally to Inputs, Outputs, and Usage Data generated under any Trial or free tier". Writesonic may use "de-identified, aggregated, anonymized Inputs, Outputs, and Usage Data" to improve the service.'
    AND t.data_retention IS NULL
    AND f.trains_by_default IS 'no'
    AND f.opt_out_method IS 'Not applicable (does not train by default)'
    AND f.opt_out_url IS NULL
    AND f.opt_out_available_on IS 'not_applicable'
    AND f.retention_period IS NULL
    AND f.retention_days IS NULL
    AND f.zero_data_retention_offered IS 'unclear'
    AND f.business_plan_differs IS 'no'
    AND f.business_plan_note IS 'The no-training term applies equally to trial and free tiers'
    AND f.source_url IS 'https://writesonic.com/legal/terms'
    AND f.last_verified_at IS '2026-12-30'
    AND json_extract(f.evidence, '$.trains_by_default.quote') IS 'Writesonic does not use Customer Data to train or fine-tune any general-purpose, foundation, or large-language model offered by Writesonic or by any Model Provider, except where Customer has expressly opted into a separate training, feedback, or improvement program.'
    AND json_extract(f.evidence, '$.trains_by_default.checked') IS '2026-12-30'
    AND json_extract(f.evidence, '$.opt_out_method.quote') IS NULL
    AND json_extract(f.evidence, '$.opt_out_method.checked') IS NULL
    AND json_extract(f.evidence, '$.opt_out_available_on.quote') IS NULL
    AND json_extract(f.evidence, '$.opt_out_available_on.checked') IS NULL
    AND json_extract(f.evidence, '$.retention_period.quote') IS NULL
    AND json_extract(f.evidence, '$.retention_period.checked') IS NULL
    AND json_extract(f.evidence, '$.zero_data_retention_offered.quote') IS NULL
    AND json_extract(f.evidence, '$.zero_data_retention_offered.checked') IS NULL
    AND json_extract(f.evidence, '$.business_plan_differs.quote') IS 'applies equally to Inputs, Outputs, and Usage Data generated under any Trial or free tier'
    AND json_extract(f.evidence, '$.business_plan_differs.checked') IS '2026-12-30'
) = 1 THEN 'ok' ELSE 'FAIL' END AS result;

SELECT 'frase.io' AS check_name, CASE WHEN (
  SELECT COUNT(*) FROM tools t JOIN tool_policy_facts f ON f.tool_id = t.id
  WHERE t.domain = 'frase.io' AND t.shared_domain = 0
    AND t.name IS 'Frase'
    AND t.compliance_status IS 'compliant'
    AND t.trains_on_user_data IS 0
    AND t.opt_out_available IS 1
    AND json(t.source_urls) = json('["https://www.frase.io/company/terms"]')
    AND t.last_checked_at IS '2026-12-30T15:00:00.000Z'
    AND t.summary IS 'Frase''s terms say: “Frase does not use Customer Data to develop or train generalized artificial intelligence or machine learning models ("AI/ML Models") in a manner that would learn from your Customer Data and apply those learnings broadly across other customers.” They add: "Frase may use aggregated, anonymized, or de-identified data that cannot be associated with you or your organization for analytical purposes and to improve our Services."'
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
    AND f.source_url IS 'https://www.frase.io/company/terms'
    AND f.last_verified_at IS '2026-12-30'
    AND json_extract(f.evidence, '$.trains_by_default.quote') IS 'Frase does not use Customer Data to develop or train generalized artificial intelligence or machine learning models ("AI/ML Models") in a manner that would learn from your Customer Data and apply those learnings broadly across other customers.'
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

SELECT 'photoroom.com' AS check_name, CASE WHEN (
  SELECT COUNT(*) FROM tools t JOIN tool_policy_facts f ON f.tool_id = t.id
  WHERE t.domain = 'photoroom.com' AND t.shared_domain = 0
    AND t.name IS 'Photoroom'
    AND t.compliance_status IS 'compliant_with_caveats'
    AND t.trains_on_user_data IS 1
    AND t.opt_out_available IS 1
    AND json(t.source_urls) = json('["https://www.photoroom.com/legal/terms-and-conditions"]')
    AND t.last_checked_at IS '2026-12-30T15:00:00.000Z'
    AND t.summary IS '"By using the Services, you acknowledge and expressly authorize Photoroom to use User Content to improve, train and develop Photoroom''s products and services." "You can opt-out of this at any time by changing the settings on your account in the app under Data Control."'
    AND t.data_retention IS NULL
    AND f.trains_by_default IS 'yes'
    AND f.opt_out_method IS 'In-app account settings > Data Control'
    AND f.opt_out_url IS 'https://www.photoroom.com/legal/terms-and-conditions'
    AND f.opt_out_available_on IS 'free'
    AND f.retention_period IS NULL
    AND f.retention_days IS NULL
    AND f.zero_data_retention_offered IS 'unclear'
    AND f.business_plan_differs IS 'unclear'
    AND f.business_plan_note IS NULL
    AND f.source_url IS 'https://www.photoroom.com/legal/terms-and-conditions'
    AND f.last_verified_at IS '2026-12-30'
    AND json_extract(f.evidence, '$.trains_by_default.quote') IS 'By using the Services, you acknowledge and expressly authorize Photoroom to use User Content to improve, train and develop Photoroom''s products and services.'
    AND json_extract(f.evidence, '$.trains_by_default.checked') IS '2026-12-30'
    AND json_extract(f.evidence, '$.opt_out_method.quote') IS 'You can opt-out of this at any time by changing the settings on your account in the app under Data Control.'
    AND json_extract(f.evidence, '$.opt_out_method.checked') IS '2026-12-30'
    AND json_extract(f.evidence, '$.opt_out_available_on.quote') IS 'We grant Free Accounts a non-exclusive, non-transferable license to access and use the Services, in accordance with the Terms, for your own personal, non commercial purposes.'
    AND json_extract(f.evidence, '$.opt_out_available_on.checked') IS '2026-12-30'
    AND json_extract(f.evidence, '$.retention_period.quote') IS NULL
    AND json_extract(f.evidence, '$.retention_period.checked') IS NULL
    AND json_extract(f.evidence, '$.zero_data_retention_offered.quote') IS NULL
    AND json_extract(f.evidence, '$.zero_data_retention_offered.checked') IS NULL
    AND json_extract(f.evidence, '$.business_plan_differs.quote') IS NULL
    AND json_extract(f.evidence, '$.business_plan_differs.checked') IS NULL
) = 1 THEN 'ok' ELSE 'FAIL' END AS result;

SELECT 'base44.com' AS check_name, CASE WHEN (
  SELECT COUNT(*) FROM tools t JOIN tool_policy_facts f ON f.tool_id = t.id
  WHERE t.domain = 'base44.com' AND t.shared_domain = 0
    AND t.name IS 'Base44'
    AND t.compliance_status IS 'not_compliant'
    AND t.trains_on_user_data IS 1
    AND t.opt_out_available IS 0
    AND json(t.source_urls) = json('["https://base44.com/about-us/legal/terms-of-service","https://base44.com/about-us/legal/privacy-policy"]')
    AND t.last_checked_at IS '2026-12-30T15:00:00.000Z'
    AND t.summary IS 'Terms licence Customer Data and Generated Output "for the purpose of maintaining, providing and improving the Platform", including to "(5) train Company software tools (e.g. artificial intelligence and machine learning models)"; no training opt-out.'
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
    AND f.source_url IS 'https://base44.com/about-us/legal/terms-of-service'
    AND f.last_verified_at IS '2026-12-30'
    AND json_extract(f.evidence, '$.trains_by_default.quote') IS '(5) train Company software tools (e.g. artificial intelligence and machine learning models)'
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

SELECT 'buffer.com' AS check_name, CASE WHEN (
  SELECT COUNT(*) FROM tools t JOIN tool_policy_facts f ON f.tool_id = t.id
  WHERE t.domain = 'buffer.com' AND t.shared_domain = 0
    AND t.name IS 'Buffer'
    AND t.compliance_status IS 'unrated'
    AND t.trains_on_user_data IS NULL
    AND t.opt_out_available IS 0
    AND json(t.source_urls) = json('["https://buffer.com/ai-assistant"]')
    AND t.last_checked_at IS '2026-12-30T15:00:00.000Z'
    AND t.summary IS 'Asked "Does Buffer scrape my content to train the AI?", Buffer says text entered in AI Assistant "will be shared with OpenAI" but never states whether training happens; legal pages are silent.'
    AND t.data_retention IS NULL
    AND f.trains_by_default IS 'unclear'
    AND f.opt_out_method IS NULL
    AND f.opt_out_url IS NULL
    AND f.opt_out_available_on IS 'unclear'
    AND f.retention_period IS NULL
    AND f.retention_days IS NULL
    AND f.zero_data_retention_offered IS 'unclear'
    AND f.business_plan_differs IS 'unclear'
    AND f.business_plan_note IS NULL
    AND f.source_url IS 'https://buffer.com/ai-assistant'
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

SELECT 'moises.ai' AS check_name, CASE WHEN (
  SELECT COUNT(*) FROM tools t JOIN tool_policy_facts f ON f.tool_id = t.id
  WHERE t.domain = 'moises.ai' AND t.shared_domain = 0
    AND t.name IS 'Moises'
    AND t.compliance_status IS 'compliant'
    AND t.trains_on_user_data IS 0
    AND t.opt_out_available IS 0
    AND json(t.source_urls) = json('["https://moises.ai/terms/","https://moises.ai/privacy/"]')
    AND t.last_checked_at IS '2026-12-30T15:00:00.000Z'
    AND t.summary IS '"MOISES DOES NOT HAVE THE RIGHT TO AND WILL NOT USE YOUR USER CONTENT OR OUTPUT TO TRAIN OR FINE-TUNE ARTIFICIAL INTELLIGENCE OR MACHINE LEARNING MODELS UNLESS YOU HAVE EXPRESSLY AUTHORIZED SUCH USE IN WRITING OR VIA AN ELECTRONIC OPT-IN MECHANISM."'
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
    AND f.source_url IS 'https://moises.ai/terms/'
    AND f.last_verified_at IS '2026-12-30'
    AND json_extract(f.evidence, '$.trains_by_default.quote') IS 'MOISES DOES NOT HAVE THE RIGHT TO AND WILL NOT USE YOUR USER CONTENT OR OUTPUT TO TRAIN OR FINE-TUNE ARTIFICIAL INTELLIGENCE OR MACHINE LEARNING MODELS UNLESS YOU HAVE EXPRESSLY AUTHORIZED SUCH USE IN WRITING OR VIA AN ELECTRONIC OPT-IN MECHANISM.'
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

SELECT 'pictory.ai' AS check_name, CASE WHEN (
  SELECT COUNT(*) FROM tools t JOIN tool_policy_facts f ON f.tool_id = t.id
  WHERE t.domain = 'pictory.ai' AND t.shared_domain = 0
    AND t.name IS 'Pictory AI'
    AND t.compliance_status IS 'compliant'
    AND t.trains_on_user_data IS 0
    AND t.opt_out_available IS 0
    AND json(t.source_urls) = json('["https://pictory.ai/terms-of-service"]')
    AND t.last_checked_at IS '2026-12-30T15:00:00.000Z'
    AND t.summary IS '"Pictory will not use your Customer Content or Pictoried Content to train or fine-tune its general artificial intelligence or machine learning models, except as expressly agreed by you in writing."'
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
    AND f.source_url IS 'https://pictory.ai/terms-of-service'
    AND f.last_verified_at IS '2026-12-30'
    AND json_extract(f.evidence, '$.trains_by_default.quote') IS 'Pictory will not use your Customer Content or Pictoried Content to train or fine-tune its general artificial intelligence or machine learning models, except as expressly agreed by you in writing.'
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

SELECT 'pika.art' AS check_name, CASE WHEN (
  SELECT COUNT(*) FROM tools t JOIN tool_policy_facts f ON f.tool_id = t.id
  WHERE t.domain = 'pika.art' AND t.shared_domain = 0
    AND t.name IS 'Pika'
    AND t.compliance_status IS 'not_compliant'
    AND t.trains_on_user_data IS 1
    AND t.opt_out_available IS 0
    AND json(t.source_urls) = json('["https://pika.art/terms-of-service"]')
    AND t.last_checked_at IS '2026-12-30T15:00:00.000Z'
    AND t.summary IS '"Pika may use anonymized or aggregated Content, including Inputs, Outputs, and your interactions with the Service, and Usage Data to train, improve, and develop its machine learning models"; no training opt-out found.'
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
    AND f.source_url IS 'https://pika.art/terms-of-service'
    AND f.last_verified_at IS '2026-12-30'
    AND json_extract(f.evidence, '$.trains_by_default.quote') IS 'Pika may use anonymized or aggregated Content, including Inputs, Outputs, and your interactions with the Service, and Usage Data to train, improve, and develop its machine learning models'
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

SELECT 'tldv.io' AS check_name, CASE WHEN (
  SELECT COUNT(*) FROM tools t JOIN tool_policy_facts f ON f.tool_id = t.id
  WHERE t.domain = 'tldv.io' AND t.shared_domain = 0
    AND t.name IS 'tl;dv'
    AND t.compliance_status IS 'compliant'
    AND t.trains_on_user_data IS 0
    AND t.opt_out_available IS 0
    AND json(t.source_urls) = json('["https://tldv.io/privacy/"]')
    AND t.last_checked_at IS '2026-12-30T15:00:00.000Z'
    AND t.summary IS '"Tldx Solutions GmbH does not use Customer Content, including meeting recordings, transcripts, notes, files, or other data processed through the Services, to train, fine-tune, or improve foundation models, large language models, or other generative AI models for the benefit of tldx Solutions GmbH or any third party."'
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
    AND f.source_url IS 'https://tldv.io/privacy/'
    AND f.last_verified_at IS '2026-12-30'
    AND json_extract(f.evidence, '$.trains_by_default.quote') IS 'Tldx Solutions GmbH does not use Customer Content, including meeting recordings, transcripts, notes, files, or other data processed through the Services, to train, fine-tune, or improve foundation models, large language models, or other generative AI models for the benefit of tldx Solutions GmbH or any third party.'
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

SELECT 'lumalabs.ai' AS check_name, CASE WHEN (
  SELECT COUNT(*) FROM tools t JOIN tool_policy_facts f ON f.tool_id = t.id
  WHERE t.domain = 'lumalabs.ai' AND t.shared_domain = 0
    AND t.name IS 'Luma AI (Dream Machine)'
    AND t.compliance_status IS 'not_compliant'
    AND t.trains_on_user_data IS 1
    AND t.opt_out_available IS 0
    AND json(t.source_urls) = json('["https://lumalabs.ai/legal/privacy-policy"]')
    AND t.last_checked_at IS '2026-12-30T15:00:00.000Z'
    AND t.summary IS 'Train, develop, and improve the artificial intelligence, machine learning, and models that we use to support our Services'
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
    AND f.source_url IS 'https://lumalabs.ai/legal/privacy-policy'
    AND f.last_verified_at IS '2026-12-30'
    AND json_extract(f.evidence, '$.trains_by_default.quote') IS 'Train, develop, and improve the artificial intelligence, machine learning, and models that we use to support our Services'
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

SELECT 'bolt.new' AS check_name, CASE WHEN (
  SELECT COUNT(*) FROM tools t JOIN tool_policy_facts f ON f.tool_id = t.id
  WHERE t.domain = 'bolt.new' AND t.shared_domain = 0
    AND t.name IS 'Bolt.new'
    AND t.compliance_status IS 'compliant_with_caveats'
    AND t.trains_on_user_data IS 1
    AND t.opt_out_available IS 1
    AND json(t.source_urls) = json('["https://stackblitz.com/privacy-policy"]')
    AND t.last_checked_at IS '2026-12-30T15:00:00.000Z'
    AND t.summary IS 'Bolt.new links to StackBlitz''s policy, which covers "the Bolt application (www.Bolt.new)": "Unless you opt out and subject to the regional and consent rules below, we may use Bolt Model Development Content ... to train, fine-tune, evaluate, benchmark, and improve artificial-intelligence models developed by or for StackBlitz." Unless you opt out, it may also license de-identified datasets made from that content to third parties, such as AI developers. To opt out of both: "you may opt out of the model-development and dataset-licensing uses of Bolt Model Development Content described above at any time, free of charge and regardless of your plan, through your account settings or by contacting privacy@stackblitz.com." The optional Bolt Forge mode works differently: it asks for your consent to this use as a condition of using it. EEA, UK and Swiss accounts: "We do not use Bolt Model Development Content ... for AI model development".'
    AND t.data_retention IS 'We will delete or anonymize such data within a reasonable period following account closure, subject to backup retention, legal obligations, and security requirements.'
    AND f.trains_by_default IS 'yes'
    AND f.opt_out_method IS 'Account settings, or email privacy@stackblitz.com'
    AND f.opt_out_url IS 'https://stackblitz.com/privacy-policy'
    AND f.opt_out_available_on IS 'free'
    AND f.retention_period IS 'Deleted or anonymised within a reasonable period after account closure, subject to backups, legal and security needs'
    AND f.retention_days IS NULL
    AND f.zero_data_retention_offered IS 'unclear'
    AND f.business_plan_differs IS 'unclear'
    AND f.business_plan_note IS NULL
    AND f.source_url IS 'https://stackblitz.com/privacy-policy'
    AND f.last_verified_at IS '2026-12-30'
    AND json_extract(f.evidence, '$.trains_by_default.quote') IS 'Unless you opt out and subject to the regional and consent rules below, we may use Bolt Model Development Content ... to train, fine-tune, evaluate, benchmark, and improve artificial-intelligence models developed by or for StackBlitz.'
    AND json_extract(f.evidence, '$.trains_by_default.checked') IS '2026-12-30'
    AND json_extract(f.evidence, '$.opt_out_method.quote') IS 'you may opt out of the model-development and dataset-licensing uses of Bolt Model Development Content described above at any time, free of charge and regardless of your plan, through your account settings or by contacting privacy@stackblitz.com.'
    AND json_extract(f.evidence, '$.opt_out_method.checked') IS '2026-12-30'
    AND json_extract(f.evidence, '$.opt_out_available_on.quote') IS 'you may opt out of the model-development and dataset-licensing uses of Bolt Model Development Content described above at any time, free of charge and regardless of your plan, through your account settings or by contacting privacy@stackblitz.com.'
    AND json_extract(f.evidence, '$.opt_out_available_on.checked') IS '2026-12-30'
    AND json_extract(f.evidence, '$.retention_period.quote') IS 'We will delete or anonymize such data within a reasonable period following account closure, subject to backup retention, legal obligations, and security requirements.'
    AND json_extract(f.evidence, '$.retention_period.checked') IS '2026-12-30'
    AND json_extract(f.evidence, '$.zero_data_retention_offered.quote') IS NULL
    AND json_extract(f.evidence, '$.zero_data_retention_offered.checked') IS NULL
    AND json_extract(f.evidence, '$.business_plan_differs.quote') IS NULL
    AND json_extract(f.evidence, '$.business_plan_differs.checked') IS NULL
) = 1 THEN 'ok' ELSE 'FAIL' END AS result;

SELECT 'abacus.ai' AS check_name, CASE WHEN (
  SELECT COUNT(*) FROM tools t JOIN tool_policy_facts f ON f.tool_id = t.id
  WHERE t.domain = 'abacus.ai' AND t.shared_domain = 0
    AND t.name IS 'Abacus.AI'
    AND t.compliance_status IS 'compliant'
    AND t.trains_on_user_data IS 0
    AND t.opt_out_available IS 0
    AND json(t.source_urls) = json('["https://abacus.ai/privacy-policy"]')
    AND t.last_checked_at IS '2026-12-30T15:00:00.000Z'
    AND t.summary IS '"We do not use any personal information, Google user data, or customer-provided content (including prompts, uploads, or API data) to develop, improve, or train any generalized or proprietary AI or ML models."'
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
    AND f.source_url IS 'https://abacus.ai/privacy-policy'
    AND f.last_verified_at IS '2026-12-30'
    AND json_extract(f.evidence, '$.trains_by_default.quote') IS 'We do not use any personal information, Google user data, or customer-provided content (including prompts, uploads, or API data) to develop, improve, or train any generalized or proprietary AI or ML models.'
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

SELECT 'fireflies.ai' AS check_name, CASE WHEN (
  SELECT COUNT(*) FROM tools t JOIN tool_policy_facts f ON f.tool_id = t.id
  WHERE t.domain = 'fireflies.ai' AND t.shared_domain = 0
    AND t.name IS 'Fireflies.ai'
    AND t.compliance_status IS 'compliant'
    AND t.trains_on_user_data IS 0
    AND t.opt_out_available IS 1
    AND json(t.source_urls) = json('["https://fireflies.ai/privacy-policy"]')
    AND t.last_checked_at IS '2026-12-30T15:00:00.000Z'
    AND t.summary IS 'We do not use personal information for AI model training and we contractually prohibit our vendors from using this information for their own model training. "We also impose a Zero Data Retention policy for meeting content, which includes audio, video, transcripts, and summaries of the meeting, and Fireflies Talk data. This means that your meeting content and Fireflies Talk data is not: (1) stored by any third-party vendor after processing; (2) accessed by any third-party vendor once the service is completed; or (3) used for training internal or external AI models."'
    AND t.data_retention IS 'If you close your account, we will delete personal information related to your account within 30 days.'
    AND f.trains_by_default IS 'no'
    AND f.opt_out_method IS 'Not applicable (does not train by default)'
    AND f.opt_out_url IS NULL
    AND f.opt_out_available_on IS 'not_applicable'
    AND f.retention_period IS 'Account personal information deleted within 30 days of account closure'
    AND f.retention_days IS 30
    AND f.zero_data_retention_offered IS 'yes'
    AND f.business_plan_differs IS 'unclear'
    AND f.business_plan_note IS NULL
    AND f.source_url IS 'https://fireflies.ai/privacy-policy'
    AND f.last_verified_at IS '2026-12-30'
    AND json_extract(f.evidence, '$.trains_by_default.quote') IS 'We do not use personal information for AI model training and we contractually prohibit our vendors from using this information for their own model training.'
    AND json_extract(f.evidence, '$.trains_by_default.checked') IS '2026-12-30'
    AND json_extract(f.evidence, '$.opt_out_method.quote') IS NULL
    AND json_extract(f.evidence, '$.opt_out_method.checked') IS NULL
    AND json_extract(f.evidence, '$.opt_out_available_on.quote') IS NULL
    AND json_extract(f.evidence, '$.opt_out_available_on.checked') IS NULL
    AND json_extract(f.evidence, '$.retention_period.quote') IS 'If you close your account, we will delete personal information related to your account within 30 days.'
    AND json_extract(f.evidence, '$.retention_period.checked') IS '2026-12-30'
    AND json_extract(f.evidence, '$.zero_data_retention_offered.quote') IS 'We also impose a Zero Data Retention policy for meeting content, which includes audio, video, transcripts, and summaries of the meeting, and Fireflies Talk data.'
    AND json_extract(f.evidence, '$.zero_data_retention_offered.checked') IS '2026-12-30'
    AND json_extract(f.evidence, '$.business_plan_differs.quote') IS NULL
    AND json_extract(f.evidence, '$.business_plan_differs.checked') IS NULL
) = 1 THEN 'ok' ELSE 'FAIL' END AS result;

SELECT 'monday.com' AS check_name, CASE WHEN (
  SELECT COUNT(*) FROM tools t JOIN tool_policy_facts f ON f.tool_id = t.id
  WHERE t.domain = 'monday.com' AND t.shared_domain = 0
    AND t.name IS 'Monday.com AI'
    AND t.compliance_status IS 'compliant'
    AND t.trains_on_user_data IS 0
    AND t.opt_out_available IS 0
    AND json(t.source_urls) = json('["https://monday.com/l/legal/ai/"]')
    AND t.last_checked_at IS '2026-12-30T15:00:00.000Z'
    AND t.summary IS '"monday.com does not use Customer Data and/or Content to train artificial intelligence models and does not allow others to do so." "Such data will not be shared with third parties and may be retained by us for up to 60 days." "To clarify, regardless of whether your Admin(s) opts-out, such data will not be used to train models." The admin opt-out covers using interaction data to improve monday.com''s Services, not training (which the AI Terms say never happens). Source: monday AI Terms, last updated 5 May 2026.'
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
    AND f.source_url IS 'https://monday.com/l/legal/ai/'
    AND f.last_verified_at IS '2026-12-30'
    AND json_extract(f.evidence, '$.trains_by_default.quote') IS 'monday.com does not use Customer Data and/or Content to train artificial intelligence models and does not allow others to do so.'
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

SELECT 'duckduckgo.com' AS check_name, CASE WHEN (
  SELECT COUNT(*) FROM tools t JOIN tool_policy_facts f ON f.tool_id = t.id
  WHERE t.domain = 'duckduckgo.com' AND t.shared_domain = 0
    AND t.name IS 'Duck.ai (DuckDuckGo AI Chat)'
    AND t.compliance_status IS 'compliant'
    AND t.trains_on_user_data IS 0
    AND t.opt_out_available IS 0
    AND json(t.source_urls) = json('["https://duckduckgo.com/duckai/privacy-terms","https://duckduckgo.com/duckduckgo-help-pages/duckai/ai-chat-privacy","https://duckduckgo.com/duckduckgo-help-pages/optional-ai"]')
    AND t.last_checked_at IS '2026-12-30T15:00:00.000Z'
    AND t.summary IS '"we have agreements in place with all model providers that further limit how they can use data from these anonymous requests, including not using Prompts and Outputs to develop or improve their models" "your conversations are not used to train chat models by DuckDuckGo or the underlying model providers (for example, Open AI and Anthropic)." "All of our AI features are designed with privacy first—they don''t track how you use them or train on your data." "You can choose to share a conversation with us when providing feedback, in which case we store and review it to improve our products." DuckDuckGo states the no-training rule company-wide for its AI features, so this badge on duckduckgo.com does not overclaim for those other AI features. If you choose to share a chat as feedback, DuckDuckGo says it will store and review it to improve its products; that is not stated as training. Listed as Duck.ai (DuckDuckGo AI Chat); product URL https://duck.ai/. Sources: Duck.ai Privacy Policy and Terms of Service, last updated 15 December 2026; the Duck.ai help page and the Optional AI help page have no page date and were read on 30 December 2026.'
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
    AND f.source_url IS 'https://duckduckgo.com/duckai/privacy-terms'
    AND f.last_verified_at IS '2026-12-30'
    AND json_extract(f.evidence, '$.trains_by_default.quote') IS 'your conversations are not used to train chat models by DuckDuckGo or the underlying model providers (for example, Open AI and Anthropic).'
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

SELECT 'kling.ai' AS check_name, CASE WHEN (
  SELECT COUNT(*) FROM tools t JOIN tool_policy_facts f ON f.tool_id = t.id
  WHERE t.domain = 'kling.ai' AND t.shared_domain = 0
    AND t.name IS 'Kling AI'
    AND t.compliance_status IS 'compliant_with_caveats'
    AND t.trains_on_user_data IS 1
    AND t.opt_out_available IS 1
    AND json(t.source_urls) = json('["https://kling.ai/docs/user-policy"]')
    AND t.last_checked_at IS '2026-12-30T15:00:00.000Z'
    AND t.summary IS '"Kling AI may process usage data, aggregated data, or Input for its lawful business purposes" including to "create, test, improve, train, or otherwise develop the artificial intelligence or machine learning models, systems, architecture, weights or related technology used by Kling AI in connection with the Services". "If you do not wish us to continue using all or part of the Content, you may notify us to revoke the authorization by sending an email to support@kling.ai." That is a support-only revocation on a default-on licence. The revocation may not reach usage or aggregated data. Source: Kling AI Terms of Service, last updated and effective 18 December 2026.'
    AND t.data_retention IS NULL
    AND f.trains_by_default IS 'yes'
    AND f.opt_out_method IS 'Email support@kling.ai to revoke the authorisation'
    AND f.opt_out_url IS 'https://kling.ai/docs/user-policy'
    AND f.opt_out_available_on IS 'free'
    AND f.retention_period IS NULL
    AND f.retention_days IS NULL
    AND f.zero_data_retention_offered IS 'unclear'
    AND f.business_plan_differs IS 'unclear'
    AND f.business_plan_note IS NULL
    AND f.source_url IS 'https://kling.ai/docs/user-policy'
    AND f.last_verified_at IS '2026-12-30'
    AND json_extract(f.evidence, '$.trains_by_default.quote') IS 'create, test, improve, train, or otherwise develop the artificial intelligence or machine learning models, systems, architecture, weights or related technology used by Kling AI in connection with the Services'
    AND json_extract(f.evidence, '$.trains_by_default.checked') IS '2026-12-30'
    AND json_extract(f.evidence, '$.opt_out_method.quote') IS 'If you do not wish us to continue using all or part of the Content, you may notify us to revoke the authorization by sending an email to support@kling.ai.'
    AND json_extract(f.evidence, '$.opt_out_method.checked') IS '2026-12-30'
    AND json_extract(f.evidence, '$.opt_out_available_on.quote') IS '7.1 The Services we provide to you could be free or paid services. Specific details shall be subject to the information displayed on Kling AI.'
    AND json_extract(f.evidence, '$.opt_out_available_on.checked') IS '2026-12-30'
    AND json_extract(f.evidence, '$.retention_period.quote') IS NULL
    AND json_extract(f.evidence, '$.retention_period.checked') IS NULL
    AND json_extract(f.evidence, '$.zero_data_retention_offered.quote') IS NULL
    AND json_extract(f.evidence, '$.zero_data_retention_offered.checked') IS NULL
    AND json_extract(f.evidence, '$.business_plan_differs.quote') IS NULL
    AND json_extract(f.evidence, '$.business_plan_differs.checked') IS NULL
) = 1 THEN 'ok' ELSE 'FAIL' END AS result;

SELECT 'mailchimp.com' AS check_name, CASE WHEN (
  SELECT COUNT(*) FROM tools t JOIN tool_policy_facts f ON f.tool_id = t.id
  WHERE t.domain = 'mailchimp.com' AND t.shared_domain = 0
    AND t.name IS 'Mailchimp'
    AND t.compliance_status IS 'unrated'
    AND t.trains_on_user_data IS NULL
    AND t.opt_out_available IS NULL
    AND json(t.source_urls) = json('["https://mailchimp.com/legal/terms/","https://mailchimp.com/help/set-account-security-options/"]')
    AND t.last_checked_at IS '2026-12-30T15:00:00.000Z'
    AND t.summary IS '"We may use your Inputs and Outputs, including Customer Data, for machine learning purposes in order to develop and improve the AI Model, the Services, and similar products and features, and you instruct us to process Customer Data for such purposes. You may select preferences about your data by visiting your account settings." The only documented setting (Data analytics) never mentions AI, models or training. The published pages do not clearly say whether this use is on by default, or whether that setting would stop it. Sources: Mailchimp Terms, updated 18 December 2026; Mailchimp help page Set account security options, no page date, read on 30 December 2026.'
    AND t.data_retention IS NULL
    AND f.trains_by_default IS 'unclear'
    AND f.opt_out_method IS NULL
    AND f.opt_out_url IS NULL
    AND f.opt_out_available_on IS 'unclear'
    AND f.retention_period IS NULL
    AND f.retention_days IS NULL
    AND f.zero_data_retention_offered IS 'unclear'
    AND f.business_plan_differs IS 'unclear'
    AND f.business_plan_note IS NULL
    AND f.source_url IS 'https://mailchimp.com/legal/terms/'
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

SELECT 'venice.ai' AS check_name, CASE WHEN (
  SELECT COUNT(*) FROM tools t JOIN tool_policy_facts f ON f.tool_id = t.id
  WHERE t.domain = 'venice.ai' AND t.shared_domain = 0
    AND t.name IS 'Venice AI'
    AND t.compliance_status IS 'compliant'
    AND t.trains_on_user_data IS 0
    AND t.opt_out_available IS 0
    AND json(t.source_urls) = json('["https://venice.ai/legal/tos","https://venice.ai/legal/privacy-policy","https://venice.ai/privacy","https://docs.venice.ai/guides/features/prompt-caching"]')
    AND t.last_checked_at IS '2026-12-30T15:00:00.000Z'
    AND t.summary IS '"Notwithstanding anything to the contrary, Venice.ai agrees that it shall not use, and shall require that third-party large language model providers (“Third-Party LLM Providers”) do not use, any User Content to train any machine learning, deep learning, or statistical learning algorithms, LLMs, neural networks, or models." Venice''s Terms of Service call themselves a legally binding contract and define User Content as your inputs together with the outputs, so both your prompts and the responses are covered. The promise about outside providers covers third-party LLM (text model) providers only; the Terms don''t say it covers image or video model providers. If you choose to submit feedback, the Terms (§7.4) give Venice a separate unrestricted, perpetual licence to use that feedback for any purpose, including to improve the service; that is not stated as training, and the no-training promise above does not cover feedback. Storage, not training: Venice''s Privacy Policy says it processes your prompts and outputs only to provide the service and doesn''t store them, but it stores videos and audio you generate temporarily until you download them. In Anonymous mode, Venice''s privacy page says you should assume the model provider is storing your content, and its Privacy Policy says those providers "may store, retain, or use your Prompts or Outputs" under their own policies. Venice''s API docs say the prompt cache keeps processed inputs for between a few minutes and 24 hours, depending on the model and settings. Sources: Venice Terms of Service, last updated 15 November 2026; Privacy Policy, effective 26 November 2026; the privacy page and API docs have no page date. All were checked 30 December 2026.'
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
    AND f.source_url IS 'https://venice.ai/legal/tos'
    AND f.last_verified_at IS '2026-12-30'
    AND json_extract(f.evidence, '$.trains_by_default.quote') IS 'Notwithstanding anything to the contrary, Venice.ai agrees that it shall not use, and shall require that third-party large language model providers (“Third-Party LLM Providers”) do not use, any User Content to train any machine learning, deep learning, or statistical learning algorithms, LLMs, neural networks, or models.'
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

SELECT 'veed.io' AS check_name, CASE WHEN (
  SELECT COUNT(*) FROM tools t JOIN tool_policy_facts f ON f.tool_id = t.id
  WHERE t.domain = 'veed.io' AND t.shared_domain = 0
    AND t.name IS 'VEED'
    AND t.compliance_status IS 'not_compliant'
    AND t.trains_on_user_data IS 1
    AND t.opt_out_available IS 0
    AND json(t.source_urls) = json('["https://www.veed.io/terms-of-use","https://www.veed.io/privacy"]')
    AND t.last_checked_at IS '2026-12-30T15:00:00.000Z'
    AND t.summary IS 'Rated on VEED''s Free plan. "Where you use our Applications under a ‘Free’ subscription, you grant us a right to use any content you upload our Applications to improve those Applications and any of our related products and services (including to train and develop any AI models that power our Applications)." "However, if you do object and opt-out of the Development and Improvement Processing during the term of your ‘Free’ subscription, please note that you cannot continue to use our Applications under that ‘Free’ tier, and must either delete your account or upgrade to a paid-for subscription." Paid plans (Basic, Pro, Business) and enterprise content are excluded from this training licence, and the privacy notice excludes mobile-app uploads. Free users can formally object, but must then delete their account or upgrade, which PolicyPeek doesn''t count as an opt-out. De-identified or aggregated derived information may be kept after erasure. Sources: VEED Terms of Use (last updated 28 August 2026) and Privacy Policy (last updated November, 2026), both checked 30 December 2026.'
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
    AND f.source_url IS 'https://www.veed.io/terms-of-use'
    AND f.last_verified_at IS '2026-12-30'
    AND json_extract(f.evidence, '$.trains_by_default.quote') IS 'Where you use our Applications under a ‘Free’ subscription, you grant us a right to use any content you upload our Applications to improve those Applications and any of our related products and services (including to train and develop any AI models that power our Applications).'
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

SELECT 'amazon.com' AS check_name, CASE WHEN (
  SELECT COUNT(*) FROM tools t JOIN tool_policy_facts f ON f.tool_id = t.id
  WHERE t.domain = 'amazon.com' AND t.shared_domain = 1
    AND t.name IS 'Amazon Q Developer'
    AND t.compliance_status IS 'shared_domain_unverified'
    AND t.trains_on_user_data IS 1
    AND t.opt_out_available IS 1
    AND json(t.source_urls) = json('["https://docs.aws.amazon.com/amazonq/latest/qdeveloper-ug/service-improvement.html"]')
    AND t.last_checked_at IS '2026-12-30T15:00:00.000Z'
    AND t.summary IS 'Policy text is shared across multiple company products — not verified as specific to this tool.'
    AND t.data_retention IS NULL
    AND f.trains_by_default IS 'unclear'
    AND f.opt_out_method IS NULL
    AND f.opt_out_url IS NULL
    AND f.opt_out_available_on IS 'unclear'
    AND f.retention_period IS NULL
    AND f.retention_days IS NULL
    AND f.zero_data_retention_offered IS 'unclear'
    AND f.business_plan_differs IS 'unclear'
    AND f.business_plan_note IS NULL
    AND f.source_url IS 'https://docs.aws.amazon.com/amazonq/latest/qdeveloper-ug/service-improvement.html'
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

SELECT 'you.com' AS check_name, CASE WHEN (
  SELECT COUNT(*) FROM tools t JOIN tool_policy_facts f ON f.tool_id = t.id
  WHERE t.domain = 'you.com' AND t.shared_domain = 0
    AND t.name IS 'You.com'
    AND t.compliance_status IS 'compliant'
    AND t.trains_on_user_data IS 0
    AND t.opt_out_available IS 0
    AND json(t.source_urls) = json('["https://you.com/privacy"]')
    AND t.last_checked_at IS '2026-12-30T15:00:00.000Z'
    AND t.summary IS 'We do not use the substance of your prompts, files, or generated outputs to train or fine-tune our own models, and our contracts with our large language model providers prohibit them from using it to train their models, except where you have separately opted in.'
    AND t.data_retention IS 'In practice, we retain (i) account and profile information for as long as your account remains active, (ii) User Content and usage information for the period necessary to deliver and secure the Services, (iii) information subject to a valid deletion request only until we have processed that request, and (iv) information we are required or permitted by law to keep, for the period of that requirement.'
    AND f.trains_by_default IS 'no'
    AND f.opt_out_method IS 'Not applicable (does not train by default)'
    AND f.opt_out_url IS NULL
    AND f.opt_out_available_on IS 'not_applicable'
    AND f.retention_period IS NULL
    AND f.retention_days IS NULL
    AND f.zero_data_retention_offered IS 'unclear'
    AND f.business_plan_differs IS 'unclear'
    AND f.business_plan_note IS NULL
    AND f.source_url IS 'https://you.com/privacy'
    AND f.last_verified_at IS '2026-12-30'
    AND json_extract(f.evidence, '$.trains_by_default.quote') IS 'We do not use the substance of your prompts, files, or generated outputs to train or fine-tune our own models, and our contracts with our large language model providers prohibit them from using it to train their models, except where you have separately opted in.'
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

SELECT 'evidence' AS check_name, CASE WHEN (
  SELECT COUNT(*) FROM tool_policy_facts f JOIN tools t ON t.id = f.tool_id, json_each(f.evidence) e
  WHERE t.domain IN ('stability.ai', 'hancocyber.com', 'tabnine.com', 'writesonic.com', 'frase.io', 'photoroom.com', 'base44.com', 'buffer.com', 'moises.ai', 'pictory.ai', 'pika.art', 'tldv.io', 'lumalabs.ai', 'bolt.new', 'abacus.ai', 'fireflies.ai', 'monday.com', 'duckduckgo.com', 'kling.ai', 'mailchimp.com', 'venice.ai', 'veed.io', 'amazon.com', 'you.com')
    AND json_extract(e.value, '$.origin') = 'remaining-freshness-refresh-2026-12-30:live-page-2026-12-30' AND json_extract(e.value, '$.url[0]') LIKE 'https://%'
) = 40 THEN 'ok' ELSE 'FAIL' END AS result;

SELECT 'changelog' AS check_name, CASE WHEN (
  SELECT COUNT(DISTINCT t.domain) FROM compliance_changelog c JOIN tools t ON t.id = c.tool_id
  WHERE (t.domain = 'stability.ai' AND c.old_status = 'unrated' AND c.new_status = 'compliant_with_caveats')
) = 1 THEN 'ok' ELSE 'FAIL' END AS result;

SELECT 'removebg_untouched' AS check_name, CASE WHEN (
  SELECT COUNT(*) FROM tools WHERE domain = 'remove.bg' AND last_checked_at = '2026-12-30T15:00:00.000Z'
) = 0 THEN 'ok' ELSE 'FAIL' END AS result;

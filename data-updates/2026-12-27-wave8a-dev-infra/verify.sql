-- Read-only. Run after apply.sql. Every result must be 'ok'.
SELECT 'stackblitz.com' AS check_name, CASE WHEN EXISTS (SELECT 1 FROM tools WHERE tools.name IS 'StackBlitz'
  AND tools.domain IS 'stackblitz.com'
  AND tools.compliance_status IS 'shared_domain_unverified'
  AND tools.summary IS 'Policy text is shared across multiple company products — not verified as specific to this tool.'
  AND tools.data_retention IS NULL
  AND tools.trains_on_user_data IS NULL
  AND tools.gdpr_mentioned IS 1
  AND tools.opt_out_available IS NULL
  AND tools.source_urls IS '["https://stackblitz.com/privacy-policy"]'
  AND tools.verified IS 1
  AND tools.auto_published IS 0
  AND tools.shared_domain IS 1
  AND tools.sourced_from_archive IS 0
  AND tools.manual_override IS 1
  AND tools.last_checked_at IS '2026-12-27T11:50:00.000Z'
  AND EXISTS (SELECT 1 FROM tool_policy_facts f WHERE f.tool_id = tools.id AND f.trains_by_default IS 'unclear'
  AND f.opt_out_method IS NULL
  AND f.opt_out_url IS NULL
  AND f.opt_out_available_on IS 'unclear'
  AND f.retention_period IS NULL
  AND f.retention_days IS NULL
  AND f.zero_data_retention_offered IS 'unclear'
  AND f.business_plan_differs IS 'unclear'
  AND f.business_plan_note IS NULL
  AND f.source_url IS 'https://stackblitz.com/privacy-policy'
  AND f.last_verified_at IS '2026-12-27'
  AND f.evidence IS '{}')
  AND (SELECT COUNT(*) FROM tool_tier_facts x WHERE x.tool_id = tools.id) = 0
) THEN 'ok' ELSE 'FAIL' END AS result;
SELECT 'netlify.com' AS check_name, CASE WHEN EXISTS (SELECT 1 FROM tools WHERE tools.name IS 'Netlify'
  AND tools.domain IS 'netlify.com'
  AND tools.compliance_status IS 'compliant'
  AND tools.summary IS 'Netlify''s privacy statement (17 December 2026) says: "We do not use your code or content to train AI models", unless you opt in. It says others may not train on customer content either. Enterprise customers are covered by a separate data processing agreement.'
  AND tools.data_retention IS NULL
  AND tools.trains_on_user_data IS 0
  AND tools.gdpr_mentioned IS 1
  AND tools.opt_out_available IS 0
  AND tools.source_urls IS '["https://www.netlify.com/privacy/"]'
  AND tools.verified IS 1
  AND tools.auto_published IS 0
  AND tools.shared_domain IS 0
  AND tools.sourced_from_archive IS 0
  AND tools.manual_override IS 1
  AND tools.last_checked_at IS '2026-12-27T11:50:00.000Z'
  AND EXISTS (SELECT 1 FROM tool_policy_facts f WHERE f.tool_id = tools.id AND f.trains_by_default IS 'no'
  AND f.opt_out_method IS 'Not applicable (does not train by default)'
  AND f.opt_out_url IS NULL
  AND f.opt_out_available_on IS 'not_applicable'
  AND f.retention_period IS NULL
  AND f.retention_days IS NULL
  AND f.zero_data_retention_offered IS 'unclear'
  AND f.business_plan_differs IS 'unclear'
  AND f.business_plan_note IS NULL
  AND f.source_url IS 'https://www.netlify.com/privacy/'
  AND f.last_verified_at IS '2026-12-27'
  AND f.evidence IS '{"trains_by_default":{"quote":"We do not use your code or content to train AI models","url":["https://www.netlify.com/privacy/"],"checked":"2026-12-27","origin":"live-page-2026-12-27"}}')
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
  AND x.source_url IS 'https://www.netlify.com/privacy/'
  AND x.last_verified_at IS '2026-12-27'
  AND x.evidence IS '{"trains_by_default":{"quote":"We do not use your code or content to train AI models","url":["https://www.netlify.com/privacy/"],"checked":"2026-12-27","origin":"live-page-2026-12-27"},"opt_out_available":{"quote":"We do not use your code or content to train AI models","url":["https://www.netlify.com/privacy/"],"checked":"2026-12-27","origin":"live-page-2026-12-27"}}')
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
  AND x.source_url IS 'https://www.netlify.com/privacy/'
  AND x.last_verified_at IS '2026-12-27'
  AND x.evidence IS '{"trains_by_default":{"quote":"We do not use your code or content to train AI models","url":["https://www.netlify.com/privacy/"],"checked":"2026-12-27","origin":"live-page-2026-12-27"},"opt_out_available":{"quote":"We do not use your code or content to train AI models","url":["https://www.netlify.com/privacy/"],"checked":"2026-12-27","origin":"live-page-2026-12-27"}}')
  AND (SELECT COUNT(*) FROM tool_tier_facts x WHERE x.tool_id = tools.id) = 2
) THEN 'ok' ELSE 'FAIL' END AS result;
SELECT 'render.com' AS check_name, CASE WHEN EXISTS (SELECT 1 FROM tools WHERE tools.name IS 'Render'
  AND tools.domain IS 'render.com'
  AND tools.compliance_status IS 'unrated'
  AND tools.summary IS 'Policy unclear: neither Render''s terms nor its privacy policy (both 10 July 2026) mentions training AI. The terms say: "The User Content you create remains yours." The privacy policy lists improving its services as a use of personal data, without saying whether that includes training.'
  AND tools.data_retention IS NULL
  AND tools.trains_on_user_data IS NULL
  AND tools.gdpr_mentioned IS NULL
  AND tools.opt_out_available IS NULL
  AND tools.source_urls IS '["https://render.com/terms"]'
  AND tools.verified IS 1
  AND tools.auto_published IS 0
  AND tools.shared_domain IS 0
  AND tools.sourced_from_archive IS 0
  AND tools.manual_override IS 1
  AND tools.last_checked_at IS '2026-12-27T11:50:00.000Z'
  AND EXISTS (SELECT 1 FROM tool_policy_facts f WHERE f.tool_id = tools.id AND f.trains_by_default IS 'unclear'
  AND f.opt_out_method IS NULL
  AND f.opt_out_url IS NULL
  AND f.opt_out_available_on IS 'unclear'
  AND f.retention_period IS NULL
  AND f.retention_days IS NULL
  AND f.zero_data_retention_offered IS 'unclear'
  AND f.business_plan_differs IS 'unclear'
  AND f.business_plan_note IS NULL
  AND f.source_url IS 'https://render.com/terms'
  AND f.last_verified_at IS '2026-12-27'
  AND f.evidence IS '{}')
  AND (SELECT COUNT(*) FROM tool_tier_facts x WHERE x.tool_id = tools.id) = 0
) THEN 'ok' ELSE 'FAIL' END AS result;
SELECT 'fly.io' AS check_name, CASE WHEN EXISTS (SELECT 1 FROM tools WHERE tools.name IS 'Fly.io'
  AND tools.domain IS 'fly.io'
  AND tools.compliance_status IS 'compliant'
  AND tools.summary IS 'Fly.io''s security questionnaire (16 December 2026) says: "Fly.io does not train, fine-tune or improve AI or machine-learning models on customer data." It uses outside AI providers for its own internal tools only, on terms that bar them from training on what it sends.'
  AND tools.data_retention IS NULL
  AND tools.trains_on_user_data IS 0
  AND tools.gdpr_mentioned IS NULL
  AND tools.opt_out_available IS 0
  AND tools.source_urls IS '["https://fly.io/legal/security-questionnaire/"]'
  AND tools.verified IS 1
  AND tools.auto_published IS 0
  AND tools.shared_domain IS 0
  AND tools.sourced_from_archive IS 0
  AND tools.manual_override IS 1
  AND tools.last_checked_at IS '2026-12-27T11:50:00.000Z'
  AND EXISTS (SELECT 1 FROM tool_policy_facts f WHERE f.tool_id = tools.id AND f.trains_by_default IS 'no'
  AND f.opt_out_method IS 'Not applicable (does not train by default)'
  AND f.opt_out_url IS NULL
  AND f.opt_out_available_on IS 'not_applicable'
  AND f.retention_period IS NULL
  AND f.retention_days IS NULL
  AND f.zero_data_retention_offered IS 'unclear'
  AND f.business_plan_differs IS 'unclear'
  AND f.business_plan_note IS NULL
  AND f.source_url IS 'https://fly.io/legal/security-questionnaire/'
  AND f.last_verified_at IS '2026-12-27'
  AND f.evidence IS '{"trains_by_default":{"quote":"Fly.io does not train, fine-tune or improve AI or machine-learning models on customer data.","url":["https://fly.io/legal/security-questionnaire/"],"checked":"2026-12-27","origin":"live-page-2026-12-27"}}')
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
  AND x.source_url IS 'https://fly.io/legal/security-questionnaire/'
  AND x.last_verified_at IS '2026-12-27'
  AND x.evidence IS '{"trains_by_default":{"quote":"Fly.io does not train, fine-tune or improve AI or machine-learning models on customer data.","url":["https://fly.io/legal/security-questionnaire/"],"checked":"2026-12-27","origin":"live-page-2026-12-27"},"opt_out_available":{"quote":"Fly.io does not train, fine-tune or improve AI or machine-learning models on customer data.","url":["https://fly.io/legal/security-questionnaire/"],"checked":"2026-12-27","origin":"live-page-2026-12-27"}}')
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
  AND x.source_url IS 'https://fly.io/legal/security-questionnaire/'
  AND x.last_verified_at IS '2026-12-27'
  AND x.evidence IS '{"trains_by_default":{"quote":"Fly.io does not train, fine-tune or improve AI or machine-learning models on customer data.","url":["https://fly.io/legal/security-questionnaire/"],"checked":"2026-12-27","origin":"live-page-2026-12-27"},"opt_out_available":{"quote":"Fly.io does not train, fine-tune or improve AI or machine-learning models on customer data.","url":["https://fly.io/legal/security-questionnaire/"],"checked":"2026-12-27","origin":"live-page-2026-12-27"}}')
  AND (SELECT COUNT(*) FROM tool_tier_facts x WHERE x.tool_id = tools.id) = 2
) THEN 'ok' ELSE 'FAIL' END AS result;
SELECT 'railway.com' AS check_name, CASE WHEN EXISTS (SELECT 1 FROM tools WHERE tools.name IS 'Railway'
  AND tools.domain IS 'railway.com'
  AND tools.compliance_status IS 'unrated'
  AND tools.summary IS 'Policy unclear: Railway''s privacy policy (20 April 2026) doesn''t mention training AI. One listed purpose for personal data is "Improving the Services, including testing, research, internal analytics and product development." It doesn''t say whether that includes training models. No opt-out from training is described.'
  AND tools.data_retention IS NULL
  AND tools.trains_on_user_data IS NULL
  AND tools.gdpr_mentioned IS NULL
  AND tools.opt_out_available IS NULL
  AND tools.source_urls IS '["https://railway.com/legal/privacy"]'
  AND tools.verified IS 1
  AND tools.auto_published IS 0
  AND tools.shared_domain IS 0
  AND tools.sourced_from_archive IS 0
  AND tools.manual_override IS 1
  AND tools.last_checked_at IS '2026-12-27T11:50:00.000Z'
  AND EXISTS (SELECT 1 FROM tool_policy_facts f WHERE f.tool_id = tools.id AND f.trains_by_default IS 'unclear'
  AND f.opt_out_method IS NULL
  AND f.opt_out_url IS NULL
  AND f.opt_out_available_on IS 'unclear'
  AND f.retention_period IS NULL
  AND f.retention_days IS NULL
  AND f.zero_data_retention_offered IS 'unclear'
  AND f.business_plan_differs IS 'unclear'
  AND f.business_plan_note IS NULL
  AND f.source_url IS 'https://railway.com/legal/privacy'
  AND f.last_verified_at IS '2026-12-27'
  AND f.evidence IS '{}')
  AND (SELECT COUNT(*) FROM tool_tier_facts x WHERE x.tool_id = tools.id) = 0
) THEN 'ok' ELSE 'FAIL' END AS result;
SELECT 'neon.com' AS check_name, CASE WHEN EXISTS (SELECT 1 FROM tools WHERE tools.name IS 'Neon'
  AND tools.domain IS 'neon.com'
  AND tools.compliance_status IS 'unrated'
  AND tools.summary IS 'Policy unclear: Neon belongs to Databricks. Its terms (14 October 2026) don''t mention training and are "subject to the terms of the then-current Databricks Master Cloud Services Agreement". That agreement says "Databricks may collect and use Usage Data to develop, improve, operate, and support" its products, without saying whether that includes training. Usage Data can include the text of your queries, but not their results.'
  AND tools.data_retention IS NULL
  AND tools.trains_on_user_data IS NULL
  AND tools.gdpr_mentioned IS NULL
  AND tools.opt_out_available IS NULL
  AND tools.source_urls IS '["https://neon.com/platform-terms","https://www.databricks.com/legal/mcsa"]'
  AND tools.verified IS 1
  AND tools.auto_published IS 0
  AND tools.shared_domain IS 0
  AND tools.sourced_from_archive IS 0
  AND tools.manual_override IS 1
  AND tools.last_checked_at IS '2026-12-27T11:50:00.000Z'
  AND EXISTS (SELECT 1 FROM tool_policy_facts f WHERE f.tool_id = tools.id AND f.trains_by_default IS 'unclear'
  AND f.opt_out_method IS NULL
  AND f.opt_out_url IS NULL
  AND f.opt_out_available_on IS 'unclear'
  AND f.retention_period IS NULL
  AND f.retention_days IS NULL
  AND f.zero_data_retention_offered IS 'unclear'
  AND f.business_plan_differs IS 'unclear'
  AND f.business_plan_note IS NULL
  AND f.source_url IS 'https://neon.com/platform-terms'
  AND f.last_verified_at IS '2026-12-27'
  AND f.evidence IS '{}')
  AND (SELECT COUNT(*) FROM tool_tier_facts x WHERE x.tool_id = tools.id) = 0
) THEN 'ok' ELSE 'FAIL' END AS result;
SELECT 'turso.tech' AS check_name, CASE WHEN EXISTS (SELECT 1 FROM tools WHERE tools.name IS 'Turso'
  AND tools.domain IS 'turso.tech'
  AND tools.compliance_status IS 'compliant'
  AND tools.summary IS 'Turso is now part of Supabase: "Your use of Turso is governed by the Supabase Terms of Service." Those terms bar Supabase, and anyone it lets use the data, from using customer data "to train, fine-tune, or otherwise improve any artificial intelligence or machine learning model" without written consent.'
  AND tools.data_retention IS NULL
  AND tools.trains_on_user_data IS 0
  AND tools.gdpr_mentioned IS NULL
  AND tools.opt_out_available IS 0
  AND tools.source_urls IS '["https://supabase.com/terms","https://turso.tech/pricing"]'
  AND tools.verified IS 1
  AND tools.auto_published IS 0
  AND tools.shared_domain IS 0
  AND tools.sourced_from_archive IS 0
  AND tools.manual_override IS 1
  AND tools.last_checked_at IS '2026-12-27T11:50:00.000Z'
  AND EXISTS (SELECT 1 FROM tool_policy_facts f WHERE f.tool_id = tools.id AND f.trains_by_default IS 'no'
  AND f.opt_out_method IS 'Not applicable (does not train by default)'
  AND f.opt_out_url IS NULL
  AND f.opt_out_available_on IS 'not_applicable'
  AND f.retention_period IS NULL
  AND f.retention_days IS NULL
  AND f.zero_data_retention_offered IS 'unclear'
  AND f.business_plan_differs IS 'unclear'
  AND f.business_plan_note IS NULL
  AND f.source_url IS 'https://supabase.com/terms'
  AND f.last_verified_at IS '2026-12-27'
  AND f.evidence IS '{"trains_by_default":{"quote":"to train, fine-tune, or otherwise improve any artificial intelligence or machine learning model […] Your use of Turso is governed by the Supabase Terms of Service.","url":["https://supabase.com/terms","https://turso.tech/pricing"],"checked":"2026-12-27","origin":"live-page-2026-12-27"}}')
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
  AND x.source_url IS 'https://supabase.com/terms'
  AND x.last_verified_at IS '2026-12-27'
  AND x.evidence IS '{"trains_by_default":{"quote":"to train, fine-tune, or otherwise improve any artificial intelligence or machine learning model […] Your use of Turso is governed by the Supabase Terms of Service.","url":["https://supabase.com/terms","https://turso.tech/pricing"],"checked":"2026-12-27","origin":"live-page-2026-12-27"},"opt_out_available":{"quote":"to train, fine-tune, or otherwise improve any artificial intelligence or machine learning model […] Your use of Turso is governed by the Supabase Terms of Service.","url":["https://supabase.com/terms","https://turso.tech/pricing"],"checked":"2026-12-27","origin":"live-page-2026-12-27"}}')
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
  AND x.source_url IS 'https://supabase.com/terms'
  AND x.last_verified_at IS '2026-12-27'
  AND x.evidence IS '{"trains_by_default":{"quote":"to train, fine-tune, or otherwise improve any artificial intelligence or machine learning model […] Your use of Turso is governed by the Supabase Terms of Service.","url":["https://supabase.com/terms","https://turso.tech/pricing"],"checked":"2026-12-27","origin":"live-page-2026-12-27"},"opt_out_available":{"quote":"to train, fine-tune, or otherwise improve any artificial intelligence or machine learning model […] Your use of Turso is governed by the Supabase Terms of Service.","url":["https://supabase.com/terms","https://turso.tech/pricing"],"checked":"2026-12-27","origin":"live-page-2026-12-27"}}')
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
  AND x.source_url IS 'https://supabase.com/terms'
  AND x.last_verified_at IS '2026-12-27'
  AND x.evidence IS '{"trains_by_default":{"quote":"to train, fine-tune, or otherwise improve any artificial intelligence or machine learning model […] Your use of Turso is governed by the Supabase Terms of Service.","url":["https://supabase.com/terms","https://turso.tech/pricing"],"checked":"2026-12-27","origin":"live-page-2026-12-27"},"opt_out_available":{"quote":"to train, fine-tune, or otherwise improve any artificial intelligence or machine learning model […] Your use of Turso is governed by the Supabase Terms of Service.","url":["https://supabase.com/terms","https://turso.tech/pricing"],"checked":"2026-12-27","origin":"live-page-2026-12-27"}}')
  AND (SELECT COUNT(*) FROM tool_tier_facts x WHERE x.tool_id = tools.id) = 3
) THEN 'ok' ELSE 'FAIL' END AS result;
SELECT 'upstash.com' AS check_name, CASE WHEN EXISTS (SELECT 1 FROM tools WHERE tools.name IS 'Upstash'
  AND tools.domain IS 'upstash.com'
  AND tools.compliance_status IS 'unrated'
  AND tools.summary IS 'Policy unclear: Upstash''s privacy policy (November 2026) doesn''t mention training AI. It says: "We do not intentionally collect information that is stored in your data spaces". Its Context7 product has its own terms, which rule out model training without consent. No such promise was found for Redis, Vector, QStash or its other products.'
  AND tools.data_retention IS NULL
  AND tools.trains_on_user_data IS NULL
  AND tools.gdpr_mentioned IS 1
  AND tools.opt_out_available IS NULL
  AND tools.source_urls IS '["https://upstash.com/trust/privacy"]'
  AND tools.verified IS 1
  AND tools.auto_published IS 0
  AND tools.shared_domain IS 0
  AND tools.sourced_from_archive IS 0
  AND tools.manual_override IS 1
  AND tools.last_checked_at IS '2026-12-27T11:50:00.000Z'
  AND EXISTS (SELECT 1 FROM tool_policy_facts f WHERE f.tool_id = tools.id AND f.trains_by_default IS 'unclear'
  AND f.opt_out_method IS NULL
  AND f.opt_out_url IS NULL
  AND f.opt_out_available_on IS 'unclear'
  AND f.retention_period IS NULL
  AND f.retention_days IS NULL
  AND f.zero_data_retention_offered IS 'unclear'
  AND f.business_plan_differs IS 'unclear'
  AND f.business_plan_note IS NULL
  AND f.source_url IS 'https://upstash.com/trust/privacy'
  AND f.last_verified_at IS '2026-12-27'
  AND f.evidence IS '{}')
  AND (SELECT COUNT(*) FROM tool_tier_facts x WHERE x.tool_id = tools.id) = 0
) THEN 'ok' ELSE 'FAIL' END AS result;
SELECT 'clerk.com' AS check_name, CASE WHEN EXISTS (SELECT 1 FROM tools WHERE tools.name IS 'Clerk'
  AND tools.domain IS 'clerk.com'
  AND tools.compliance_status IS 'unrated'
  AND tools.summary IS 'Policy unclear: Clerk''s terms (1 October 2026) say: "Customer Data will not be used to train third-party foundation models." They also say some of its AI models are its own, and don''t say whether customer data trains those. Clerk may use de-identified, aggregated customer data for product development. No opt-out is described.'
  AND tools.data_retention IS NULL
  AND tools.trains_on_user_data IS NULL
  AND tools.gdpr_mentioned IS NULL
  AND tools.opt_out_available IS NULL
  AND tools.source_urls IS '["https://clerk.com/legal/standard-terms"]'
  AND tools.verified IS 1
  AND tools.auto_published IS 0
  AND tools.shared_domain IS 0
  AND tools.sourced_from_archive IS 0
  AND tools.manual_override IS 1
  AND tools.last_checked_at IS '2026-12-27T11:50:00.000Z'
  AND EXISTS (SELECT 1 FROM tool_policy_facts f WHERE f.tool_id = tools.id AND f.trains_by_default IS 'unclear'
  AND f.opt_out_method IS NULL
  AND f.opt_out_url IS NULL
  AND f.opt_out_available_on IS 'unclear'
  AND f.retention_period IS NULL
  AND f.retention_days IS NULL
  AND f.zero_data_retention_offered IS 'unclear'
  AND f.business_plan_differs IS 'unclear'
  AND f.business_plan_note IS NULL
  AND f.source_url IS 'https://clerk.com/legal/standard-terms'
  AND f.last_verified_at IS '2026-12-27'
  AND f.evidence IS '{}')
  AND (SELECT COUNT(*) FROM tool_tier_facts x WHERE x.tool_id = tools.id) = 0
) THEN 'ok' ELSE 'FAIL' END AS result;
SELECT 'auth0.com' AS check_name, CASE WHEN EXISTS (SELECT 1 FROM tools WHERE tools.name IS 'Auth0'
  AND tools.domain IS 'auth0.com'
  AND tools.compliance_status IS 'shared_domain_unverified'
  AND tools.summary IS 'Policy text is shared across multiple company products — not verified as specific to this tool.'
  AND tools.data_retention IS NULL
  AND tools.trains_on_user_data IS NULL
  AND tools.gdpr_mentioned IS NULL
  AND tools.opt_out_available IS NULL
  AND tools.source_urls IS '["https://auth0.com/legal"]'
  AND tools.verified IS 1
  AND tools.auto_published IS 0
  AND tools.shared_domain IS 1
  AND tools.sourced_from_archive IS 0
  AND tools.manual_override IS 1
  AND tools.last_checked_at IS '2026-12-27T11:50:00.000Z'
  AND EXISTS (SELECT 1 FROM tool_policy_facts f WHERE f.tool_id = tools.id AND f.trains_by_default IS 'unclear'
  AND f.opt_out_method IS NULL
  AND f.opt_out_url IS NULL
  AND f.opt_out_available_on IS 'unclear'
  AND f.retention_period IS NULL
  AND f.retention_days IS NULL
  AND f.zero_data_retention_offered IS 'unclear'
  AND f.business_plan_differs IS 'unclear'
  AND f.business_plan_note IS NULL
  AND f.source_url IS 'https://auth0.com/legal'
  AND f.last_verified_at IS '2026-12-27'
  AND f.evidence IS '{}')
  AND (SELECT COUNT(*) FROM tool_tier_facts x WHERE x.tool_id = tools.id) = 0
) THEN 'ok' ELSE 'FAIL' END AS result;
SELECT 'cloudflare.com' AS check_name, CASE WHEN EXISTS (SELECT 1 FROM tools WHERE tools.name IS 'Cloudflare'
  AND tools.domain IS 'cloudflare.com'
  AND tools.compliance_status IS 'shared_domain_unverified'
  AND tools.summary IS 'Policy text is shared across multiple company products — not verified as specific to this tool.'
  AND tools.data_retention IS NULL
  AND tools.trains_on_user_data IS NULL
  AND tools.gdpr_mentioned IS NULL
  AND tools.opt_out_available IS NULL
  AND tools.source_urls IS '["https://www.cloudflare.com/trust-hub/responsible-ai/","https://developers.cloudflare.com/workers-ai/platform/data-usage/"]'
  AND tools.verified IS 1
  AND tools.auto_published IS 0
  AND tools.shared_domain IS 1
  AND tools.sourced_from_archive IS 0
  AND tools.manual_override IS 1
  AND tools.last_checked_at IS '2026-12-27T11:50:00.000Z'
  AND EXISTS (SELECT 1 FROM tool_policy_facts f WHERE f.tool_id = tools.id AND f.trains_by_default IS 'unclear'
  AND f.opt_out_method IS NULL
  AND f.opt_out_url IS NULL
  AND f.opt_out_available_on IS 'unclear'
  AND f.retention_period IS NULL
  AND f.retention_days IS NULL
  AND f.zero_data_retention_offered IS 'unclear'
  AND f.business_plan_differs IS 'unclear'
  AND f.business_plan_note IS NULL
  AND f.source_url IS 'https://www.cloudflare.com/trust-hub/responsible-ai/'
  AND f.last_verified_at IS '2026-12-27'
  AND f.evidence IS '{}')
  AND (SELECT COUNT(*) FROM tool_tier_facts x WHERE x.tool_id = tools.id) = 0
) THEN 'ok' ELSE 'FAIL' END AS result;
SELECT 'litellm.ai' AS check_name, CASE WHEN EXISTS (SELECT 1 FROM tools WHERE tools.name IS 'LiteLLM'
  AND tools.domain IS 'litellm.ai'
  AND tools.compliance_status IS 'unrated'
  AND tools.summary IS 'Policy unclear: LiteLLM''s data page doesn''t mention training. For the version you host yourself, it says: "No data or telemetry is stored on LiteLLM Servers when you self-host", unless you point telemetry at them. The page doesn''t cover the version LiteLLM hosts for you. The AI providers you connect have their own policies.'
  AND tools.data_retention IS NULL
  AND tools.trains_on_user_data IS NULL
  AND tools.gdpr_mentioned IS NULL
  AND tools.opt_out_available IS NULL
  AND tools.source_urls IS '["https://docs.litellm.ai/docs/data_security"]'
  AND tools.verified IS 1
  AND tools.auto_published IS 0
  AND tools.shared_domain IS 0
  AND tools.sourced_from_archive IS 0
  AND tools.manual_override IS 1
  AND tools.last_checked_at IS '2026-12-27T11:50:00.000Z'
  AND EXISTS (SELECT 1 FROM tool_policy_facts f WHERE f.tool_id = tools.id AND f.trains_by_default IS 'unclear'
  AND f.opt_out_method IS NULL
  AND f.opt_out_url IS NULL
  AND f.opt_out_available_on IS 'unclear'
  AND f.retention_period IS NULL
  AND f.retention_days IS NULL
  AND f.zero_data_retention_offered IS 'unclear'
  AND f.business_plan_differs IS 'unclear'
  AND f.business_plan_note IS NULL
  AND f.source_url IS 'https://docs.litellm.ai/docs/data_security'
  AND f.last_verified_at IS '2026-12-27'
  AND f.evidence IS '{}')
  AND (SELECT COUNT(*) FROM tool_tier_facts x WHERE x.tool_id = tools.id) = 0
) THEN 'ok' ELSE 'FAIL' END AS result;
SELECT 'llamaindex.ai' AS check_name, CASE WHEN EXISTS (SELECT 1 FROM tools WHERE tools.name IS 'LlamaIndex (LlamaCloud, LlamaParse)'
  AND tools.domain IS 'llamaindex.ai'
  AND tools.compliance_status IS 'compliant'
  AND tools.summary IS 'LlamaIndex''s terms (25 October 2026) say "we do not use User Content to train or fine-tune any artificial intelligence" or machine learning model, unless an account administrator accepts separate terms. Those are never on by default. AI providers it uses may not train on your content. Signed enterprise contracts have their own terms.'
  AND tools.data_retention IS NULL
  AND tools.trains_on_user_data IS 0
  AND tools.gdpr_mentioned IS NULL
  AND tools.opt_out_available IS 0
  AND tools.source_urls IS '["https://www.llamaindex.ai/terms-of-service"]'
  AND tools.verified IS 1
  AND tools.auto_published IS 0
  AND tools.shared_domain IS 0
  AND tools.sourced_from_archive IS 0
  AND tools.manual_override IS 1
  AND tools.last_checked_at IS '2026-12-27T11:50:00.000Z'
  AND EXISTS (SELECT 1 FROM tool_policy_facts f WHERE f.tool_id = tools.id AND f.trains_by_default IS 'no'
  AND f.opt_out_method IS 'Not applicable (does not train by default)'
  AND f.opt_out_url IS NULL
  AND f.opt_out_available_on IS 'not_applicable'
  AND f.retention_period IS NULL
  AND f.retention_days IS NULL
  AND f.zero_data_retention_offered IS 'unclear'
  AND f.business_plan_differs IS 'unclear'
  AND f.business_plan_note IS NULL
  AND f.source_url IS 'https://www.llamaindex.ai/terms-of-service'
  AND f.last_verified_at IS '2026-12-27'
  AND f.evidence IS '{"trains_by_default":{"quote":"we do not use User Content to train or fine-tune any artificial intelligence","url":["https://www.llamaindex.ai/terms-of-service"],"checked":"2026-12-27","origin":"live-page-2026-12-27"}}')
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
  AND x.source_url IS 'https://www.llamaindex.ai/terms-of-service'
  AND x.last_verified_at IS '2026-12-27'
  AND x.evidence IS '{"trains_by_default":{"quote":"we do not use User Content to train or fine-tune any artificial intelligence","url":["https://www.llamaindex.ai/terms-of-service"],"checked":"2026-12-27","origin":"live-page-2026-12-27"},"opt_out_available":{"quote":"we do not use User Content to train or fine-tune any artificial intelligence","url":["https://www.llamaindex.ai/terms-of-service"],"checked":"2026-12-27","origin":"live-page-2026-12-27"}}')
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
  AND x.source_url IS 'https://www.llamaindex.ai/terms-of-service'
  AND x.last_verified_at IS '2026-12-27'
  AND x.evidence IS '{"trains_by_default":{"quote":"we do not use User Content to train or fine-tune any artificial intelligence","url":["https://www.llamaindex.ai/terms-of-service"],"checked":"2026-12-27","origin":"live-page-2026-12-27"},"opt_out_available":{"quote":"we do not use User Content to train or fine-tune any artificial intelligence","url":["https://www.llamaindex.ai/terms-of-service"],"checked":"2026-12-27","origin":"live-page-2026-12-27"}}')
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
  AND x.source_url IS 'https://www.llamaindex.ai/terms-of-service'
  AND x.last_verified_at IS '2026-12-27'
  AND x.evidence IS '{"trains_by_default":{"quote":"we do not use User Content to train or fine-tune any artificial intelligence","url":["https://www.llamaindex.ai/terms-of-service"],"checked":"2026-12-27","origin":"live-page-2026-12-27"},"opt_out_available":{"quote":"we do not use User Content to train or fine-tune any artificial intelligence","url":["https://www.llamaindex.ai/terms-of-service"],"checked":"2026-12-27","origin":"live-page-2026-12-27"}}')
  AND (SELECT COUNT(*) FROM tool_tier_facts x WHERE x.tool_id = tools.id) = 3
) THEN 'ok' ELSE 'FAIL' END AS result;
SELECT 'weaviate.io' AS check_name, CASE WHEN EXISTS (SELECT 1 FROM tools WHERE tools.name IS 'Weaviate'
  AND tools.domain IS 'weaviate.io'
  AND tools.compliance_status IS 'unrated'
  AND tools.summary IS 'Policy unclear: Weaviate''s data processing agreement (November 2026) says personal data you upload is only processed on your written instructions "(including processing related to model training)". That covers personal data, for customers who have the agreement. No page read says the same for other content.'
  AND tools.data_retention IS NULL
  AND tools.trains_on_user_data IS NULL
  AND tools.gdpr_mentioned IS 1
  AND tools.opt_out_available IS NULL
  AND tools.source_urls IS '["https://weaviate.io/dpa"]'
  AND tools.verified IS 1
  AND tools.auto_published IS 0
  AND tools.shared_domain IS 0
  AND tools.sourced_from_archive IS 0
  AND tools.manual_override IS 1
  AND tools.last_checked_at IS '2026-12-27T11:50:00.000Z'
  AND EXISTS (SELECT 1 FROM tool_policy_facts f WHERE f.tool_id = tools.id AND f.trains_by_default IS 'unclear'
  AND f.opt_out_method IS NULL
  AND f.opt_out_url IS NULL
  AND f.opt_out_available_on IS 'unclear'
  AND f.retention_period IS NULL
  AND f.retention_days IS NULL
  AND f.zero_data_retention_offered IS 'unclear'
  AND f.business_plan_differs IS 'unclear'
  AND f.business_plan_note IS NULL
  AND f.source_url IS 'https://weaviate.io/dpa'
  AND f.last_verified_at IS '2026-12-27'
  AND f.evidence IS '{}')
  AND (SELECT COUNT(*) FROM tool_tier_facts x WHERE x.tool_id = tools.id) = 0
) THEN 'ok' ELSE 'FAIL' END AS result;
SELECT 'qdrant.tech' AS check_name, CASE WHEN EXISTS (SELECT 1 FROM tools WHERE tools.name IS 'Qdrant'
  AND tools.domain IS 'qdrant.tech'
  AND tools.compliance_status IS 'unrated'
  AND tools.summary IS 'Policy unclear: Qdrant''s cloud agreement doesn''t say whether customer data trains AI. It limits use of customer data to providing the service and support. It also says Qdrant owns "any and all system performance data and machine learning", without saying what that learning is based on. No opt-out is described.'
  AND tools.data_retention IS NULL
  AND tools.trains_on_user_data IS NULL
  AND tools.gdpr_mentioned IS 1
  AND tools.opt_out_available IS NULL
  AND tools.source_urls IS '["https://cloud.qdrant.io/service-agreement"]'
  AND tools.verified IS 1
  AND tools.auto_published IS 0
  AND tools.shared_domain IS 0
  AND tools.sourced_from_archive IS 0
  AND tools.manual_override IS 1
  AND tools.last_checked_at IS '2026-12-27T11:50:00.000Z'
  AND EXISTS (SELECT 1 FROM tool_policy_facts f WHERE f.tool_id = tools.id AND f.trains_by_default IS 'unclear'
  AND f.opt_out_method IS NULL
  AND f.opt_out_url IS NULL
  AND f.opt_out_available_on IS 'unclear'
  AND f.retention_period IS NULL
  AND f.retention_days IS NULL
  AND f.zero_data_retention_offered IS 'unclear'
  AND f.business_plan_differs IS 'unclear'
  AND f.business_plan_note IS NULL
  AND f.source_url IS 'https://cloud.qdrant.io/service-agreement'
  AND f.last_verified_at IS '2026-12-27'
  AND f.evidence IS '{}')
  AND (SELECT COUNT(*) FROM tool_tier_facts x WHERE x.tool_id = tools.id) = 0
) THEN 'ok' ELSE 'FAIL' END AS result;
SELECT 'milvus.io' AS check_name, CASE WHEN EXISTS (SELECT 1 FROM tools WHERE tools.name IS 'Milvus'
  AND tools.domain IS 'milvus.io'
  AND tools.compliance_status IS 'unrated'
  AND tools.summary IS 'Policy unclear: Milvus is open-source software you run yourself, and its home page links to no privacy policy. The hosted version belongs to another company: "Zilliz Cloud is fully managed Milvus, built by the creators of Milvus." No statement about training on user data was found on milvus.io.'
  AND tools.data_retention IS NULL
  AND tools.trains_on_user_data IS NULL
  AND tools.gdpr_mentioned IS NULL
  AND tools.opt_out_available IS NULL
  AND tools.source_urls IS '["https://milvus.io/"]'
  AND tools.verified IS 1
  AND tools.auto_published IS 0
  AND tools.shared_domain IS 0
  AND tools.sourced_from_archive IS 0
  AND tools.manual_override IS 1
  AND tools.last_checked_at IS '2026-12-27T11:50:00.000Z'
  AND EXISTS (SELECT 1 FROM tool_policy_facts f WHERE f.tool_id = tools.id AND f.trains_by_default IS 'unclear'
  AND f.opt_out_method IS NULL
  AND f.opt_out_url IS NULL
  AND f.opt_out_available_on IS 'unclear'
  AND f.retention_period IS NULL
  AND f.retention_days IS NULL
  AND f.zero_data_retention_offered IS 'unclear'
  AND f.business_plan_differs IS 'unclear'
  AND f.business_plan_note IS NULL
  AND f.source_url IS 'https://milvus.io/'
  AND f.last_verified_at IS '2026-12-27'
  AND f.evidence IS '{}')
  AND (SELECT COUNT(*) FROM tool_tier_facts x WHERE x.tool_id = tools.id) = 0
) THEN 'ok' ELSE 'FAIL' END AS result;
SELECT 'unstructured.io' AS check_name, CASE WHEN EXISTS (SELECT 1 FROM tools WHERE tools.name IS 'Unstructured'
  AND tools.domain IS 'unstructured.io'
  AND tools.compliance_status IS 'not_compliant'
  AND tools.summary IS 'Rated on the standard platform terms (5 December 2026). They give Unstructured a permanent licence to use your data for "developing, training, improving, testing, and operating Unstructured''s machine learning models". No opt-out is described, and they say data you submit is not confidential. Data from Google APIs is excluded. Dedicated instances differ: "Customer data processed within a dedicated instance is not used to train models."'
  AND tools.data_retention IS NULL
  AND tools.trains_on_user_data IS 1
  AND tools.gdpr_mentioned IS NULL
  AND tools.opt_out_available IS 0
  AND tools.source_urls IS '["https://unstructured.io/platform-terms-of-service","https://docs.unstructured.io/business/dedicated-instances/security/security-common-questions"]'
  AND tools.verified IS 1
  AND tools.auto_published IS 0
  AND tools.shared_domain IS 0
  AND tools.sourced_from_archive IS 0
  AND tools.manual_override IS 1
  AND tools.last_checked_at IS '2026-12-27T11:50:00.000Z'
  AND EXISTS (SELECT 1 FROM tool_policy_facts f WHERE f.tool_id = tools.id AND f.trains_by_default IS 'yes'
  AND f.opt_out_method IS 'None found'
  AND f.opt_out_url IS NULL
  AND f.opt_out_available_on IS 'none'
  AND f.retention_period IS NULL
  AND f.retention_days IS NULL
  AND f.zero_data_retention_offered IS 'unclear'
  AND f.business_plan_differs IS 'yes'
  AND f.business_plan_note IS 'Dedicated instances: customer data is not used to train models'
  AND f.source_url IS 'https://unstructured.io/platform-terms-of-service'
  AND f.last_verified_at IS '2026-12-27'
  AND f.evidence IS '{"trains_by_default":{"quote":"developing, training, improving, testing, and operating Unstructured''s machine learning models","url":["https://unstructured.io/platform-terms-of-service"],"checked":"2026-12-27","origin":"live-page-2026-12-27"},"business_plan_differs":{"quote":"Customer data processed within a dedicated instance is not used to train models.","url":["https://docs.unstructured.io/business/dedicated-instances/security/security-common-questions"],"checked":"2026-12-27","origin":"live-page-2026-12-27"},"business_plan_note":{"quote":"Customer data processed within a dedicated instance is not used to train models.","url":["https://docs.unstructured.io/business/dedicated-instances/security/security-common-questions"],"checked":"2026-12-27","origin":"live-page-2026-12-27"}}')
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
  AND x.source_url IS 'https://unstructured.io/platform-terms-of-service'
  AND x.last_verified_at IS '2026-12-27'
  AND x.evidence IS '{"trains_by_default":{"quote":"developing, training, improving, testing, and operating Unstructured''s machine learning models","url":["https://unstructured.io/platform-terms-of-service"],"checked":"2026-12-27","origin":"live-page-2026-12-27"}}')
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
  AND x.source_url IS 'https://unstructured.io/platform-terms-of-service'
  AND x.last_verified_at IS '2026-12-27'
  AND x.evidence IS '{"trains_by_default":{"quote":"developing, training, improving, testing, and operating Unstructured''s machine learning models","url":["https://unstructured.io/platform-terms-of-service"],"checked":"2026-12-27","origin":"live-page-2026-12-27"}}')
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
  AND x.source_url IS 'https://docs.unstructured.io/business/dedicated-instances/security/security-common-questions'
  AND x.last_verified_at IS '2026-12-27'
  AND x.evidence IS '{"trains_by_default":{"quote":"Customer data processed within a dedicated instance is not used to train models.","url":["https://docs.unstructured.io/business/dedicated-instances/security/security-common-questions"],"checked":"2026-12-27","origin":"live-page-2026-12-27"},"opt_out_available":{"quote":"Customer data processed within a dedicated instance is not used to train models.","url":["https://docs.unstructured.io/business/dedicated-instances/security/security-common-questions"],"checked":"2026-12-27","origin":"live-page-2026-12-27"}}')
  AND (SELECT COUNT(*) FROM tool_tier_facts x WHERE x.tool_id = tools.id) = 3
) THEN 'ok' ELSE 'FAIL' END AS result;
SELECT 'apify.com' AS check_name, CASE WHEN EXISTS (SELECT 1 FROM tools WHERE tools.name IS 'Apify'
  AND tools.domain IS 'apify.com'
  AND tools.compliance_status IS 'compliant'
  AND tools.summary IS 'Apify''s terms (9 July 2026) say of its AI features: "Your inputs and the resulting outputs are not used to train any foundation model." Its privacy policy says personal data it handles for customers isn''t used "to train AI models unless the customer has separately agreed". Apify can use usage data, including information derived from your data, for any lawful purpose. Tools by other developers have their own terms.'
  AND tools.data_retention IS NULL
  AND tools.trains_on_user_data IS 0
  AND tools.gdpr_mentioned IS NULL
  AND tools.opt_out_available IS 0
  AND tools.source_urls IS '["https://docs.apify.com/legal/general-terms-and-conditions","https://docs.apify.com/legal/privacy-policy"]'
  AND tools.verified IS 1
  AND tools.auto_published IS 0
  AND tools.shared_domain IS 0
  AND tools.sourced_from_archive IS 0
  AND tools.manual_override IS 1
  AND tools.last_checked_at IS '2026-12-27T11:50:00.000Z'
  AND EXISTS (SELECT 1 FROM tool_policy_facts f WHERE f.tool_id = tools.id AND f.trains_by_default IS 'no'
  AND f.opt_out_method IS 'Not applicable (does not train by default)'
  AND f.opt_out_url IS NULL
  AND f.opt_out_available_on IS 'not_applicable'
  AND f.retention_period IS NULL
  AND f.retention_days IS NULL
  AND f.zero_data_retention_offered IS 'unclear'
  AND f.business_plan_differs IS 'unclear'
  AND f.business_plan_note IS NULL
  AND f.source_url IS 'https://docs.apify.com/legal/general-terms-and-conditions'
  AND f.last_verified_at IS '2026-12-27'
  AND f.evidence IS '{"trains_by_default":{"quote":"Your inputs and the resulting outputs are not used to train any foundation model. […] to train AI models unless the customer has separately agreed","url":["https://docs.apify.com/legal/general-terms-and-conditions","https://docs.apify.com/legal/privacy-policy"],"checked":"2026-12-27","origin":"live-page-2026-12-27"}}')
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
  AND x.source_url IS 'https://docs.apify.com/legal/general-terms-and-conditions'
  AND x.last_verified_at IS '2026-12-27'
  AND x.evidence IS '{"trains_by_default":{"quote":"Your inputs and the resulting outputs are not used to train any foundation model. […] to train AI models unless the customer has separately agreed","url":["https://docs.apify.com/legal/general-terms-and-conditions","https://docs.apify.com/legal/privacy-policy"],"checked":"2026-12-27","origin":"live-page-2026-12-27"},"opt_out_available":{"quote":"Your inputs and the resulting outputs are not used to train any foundation model. […] to train AI models unless the customer has separately agreed","url":["https://docs.apify.com/legal/general-terms-and-conditions","https://docs.apify.com/legal/privacy-policy"],"checked":"2026-12-27","origin":"live-page-2026-12-27"}}')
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
  AND x.source_url IS 'https://docs.apify.com/legal/general-terms-and-conditions'
  AND x.last_verified_at IS '2026-12-27'
  AND x.evidence IS '{"trains_by_default":{"quote":"Your inputs and the resulting outputs are not used to train any foundation model. […] to train AI models unless the customer has separately agreed","url":["https://docs.apify.com/legal/general-terms-and-conditions","https://docs.apify.com/legal/privacy-policy"],"checked":"2026-12-27","origin":"live-page-2026-12-27"},"opt_out_available":{"quote":"Your inputs and the resulting outputs are not used to train any foundation model. […] to train AI models unless the customer has separately agreed","url":["https://docs.apify.com/legal/general-terms-and-conditions","https://docs.apify.com/legal/privacy-policy"],"checked":"2026-12-27","origin":"live-page-2026-12-27"}}')
  AND (SELECT COUNT(*) FROM tool_tier_facts x WHERE x.tool_id = tools.id) = 2
) THEN 'ok' ELSE 'FAIL' END AS result;
SELECT 'composio.dev' AS check_name, CASE WHEN EXISTS (SELECT 1 FROM tools WHERE tools.name IS 'Composio'
  AND tools.domain IS 'composio.dev'
  AND tools.compliance_status IS 'compliant'
  AND tools.summary IS 'Composio''s data page says: "Composio does not use request arguments, response data, or trigger payloads to train" or improve AI models, on any plan. It may train models on de-identified records of each call, such as which tool ran and whether it worked. Those never include the content. No opt-out from that is described.'
  AND tools.data_retention IS NULL
  AND tools.trains_on_user_data IS 0
  AND tools.gdpr_mentioned IS NULL
  AND tools.opt_out_available IS 0
  AND tools.source_urls IS '["https://docs.composio.dev/docs/security/data-retention"]'
  AND tools.verified IS 1
  AND tools.auto_published IS 0
  AND tools.shared_domain IS 0
  AND tools.sourced_from_archive IS 0
  AND tools.manual_override IS 1
  AND tools.last_checked_at IS '2026-12-27T11:50:00.000Z'
  AND EXISTS (SELECT 1 FROM tool_policy_facts f WHERE f.tool_id = tools.id AND f.trains_by_default IS 'no'
  AND f.opt_out_method IS 'Not applicable (does not train by default)'
  AND f.opt_out_url IS NULL
  AND f.opt_out_available_on IS 'not_applicable'
  AND f.retention_period IS NULL
  AND f.retention_days IS NULL
  AND f.zero_data_retention_offered IS 'unclear'
  AND f.business_plan_differs IS 'unclear'
  AND f.business_plan_note IS NULL
  AND f.source_url IS 'https://docs.composio.dev/docs/security/data-retention'
  AND f.last_verified_at IS '2026-12-27'
  AND f.evidence IS '{"trains_by_default":{"quote":"Composio does not use request arguments, response data, or trigger payloads to train","url":["https://docs.composio.dev/docs/security/data-retention"],"checked":"2026-12-27","origin":"live-page-2026-12-27"}}')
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
  AND x.source_url IS 'https://docs.composio.dev/docs/security/data-retention'
  AND x.last_verified_at IS '2026-12-27'
  AND x.evidence IS '{"trains_by_default":{"quote":"Composio does not use request arguments, response data, or trigger payloads to train","url":["https://docs.composio.dev/docs/security/data-retention"],"checked":"2026-12-27","origin":"live-page-2026-12-27"},"opt_out_available":{"quote":"Composio does not use request arguments, response data, or trigger payloads to train","url":["https://docs.composio.dev/docs/security/data-retention"],"checked":"2026-12-27","origin":"live-page-2026-12-27"}}')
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
  AND x.source_url IS 'https://docs.composio.dev/docs/security/data-retention'
  AND x.last_verified_at IS '2026-12-27'
  AND x.evidence IS '{"trains_by_default":{"quote":"Composio does not use request arguments, response data, or trigger payloads to train","url":["https://docs.composio.dev/docs/security/data-retention"],"checked":"2026-12-27","origin":"live-page-2026-12-27"},"opt_out_available":{"quote":"Composio does not use request arguments, response data, or trigger payloads to train","url":["https://docs.composio.dev/docs/security/data-retention"],"checked":"2026-12-27","origin":"live-page-2026-12-27"}}')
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
  AND x.source_url IS 'https://docs.composio.dev/docs/security/data-retention'
  AND x.last_verified_at IS '2026-12-27'
  AND x.evidence IS '{"trains_by_default":{"quote":"Composio does not use request arguments, response data, or trigger payloads to train","url":["https://docs.composio.dev/docs/security/data-retention"],"checked":"2026-12-27","origin":"live-page-2026-12-27"},"opt_out_available":{"quote":"Composio does not use request arguments, response data, or trigger payloads to train","url":["https://docs.composio.dev/docs/security/data-retention"],"checked":"2026-12-27","origin":"live-page-2026-12-27"}}')
  AND (SELECT COUNT(*) FROM tool_tier_facts x WHERE x.tool_id = tools.id) = 3
) THEN 'ok' ELSE 'FAIL' END AS result;
SELECT 'one card per domain' AS check_name, CASE WHEN (
  SELECT COUNT(*) FROM tools WHERE lower(domain) IN ('stackblitz.com', 'www.stackblitz.com', 'netlify.com', 'www.netlify.com', 'render.com', 'www.render.com', 'fly.io', 'www.fly.io', 'railway.com', 'www.railway.com', 'railway.app', 'www.railway.app', 'neon.com', 'www.neon.com', 'neon.tech', 'www.neon.tech', 'turso.tech', 'www.turso.tech', 'upstash.com', 'www.upstash.com', 'clerk.com', 'www.clerk.com', 'auth0.com', 'www.auth0.com', 'cloudflare.com', 'www.cloudflare.com', 'litellm.ai', 'www.litellm.ai', 'llamaindex.ai', 'www.llamaindex.ai', 'weaviate.io', 'www.weaviate.io', 'qdrant.tech', 'www.qdrant.tech', 'milvus.io', 'www.milvus.io', 'unstructured.io', 'www.unstructured.io', 'apify.com', 'www.apify.com', 'composio.dev', 'www.composio.dev')
) = 19 THEN 'ok' ELSE 'FAIL' END AS result;
SELECT 'changelog' AS check_name, CASE WHEN (
  SELECT COUNT(DISTINCT t.id) FROM compliance_changelog c JOIN tools t ON t.id = c.tool_id
  WHERE t.domain IN ('stackblitz.com', 'netlify.com', 'render.com', 'fly.io', 'railway.com', 'neon.com', 'turso.tech', 'upstash.com', 'clerk.com', 'auth0.com', 'cloudflare.com', 'litellm.ai', 'llamaindex.ai', 'weaviate.io', 'qdrant.tech', 'milvus.io', 'unstructured.io', 'apify.com', 'composio.dev') AND c.old_status IS NULL AND c.new_status = t.compliance_status
) = 19 THEN 'ok' ELSE 'FAIL' END AS result;

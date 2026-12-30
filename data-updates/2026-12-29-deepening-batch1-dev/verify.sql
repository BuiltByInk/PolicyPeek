-- Read-only. Run after apply.sql. Every result must be 'ok'.
SELECT 'cards_unchanged' AS check_name, CASE WHEN (
  SELECT COUNT(*) FROM tools WHERE shared_domain = 0 AND ((domain = 'openai.com' AND compliance_status = 'compliant_with_caveats')
  OR (domain = 'claude.com' AND compliance_status = 'compliant_with_caveats')
  OR (domain = 'cursor.com' AND compliance_status = 'unrated')
  OR (domain = 'github.com' AND compliance_status = 'compliant_with_caveats')
  OR (domain = 'windsurf.com' AND compliance_status = 'not_compliant')
  OR (domain = 'jetbrains.com' AND compliance_status = 'compliant_with_caveats')
  OR (domain = 'tabnine.com' AND compliance_status = 'compliant')
  OR (domain = 'sourcegraph.com' AND compliance_status = 'compliant')
  OR (domain = 'coderabbit.ai' AND compliance_status = 'unrated')
  OR (domain = 'openrouter.ai' AND compliance_status = 'unrated')
  OR (domain = 'mistral.ai' AND compliance_status = 'compliant_with_caveats')
  OR (domain = 'cohere.com' AND compliance_status = 'not_compliant')
  OR (domain = 'deepgram.com' AND compliance_status = 'compliant_with_caveats')
  OR (domain = 'assemblyai.com' AND compliance_status = 'not_compliant')
  OR (domain = 'elevenlabs.io' AND compliance_status = 'compliant_with_caveats')
  OR (domain = 'supabase.com' AND compliance_status = 'compliant')
  OR (domain = 'neon.com' AND compliance_status = 'unrated')
  OR (domain = 'langchain.com' AND compliance_status = 'compliant')
  OR (domain = 'langfuse.com' AND compliance_status = 'compliant')
  OR (domain = 'sentry.io' AND compliance_status = 'not_compliant')
  OR (domain = 'posthog.com' AND compliance_status = 'compliant_with_caveats')
  OR (domain = 'linear.app' AND compliance_status = 'compliant'))
) = 22 THEN 'ok' ELSE 'FAIL' END AS result
UNION ALL
SELECT 'new_rows' AS check_name, CASE WHEN (
  SELECT COUNT(*) FROM tool_tier_facts WHERE EXISTS (SELECT 1 FROM json_each(tool_tier_facts.evidence) e WHERE json_extract(e.value, '$.origin') = 'deepening-batch1-dev-2026-12-29:tier') AND ((tier = 'paid_personal' AND tool_id = (SELECT id FROM tools WHERE domain = 'cursor.com')
    AND trains_by_default IS 'unclear'
    AND opt_out_available IS 'unclear'
    AND opt_out_method IS NULL
    AND opt_out_url IS NULL
    AND zero_data_retention IS 'unclear'
    AND retention_days IS NULL
    AND retention_note IS NULL
    AND dpa_available IS 'no'
    AND dpa_url IS NULL
    AND eu_data_residency IS 'unclear'
    AND source_url IS 'https://docs.grok.com/build/agents-window/help/security-and-privacy/privacy'
    AND last_verified_at IS '2026-12-29')
  OR (tier = 'paid_personal' AND tool_id = (SELECT id FROM tools WHERE domain = 'mistral.ai')
    AND trains_by_default IS 'yes'
    AND opt_out_available IS 'yes'
    AND opt_out_method IS 'Admin panel > Vibe > Privacy: turn off "Allow your interactions to be used to train our models"'
    AND opt_out_url IS NULL
    AND zero_data_retention IS 'no'
    AND retention_days IS NULL
    AND retention_note IS NULL
    AND dpa_available IS 'unclear'
    AND dpa_url IS NULL
    AND eu_data_residency IS 'yes'
    AND source_url IS 'https://help.mistral.ai/en/articles/455207-can-i-opt-out-of-my-input-or-output-data-being-used-for-training'
    AND last_verified_at IS '2026-12-29')
  OR (tier = 'consumer_free' AND tool_id = (SELECT id FROM tools WHERE domain = 'neon.com')
    AND trains_by_default IS 'unclear'
    AND opt_out_available IS 'unclear'
    AND opt_out_method IS NULL
    AND opt_out_url IS NULL
    AND zero_data_retention IS 'unclear'
    AND retention_days IS NULL
    AND retention_note IS NULL
    AND dpa_available IS 'yes'
    AND dpa_url IS NULL
    AND eu_data_residency IS 'yes'
    AND source_url IS 'https://neon.com/docs/introduction/regions'
    AND last_verified_at IS '2026-12-29')
  OR (tier = 'business_team' AND tool_id = (SELECT id FROM tools WHERE domain = 'neon.com')
    AND trains_by_default IS 'unclear'
    AND opt_out_available IS 'unclear'
    AND opt_out_method IS NULL
    AND opt_out_url IS NULL
    AND zero_data_retention IS 'unclear'
    AND retention_days IS NULL
    AND retention_note IS NULL
    AND dpa_available IS 'yes'
    AND dpa_url IS NULL
    AND eu_data_residency IS 'yes'
    AND source_url IS 'https://neon.com/docs/introduction/regions'
    AND last_verified_at IS '2026-12-29')
  OR (tier = 'consumer_free' AND tool_id = (SELECT id FROM tools WHERE domain = 'sentry.io')
    AND trains_by_default IS 'yes'
    AND opt_out_available IS 'unclear'
    AND opt_out_method IS NULL
    AND opt_out_url IS NULL
    AND zero_data_retention IS 'unclear'
    AND retention_days IS 30
    AND retention_note IS NULL
    AND dpa_available IS 'yes'
    AND dpa_url IS 'https://sentry.io/legal/dpa/'
    AND eu_data_residency IS 'yes'
    AND source_url IS 'https://docs.sentry.io/security-legal-pii/security/service-data-usage/'
    AND last_verified_at IS '2026-12-29')
  OR (tier = 'business_team' AND tool_id = (SELECT id FROM tools WHERE domain = 'sentry.io')
    AND trains_by_default IS 'yes'
    AND opt_out_available IS 'unclear'
    AND opt_out_method IS NULL
    AND opt_out_url IS NULL
    AND zero_data_retention IS 'unclear'
    AND retention_days IS NULL
    AND retention_note IS 'Errors: 90 days. Logs and full spans: 30 days. The Business plan keeps sampled spans for 13 months'
    AND dpa_available IS 'yes'
    AND dpa_url IS 'https://sentry.io/legal/dpa/'
    AND eu_data_residency IS 'yes'
    AND source_url IS 'https://docs.sentry.io/security-legal-pii/security/service-data-usage/'
    AND last_verified_at IS '2026-12-29')
  OR (tier = 'consumer_free' AND tool_id = (SELECT id FROM tools WHERE domain = 'posthog.com')
    AND trains_by_default IS 'yes'
    AND opt_out_available IS 'yes'
    AND opt_out_method IS 'Organization settings: turn off "Enable AI training on anonymized data". Already off by default on EU Cloud'
    AND opt_out_url IS NULL
    AND zero_data_retention IS 'no'
    AND retention_days IS NULL
    AND retention_note IS 'Events: 1 year. Prompts and outputs in AI events: 30 days'
    AND dpa_available IS 'yes'
    AND dpa_url IS 'https://posthog.com/dpa'
    AND eu_data_residency IS 'yes'
    AND source_url IS 'https://posthog.com/docs/posthog-ai/allow-access'
    AND last_verified_at IS '2026-12-29')
  OR (tier = 'business_team' AND tool_id = (SELECT id FROM tools WHERE domain = 'posthog.com')
    AND trains_by_default IS 'yes'
    AND opt_out_available IS 'yes'
    AND opt_out_method IS 'Organization settings: turn off "Enable AI training on anonymized data". Already off by default on EU Cloud'
    AND opt_out_url IS NULL
    AND zero_data_retention IS 'no'
    AND retention_days IS NULL
    AND retention_note IS 'Events: 2 years. Prompts and outputs in AI events: 30 days'
    AND dpa_available IS 'yes'
    AND dpa_url IS 'https://posthog.com/dpa'
    AND eu_data_residency IS 'yes'
    AND source_url IS 'https://posthog.com/docs/posthog-ai/allow-access'
    AND last_verified_at IS '2026-12-29')
  OR (tier = 'consumer_free' AND tool_id = (SELECT id FROM tools WHERE domain = 'linear.app')
    AND trains_by_default IS 'no'
    AND opt_out_available IS 'not_applicable'
    AND opt_out_method IS NULL
    AND opt_out_url IS NULL
    AND zero_data_retention IS 'unclear'
    AND retention_days IS NULL
    AND retention_note IS NULL
    AND dpa_available IS 'yes'
    AND dpa_url IS 'https://linear.app/dpa'
    AND eu_data_residency IS 'yes'
    AND source_url IS 'https://linear.app/legal/ai-addendum'
    AND last_verified_at IS '2026-12-29')
  OR (tier = 'business_team' AND tool_id = (SELECT id FROM tools WHERE domain = 'linear.app')
    AND trains_by_default IS 'no'
    AND opt_out_available IS 'not_applicable'
    AND opt_out_method IS NULL
    AND opt_out_url IS NULL
    AND zero_data_retention IS 'unclear'
    AND retention_days IS NULL
    AND retention_note IS NULL
    AND dpa_available IS 'yes'
    AND dpa_url IS 'https://linear.app/dpa'
    AND eu_data_residency IS 'yes'
    AND source_url IS 'https://linear.app/legal/ai-addendum'
    AND last_verified_at IS '2026-12-29'))
) = 10 THEN 'ok' ELSE 'FAIL' END AS result
UNION ALL
SELECT 'filled_rows' AS check_name, CASE WHEN (
  SELECT COUNT(*) FROM tool_tier_facts WHERE EXISTS (SELECT 1 FROM json_each(tool_tier_facts.evidence) e WHERE json_extract(e.value, '$.origin') = 'deepening-batch1-dev-2026-12-29:tier-filled') AND ((tier = 'api_sdk' AND tool_id = (SELECT id FROM tools WHERE domain = 'openai.com')
    AND trains_by_default IS 'no'
    AND opt_out_available IS 'not_applicable'
    AND opt_out_method IS NULL
    AND opt_out_url IS NULL
    AND zero_data_retention IS 'unclear'
    AND retention_days IS 30
    AND retention_note IS 'Abuse monitoring logs. Some endpoints also keep stored data until you delete it. Zero retention needs OpenAI''s approval first'
    AND dpa_available IS 'unclear'
    AND dpa_url IS NULL
    AND eu_data_residency IS 'unclear'
    AND source_url IS 'https://help.openai.com/en/articles/5722486-how-your-data-is-used-to-improve-model-performance'
    AND last_verified_at IS '2026-10-28')
  OR (tier = 'api_sdk' AND tool_id = (SELECT id FROM tools WHERE domain = 'claude.com')
    AND trains_by_default IS 'no'
    AND opt_out_available IS 'not_applicable'
    AND opt_out_method IS NULL
    AND opt_out_url IS NULL
    AND zero_data_retention IS 'unclear'
    AND retention_days IS 30
    AND retention_note IS 'Exceptions apply. Zero retention has to be enabled by Anthropic''s account team for each organization'
    AND dpa_available IS 'yes'
    AND dpa_url IS 'https://www.anthropic.com/legal/data-processing-addendum'
    AND eu_data_residency IS 'no'
    AND source_url IS 'https://www.anthropic.com/legal/commercial-terms'
    AND last_verified_at IS '2026-11-18')
  OR (tier = 'business_team' AND tool_id = (SELECT id FROM tools WHERE domain = 'claude.com')
    AND trains_by_default IS 'no'
    AND opt_out_available IS 'not_applicable'
    AND opt_out_method IS NULL
    AND opt_out_url IS NULL
    AND zero_data_retention IS 'unclear'
    AND retention_days IS NULL
    AND retention_note IS 'Zero retention isn''t offered for the Claude Team and Enterprise apps, except Claude Code on Enterprise'
    AND dpa_available IS 'yes'
    AND dpa_url IS 'https://www.anthropic.com/legal/data-processing-addendum'
    AND eu_data_residency IS 'unclear'
    AND source_url IS 'https://www.anthropic.com/legal/commercial-terms'
    AND last_verified_at IS '2026-11-18')
  OR (tier = 'business_team' AND tool_id = (SELECT id FROM tools WHERE domain = 'cursor.com')
    AND trains_by_default IS 'no'
    AND opt_out_available IS 'not_applicable'
    AND opt_out_method IS NULL
    AND opt_out_url IS NULL
    AND zero_data_retention IS 'unclear'
    AND retention_days IS NULL
    AND retention_note IS NULL
    AND dpa_available IS 'yes'
    AND dpa_url IS 'https://cursor.com/terms/dpa'
    AND eu_data_residency IS 'unclear'
    AND source_url IS 'https://docs.grok.com/build/agents-window/help/security-and-privacy/privacy'
    AND last_verified_at IS '2026-12-15')
  OR (tier = 'business_team' AND tool_id = (SELECT id FROM tools WHERE domain = 'github.com')
    AND trains_by_default IS 'no'
    AND opt_out_available IS 'not_applicable'
    AND opt_out_method IS NULL
    AND opt_out_url IS NULL
    AND zero_data_retention IS 'unclear'
    AND retention_days IS NULL
    AND retention_note IS 'Prompts are deleted once suggestions are generated. Tools outside the editor, such as the CLI, keep them'
    AND dpa_available IS 'yes'
    AND dpa_url IS 'https://github.com/customer-terms/github-data-protection-agreement'
    AND eu_data_residency IS 'unclear'
    AND source_url IS 'https://github.com/customer-terms/github-copilot-product-specific-terms'
    AND last_verified_at IS '2026-12-27')
  OR (tier = 'business_team' AND tool_id = (SELECT id FROM tools WHERE domain = 'windsurf.com')
    AND trains_by_default IS 'yes'
    AND opt_out_available IS 'yes'
    AND opt_out_method IS 'An administrator turns off Allow training under Data controls & privacy in Settings > General'
    AND opt_out_url IS NULL
    AND zero_data_retention IS 'unclear'
    AND retention_days IS NULL
    AND retention_note IS 'Kept for as long as you are a customer, unless you specify otherwise'
    AND dpa_available IS 'yes'
    AND dpa_url IS 'https://cognition.com/legal/data-processing-statement'
    AND eu_data_residency IS 'unclear'
    AND source_url IS 'https://docs.devin.ai/admin/security'
    AND last_verified_at IS '2026-12-12')
  OR (tier = 'business_team' AND tool_id = (SELECT id FROM tools WHERE domain = 'jetbrains.com')
    AND trains_by_default IS 'no'
    AND opt_out_available IS 'not_applicable'
    AND opt_out_method IS NULL
    AND opt_out_url IS NULL
    AND zero_data_retention IS 'unclear'
    AND retention_days IS NULL
    AND retention_note IS NULL
    AND dpa_available IS 'yes'
    AND dpa_url IS 'https://www.jetbrains.com/legal/dpa/'
    AND eu_data_residency IS 'unclear'
    AND source_url IS 'https://www.jetbrains.com/legal/docs/terms/product_data_collection/'
    AND last_verified_at IS '2026-10-28')
  OR (tier = 'business_team' AND tool_id = (SELECT id FROM tools WHERE domain = 'tabnine.com')
    AND trains_by_default IS 'no'
    AND opt_out_available IS 'not_applicable'
    AND opt_out_method IS NULL
    AND opt_out_url IS NULL
    AND zero_data_retention IS 'yes'
    AND retention_days IS NULL
    AND retention_note IS NULL
    AND dpa_available IS 'unclear'
    AND dpa_url IS NULL
    AND eu_data_residency IS 'unclear'
    AND source_url IS 'https://docs.tabnine.com/main/welcome/readme/privacy.md'
    AND last_verified_at IS '2026-10-24')
  OR (tier = 'business_team' AND tool_id = (SELECT id FROM tools WHERE domain = 'sourcegraph.com')
    AND trains_by_default IS 'no'
    AND opt_out_available IS 'not_applicable'
    AND opt_out_method IS NULL
    AND opt_out_url IS NULL
    AND zero_data_retention IS 'unclear'
    AND retention_days IS NULL
    AND retention_note IS NULL
    AND dpa_available IS 'yes'
    AND dpa_url IS 'https://sourcegraph.com/terms/dpa'
    AND eu_data_residency IS 'unclear'
    AND source_url IS 'https://sourcegraph.com/terms/cody-notice'
    AND last_verified_at IS '2026-11-30')
  OR (tier = 'business_team' AND tool_id = (SELECT id FROM tools WHERE domain = 'coderabbit.ai')
    AND trains_by_default IS 'no'
    AND opt_out_available IS 'not_applicable'
    AND opt_out_method IS NULL
    AND opt_out_url IS NULL
    AND zero_data_retention IS 'unclear'
    AND retention_days IS NULL
    AND retention_note IS NULL
    AND dpa_available IS 'yes'
    AND dpa_url IS 'https://www.coderabbit.ai/dpa'
    AND eu_data_residency IS 'no'
    AND source_url IS 'https://www.coderabbit.ai/legal/msa'
    AND last_verified_at IS '2026-12-27')
  OR (tier = 'consumer_free' AND tool_id = (SELECT id FROM tools WHERE domain = 'openrouter.ai')
    AND trains_by_default IS 'unclear'
    AND opt_out_available IS 'unclear'
    AND opt_out_method IS NULL
    AND opt_out_url IS NULL
    AND zero_data_retention IS 'unclear'
    AND retention_days IS NULL
    AND retention_note IS NULL
    AND dpa_available IS 'yes'
    AND dpa_url IS 'https://openrouter.ai/data-processing-agreement'
    AND eu_data_residency IS 'no'
    AND source_url IS 'https://openrouter.ai/pricing'
    AND last_verified_at IS '2026-12-25')
  OR (tier = 'paid_personal' AND tool_id = (SELECT id FROM tools WHERE domain = 'openrouter.ai')
    AND trains_by_default IS 'unclear'
    AND opt_out_available IS 'unclear'
    AND opt_out_method IS NULL
    AND opt_out_url IS NULL
    AND zero_data_retention IS 'yes'
    AND retention_days IS NULL
    AND retention_note IS NULL
    AND dpa_available IS 'yes'
    AND dpa_url IS 'https://openrouter.ai/data-processing-agreement'
    AND eu_data_residency IS 'no'
    AND source_url IS 'https://openrouter.ai/pricing'
    AND last_verified_at IS '2026-12-25')
  OR (tier = 'business_team' AND tool_id = (SELECT id FROM tools WHERE domain = 'openrouter.ai')
    AND trains_by_default IS 'unclear'
    AND opt_out_available IS 'unclear'
    AND opt_out_method IS NULL
    AND opt_out_url IS NULL
    AND zero_data_retention IS 'yes'
    AND retention_days IS NULL
    AND retention_note IS NULL
    AND dpa_available IS 'yes'
    AND dpa_url IS 'https://openrouter.ai/data-processing-agreement'
    AND eu_data_residency IS 'yes'
    AND source_url IS 'https://openrouter.ai/pricing'
    AND last_verified_at IS '2026-12-25')
  OR (tier = 'api_sdk' AND tool_id = (SELECT id FROM tools WHERE domain = 'openrouter.ai')
    AND trains_by_default IS 'unclear'
    AND opt_out_available IS 'unclear'
    AND opt_out_method IS NULL
    AND opt_out_url IS NULL
    AND zero_data_retention IS 'yes'
    AND retention_days IS NULL
    AND retention_note IS NULL
    AND dpa_available IS 'yes'
    AND dpa_url IS 'https://openrouter.ai/data-processing-agreement'
    AND eu_data_residency IS 'unclear'
    AND source_url IS 'https://openrouter.ai/docs/guides/privacy/provider-logging'
    AND last_verified_at IS '2026-12-25')
  OR (tier = 'api_sdk' AND tool_id = (SELECT id FROM tools WHERE domain = 'mistral.ai')
    AND trains_by_default IS 'unclear'
    AND opt_out_available IS 'yes'
    AND opt_out_method IS 'Admin panel > Privacy > Anonymous improvement data: turn the toggle off'
    AND opt_out_url IS NULL
    AND zero_data_retention IS 'unclear'
    AND retention_days IS NULL
    AND retention_note IS 'Zero retention is for stateless pay-as-you-go API calls only, and needs Mistral''s approval first'
    AND dpa_available IS 'yes'
    AND dpa_url IS 'https://legal.mistral.ai/terms/data-processing-addendum/'
    AND eu_data_residency IS 'yes'
    AND source_url IS 'https://help.mistral.ai/en/articles/455207-can-i-opt-out-of-my-input-or-output-data-being-used-for-training'
    AND last_verified_at IS '2026-10-28')
  OR (tier = 'business_team' AND tool_id = (SELECT id FROM tools WHERE domain = 'mistral.ai')
    AND trains_by_default IS 'yes'
    AND opt_out_available IS 'yes'
    AND opt_out_method IS 'An administrator opens the Admin panel, selects Vibe, then turns off "Allow your interactions to be used to train our models" under Privacy'
    AND opt_out_url IS NULL
    AND zero_data_retention IS 'no'
    AND retention_days IS NULL
    AND retention_note IS NULL
    AND dpa_available IS 'yes'
    AND dpa_url IS 'https://legal.mistral.ai/terms/data-processing-addendum/'
    AND eu_data_residency IS 'yes'
    AND source_url IS 'https://help.mistral.ai/en/articles/455207-can-i-opt-out-of-my-input-or-output-data-being-used-for-training'
    AND last_verified_at IS '2026-10-28')
  OR (tier = 'api_sdk' AND tool_id = (SELECT id FROM tools WHERE domain = 'cohere.com')
    AND trains_by_default IS 'yes'
    AND opt_out_available IS 'yes'
    AND opt_out_method IS 'Cohere dashboard > Settings > Data Controls: set the toggle to Off'
    AND opt_out_url IS NULL
    AND zero_data_retention IS 'enterprise_only'
    AND retention_days IS 30
    AND retention_note IS 'Applies to logged prompts and generations. Legal, contract and abuse exceptions apply, and training data may be kept separately.'
    AND dpa_available IS 'yes'
    AND dpa_url IS 'https://cohere.com/dpa'
    AND eu_data_residency IS 'unclear'
    AND source_url IS 'https://cohere.com/saas-agreement'
    AND last_verified_at IS '2026-12-24')
  OR (tier = 'api_sdk' AND tool_id = (SELECT id FROM tools WHERE domain = 'deepgram.com')
    AND trains_by_default IS 'yes'
    AND opt_out_available IS 'yes'
    AND opt_out_method IS 'Add mip_opt_out=true to every API request'
    AND opt_out_url IS 'https://developers.deepgram.com/docs/the-deepgram-model-improvement-partnership-program'
    AND zero_data_retention IS 'yes'
    AND retention_days IS NULL
    AND retention_note IS 'Opted-out requests kept only while processed'
    AND dpa_available IS 'yes'
    AND dpa_url IS NULL
    AND eu_data_residency IS 'yes'
    AND source_url IS 'https://deepgram.com/privacy'
    AND last_verified_at IS '2026-12-25')
  OR (tier = 'api_sdk' AND tool_id = (SELECT id FROM tools WHERE domain = 'assemblyai.com')
    AND trains_by_default IS 'yes'
    AND opt_out_available IS 'yes'
    AND opt_out_method IS 'Owner or Admin turns on the opt-out on the Data Controls page of the dashboard (paid accounts only)'
    AND opt_out_url IS 'https://www.assemblyai.com/docs/faq/how-to-opt-out-of-data-sharing-for-our-model-improvement-program'
    AND zero_data_retention IS 'yes'
    AND retention_days IS NULL
    AND retention_note IS NULL
    AND dpa_available IS 'yes'
    AND dpa_url IS 'https://www.assemblyai.com/legal/data-processing-addendum'
    AND eu_data_residency IS 'yes'
    AND source_url IS 'https://www.assemblyai.com/legal/terms-of-service'
    AND last_verified_at IS '2026-12-25')
  OR (tier = 'api_sdk' AND tool_id = (SELECT id FROM tools WHERE domain = 'elevenlabs.io')
    AND trains_by_default IS 'yes'
    AND opt_out_available IS 'yes'
    AND opt_out_method IS 'Turn off "Improve the models for everyone" under Terms and privacy > Data use'
    AND opt_out_url IS NULL
    AND zero_data_retention IS 'enterprise_only'
    AND retention_days IS NULL
    AND retention_note IS NULL
    AND dpa_available IS 'yes'
    AND dpa_url IS 'https://elevenlabs.io/dpa'
    AND eu_data_residency IS 'enterprise_only'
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
    AND dpa_url IS 'https://elevenlabs.io/dpa'
    AND eu_data_residency IS 'enterprise_only'
    AND source_url IS 'https://elevenlabs.io/docs/help-center/legal/is-my-data-used-to-improve-eleven-labs-ai-models'
    AND last_verified_at IS '2026-12-24')
  OR (tier = 'consumer_free' AND tool_id = (SELECT id FROM tools WHERE domain = 'supabase.com')
    AND trains_by_default IS 'no'
    AND opt_out_available IS 'not_applicable'
    AND opt_out_method IS NULL
    AND opt_out_url IS NULL
    AND zero_data_retention IS 'unclear'
    AND retention_days IS NULL
    AND retention_note IS NULL
    AND dpa_available IS 'yes'
    AND dpa_url IS 'https://supabase.com/legal/customer-resources/data-processing-addendum'
    AND eu_data_residency IS 'yes'
    AND source_url IS 'https://supabase.com/terms'
    AND last_verified_at IS '2026-12-27')
  OR (tier = 'paid_personal' AND tool_id = (SELECT id FROM tools WHERE domain = 'supabase.com')
    AND trains_by_default IS 'no'
    AND opt_out_available IS 'not_applicable'
    AND opt_out_method IS NULL
    AND opt_out_url IS NULL
    AND zero_data_retention IS 'unclear'
    AND retention_days IS NULL
    AND retention_note IS NULL
    AND dpa_available IS 'yes'
    AND dpa_url IS 'https://supabase.com/legal/customer-resources/data-processing-addendum'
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
    AND dpa_url IS 'https://supabase.com/legal/customer-resources/data-processing-addendum'
    AND eu_data_residency IS 'yes'
    AND source_url IS 'https://supabase.com/terms'
    AND last_verified_at IS '2026-12-24')
  OR (tier = 'consumer_free' AND tool_id = (SELECT id FROM tools WHERE domain = 'langchain.com')
    AND trains_by_default IS 'no'
    AND opt_out_available IS 'not_applicable'
    AND opt_out_method IS NULL
    AND opt_out_url IS NULL
    AND zero_data_retention IS 'unclear'
    AND retention_days IS NULL
    AND retention_note IS 'Traces: 14 days (base) or 180 days (extended)'
    AND dpa_available IS 'yes'
    AND dpa_url IS 'https://www.langchain.com/standard-dpa'
    AND eu_data_residency IS 'yes'
    AND source_url IS 'https://www.langchain.com/privacy-policy'
    AND last_verified_at IS '2026-12-25')
  OR (tier = 'business_team' AND tool_id = (SELECT id FROM tools WHERE domain = 'langchain.com')
    AND trains_by_default IS 'no'
    AND opt_out_available IS 'not_applicable'
    AND opt_out_method IS NULL
    AND opt_out_url IS NULL
    AND zero_data_retention IS 'unclear'
    AND retention_days IS NULL
    AND retention_note IS 'Traces: 14 days (base) or 180 days (extended)'
    AND dpa_available IS 'yes'
    AND dpa_url IS 'https://www.langchain.com/standard-dpa'
    AND eu_data_residency IS 'yes'
    AND source_url IS 'https://www.langchain.com/privacy-policy'
    AND last_verified_at IS '2026-12-25')
  OR (tier = 'consumer_free' AND tool_id = (SELECT id FROM tools WHERE domain = 'langfuse.com')
    AND trains_by_default IS 'no'
    AND opt_out_available IS 'not_applicable'
    AND opt_out_method IS NULL
    AND opt_out_url IS NULL
    AND zero_data_retention IS 'unclear'
    AND retention_days IS NULL
    AND retention_note IS 'Not deleted automatically unless you set a retention policy; plans only limit how far back you can view'
    AND dpa_available IS 'yes'
    AND dpa_url IS 'https://clickhouse.com/legal/agreements/data-processing-addendum'
    AND eu_data_residency IS 'yes'
    AND source_url IS 'https://langfuse.com/security/privacy-faq'
    AND last_verified_at IS '2026-12-25')
  OR (tier = 'paid_personal' AND tool_id = (SELECT id FROM tools WHERE domain = 'langfuse.com')
    AND trains_by_default IS 'no'
    AND opt_out_available IS 'not_applicable'
    AND opt_out_method IS NULL
    AND opt_out_url IS NULL
    AND zero_data_retention IS 'unclear'
    AND retention_days IS NULL
    AND retention_note IS 'Not deleted automatically unless you set a retention policy; plans only limit how far back you can view'
    AND dpa_available IS 'yes'
    AND dpa_url IS 'https://clickhouse.com/legal/agreements/data-processing-addendum'
    AND eu_data_residency IS 'yes'
    AND source_url IS 'https://langfuse.com/security/privacy-faq'
    AND last_verified_at IS '2026-12-25')
  OR (tier = 'business_team' AND tool_id = (SELECT id FROM tools WHERE domain = 'langfuse.com')
    AND trains_by_default IS 'no'
    AND opt_out_available IS 'not_applicable'
    AND opt_out_method IS NULL
    AND opt_out_url IS NULL
    AND zero_data_retention IS 'unclear'
    AND retention_days IS NULL
    AND retention_note IS 'Not deleted automatically unless you set a retention policy; plans only limit how far back you can view'
    AND dpa_available IS 'yes'
    AND dpa_url IS 'https://clickhouse.com/legal/agreements/data-processing-addendum'
    AND eu_data_residency IS 'yes'
    AND source_url IS 'https://langfuse.com/security/privacy-faq'
    AND last_verified_at IS '2026-12-25'))
) = 29 THEN 'ok' ELSE 'FAIL' END AS result
UNION ALL
SELECT 'free_plan_matches_card' AS check_name, CASE WHEN (
  SELECT COUNT(*) FROM tool_tier_facts f JOIN tools t ON t.id = f.tool_id
  WHERE t.domain IN ('openai.com', 'claude.com', 'cursor.com', 'github.com', 'windsurf.com', 'jetbrains.com', 'tabnine.com', 'sourcegraph.com', 'coderabbit.ai', 'openrouter.ai', 'mistral.ai', 'cohere.com', 'deepgram.com', 'assemblyai.com', 'elevenlabs.io', 'supabase.com', 'neon.com', 'langchain.com', 'langfuse.com', 'sentry.io', 'posthog.com', 'linear.app') AND f.tier = 'consumer_free'
    AND t.compliance_status IS NOT CASE
      WHEN f.trains_by_default = 'no' THEN 'compliant'
      WHEN f.trains_by_default = 'yes' AND f.opt_out_available = 'yes' THEN 'compliant_with_caveats'
      WHEN f.trains_by_default = 'yes' THEN 'not_compliant'
      ELSE 'unrated' END
) = 0 THEN 'ok' ELSE 'FAIL' END AS result;

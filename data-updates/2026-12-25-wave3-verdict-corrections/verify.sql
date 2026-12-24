-- Read-only. Run after apply.sql. Every result must be 'ok'.
SELECT 'cards_and_facts' AS check_name, CASE WHEN ((
  SELECT COUNT(*) FROM tools t JOIN tool_policy_facts f ON f.tool_id = t.id
  WHERE (t.domain = 'rev.com' AND t.shared_domain = 0
    AND t.compliance_status IS 'not_compliant'
    AND t.trains_on_user_data IS 1
    AND t.opt_out_available IS 0
    AND json(t.source_urls) = json('["https://www.rev.com/legal/terms","https://www.rev.com/legal/privacy"]')
    AND t.last_checked_at IS '2026-12-24T23:25:00.000Z'
    AND t.auto_published IS 0
    AND t.manual_override IS 1
    AND t.summary IS 'Rated on the Free plan. Rev''s terms (updated 16 December 2026) say: "If you subscribe to any of Rev’s speech-to-text services, your Customer Content will be analyzed by our ASR models and other Rev artificial intelligence models and may be used for continuous training of those models." They also say "Customer Content will not be used for any generative AI model training." No opt-out from the speech model training was found in the terms or privacy policy.'
    AND f.trains_by_default IS 'yes'
    AND f.opt_out_method IS 'None found'
    AND f.opt_out_url IS NULL
    AND f.opt_out_available_on IS 'none'
    AND f.business_plan_differs IS 'unclear'
    AND f.business_plan_note IS NULL
    AND f.source_url IS 'https://www.rev.com/legal/terms'
    AND f.last_verified_at IS '2026-12-24')
  OR (t.domain = 'harvey.ai' AND t.shared_domain = 0
    AND t.compliance_status IS 'compliant'
    AND t.trains_on_user_data IS 0
    AND t.opt_out_available IS 0
    AND json(t.source_urls) = json('["https://www.harvey.ai/legal/platform-agreement","https://www.harvey.ai/legal/privacy-policy"]')
    AND t.last_checked_at IS '2026-12-24T23:25:00.000Z'
    AND t.auto_published IS 0
    AND t.manual_override IS 1
    AND t.summary IS 'Harvey''s platform agreement (updated 9 January 2026) says: "Harvey will not train any AI models using Your Content or Customer Data. Subprocessors will not train any AI models using Your Content or Customer Data." Its privacy policy says it trains on publicly available information such as judgments and public filings, and that the policy does not cover customer inputs, outputs or uploads.'
    AND f.trains_by_default IS 'no'
    AND f.opt_out_method IS 'Not applicable (does not train by default)'
    AND f.opt_out_url IS NULL
    AND f.opt_out_available_on IS 'not_applicable'
    AND f.business_plan_differs IS 'unclear'
    AND f.business_plan_note IS NULL
    AND f.source_url IS 'https://www.harvey.ai/legal/platform-agreement'
    AND f.last_verified_at IS '2026-12-24')
  OR (t.domain = 'invideo.io' AND t.shared_domain = 0
    AND t.compliance_status IS 'compliant_with_caveats'
    AND t.trains_on_user_data IS 1
    AND t.opt_out_available IS 1
    AND json(t.source_urls) = json('["https://invideo.io/privacy-policy/"]')
    AND t.last_checked_at IS '2026-12-24T23:25:00.000Z'
    AND t.auto_published IS 0
    AND t.manual_override IS 1
    AND t.summary IS 'InVideo''s privacy policy (effective 19 November 2026) says it and its affiliates "may use your User Data" to "research, train, fine-tune, evaluate and otherwise develop and improve artificial intelligence and machine-learning models". Data may also go to third parties for their own models. In the EEA and UK this happens "only if you have turned on model training in your privacy settings". "Everywhere else, you can stop these uses at any time by turning off model training in your privacy settings, or by deleting your account." The choice does not cover training of its safety and moderation systems, or models already trained.'
    AND f.trains_by_default IS 'yes'
    AND f.opt_out_method IS 'Turn off model training in privacy settings. Already off by default in the EEA and UK'
    AND f.opt_out_url IS 'https://invideo.io/privacy-policy/'
    AND f.opt_out_available_on IS 'free'
    AND f.business_plan_differs IS 'yes'
    AND f.business_plan_note IS 'Business and Enterprise plans are not used for training unless the workspace owner consents'
    AND f.source_url IS 'https://invideo.io/privacy-policy/'
    AND f.last_verified_at IS '2026-12-24')
  OR (t.domain = 'synthesia.io' AND t.shared_domain = 0
    AND t.compliance_status IS 'compliant'
    AND t.trains_on_user_data IS 0
    AND t.opt_out_available IS 0
    AND json(t.source_urls) = json('["https://www.synthesia.io/ai-governance","https://www.synthesia.io/legal/customer-terms-of-service","https://www.synthesia.io/legal/privacy-policy"]')
    AND t.last_checked_at IS '2026-12-24T23:25:00.000Z'
    AND t.auto_published IS 0
    AND t.manual_override IS 1
    AND t.summary IS 'Rated on the free Basic plan. Synthesia''s AI governance page says: "Synthesia does not use customer data, including inputs or outputs, to pre-train its AI components and any processing of customer data that requires, or results in, the fine-tuning of AI components is based on the written instructions of customers". Its customer terms (effective 20 July 2026), which also cover free subscriptions, say it will "not use or process Customer Data for any purpose without Customer’s prior written instructions". Creating your own avatar does fine-tune a model on your recording, with your consent. Information about how you use the service may be used to improve it.'
    AND f.trains_by_default IS 'no'
    AND f.opt_out_method IS 'Not applicable (does not train by default)'
    AND f.opt_out_url IS NULL
    AND f.opt_out_available_on IS 'not_applicable'
    AND f.business_plan_differs IS 'unclear'
    AND f.business_plan_note IS NULL
    AND f.source_url IS 'https://www.synthesia.io/ai-governance'
    AND f.last_verified_at IS '2026-12-24')
  OR (t.domain = 'dust.tt' AND t.shared_domain = 0
    AND t.compliance_status IS 'compliant'
    AND t.trains_on_user_data IS 0
    AND t.opt_out_available IS 0
    AND json(t.source_urls) = json('["https://dust.tt/home/security","https://dust.tt/home/platform-privacy"]')
    AND t.last_checked_at IS '2026-12-24T23:25:00.000Z'
    AND t.auto_published IS 0
    AND t.manual_override IS 1
    AND t.summary IS 'Dust''s security page says: "Your data is never used to train models." Its platform privacy policy lists "machine learning" as an internal development purpose, but only for identifiers, device data and page interactions, and says it does not cover data Dust processes for its customers. It also says model providers "are prohibited from using any customer and personal data for model training".'
    AND f.trains_by_default IS 'no'
    AND f.opt_out_method IS 'Not applicable (does not train by default)'
    AND f.opt_out_url IS NULL
    AND f.opt_out_available_on IS 'not_applicable'
    AND f.business_plan_differs IS 'unclear'
    AND f.business_plan_note IS NULL
    AND f.source_url IS 'https://dust.tt/home/security'
    AND f.last_verified_at IS '2026-12-24')
)) = 5 THEN 'ok' ELSE 'FAIL' END AS result
UNION ALL
SELECT 'evidence' AS check_name, CASE WHEN (
  SELECT COUNT(*) FROM tool_policy_facts f JOIN tools t ON t.id = f.tool_id
  WHERE t.domain IN ('rev.com', 'harvey.ai', 'invideo.io', 'synthesia.io', 'dust.tt') AND json_valid(f.evidence)
    AND json_extract(f.evidence, '$.trains_by_default.origin') = 'wave3-verdict-corrections-2026-12-25:web-fetch-2026-12-24'
    AND json_extract(f.evidence, '$.trains_by_default.url[0]') LIKE 'https://%'
    AND length(json_extract(f.evidence, '$.trains_by_default.quote')) > 0
) = 5 THEN 'ok' ELSE 'FAIL' END AS result
UNION ALL
SELECT 'changelog' AS check_name, CASE WHEN (
  SELECT COUNT(DISTINCT t.domain) FROM compliance_changelog c JOIN tools t ON t.id = c.tool_id
  WHERE (t.domain = 'rev.com' AND c.old_status = 'compliant' AND c.new_status = 'not_compliant')
     OR (t.domain = 'harvey.ai' AND c.old_status = 'not_compliant' AND c.new_status = 'compliant')
     OR (t.domain = 'invideo.io' AND c.old_status = 'not_compliant' AND c.new_status = 'compliant_with_caveats')
     OR (t.domain = 'synthesia.io' AND c.old_status = 'unrated' AND c.new_status = 'compliant')
     OR (t.domain = 'dust.tt' AND c.old_status = 'not_compliant' AND c.new_status = 'compliant')
) = 5 THEN 'ok' ELSE 'FAIL' END AS result
UNION ALL
SELECT 'tier_rows' AS check_name, CASE WHEN (
  SELECT COUNT(*) FROM tool_tier_facts JOIN tools t ON t.id = tool_tier_facts.tool_id
  WHERE EXISTS (SELECT 1 FROM json_each(tool_tier_facts.evidence) e WHERE json_extract(e.value, '$.origin') = 'wave3-verdict-corrections-2026-12-25:tier') AND ((t.domain = 'rev.com' AND tool_tier_facts.tier IS 'consumer_free'
    AND tool_tier_facts.trains_by_default IS 'yes'
    AND tool_tier_facts.opt_out_available IS 'unclear'
    AND tool_tier_facts.last_verified_at IS '2026-12-24')
    OR (t.domain = 'invideo.io' AND tool_tier_facts.tier IS 'consumer_free'
    AND tool_tier_facts.trains_by_default IS 'yes'
    AND tool_tier_facts.opt_out_available IS 'yes'
    AND tool_tier_facts.last_verified_at IS '2026-12-24')
    OR (t.domain = 'synthesia.io' AND tool_tier_facts.tier IS 'consumer_free'
    AND tool_tier_facts.trains_by_default IS 'no'
    AND tool_tier_facts.opt_out_available IS 'not_applicable'
    AND tool_tier_facts.last_verified_at IS '2026-12-24')
    OR (t.domain = 'dust.tt' AND tool_tier_facts.tier IS 'business_team'
    AND tool_tier_facts.trains_by_default IS 'no'
    AND tool_tier_facts.opt_out_available IS 'not_applicable'
    AND tool_tier_facts.last_verified_at IS '2026-12-24'))
) = 4 THEN 'ok' ELSE 'FAIL' END AS result
UNION ALL
SELECT 'free_tier_matches_card' AS check_name, CASE WHEN (
  SELECT COUNT(*) FROM tool_tier_facts f JOIN tools t ON t.id = f.tool_id
  WHERE t.domain IN ('rev.com', 'harvey.ai', 'invideo.io', 'synthesia.io', 'dust.tt') AND f.tier = 'consumer_free'
    AND t.compliance_status IS NOT CASE
      WHEN f.trains_by_default = 'no' THEN 'compliant'
      WHEN f.trains_by_default = 'yes' AND f.opt_out_available = 'yes' THEN 'compliant_with_caveats'
      WHEN f.trains_by_default = 'yes' THEN 'not_compliant'
      ELSE 'unrated' END
) = 0 THEN 'ok' ELSE 'FAIL' END AS result;

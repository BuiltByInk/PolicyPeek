-- Read-only. Run after apply.sql. Every result must be 'ok'.
SELECT 'cards_and_facts' AS check_name, CASE WHEN (
  SELECT COUNT(*) FROM tools t JOIN tool_policy_facts f ON f.tool_id = t.id
  WHERE (t.domain = 'cohere.com' AND t.compliance_status IS 'not_compliant'
    AND t.trains_on_user_data IS 1
    AND t.opt_out_available IS 0
    AND json(t.source_urls) = json('["https://cohere.com/privacy","https://cohere.com/enterprise-data-commitments"]')
    AND t.last_checked_at IS '2026-12-24T20:54:00.000Z'
    AND t.auto_published IS 0
    AND t.manual_override IS 1
    AND t.summary IS 'Rated on the free trial account. Cohere''s privacy policy (last updated 1 May 2026) says of trial users'' inputs and outputs: "We may use this input and output data to conduct research and development. This includes analyzing usage trends and using inputs/outputs to improve the performance and safety of Cohere Products." Its legal bases table says: "Analyzing usage patterns and using Trial or Research User Inputs/Outputs to improve the performance and safety of our AI models." No opt-out for trial accounts was found. Paid accounts differ: "You can opt out from your prompts and generations being used to train Cohere models in your dashboard settings at any time." Private and third-party cloud deployments are not used, because Cohere has no access to that data.'
    AND f.trains_by_default IS 'yes'
    AND f.opt_out_method IS 'Paid accounts only: Settings > Data Controls, set the toggle to Off'
    AND f.opt_out_url IS NULL
    AND f.opt_out_available_on IS 'paid'
    AND f.business_plan_differs IS 'yes'
    AND f.business_plan_note IS 'Paid accounts can opt out of training in the dashboard'
    AND f.source_url IS 'https://cohere.com/privacy'
    AND f.last_verified_at IS '2026-12-24')
  OR (t.domain = 'supabase.com' AND t.compliance_status IS 'compliant'
    AND t.trains_on_user_data IS 0
    AND t.opt_out_available IS 0
    AND json(t.source_urls) = json('["https://supabase.com/terms","https://supabase.com/privacy"]')
    AND t.last_checked_at IS '2026-12-24T20:54:00.000Z'
    AND t.auto_published IS 0
    AND t.manual_override IS 1
    AND t.summary IS 'Rated on the Free plan. Supabase''s Terms of Service, which set no plan limit on this, say: "To the extent Supabase utilizes artificial intelligence to provide features to Customer via the Services, and in Supabase''s provision of the AI Tools, Supabase will not use, nor allow any third-party to use, Customer Data, Customer''s AI Input, or any AI Output to train, fine-tune, or otherwise improve any artificial intelligence or machine learning model, without Customer''s prior written consent." The privacy notice says queries to its AI tool are collected to improve the service, and does not mention model training.'
    AND f.trains_by_default IS 'no'
    AND f.opt_out_method IS 'Not applicable (does not train by default)'
    AND f.opt_out_url IS NULL
    AND f.opt_out_available_on IS 'not_applicable'
    AND f.business_plan_differs IS 'unclear'
    AND f.business_plan_note IS NULL
    AND f.source_url IS 'https://supabase.com/terms'
    AND f.last_verified_at IS '2026-12-24')
) = 2 THEN 'ok' ELSE 'FAIL' END AS result
UNION ALL
SELECT 'evidence', CASE WHEN (
  SELECT COUNT(*) FROM tool_policy_facts f JOIN tools t ON t.id = f.tool_id
  WHERE t.domain IN ('cohere.com', 'supabase.com') AND json_valid(f.evidence)
    AND json_extract(f.evidence, '$.trains_by_default.origin') = 'web-fetch-2026-12-24'
) = 2 THEN 'ok' ELSE 'FAIL' END
UNION ALL
SELECT 'changelog', CASE WHEN (
  SELECT COUNT(DISTINCT t.domain) FROM compliance_changelog c JOIN tools t ON t.id = c.tool_id
  WHERE (t.domain = 'cohere.com' AND c.old_status = 'compliant' AND c.new_status = 'not_compliant')
     OR (t.domain = 'supabase.com' AND c.old_status = 'not_compliant' AND c.new_status = 'compliant')
) = 2 THEN 'ok' ELSE 'FAIL' END;

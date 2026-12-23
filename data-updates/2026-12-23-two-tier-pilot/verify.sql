-- Verification queries for data-updates/2026-12-23-two-tier-pilot/apply.sql.
-- Every assertion column should return 'ok'.

SELECT
  CASE WHEN COUNT(*) = 3 THEN 'ok' ELSE 'FAIL: expected 3 split cards in v_card_ui' END AS three_split_cards
FROM v_card_ui
WHERE domain IN ('openai.com', 'v0.app', 'writesonic.com')
  AND layout = 'split'
  AND proof_label = 'Vendor policy';

SELECT
  CASE WHEN consumer_plans = 'Hobby, trial Pro; paid Pro' AND consumer_varies = 1 AND consumer_verdict = 'trains_opt_out' AND business_verdict = 'doesnt_train'
       THEN 'ok' ELSE 'FAIL: v0.app v_tool_tiers mismatch' END AS v0_semicolon_and_varies
FROM v_tool_tiers v
JOIN tools t ON t.id = v.tool_id
WHERE t.domain = 'v0.app';

SELECT
  CASE WHEN COUNT(*) = 3 THEN 'ok' ELSE 'FAIL: tools headline verdicts changed' END AS tools_verdicts_unchanged
FROM tools
WHERE (domain = 'openai.com' AND compliance_status = 'compliant_with_caveats')
   OR (domain = 'v0.app' AND compliance_status = 'compliant_with_caveats')
   OR (domain = 'writesonic.com' AND compliance_status = 'compliant');

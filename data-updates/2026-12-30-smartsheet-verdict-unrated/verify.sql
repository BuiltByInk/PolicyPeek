-- Read-only. Run after apply.sql. Every result must be 'ok'.
SELECT 'card' AS check_name, CASE WHEN (SELECT COUNT(*) FROM tools WHERE domain = 'smartsheet.com'
    AND compliance_status IS 'unrated'
    AND trains_on_user_data IS NULL
    AND opt_out_available IS NULL
    AND json(source_urls) = json('["https://www.smartsheet.com/legal/user-agreement","https://www.smartsheet.com/trust","https://www.smartsheet.com/legal/privacy-faqs"]')
    AND last_checked_at IS '2026-12-30T20:58:00.000Z'
    AND shared_domain IS 0
    AND auto_published IS 0
    AND manual_override IS 1
    AND summary IS 'Policy unclear: Smartsheet rules out training other companies'' AI and public models, but no page read says whether it trains its own. Its Trust Center says: "Your data is not used to train third-party foundational models." Its user agreement lets it use "System Data" for "developing, improving, training, operating, and commercializing Smartsheet''s Services". Its privacy FAQs say "System Data does not include or reveal Customer Content". You can choose to store data in the US, EU or Australia.') = 1 THEN 'ok' ELSE 'FAIL' END AS result
UNION ALL
SELECT 'policy_facts' AS check_name, CASE WHEN (SELECT COUNT(*) FROM tool_policy_facts WHERE tool_id = (SELECT id FROM tools WHERE domain = 'smartsheet.com')
    AND trains_by_default IS 'unclear'
    AND opt_out_method IS NULL
    AND opt_out_url IS NULL
    AND opt_out_available_on IS 'unclear'
    AND retention_period IS NULL
    AND retention_days IS NULL
    AND zero_data_retention_offered IS 'unclear'
    AND business_plan_differs IS 'unclear'
    AND business_plan_note IS NULL
    AND source_url IS 'https://www.smartsheet.com/legal/user-agreement'
    AND last_verified_at IS '2026-12-30'
    AND json_extract(evidence, '$.trains_by_default') IS NULL) = 1 THEN 'ok' ELSE 'FAIL' END AS result
UNION ALL
SELECT 'plan_row' AS check_name, CASE WHEN (SELECT COUNT(*) FROM tool_tier_facts WHERE tier = 'business_team' AND tool_id = (SELECT id FROM tools WHERE domain = 'smartsheet.com')
    AND trains_by_default IS 'unclear'
    AND opt_out_available IS 'unclear'
    AND opt_out_method IS NULL
    AND opt_out_url IS NULL
    AND zero_data_retention IS 'unclear'
    AND retention_days IS NULL
    AND retention_note IS 'Your content is deleted within 180 days of the contract ending'
    AND dpa_available IS 'yes'
    AND dpa_url IS 'https://www.smartsheet.com/legal/DPA'
    AND eu_data_residency IS 'yes'
    AND source_url IS 'https://www.smartsheet.com/legal/user-agreement'
    AND last_verified_at IS '2026-12-30'
    AND json_extract(evidence, '$.trains_by_default') IS NULL
    AND json_extract(evidence, '$.opt_out_available') IS NULL) = 1 THEN 'ok' ELSE 'FAIL' END AS result
UNION ALL
SELECT 'changelog' AS check_name, CASE WHEN (SELECT COUNT(*) > 0 FROM compliance_changelog WHERE tool_id = (SELECT id FROM tools WHERE domain = 'smartsheet.com') AND old_status = 'compliant' AND new_status = 'unrated') = 1 THEN 'ok' ELSE 'FAIL' END AS result;

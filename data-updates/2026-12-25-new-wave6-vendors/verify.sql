-- Read-only. Run after apply.sql. Every result must be 'ok'.
SELECT 'atlassian.com' AS check_name, CASE WHEN EXISTS (SELECT 1 FROM tools WHERE tools.name IS 'Atlassian (Jira, Confluence, Rovo)'
  AND tools.domain IS 'atlassian.com'
  AND tools.compliance_status IS 'shared_domain_unverified'
  AND tools.summary IS 'Policy text is shared across multiple company products — not verified as specific to this tool.'
  AND tools.data_retention IS NULL
  AND tools.trains_on_user_data IS 1
  AND tools.gdpr_mentioned IS NULL
  AND tools.opt_out_available IS 0
  AND tools.source_urls IS '["https://support.atlassian.com/security-and-access-policies/docs/data-contribution-settings/","https://support.atlassian.com/security-and-access-policies/docs/data-contribution-settings-availability/","https://support.atlassian.com/security-and-access-policies/docs/understand-data-contribution/"]'
  AND tools.verified IS 1
  AND tools.auto_published IS 0
  AND tools.shared_domain IS 1
  AND tools.sourced_from_archive IS 0
  AND tools.manual_override IS 1
  AND tools.last_checked_at IS '2026-12-25T11:30:00.000Z'
  AND EXISTS (SELECT 1 FROM tool_policy_facts f WHERE f.tool_id = tools.id AND f.trains_by_default IS 'unclear'
  AND f.opt_out_method IS NULL
  AND f.opt_out_url IS NULL
  AND f.opt_out_available_on IS 'unclear'
  AND f.retention_period IS NULL
  AND f.retention_days IS NULL
  AND f.zero_data_retention_offered IS 'unclear'
  AND f.business_plan_differs IS 'unclear'
  AND f.business_plan_note IS NULL
  AND f.source_url IS 'https://support.atlassian.com/security-and-access-policies/docs/data-contribution-settings/'
  AND f.last_verified_at IS '2026-12-25'
  AND f.evidence IS '{}')
  AND EXISTS (SELECT 1 FROM tool_tier_facts x WHERE x.tool_id = tools.id AND x.tier IS 'consumer_free'
  AND x.trains_by_default IS 'yes'
  AND x.opt_out_available IS 'no'
  AND x.zero_data_retention IS 'unclear'
  AND x.dpa_available IS 'unclear'
  AND x.eu_data_residency IS 'unclear'
  AND x.opt_out_method IS NULL
  AND x.opt_out_url IS NULL
  AND x.retention_days IS NULL
  AND x.retention_note IS NULL
  AND x.dpa_url IS NULL
  AND x.source_url IS 'https://support.atlassian.com/security-and-access-policies/docs/data-contribution-settings/'
  AND x.last_verified_at IS '2026-12-25'
  AND x.evidence IS '{"trains_by_default":{"quote":"Metadata contribution: Is always contributed […] to improve our apps and AI experiences for all customers […] retrain any models previously trained on that data.","url":["https://support.atlassian.com/security-and-access-policies/docs/data-contribution-settings/","https://support.atlassian.com/security-and-access-policies/docs/understand-data-contribution/"],"checked":"2026-12-25","origin":"web-fetch-2026-12-25"},"opt_out_available":{"quote":"Metadata contribution: You can’t change this setting.","url":["https://support.atlassian.com/security-and-access-policies/docs/data-contribution-settings/"],"checked":"2026-12-25","origin":"web-fetch-2026-12-25"}}')
  AND EXISTS (SELECT 1 FROM tool_tier_facts x WHERE x.tool_id = tools.id AND x.tier IS 'business_team'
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
  AND x.source_url IS 'https://support.atlassian.com/security-and-access-policies/docs/data-contribution-settings/'
  AND x.last_verified_at IS '2026-12-25'
  AND x.evidence IS '{"trains_by_default":{"quote":"Metadata contribution: Is always contributed […] to improve our apps and AI experiences for all customers […] retrain any models previously trained on that data.","url":["https://support.atlassian.com/security-and-access-policies/docs/data-contribution-settings/","https://support.atlassian.com/security-and-access-policies/docs/understand-data-contribution/"],"checked":"2026-12-25","origin":"web-fetch-2026-12-25"}}')
  AND (SELECT COUNT(*) FROM tool_tier_facts x WHERE x.tool_id = tools.id) = 2
) THEN 'ok' ELSE 'FAIL' END AS result;
SELECT 'loom.com' AS check_name, CASE WHEN EXISTS (SELECT 1 FROM tools WHERE tools.name IS 'Loom'
  AND tools.domain IS 'loom.com'
  AND tools.compliance_status IS 'unrated'
  AND tools.summary IS 'Policy unclear: no page read says outright whether Loom videos or transcripts train AI models. Loom belongs to Atlassian, whose help page says: "Atlassian doesn’t use metadata or in-app data from apps that do not yet have data contribution settings available, such as Loom or Bitbucket." Loom''s AI page says: "OpenAI receives transcript data as text files in order to generate titles and summaries." It does not say whether OpenAI may train on them.'
  AND tools.data_retention IS NULL
  AND tools.trains_on_user_data IS NULL
  AND tools.gdpr_mentioned IS NULL
  AND tools.opt_out_available IS NULL
  AND tools.source_urls IS '["https://support.atlassian.com/security-and-access-policies/docs/data-contribution-settings-availability/","https://www.loom.com/ai"]'
  AND tools.verified IS 1
  AND tools.auto_published IS 0
  AND tools.shared_domain IS 0
  AND tools.sourced_from_archive IS 0
  AND tools.manual_override IS 1
  AND tools.last_checked_at IS '2026-12-25T11:30:00.000Z'
  AND EXISTS (SELECT 1 FROM tool_policy_facts f WHERE f.tool_id = tools.id AND f.trains_by_default IS 'unclear'
  AND f.opt_out_method IS NULL
  AND f.opt_out_url IS NULL
  AND f.opt_out_available_on IS 'unclear'
  AND f.retention_period IS NULL
  AND f.retention_days IS NULL
  AND f.zero_data_retention_offered IS 'unclear'
  AND f.business_plan_differs IS 'unclear'
  AND f.business_plan_note IS NULL
  AND f.source_url IS 'https://support.atlassian.com/security-and-access-policies/docs/data-contribution-settings-availability/'
  AND f.last_verified_at IS '2026-12-25'
  AND f.evidence IS '{}')
  AND (SELECT COUNT(*) FROM tool_tier_facts x WHERE x.tool_id = tools.id) = 0
) THEN 'ok' ELSE 'FAIL' END AS result;
SELECT 'one card per domain' AS check_name, CASE WHEN (
  SELECT COUNT(*) FROM tools WHERE lower(domain) IN ('atlassian.com', 'www.atlassian.com', 'loom.com', 'www.loom.com')
) = 2 THEN 'ok' ELSE 'FAIL' END AS result;
SELECT 'changelog' AS check_name, CASE WHEN (
  SELECT COUNT(DISTINCT t.id) FROM compliance_changelog c JOIN tools t ON t.id = c.tool_id
  WHERE t.domain IN ('atlassian.com', 'loom.com') AND c.old_status IS NULL AND c.new_status = t.compliance_status
) = 2 THEN 'ok' ELSE 'FAIL' END AS result;

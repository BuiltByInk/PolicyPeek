-- Read-only. Run after apply.sql. Every result must be 'ok'.
SELECT 'cards_unchanged' AS check_name, CASE WHEN (
  SELECT COUNT(*) FROM tools WHERE (domain = 'google.com' AND shared_domain = 1 AND compliance_status = 'shared_domain_unverified')
  OR (domain = 'microsoft.com' AND shared_domain = 1 AND compliance_status = 'shared_domain_unverified')
  OR (domain = 'amazon.com' AND shared_domain = 1 AND compliance_status = 'shared_domain_unverified')
  OR (domain = 'atlassian.com' AND shared_domain = 1 AND compliance_status = 'shared_domain_unverified')
  OR (domain = 'cloudflare.com' AND shared_domain = 1 AND compliance_status = 'shared_domain_unverified')
  OR (domain = 'vercel.com' AND shared_domain = 1 AND compliance_status = 'shared_domain_unverified')
  OR (domain = 'netlify.com' AND shared_domain = 0 AND compliance_status = 'compliant')
  OR (domain = 'fly.io' AND shared_domain = 0 AND compliance_status = 'compliant')
  OR (domain = 'render.com' AND shared_domain = 0 AND compliance_status = 'unrated')
  OR (domain = 'railway.com' AND shared_domain = 0 AND compliance_status = 'unrated')
  OR (domain = 'upstash.com' AND shared_domain = 0 AND compliance_status = 'unrated')
  OR (domain = 'clerk.com' AND shared_domain = 0 AND compliance_status = 'unrated')
  OR (domain = 'auth0.com' AND shared_domain = 1 AND compliance_status = 'shared_domain_unverified')
  OR (domain = 'databricks.com' AND shared_domain = 0 AND compliance_status = 'not_compliant')
  OR (domain = 'harvey.ai' AND shared_domain = 0 AND compliance_status = 'compliant')
  OR (domain = 'hebbia.com' AND shared_domain = 0 AND compliance_status = 'compliant')
  OR (domain = 'dust.tt' AND shared_domain = 0 AND compliance_status = 'compliant')
  OR (domain = 'glean.com' AND shared_domain = 0 AND compliance_status = 'unrated')
  OR (domain = 'synthesia.io' AND shared_domain = 0 AND compliance_status = 'compliant')
  OR (domain = 'heygen.com' AND shared_domain = 0 AND compliance_status = 'compliant_with_caveats')
  OR (domain = 'krisp.ai' AND shared_domain = 0 AND compliance_status = 'compliant')
  OR (domain = 'granola.ai' AND shared_domain = 0 AND compliance_status = 'compliant_with_caveats')
  OR (domain = 'fathom.video' AND shared_domain = 0 AND compliance_status = 'compliant_with_caveats')
  OR (domain = 'tldv.io' AND shared_domain = 0 AND compliance_status = 'compliant')
  OR (domain = 'webflow.com' AND shared_domain = 0 AND compliance_status = 'compliant')
  OR (domain = 'framer.com' AND shared_domain = 0 AND compliance_status = 'compliant_with_caveats')
  OR (domain = 'n8n.io' AND shared_domain = 0 AND compliance_status = 'compliant')
  OR (domain = 'raycast.com' AND shared_domain = 0 AND compliance_status = 'compliant')
  OR (domain = 'box.com' AND shared_domain = 0 AND compliance_status = 'compliant')
) = 29 THEN 'ok' ELSE 'FAIL' END AS result
UNION ALL
SELECT 'new_rows' AS check_name, CASE WHEN (
  SELECT COUNT(*) FROM tool_tier_facts WHERE EXISTS (SELECT 1 FROM json_each(tool_tier_facts.evidence) e WHERE json_extract(e.value, '$.origin') = 'deepening-batch3-cloud-and-ai-2026-12-30:tier') AND ((tier = 'business_team' AND tool_id = (SELECT id FROM tools WHERE domain = 'google.com')
    AND trains_by_default IS 'unclear'
    AND opt_out_available IS 'unclear'
    AND opt_out_method IS NULL
    AND opt_out_url IS NULL
    AND zero_data_retention IS 'unclear'
    AND retention_days IS NULL
    AND retention_note IS 'Gemini app in Google Workspace: 18 months by default. Admins can choose 3, 18 or 36 months. With history off, chats are kept for up to 72 hours'
    AND dpa_available IS 'yes'
    AND dpa_url IS 'https://cloud.google.com/terms/data-processing-addendum'
    AND eu_data_residency IS 'unclear'
    AND source_url IS 'https://cloud.google.com/terms/data-processing-addendum'
    AND last_verified_at IS '2026-12-30')
  OR (tier = 'business_team' AND tool_id = (SELECT id FROM tools WHERE domain = 'microsoft.com')
    AND trains_by_default IS 'unclear'
    AND opt_out_available IS 'unclear'
    AND opt_out_method IS NULL
    AND opt_out_url IS NULL
    AND zero_data_retention IS 'unclear'
    AND retention_days IS NULL
    AND retention_note IS 'Admins can set retention rules for Copilot chats in Microsoft Purview'
    AND dpa_available IS 'yes'
    AND dpa_url IS 'https://www.microsoft.com/licensing/docs/view/Microsoft-Products-and-Services-Data-Protection-Addendum-DPA'
    AND eu_data_residency IS 'unclear'
    AND source_url IS 'https://learn.microsoft.com/en-us/copilot/plan/enterprise-data-protection'
    AND last_verified_at IS '2026-12-30')
  OR (tier = 'business_team' AND tool_id = (SELECT id FROM tools WHERE domain = 'amazon.com')
    AND trains_by_default IS 'unclear'
    AND opt_out_available IS 'unclear'
    AND opt_out_method IS NULL
    AND opt_out_url IS NULL
    AND zero_data_retention IS 'unclear'
    AND retention_days IS NULL
    AND retention_note IS NULL
    AND dpa_available IS 'yes'
    AND dpa_url IS 'https://d1.awsstatic.com/legal/aws-dpa/aws-dpa.pdf'
    AND eu_data_residency IS 'yes'
    AND source_url IS 'https://aws.amazon.com/service-terms/'
    AND last_verified_at IS '2026-12-30')
  OR (tier = 'business_team' AND tool_id = (SELECT id FROM tools WHERE domain = 'cloudflare.com')
    AND trains_by_default IS 'unclear'
    AND opt_out_available IS 'unclear'
    AND opt_out_method IS NULL
    AND opt_out_url IS NULL
    AND zero_data_retention IS 'unclear'
    AND retention_days IS NULL
    AND retention_note IS NULL
    AND dpa_available IS 'yes'
    AND dpa_url IS 'https://www.cloudflare.com/cloudflare-customer-dpa/'
    AND eu_data_residency IS 'enterprise_only'
    AND source_url IS 'https://www.cloudflare.com/cloudflare-customer-dpa/'
    AND last_verified_at IS '2026-12-30')
  OR (tier = 'api_sdk' AND tool_id = (SELECT id FROM tools WHERE domain = 'cloudflare.com')
    AND trains_by_default IS 'unclear'
    AND opt_out_available IS 'unclear'
    AND opt_out_method IS NULL
    AND opt_out_url IS NULL
    AND zero_data_retention IS 'yes'
    AND retention_days IS NULL
    AND retention_note IS 'Workers AI doesn''t keep inputs or outputs of standard requests. Features that need storage do keep content'
    AND dpa_available IS 'yes'
    AND dpa_url IS 'https://www.cloudflare.com/cloudflare-customer-dpa/'
    AND eu_data_residency IS 'unclear'
    AND source_url IS 'https://developers.cloudflare.com/workers-ai/platform/data-usage/'
    AND last_verified_at IS '2026-12-30')
  OR (tier = 'business_team' AND tool_id = (SELECT id FROM tools WHERE domain = 'vercel.com')
    AND trains_by_default IS 'unclear'
    AND opt_out_available IS 'unclear'
    AND opt_out_method IS NULL
    AND opt_out_url IS NULL
    AND zero_data_retention IS 'unclear'
    AND retention_days IS NULL
    AND retention_note IS 'Runtime logs: 1 day on Pro and 3 days on Enterprise, or 30 days with Observability Plus'
    AND dpa_available IS 'yes'
    AND dpa_url IS 'https://vercel.com/legal/dpa'
    AND eu_data_residency IS 'unclear'
    AND source_url IS 'https://vercel.com/legal/dpa'
    AND last_verified_at IS '2026-12-30')
  OR (tier = 'business_team' AND tool_id = (SELECT id FROM tools WHERE domain = 'netlify.com')
    AND trains_by_default IS 'no'
    AND opt_out_available IS 'not_applicable'
    AND opt_out_method IS NULL
    AND opt_out_url IS NULL
    AND zero_data_retention IS 'unclear'
    AND retention_days IS NULL
    AND retention_note IS NULL
    AND dpa_available IS 'yes'
    AND dpa_url IS 'https://www.netlify.com/pdf/netlify-dpa.pdf'
    AND eu_data_residency IS 'unclear'
    AND source_url IS 'https://www.netlify.com/pdf/self-serve-subscription-agreement.pdf'
    AND last_verified_at IS '2026-12-30')
  OR (tier = 'business_team' AND tool_id = (SELECT id FROM tools WHERE domain = 'render.com')
    AND trains_by_default IS 'unclear'
    AND opt_out_available IS 'unclear'
    AND opt_out_method IS NULL
    AND opt_out_url IS NULL
    AND zero_data_retention IS 'unclear'
    AND retention_days IS NULL
    AND retention_note IS 'Logs: 14 days on Pro and 30 days on Scale and Enterprise, stored in the same region as the service'
    AND dpa_available IS 'yes'
    AND dpa_url IS 'https://render.com/dpa'
    AND eu_data_residency IS 'yes'
    AND source_url IS 'https://render.com/terms'
    AND last_verified_at IS '2026-12-30')
  OR (tier = 'business_team' AND tool_id = (SELECT id FROM tools WHERE domain = 'railway.com')
    AND trains_by_default IS 'unclear'
    AND opt_out_available IS 'unclear'
    AND opt_out_method IS NULL
    AND opt_out_url IS NULL
    AND zero_data_retention IS 'unclear'
    AND retention_days IS NULL
    AND retention_note IS 'Logs: 30 days on Pro and up to 90 days on Enterprise'
    AND dpa_available IS 'yes'
    AND dpa_url IS 'https://railway.com/legal/dpa'
    AND eu_data_residency IS 'yes'
    AND source_url IS 'https://railway.com/legal/dpa'
    AND last_verified_at IS '2026-12-30')
  OR (tier = 'business_team' AND tool_id = (SELECT id FROM tools WHERE domain = 'upstash.com')
    AND trains_by_default IS 'unclear'
    AND opt_out_available IS 'unclear'
    AND opt_out_method IS NULL
    AND opt_out_url IS NULL
    AND zero_data_retention IS 'unclear'
    AND retention_days IS NULL
    AND retention_note IS NULL
    AND dpa_available IS 'yes'
    AND dpa_url IS 'https://upstash.com/static/trust/dpa.pdf'
    AND eu_data_residency IS 'yes'
    AND source_url IS 'https://upstash.com/static/trust/dpa.pdf'
    AND last_verified_at IS '2026-12-30')
  OR (tier = 'business_team' AND tool_id = (SELECT id FROM tools WHERE domain = 'clerk.com')
    AND trains_by_default IS 'unclear'
    AND opt_out_available IS 'unclear'
    AND opt_out_method IS NULL
    AND opt_out_url IS NULL
    AND zero_data_retention IS 'unclear'
    AND retention_days IS NULL
    AND retention_note IS 'Customer personal data is deleted within 90 days of the agreement ending'
    AND dpa_available IS 'yes'
    AND dpa_url IS 'https://clerk.com/legal/dpa'
    AND eu_data_residency IS 'unclear'
    AND source_url IS 'https://clerk.com/legal/dpa'
    AND last_verified_at IS '2026-12-30')
  OR (tier = 'business_team' AND tool_id = (SELECT id FROM tools WHERE domain = 'auth0.com')
    AND trains_by_default IS 'unclear'
    AND opt_out_available IS 'unclear'
    AND opt_out_method IS NULL
    AND opt_out_url IS NULL
    AND zero_data_retention IS 'unclear'
    AND retention_days IS NULL
    AND retention_note IS 'Tenant logs: 5 days on B2B Essentials, 10 on B2B Professional and 30 on Enterprise'
    AND dpa_available IS 'enterprise_only'
    AND dpa_url IS NULL
    AND eu_data_residency IS 'yes'
    AND source_url IS 'https://auth0.com/docs/secure/data-privacy-and-compliance/gdpr'
    AND last_verified_at IS '2026-12-30')
  OR (tier = 'business_team' AND tool_id = (SELECT id FROM tools WHERE domain = 'hebbia.com')
    AND trains_by_default IS 'no'
    AND opt_out_available IS 'not_applicable'
    AND opt_out_method IS NULL
    AND opt_out_url IS NULL
    AND zero_data_retention IS 'unclear'
    AND retention_days IS NULL
    AND retention_note IS NULL
    AND dpa_available IS 'yes'
    AND dpa_url IS 'https://www.hebbia.com/msa'
    AND eu_data_residency IS 'unclear'
    AND source_url IS 'https://www.hebbia.com/msa'
    AND last_verified_at IS '2026-12-30')
  OR (tier = 'business_team' AND tool_id = (SELECT id FROM tools WHERE domain = 'glean.com')
    AND trains_by_default IS 'unclear'
    AND opt_out_available IS 'unclear'
    AND opt_out_method IS NULL
    AND opt_out_url IS NULL
    AND zero_data_retention IS 'unclear'
    AND retention_days IS NULL
    AND retention_note IS NULL
    AND dpa_available IS 'yes'
    AND dpa_url IS 'https://glean.com/legal/dpa'
    AND eu_data_residency IS 'yes'
    AND source_url IS 'https://glean.com/legal/dpa'
    AND last_verified_at IS '2026-12-30')
  OR (tier = 'paid_personal' AND tool_id = (SELECT id FROM tools WHERE domain = 'krisp.ai')
    AND trains_by_default IS 'no'
    AND opt_out_available IS 'not_applicable'
    AND opt_out_method IS NULL
    AND opt_out_url IS NULL
    AND zero_data_retention IS 'unclear'
    AND retention_days IS NULL
    AND retention_note IS 'Saved recordings, summaries and chat history are kept until you delete them'
    AND dpa_available IS 'unclear'
    AND dpa_url IS NULL
    AND eu_data_residency IS 'unclear'
    AND source_url IS 'https://krisp.ai/'
    AND last_verified_at IS '2026-12-30')
  OR (tier = 'paid_personal' AND tool_id = (SELECT id FROM tools WHERE domain = 'webflow.com')
    AND trains_by_default IS 'no'
    AND opt_out_available IS 'not_applicable'
    AND opt_out_method IS NULL
    AND opt_out_url IS NULL
    AND zero_data_retention IS 'unclear'
    AND retention_days IS NULL
    AND retention_note IS 'Personal data processed for you is kept while your agreement runs, then deleted unless the law prevents it'
    AND dpa_available IS 'yes'
    AND dpa_url IS 'https://webflow.com/legal/dpa'
    AND eu_data_residency IS 'enterprise_only'
    AND source_url IS 'https://webflow.com/legal/ai-terms'
    AND last_verified_at IS '2026-12-30')
  OR (tier = 'business_team' AND tool_id = (SELECT id FROM tools WHERE domain = 'framer.com')
    AND trains_by_default IS 'yes'
    AND opt_out_available IS 'yes'
    AND opt_out_method IS 'Turn off AI model training in your Workspace settings'
    AND opt_out_url IS NULL
    AND zero_data_retention IS 'unclear'
    AND retention_days IS NULL
    AND retention_note IS NULL
    AND dpa_available IS 'yes'
    AND dpa_url IS 'https://www.framer.com/legal/data-processing-addendum'
    AND eu_data_residency IS 'unclear'
    AND source_url IS 'https://www.framer.com/legal/ai-notice'
    AND last_verified_at IS '2026-12-30'))
) = 17 THEN 'ok' ELSE 'FAIL' END AS result
UNION ALL
SELECT 'filled_rows' AS check_name, CASE WHEN (
  SELECT COUNT(*) FROM tool_tier_facts WHERE EXISTS (SELECT 1 FROM json_each(tool_tier_facts.evidence) e WHERE json_extract(e.value, '$.origin') = 'deepening-batch3-cloud-and-ai-2026-12-30:tier-filled') AND ((tier = 'business_team' AND tool_id = (SELECT id FROM tools WHERE domain = 'atlassian.com')
    AND trains_by_default IS 'yes'
    AND opt_out_available IS 'unclear'
    AND opt_out_method IS NULL
    AND opt_out_url IS NULL
    AND zero_data_retention IS 'unclear'
    AND retention_days IS NULL
    AND retention_note IS 'Rovo chats: 12 months after the last message. Inputs and outputs are also kept for 30 days in a security system'
    AND dpa_available IS 'yes'
    AND dpa_url IS 'https://www.atlassian.com/legal/data-processing-addendum'
    AND eu_data_residency IS 'yes'
    AND source_url IS 'https://support.atlassian.com/security-and-access-policies/docs/data-contribution-settings/'
    AND last_verified_at IS '2026-12-25')
  OR (tier = 'consumer_free' AND tool_id = (SELECT id FROM tools WHERE domain = 'netlify.com')
    AND trains_by_default IS 'no'
    AND opt_out_available IS 'not_applicable'
    AND opt_out_method IS NULL
    AND opt_out_url IS NULL
    AND zero_data_retention IS 'unclear'
    AND retention_days IS NULL
    AND retention_note IS NULL
    AND dpa_available IS 'yes'
    AND dpa_url IS 'https://www.netlify.com/pdf/netlify-dpa.pdf'
    AND eu_data_residency IS 'unclear'
    AND source_url IS 'https://www.netlify.com/privacy/'
    AND last_verified_at IS '2026-12-27')
  OR (tier = 'paid_personal' AND tool_id = (SELECT id FROM tools WHERE domain = 'netlify.com')
    AND trains_by_default IS 'no'
    AND opt_out_available IS 'not_applicable'
    AND opt_out_method IS NULL
    AND opt_out_url IS NULL
    AND zero_data_retention IS 'unclear'
    AND retention_days IS NULL
    AND retention_note IS NULL
    AND dpa_available IS 'yes'
    AND dpa_url IS 'https://www.netlify.com/pdf/netlify-dpa.pdf'
    AND eu_data_residency IS 'unclear'
    AND source_url IS 'https://www.netlify.com/privacy/'
    AND last_verified_at IS '2026-12-27')
  OR (tier = 'paid_personal' AND tool_id = (SELECT id FROM tools WHERE domain = 'fly.io')
    AND trains_by_default IS 'no'
    AND opt_out_available IS 'not_applicable'
    AND opt_out_method IS NULL
    AND opt_out_url IS NULL
    AND zero_data_retention IS 'unclear'
    AND retention_days IS NULL
    AND retention_note IS 'Volume snapshots are kept for 5 days by default. You can set 1 to 60 days, or turn them off'
    AND dpa_available IS 'yes'
    AND dpa_url IS 'https://fly.io/compliance/'
    AND eu_data_residency IS 'unclear'
    AND source_url IS 'https://fly.io/legal/security-questionnaire/'
    AND last_verified_at IS '2026-12-27')
  OR (tier = 'business_team' AND tool_id = (SELECT id FROM tools WHERE domain = 'fly.io')
    AND trains_by_default IS 'no'
    AND opt_out_available IS 'not_applicable'
    AND opt_out_method IS NULL
    AND opt_out_url IS NULL
    AND zero_data_retention IS 'unclear'
    AND retention_days IS NULL
    AND retention_note IS 'Volume snapshots are kept for 5 days by default. You can set 1 to 60 days, or turn them off'
    AND dpa_available IS 'yes'
    AND dpa_url IS 'https://fly.io/compliance/'
    AND eu_data_residency IS 'unclear'
    AND source_url IS 'https://fly.io/legal/security-questionnaire/'
    AND last_verified_at IS '2026-12-27')
  OR (tier = 'business_team' AND tool_id = (SELECT id FROM tools WHERE domain = 'databricks.com')
    AND trains_by_default IS 'unclear'
    AND opt_out_available IS 'unclear'
    AND opt_out_method IS NULL
    AND opt_out_url IS NULL
    AND zero_data_retention IS 'unclear'
    AND retention_days IS NULL
    AND retention_note IS NULL
    AND dpa_available IS 'yes'
    AND dpa_url IS 'https://www.databricks.com/legal/dpa'
    AND eu_data_residency IS 'unclear'
    AND source_url IS 'https://www.databricks.com/legal/mcsa'
    AND last_verified_at IS '2026-12-27')
  OR (tier = 'business_team' AND tool_id = (SELECT id FROM tools WHERE domain = 'harvey.ai')
    AND trains_by_default IS 'no'
    AND opt_out_available IS 'not_applicable'
    AND opt_out_method IS NULL
    AND opt_out_url IS NULL
    AND zero_data_retention IS 'unclear'
    AND retention_days IS NULL
    AND retention_note IS 'You set how long data is kept. Anything left is deleted within 30 days of the contract ending'
    AND dpa_available IS 'yes'
    AND dpa_url IS 'https://www.harvey.ai/legal/data-processing-addendum'
    AND eu_data_residency IS 'unclear'
    AND source_url IS 'https://www.harvey.ai/legal/platform-agreement'
    AND last_verified_at IS '2026-12-24')
  OR (tier = 'business_team' AND tool_id = (SELECT id FROM tools WHERE domain = 'dust.tt')
    AND trains_by_default IS 'no'
    AND opt_out_available IS 'not_applicable'
    AND opt_out_method IS NULL
    AND opt_out_url IS NULL
    AND zero_data_retention IS 'unclear'
    AND retention_days IS NULL
    AND retention_note IS 'Custom data retention is an Enterprise option. No default period is given'
    AND dpa_available IS 'unclear'
    AND dpa_url IS NULL
    AND eu_data_residency IS 'yes'
    AND source_url IS 'https://dust.tt/home/security'
    AND last_verified_at IS '2026-12-27')
  OR (tier = 'consumer_free' AND tool_id = (SELECT id FROM tools WHERE domain = 'synthesia.io')
    AND trains_by_default IS 'no'
    AND opt_out_available IS 'not_applicable'
    AND opt_out_method IS NULL
    AND opt_out_url IS NULL
    AND zero_data_retention IS 'unclear'
    AND retention_days IS NULL
    AND retention_note IS 'Deleted within 90 days of a deletion request or of the account ending. Backup copies can last a little longer'
    AND dpa_available IS 'unclear'
    AND dpa_url IS NULL
    AND eu_data_residency IS 'yes'
    AND source_url IS 'https://www.synthesia.io/ai-governance'
    AND last_verified_at IS '2026-12-27')
  OR (tier = 'paid_personal' AND tool_id = (SELECT id FROM tools WHERE domain = 'synthesia.io')
    AND trains_by_default IS 'no'
    AND opt_out_available IS 'not_applicable'
    AND opt_out_method IS NULL
    AND opt_out_url IS NULL
    AND zero_data_retention IS 'unclear'
    AND retention_days IS NULL
    AND retention_note IS 'Deleted within 90 days of a deletion request or of the account ending. Backup copies can last a little longer'
    AND dpa_available IS 'unclear'
    AND dpa_url IS NULL
    AND eu_data_residency IS 'yes'
    AND source_url IS 'https://www.synthesia.io/ai-governance'
    AND last_verified_at IS '2026-12-24')
  OR (tier = 'business_team' AND tool_id = (SELECT id FROM tools WHERE domain = 'synthesia.io')
    AND trains_by_default IS 'no'
    AND opt_out_available IS 'not_applicable'
    AND opt_out_method IS NULL
    AND opt_out_url IS NULL
    AND zero_data_retention IS 'unclear'
    AND retention_days IS NULL
    AND retention_note IS 'Deleted within 90 days of a deletion request or of the account ending. Backup copies can last a little longer'
    AND dpa_available IS 'yes'
    AND dpa_url IS 'https://www.synthesia.io/legal/data-processing-agreement'
    AND eu_data_residency IS 'yes'
    AND source_url IS 'https://www.synthesia.io/ai-governance'
    AND last_verified_at IS '2026-12-24')
  OR (tier = 'paid_personal' AND tool_id = (SELECT id FROM tools WHERE domain = 'heygen.com')
    AND trains_by_default IS 'yes'
    AND opt_out_available IS 'yes'
    AND opt_out_method IS 'Email HeyGen''s privacy address, given in section 3 of its terms'
    AND opt_out_url IS NULL
    AND zero_data_retention IS 'unclear'
    AND retention_days IS NULL
    AND retention_note IS NULL
    AND dpa_available IS 'unclear'
    AND dpa_url IS NULL
    AND eu_data_residency IS 'no'
    AND source_url IS 'https://www.heygen.com/terms'
    AND last_verified_at IS '2026-12-24')
  OR (tier = 'business_team' AND tool_id = (SELECT id FROM tools WHERE domain = 'heygen.com')
    AND trains_by_default IS 'yes'
    AND opt_out_available IS 'yes'
    AND opt_out_method IS 'Email HeyGen''s privacy address, given in section 3 of its terms'
    AND opt_out_url IS NULL
    AND zero_data_retention IS 'unclear'
    AND retention_days IS NULL
    AND retention_note IS NULL
    AND dpa_available IS 'yes'
    AND dpa_url IS 'https://www.heygen.com/data-processing-addendum'
    AND eu_data_residency IS 'no'
    AND source_url IS 'https://www.heygen.com/terms'
    AND last_verified_at IS '2026-12-24')
  OR (tier = 'business_team' AND tool_id = (SELECT id FROM tools WHERE domain = 'krisp.ai')
    AND trains_by_default IS 'no'
    AND opt_out_available IS 'not_applicable'
    AND opt_out_method IS NULL
    AND opt_out_url IS NULL
    AND zero_data_retention IS 'unclear'
    AND retention_days IS NULL
    AND retention_note IS 'Saved recordings, summaries and chat history are kept until you delete them'
    AND dpa_available IS 'yes'
    AND dpa_url IS 'https://krisp.ai/Krisp-DPA-MA.pdf'
    AND eu_data_residency IS 'unclear'
    AND source_url IS 'https://krisp.ai/'
    AND last_verified_at IS '2026-12-27')
  OR (tier = 'consumer_free' AND tool_id = (SELECT id FROM tools WHERE domain = 'granola.ai')
    AND trains_by_default IS 'yes'
    AND opt_out_available IS 'yes'
    AND opt_out_method IS 'Settings > Preferences > Data & sharing: turn off Use my data to improve models for everyone'
    AND opt_out_url IS NULL
    AND zero_data_retention IS 'unclear'
    AND retention_days IS NULL
    AND retention_note IS 'Notes and transcripts are kept until you delete them or set transcripts to auto-delete. Audio isn''t kept'
    AND dpa_available IS 'unclear'
    AND dpa_url IS NULL
    AND eu_data_residency IS 'no'
    AND source_url IS 'https://docs.granola.ai/help-center/consent-security-privacy/model-training'
    AND last_verified_at IS '2026-12-24')
  OR (tier = 'business_team' AND tool_id = (SELECT id FROM tools WHERE domain = 'granola.ai')
    AND trains_by_default IS 'yes'
    AND opt_out_available IS 'yes'
    AND opt_out_method IS 'Business: Settings > Preferences > Data & sharing, turn off Use my data to improve models for everyone. Enterprise is opted out by default'
    AND opt_out_url IS NULL
    AND zero_data_retention IS 'unclear'
    AND retention_days IS NULL
    AND retention_note IS 'Notes and transcripts are kept until you delete them or set transcripts to auto-delete. Audio isn''t kept'
    AND dpa_available IS 'yes'
    AND dpa_url IS 'https://docs.granola.ai/help-center/policies/data-processing-addendum'
    AND eu_data_residency IS 'no'
    AND source_url IS 'https://docs.granola.ai/help-center/consent-security-privacy/model-training'
    AND last_verified_at IS '2026-12-24')
  OR (tier = 'consumer_free' AND tool_id = (SELECT id FROM tools WHERE domain = 'fathom.video')
    AND trains_by_default IS 'yes'
    AND opt_out_available IS 'yes'
    AND opt_out_method IS 'Turn it off in account settings'
    AND opt_out_url IS NULL
    AND zero_data_retention IS 'unclear'
    AND retention_days IS NULL
    AND retention_note IS 'Kept until you delete your account. Fathom then aims to delete recordings within 30 days'
    AND dpa_available IS 'unclear'
    AND dpa_url IS NULL
    AND eu_data_residency IS 'no'
    AND source_url IS 'https://www.fathom.ai/privacy'
    AND last_verified_at IS '2026-12-27')
  OR (tier = 'paid_personal' AND tool_id = (SELECT id FROM tools WHERE domain = 'fathom.video')
    AND trains_by_default IS 'yes'
    AND opt_out_available IS 'yes'
    AND opt_out_method IS 'Turn it off in account settings'
    AND opt_out_url IS NULL
    AND zero_data_retention IS 'unclear'
    AND retention_days IS NULL
    AND retention_note IS 'Kept until you delete your account. Fathom then aims to delete recordings within 30 days'
    AND dpa_available IS 'unclear'
    AND dpa_url IS NULL
    AND eu_data_residency IS 'no'
    AND source_url IS 'https://www.fathom.ai/privacy'
    AND last_verified_at IS '2026-12-27')
  OR (tier = 'business_team' AND tool_id = (SELECT id FROM tools WHERE domain = 'fathom.video')
    AND trains_by_default IS 'unclear'
    AND opt_out_available IS 'unclear'
    AND opt_out_method IS NULL
    AND opt_out_url IS NULL
    AND zero_data_retention IS 'unclear'
    AND retention_days IS NULL
    AND retention_note IS 'Kept until you delete your account. Fathom then aims to delete recordings within 30 days'
    AND dpa_available IS 'yes'
    AND dpa_url IS 'https://fathom.ai/dpa'
    AND eu_data_residency IS 'no'
    AND source_url IS 'https://www.fathom.ai/privacy'
    AND last_verified_at IS '2026-12-27')
  OR (tier = 'consumer_free' AND tool_id = (SELECT id FROM tools WHERE domain = 'tldv.io')
    AND trains_by_default IS 'no'
    AND opt_out_available IS 'not_applicable'
    AND opt_out_method IS NULL
    AND opt_out_url IS NULL
    AND zero_data_retention IS 'unclear'
    AND retention_days IS NULL
    AND retention_note IS 'Recordings and transcripts are kept for 3 months'
    AND dpa_available IS 'unclear'
    AND dpa_url IS NULL
    AND eu_data_residency IS 'yes'
    AND source_url IS 'https://tldv.io/privacy/'
    AND last_verified_at IS '2026-12-24')
  OR (tier = 'paid_personal' AND tool_id = (SELECT id FROM tools WHERE domain = 'tldv.io')
    AND trains_by_default IS 'no'
    AND opt_out_available IS 'not_applicable'
    AND opt_out_method IS NULL
    AND opt_out_url IS NULL
    AND zero_data_retention IS 'unclear'
    AND retention_days IS NULL
    AND retention_note IS 'Recordings and transcripts are kept until you delete your account'
    AND dpa_available IS 'unclear'
    AND dpa_url IS NULL
    AND eu_data_residency IS 'yes'
    AND source_url IS 'https://tldv.io/privacy/'
    AND last_verified_at IS '2026-12-24')
  OR (tier = 'business_team' AND tool_id = (SELECT id FROM tools WHERE domain = 'tldv.io')
    AND trains_by_default IS 'no'
    AND opt_out_available IS 'not_applicable'
    AND opt_out_method IS NULL
    AND opt_out_url IS NULL
    AND zero_data_retention IS 'unclear'
    AND retention_days IS NULL
    AND retention_note IS 'Recordings and transcripts are kept until you delete your account. Enterprise can set its own period'
    AND dpa_available IS 'yes'
    AND dpa_url IS NULL
    AND eu_data_residency IS 'yes'
    AND source_url IS 'https://tldv.io/privacy/'
    AND last_verified_at IS '2026-12-24')
  OR (tier = 'consumer_free' AND tool_id = (SELECT id FROM tools WHERE domain = 'webflow.com')
    AND trains_by_default IS 'no'
    AND opt_out_available IS 'not_applicable'
    AND opt_out_method IS NULL
    AND opt_out_url IS NULL
    AND zero_data_retention IS 'unclear'
    AND retention_days IS NULL
    AND retention_note IS 'Personal data processed for you is kept while your agreement runs, then deleted unless the law prevents it'
    AND dpa_available IS 'yes'
    AND dpa_url IS 'https://webflow.com/legal/dpa'
    AND eu_data_residency IS 'enterprise_only'
    AND source_url IS 'https://webflow.com/legal/ai-terms'
    AND last_verified_at IS '2026-12-25')
  OR (tier = 'business_team' AND tool_id = (SELECT id FROM tools WHERE domain = 'webflow.com')
    AND trains_by_default IS 'no'
    AND opt_out_available IS 'not_applicable'
    AND opt_out_method IS NULL
    AND opt_out_url IS NULL
    AND zero_data_retention IS 'unclear'
    AND retention_days IS NULL
    AND retention_note IS 'Personal data processed for you is kept while your agreement runs, then deleted unless the law prevents it'
    AND dpa_available IS 'yes'
    AND dpa_url IS 'https://webflow.com/legal/dpa'
    AND eu_data_residency IS 'enterprise_only'
    AND source_url IS 'https://webflow.com/legal/ai-terms'
    AND last_verified_at IS '2026-12-25')
  OR (tier = 'consumer_free' AND tool_id = (SELECT id FROM tools WHERE domain = 'framer.com')
    AND trains_by_default IS 'yes'
    AND opt_out_available IS 'yes'
    AND opt_out_method IS 'Turn off AI model training in Workspace settings'
    AND opt_out_url IS NULL
    AND zero_data_retention IS 'unclear'
    AND retention_days IS NULL
    AND retention_note IS NULL
    AND dpa_available IS 'yes'
    AND dpa_url IS 'https://www.framer.com/legal/data-processing-addendum'
    AND eu_data_residency IS 'unclear'
    AND source_url IS 'https://www.framer.com/legal/ai-notice/'
    AND last_verified_at IS '2026-12-25')
  OR (tier = 'paid_personal' AND tool_id = (SELECT id FROM tools WHERE domain = 'framer.com')
    AND trains_by_default IS 'yes'
    AND opt_out_available IS 'yes'
    AND opt_out_method IS 'Turn off AI model training in Workspace settings'
    AND opt_out_url IS NULL
    AND zero_data_retention IS 'unclear'
    AND retention_days IS NULL
    AND retention_note IS NULL
    AND dpa_available IS 'yes'
    AND dpa_url IS 'https://www.framer.com/legal/data-processing-addendum'
    AND eu_data_residency IS 'unclear'
    AND source_url IS 'https://www.framer.com/legal/ai-notice/'
    AND last_verified_at IS '2026-12-25')
  OR (tier = 'paid_personal' AND tool_id = (SELECT id FROM tools WHERE domain = 'n8n.io')
    AND trains_by_default IS 'no'
    AND opt_out_available IS 'not_applicable'
    AND opt_out_method IS NULL
    AND opt_out_url IS NULL
    AND zero_data_retention IS 'unclear'
    AND retention_days IS NULL
    AND retention_note IS 'n8n Cloud keeps execution logs for 7 days on Starter and 30 days on Pro. Enterprise has no time limit'
    AND dpa_available IS 'yes'
    AND dpa_url IS 'https://n8n.io/legal/data-processing-agreement/'
    AND eu_data_residency IS 'yes'
    AND source_url IS 'https://n8n.io/legal/ai-terms/'
    AND last_verified_at IS '2026-12-24')
  OR (tier = 'business_team' AND tool_id = (SELECT id FROM tools WHERE domain = 'n8n.io')
    AND trains_by_default IS 'no'
    AND opt_out_available IS 'not_applicable'
    AND opt_out_method IS NULL
    AND opt_out_url IS NULL
    AND zero_data_retention IS 'unclear'
    AND retention_days IS NULL
    AND retention_note IS 'n8n Cloud keeps execution logs for 7 days on Starter and 30 days on Pro. Enterprise has no time limit'
    AND dpa_available IS 'yes'
    AND dpa_url IS 'https://n8n.io/legal/data-processing-agreement/'
    AND eu_data_residency IS 'yes'
    AND source_url IS 'https://n8n.io/legal/ai-terms/'
    AND last_verified_at IS '2026-12-24')
  OR (tier = 'consumer_free' AND tool_id = (SELECT id FROM tools WHERE domain = 'raycast.com')
    AND trains_by_default IS 'no'
    AND opt_out_available IS 'not_applicable'
    AND opt_out_method IS NULL
    AND opt_out_url IS NULL
    AND zero_data_retention IS 'unclear'
    AND retention_days IS NULL
    AND retention_note IS 'Kept until it''s no longer needed or you delete your account, whichever comes first'
    AND dpa_available IS 'yes'
    AND dpa_url IS 'https://www.raycast.com/dpa'
    AND eu_data_residency IS 'no'
    AND source_url IS 'https://www.raycast.com/terms-of-service'
    AND last_verified_at IS '2026-12-24')
  OR (tier = 'paid_personal' AND tool_id = (SELECT id FROM tools WHERE domain = 'raycast.com')
    AND trains_by_default IS 'no'
    AND opt_out_available IS 'not_applicable'
    AND opt_out_method IS NULL
    AND opt_out_url IS NULL
    AND zero_data_retention IS 'unclear'
    AND retention_days IS NULL
    AND retention_note IS 'Kept until it''s no longer needed or you delete your account, whichever comes first'
    AND dpa_available IS 'yes'
    AND dpa_url IS 'https://www.raycast.com/dpa'
    AND eu_data_residency IS 'no'
    AND source_url IS 'https://www.raycast.com/terms-of-service'
    AND last_verified_at IS '2026-12-24')
  OR (tier = 'business_team' AND tool_id = (SELECT id FROM tools WHERE domain = 'raycast.com')
    AND trains_by_default IS 'no'
    AND opt_out_available IS 'not_applicable'
    AND opt_out_method IS NULL
    AND opt_out_url IS NULL
    AND zero_data_retention IS 'unclear'
    AND retention_days IS NULL
    AND retention_note IS 'Kept until it''s no longer needed or you delete your account, whichever comes first'
    AND dpa_available IS 'yes'
    AND dpa_url IS 'https://www.raycast.com/dpa'
    AND eu_data_residency IS 'no'
    AND source_url IS 'https://www.raycast.com/terms-of-service'
    AND last_verified_at IS '2026-12-24')
  OR (tier = 'business_team' AND tool_id = (SELECT id FROM tools WHERE domain = 'box.com')
    AND trains_by_default IS 'no'
    AND opt_out_available IS 'not_applicable'
    AND opt_out_method IS NULL
    AND opt_out_url IS NULL
    AND zero_data_retention IS 'unclear'
    AND retention_days IS NULL
    AND retention_note IS NULL
    AND dpa_available IS 'unclear'
    AND dpa_url IS NULL
    AND eu_data_residency IS 'enterprise_only'
    AND source_url IS 'https://support.box.com/hc/en-us/articles/45720614801171-Box-AI-Frequently-Asked-Questions'
    AND last_verified_at IS '2026-12-25'))
) = 32 THEN 'ok' ELSE 'FAIL' END AS result
UNION ALL
SELECT 'free_plan_matches_card' AS check_name, CASE WHEN (
  SELECT COUNT(*) FROM tool_tier_facts f JOIN tools t ON t.id = f.tool_id
  WHERE t.domain IN ('google.com', 'microsoft.com', 'amazon.com', 'atlassian.com', 'cloudflare.com', 'vercel.com', 'netlify.com', 'fly.io', 'render.com', 'railway.com', 'upstash.com', 'clerk.com', 'auth0.com', 'databricks.com', 'harvey.ai', 'hebbia.com', 'dust.tt', 'glean.com', 'synthesia.io', 'heygen.com', 'krisp.ai', 'granola.ai', 'fathom.video', 'tldv.io', 'webflow.com', 'framer.com', 'n8n.io', 'raycast.com', 'box.com') AND t.shared_domain = 0 AND f.tier = 'consumer_free'
    AND t.compliance_status IS NOT CASE
      WHEN f.trains_by_default = 'no' THEN 'compliant'
      WHEN f.trains_by_default = 'yes' AND f.opt_out_available = 'yes' THEN 'compliant_with_caveats'
      WHEN f.trains_by_default = 'yes' THEN 'not_compliant'
      ELSE 'unrated' END
) = 0 THEN 'ok' ELSE 'FAIL' END AS result;

-- Guarded approval of 8 clear-verdict Wave-1 / backlog tools from pending_checks
-- (IDs 264, 265, 273, 280, 283, 286, 309, 311). Approved by Elliot on 2026-12-23.
-- Idempotent: skips any domain already in tools.

INSERT INTO tools (name, domain, compliance_status, data_retention, trains_on_user_data, gdpr_mentioned, opt_out_available, source_urls, verified, summary, shared_domain, auto_published, sourced_from_archive, last_checked_at, last_attempt_at)
SELECT 'Raycast AI', 'raycast.com', 'compliant',
  'Generally, we store Personal Data until it is no longer necessary to provide the Service or until your account is deleted – whichever comes first. When it is no longer necessary to retain your Personal Data, we will delete or anonymise it.',
  0, 0, 0, '["https://www.raycast.com/privacy"]', 1,
  'Policy states: "Where available, we configure AI providers so that inputs and outputs are not used to train their models and are subject to zero data retention."',
  0, 0, 0, strftime('%Y-%m-%dT%H:%M:%fZ','now'), strftime('%Y-%m-%dT%H:%M:%fZ','now')
WHERE NOT EXISTS (SELECT 1 FROM tools WHERE domain = 'raycast.com');

INSERT INTO tools (name, domain, compliance_status, data_retention, trains_on_user_data, gdpr_mentioned, opt_out_available, source_urls, verified, summary, shared_domain, auto_published, sourced_from_archive, last_checked_at, last_attempt_at)
SELECT 'Cohere', 'cohere.com', 'compliant', NULL,
  0, 1, 0, '["https://cohere.com/privacy"]', 1,
  'Policy states: "Cohere does not have access to data processed in connection with the use of Cohere models or products in Private Deployments or Deployments on Third-Party Managed AI services (e.g. on AWS, Azure, or GCP). The data remains within the enterprise customer''s or the third-party cloud provider''s controlled environment and is never accessible to or used by Cohere (for example, we do not train our models on it)."',
  0, 0, 0, strftime('%Y-%m-%dT%H:%M:%fZ','now'), strftime('%Y-%m-%dT%H:%M:%fZ','now')
WHERE NOT EXISTS (SELECT 1 FROM tools WHERE domain = 'cohere.com');

INSERT INTO tools (name, domain, compliance_status, data_retention, trains_on_user_data, gdpr_mentioned, opt_out_available, source_urls, verified, summary, shared_domain, auto_published, sourced_from_archive, last_checked_at, last_attempt_at)
SELECT 'Recraft', 'recraft.ai', 'compliant_with_caveats', NULL,
  1, 1, 1, '["https://www.recraft.ai/legal/privacy"]', 1,
  'Policy states: "We may use such information, including content you submit through our MCP server, to train Recraft''s own proprietary AI models, but you may disallow such use of your information by opting out in your account profile settings."',
  0, 0, 0, strftime('%Y-%m-%dT%H:%M:%fZ','now'), strftime('%Y-%m-%dT%H:%M:%fZ','now')
WHERE NOT EXISTS (SELECT 1 FROM tools WHERE domain = 'recraft.ai');

INSERT INTO tools (name, domain, compliance_status, data_retention, trains_on_user_data, gdpr_mentioned, opt_out_available, source_urls, verified, summary, shared_domain, auto_published, sourced_from_archive, last_checked_at, last_attempt_at)
SELECT 'Rev', 'rev.com', 'compliant',
  'We keep call recordings and transcripts for 12 months unless needed longer to resolve a dispute or comply with law. Pre-account files are permanently deleted within 7 days after upload if not claimed.',
  0, 1, 0, '["https://www.rev.com/legal/privacy"]', 1,
  'Policy states: "We do not permit our AI and communications service providers to use your call recordings, transcripts, or messages to train their own models or for any purpose other than providing services to Rev."',
  0, 0, 0, strftime('%Y-%m-%dT%H:%M:%fZ','now'), strftime('%Y-%m-%dT%H:%M:%fZ','now')
WHERE NOT EXISTS (SELECT 1 FROM tools WHERE domain = 'rev.com');

INSERT INTO tools (name, domain, compliance_status, data_retention, trains_on_user_data, gdpr_mentioned, opt_out_available, source_urls, verified, summary, shared_domain, auto_published, sourced_from_archive, last_checked_at, last_attempt_at)
SELECT 'Teal', 'tealhq.com', 'compliant', NULL,
  0, NULL, 0, '["https://www.tealhq.com/privacy-policy"]', 1,
  'Policy states: "Teal does not use your career content, such as resumes, cover letters, and job descriptions, to train AI models."',
  0, 0, 0, strftime('%Y-%m-%dT%H:%M:%fZ','now'), strftime('%Y-%m-%dT%H:%M:%fZ','now')
WHERE NOT EXISTS (SELECT 1 FROM tools WHERE domain = 'tealhq.com');

INSERT INTO tools (name, domain, compliance_status, data_retention, trains_on_user_data, gdpr_mentioned, opt_out_available, source_urls, verified, summary, shared_domain, auto_published, sourced_from_archive, last_checked_at, last_attempt_at)
SELECT 'Asana AI', 'asana.com', 'compliant_with_caveats', NULL,
  1, 0, 1, '["https://asana.com/terms/privacy-statement"]', 1,
  'Policy states: "When features powered by Asana AI are enabled in your domain, we use metadata related to your domain’s use of Asana to train machine learning models." and "To opt out of data contributions for LLM analysis of usage patterns to improve our products and services, you may change your settings in the Admin Console."',
  0, 0, 0, strftime('%Y-%m-%dT%H:%M:%fZ','now'), strftime('%Y-%m-%dT%H:%M:%fZ','now')
WHERE NOT EXISTS (SELECT 1 FROM tools WHERE domain = 'asana.com');

INSERT INTO tools (name, domain, compliance_status, data_retention, trains_on_user_data, gdpr_mentioned, opt_out_available, source_urls, verified, summary, shared_domain, auto_published, sourced_from_archive, last_checked_at, last_attempt_at)
SELECT 'Retool AI', 'retool.com', 'compliant', NULL,
  0, 1, 0, '["https://docs.retool.com/legal/privacy-policy"]', 1,
  'Policy states: "With respect to Google Workspace APIs, Retool does not retain user data obtained through Google Workspace APIs to develop, improve, or train generalized AI and/or ML models."',
  0, 0, 0, strftime('%Y-%m-%dT%H:%M:%fZ','now'), strftime('%Y-%m-%dT%H:%M:%fZ','now')
WHERE NOT EXISTS (SELECT 1 FROM tools WHERE domain = 'retool.com');

INSERT INTO tools (name, domain, compliance_status, data_retention, trains_on_user_data, gdpr_mentioned, opt_out_available, source_urls, verified, summary, shared_domain, auto_published, sourced_from_archive, last_checked_at, last_attempt_at)
SELECT 'Spellbook', 'spellbook.com', 'compliant',
  'Email content and attachments ingested into Spellbook, and the limited metadata described above, are only retained for the length of time the services are being provided through the Spellbook AI Platform.',
  0, 1, 0, '["https://spellbook.com/legal/privacy-policy"]', 1,
  'Policy states: "Email data is not used for any secondary purpose beyond provision of the Spellbook services and is not used to train generalized AI or machine learning models."',
  0, 0, 0, strftime('%Y-%m-%dT%H:%M:%fZ','now'), strftime('%Y-%m-%dT%H:%M:%fZ','now')
WHERE NOT EXISTS (SELECT 1 FROM tools WHERE domain = 'spellbook.com');

UPDATE pending_checks
SET status = 'approved', updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now')
WHERE id IN (264, 265, 273, 280, 283, 286, 309, 311)
  AND status = 'extracted';

-- 1 Dec 2026: Granola card source_urls only. TARGET: policypeek-db (tools).
-- HELD: run only after Elliot's explicit yes, and after a snapshot of the row:
--   SELECT * FROM tools WHERE domain = 'granola.ai';
-- Changes source_urls only. No verdict, summary, opt_out or last_checked_at change
-- (verdict stays compliant_with_caveats; see README). Guarded on the exact current value,
-- so it is a no-op if the row has already moved on.
SELECT 'before' AS snapshot, domain, compliance_status, source_urls FROM tools WHERE domain = 'granola.ai';
UPDATE tools
SET source_urls = '["https://docs.granola.ai/help-center/policies/privacy-policy", "https://docs.granola.ai/help-center/consent-security-privacy/model-training"]'
WHERE domain = 'granola.ai'
  AND json_array_length(source_urls) = 1
  AND json_extract(source_urls, '$[0]') = 'https://www.granola.ai/privacy';
SELECT 'after' AS snapshot, domain, compliance_status, source_urls FROM tools WHERE domain = 'granola.ai';

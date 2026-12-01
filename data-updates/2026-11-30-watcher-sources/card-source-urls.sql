-- 30 Nov 2026: Windsurf card source_urls only. TARGET: policypeek-db (tools).
-- HELD TWICE: do not run until (1) the Windsurf verdict re-check below is done and
-- (2) Elliot gives an explicit yes. Changes source_urls only: no summary, verdict,
-- opt_out or last_checked_at change. Guarded on the exact current two URLs, so it is a
-- no-op if the row has already moved on. No other card needs a source_url change.
SELECT 'before' AS snapshot, domain, compliance_status, source_urls FROM tools WHERE domain = 'windsurf.com';
UPDATE tools
SET source_urls = '["https://docs.devin.ai/admin/security", "https://cognition.com/legal/privacy-policy"]'
WHERE domain = 'windsurf.com'
  AND json_array_length(source_urls) = 2
  AND json_extract(source_urls, '$[0]') = 'https://windsurf.com/security'
  AND json_extract(source_urls, '$[1]') = 'https://windsurf.com/privacy-policy';
SELECT 'after' AS snapshot, domain, compliance_status, source_urls FROM tools WHERE domain = 'windsurf.com';

-- 1 Dec 2026: Granola re-check + redirect-host fixes for watcher runs on 30 Nov 2026
-- (run-2026-11-30T14-15-23-973Z, T15-38-25-895Z, T19-45-33-770Z).
-- TARGET: the watcher's OWN D1 only (policypeek-watcher / policypeek-watcher-dev).
-- Never policypeek-db. HELD: proposal for Elliot's approval. Not run anywhere remote.
-- Every statement is keyed on exact (tool_slug, policy_url) and is safe to run twice.
-- No sourcing guard is changed: https-only, exact host pin, robots.txt and size/time
-- limits all still apply. extra_hosts only ever lists a host on the vendor's own domain.

SELECT 'before' AS snapshot, id, tool_slug, policy_url, pinned_host, extra_hosts, active FROM watch_targets
WHERE tool_slug IN ('granola.ai','zoom.com','cursor.com','google.com') ORDER BY tool_slug, id;

-- 1. GRANOLA: www.granola.ai/privacy now 302s to docs.granola.ai (flagged in all three
--    30 Nov runs). Watch the canonical docs.granola.ai pages directly, pinned to their own
--    host, and allow www.granola.ai / granola.ai as extra hosts in case the docs bounce
--    back through the marketing site. docs.granola.ai is Granola's own subdomain
--    (registrable domain granola.ai, same as the card's domain).
INSERT OR IGNORE INTO watch_targets (tool_slug, policy_url, pinned_host, extra_hosts, card_status, tool_name, active)
SELECT 'granola.ai', 'https://docs.granola.ai/help-center/policies/privacy-policy', 'docs.granola.ai', '["www.granola.ai","granola.ai"]', card_status, tool_name, 1
FROM watch_targets WHERE tool_slug = 'granola.ai' AND policy_url = 'https://www.granola.ai/privacy';
INSERT OR IGNORE INTO watch_targets (tool_slug, policy_url, pinned_host, extra_hosts, card_status, tool_name, active)
SELECT 'granola.ai', 'https://docs.granola.ai/help-center/consent-security-privacy/model-training', 'docs.granola.ai', '["www.granola.ai","granola.ai"]', card_status, tool_name, 1
FROM watch_targets WHERE tool_slug = 'granola.ai' AND policy_url = 'https://www.granola.ai/privacy';
INSERT OR IGNORE INTO watch_targets (tool_slug, policy_url, pinned_host, extra_hosts, card_status, tool_name, active)
SELECT 'granola.ai', 'https://docs.granola.ai/help-center/consent-security-privacy/security-privacy-data-faqs', 'docs.granola.ai', '["www.granola.ai","granola.ai"]', card_status, tool_name, 1
FROM watch_targets WHERE tool_slug = 'granola.ai' AND policy_url = 'https://www.granola.ai/privacy';
-- Old row: allow the redirect host (as asked) but retire it, so the same privacy policy
-- isn't diffed twice. If it is ever reactivated, the 302 is followed instead of flagged.
UPDATE watch_targets SET extra_hosts = '["docs.granola.ai"]', active = 0
WHERE tool_slug = 'granola.ai' AND policy_url = 'https://www.granola.ai/privacy';

-- 2. ZOOM: both www.zoom.com pages redirect to zoom.us (flagged in all three runs).
--    zoom.us is Zoom Communications' own domain (Zoom's privacy contact is privacy@zoom.us).
UPDATE watch_targets SET extra_hosts = '["zoom.us"]'
WHERE tool_slug = 'zoom.com' AND policy_url IN ('https://www.zoom.com/en/trust/terms/', 'https://www.zoom.com/en/trust/privacy/privacy-statement/');

-- 3. CURSOR: NOT CHANGED. cursor.com/help/security-and-privacy/privacy was 200 on cursor.com
--    at 14:15 and 15:38, then redirected to docs.grok.com at 19:45. grok.com is xAI's
--    domain, not Cursor's (Anysphere), so it fails the "vendor's own domain" rule. Do not
--    allow it. If Elliot overrides after a manual check, the line would be:
-- UPDATE watch_targets SET extra_hosts = '["docs.grok.com"]' WHERE tool_slug = 'cursor.com' AND policy_url = 'https://cursor.com/help/security-and-privacy/privacy';

-- 4. GEMINI (google.com): NOT CHANGED. support.google.com redirected to www.google.com at
--    14:15 and 15:38 but returned 200 on support.google.com at 19:45. www.google.com is
--    Google's own domain, but an intermittent hop there from a help article is most likely
--    a bot/consent/"unusual traffic" interstitial; following it would snapshot that page and
--    raise false changes. The card is shared_domain_unverified, so no verdict depends on it.
--    If Elliot wants it anyway:
-- UPDATE watch_targets SET extra_hosts = '["www.google.com"]' WHERE tool_slug = 'google.com' AND policy_url = 'https://support.google.com/gemini/answer/13594961';

SELECT 'after' AS snapshot, id, tool_slug, policy_url, pinned_host, extra_hosts, active FROM watch_targets
WHERE tool_slug IN ('granola.ai','zoom.com','cursor.com','google.com') ORDER BY tool_slug, id;

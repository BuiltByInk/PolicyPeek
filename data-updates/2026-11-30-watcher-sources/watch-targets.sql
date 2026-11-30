-- 30 Nov 2026: fix source pages that failed watcher run run-2026-11-30T14-15-23-973Z.
-- TARGET: the watcher's OWN D1 only (policypeek-watcher / policypeek-watcher-dev).
-- Never policypeek-db. HELD: proposal for Elliot's approval. Not run anywhere remote.
-- Every statement is keyed on exact (tool_slug, policy_url) and is safe to run twice.
-- No sourcing guard is changed: https-only, exact host pin, robots.txt and size/time
-- limits all still apply. New rows use pinned_host = the URL's own host, extra_hosts NULL.

SELECT 'before' AS snapshot, id, tool_slug, policy_url, pinned_host, extra_hosts, active FROM watch_targets
WHERE tool_slug IN ('freshdesk.com','meshy.ai','midjourney.com','miro.com','otter.ai','perplexity.ai','replit.com','kling.ai','poe.com','windsurf.com','tabnine.com') ORDER BY tool_slug, id;

-- 1. MANUAL CHECK ONLY (active = 0). No alternative official URL on the vendor's own
--    domain carries the card's cited wording, or the only alternatives sit on the same
--    bot-blocked host. A human re-reads these pages; the watcher stops counting failures.
-- 1a. HTTP 403 (bot-blocked)
UPDATE watch_targets SET active = 0 WHERE tool_slug = 'freshdesk.com'  AND policy_url = 'https://www.freshworks.com/terms/supplemental-terms/';
UPDATE watch_targets SET active = 0 WHERE tool_slug = 'meshy.ai'       AND policy_url = 'https://www.meshy.ai/terms-of-use';
UPDATE watch_targets SET active = 0 WHERE tool_slug = 'midjourney.com' AND policy_url = 'https://docs.midjourney.com/hc/en-us/articles/48067080311309-Public-Summary-of-Training-Content';
UPDATE watch_targets SET active = 0 WHERE tool_slug = 'midjourney.com' AND policy_url = 'https://docs.midjourney.com/hc/en-us/articles/42829949256205-AB2013-Documentation';
UPDATE watch_targets SET active = 0 WHERE tool_slug = 'miro.com'       AND policy_url = 'https://help.miro.com/hc/en-us/articles/22874000865554-Miro-AI-quality-improvements';
UPDATE watch_targets SET active = 0 WHERE tool_slug = 'miro.com'       AND policy_url = 'https://help.miro.com/hc/en-us/articles/11277533556626-Miro-AI-Admin-security';
UPDATE watch_targets SET active = 0 WHERE tool_slug = 'otter.ai'       AND policy_url = 'https://help.otter.ai/hc/en-us/articles/25352082563863-Provide-feedback-to-Otter';
UPDATE watch_targets SET active = 0 WHERE tool_slug = 'perplexity.ai'  AND policy_url = 'https://www.perplexity.ai/help-center/en/articles/11564572-data-collection-at-perplexity';
UPDATE watch_targets SET active = 0 WHERE tool_slug = 'perplexity.ai'  AND policy_url = 'https://www.perplexity.ai/help-center/en/articles/10352990-account-settings';
UPDATE watch_targets SET active = 0 WHERE tool_slug = 'replit.com'     AND policy_url = 'https://replit.com/privacy-policy';
-- 1b. JS-rendered (thin after normalise); no static/PDF copy of this document found
UPDATE watch_targets SET active = 0 WHERE tool_slug = 'kling.ai'       AND policy_url = 'https://kling.ai/docs/privacy-policy';
-- 1c. robots.txt disallows our user agent (respected; the Privacy Center is blocked too)
UPDATE watch_targets SET active = 0 WHERE tool_slug = 'poe.com'        AND policy_url = 'https://poe.com/pages/privacy';

-- 2. WINDSURF: both pages now redirect to Cognition. Watch the destination pages
--    directly on their own hosts (no extra_hosts needed: neither redirects further),
--    and retire the redirecting windsurf.com URLs.
--    CARD VERDICT MAY NEED RE-CHECKING (see README); this changes no verdict.
INSERT OR IGNORE INTO watch_targets (tool_slug, policy_url, pinned_host, extra_hosts, card_status, tool_name, active)
SELECT 'windsurf.com', 'https://docs.devin.ai/admin/security', 'docs.devin.ai', NULL, card_status, tool_name, 1
FROM watch_targets WHERE tool_slug = 'windsurf.com' AND policy_url = 'https://windsurf.com/security';
INSERT OR IGNORE INTO watch_targets (tool_slug, policy_url, pinned_host, extra_hosts, card_status, tool_name, active)
SELECT 'windsurf.com', 'https://cognition.com/legal/privacy-policy', 'cognition.com', NULL, card_status, tool_name, 1
FROM watch_targets WHERE tool_slug = 'windsurf.com' AND policy_url = 'https://windsurf.com/privacy-policy';
UPDATE watch_targets SET active = 0 WHERE tool_slug = 'windsurf.com' AND policy_url IN ('https://windsurf.com/security', 'https://windsurf.com/privacy-policy');
-- ALTERNATIVE (not recommended; use INSTEAD of section 2): keep the old URLs and let
-- the watcher follow the redirect by listing the destination host explicitly.
-- UPDATE watch_targets SET extra_hosts = '["docs.devin.ai"]' WHERE tool_slug = 'windsurf.com' AND policy_url = 'https://windsurf.com/security';
-- UPDATE watch_targets SET extra_hosts = '["cognition.com"]' WHERE tool_slug = 'windsurf.com' AND policy_url = 'https://windsurf.com/privacy-policy';

-- 3. TABNINE: no row change. https://docs.tabnine.com/main/welcome/readme/privacy.md
--    passes once the text/markdown code change in this PR is deployed.

SELECT 'after' AS snapshot, id, tool_slug, policy_url, pinned_host, extra_hosts, active FROM watch_targets
WHERE tool_slug IN ('freshdesk.com','meshy.ai','midjourney.com','miro.com','otter.ai','perplexity.ai','replit.com','kling.ai','poe.com','windsurf.com','tabnine.com') ORDER BY tool_slug, id;

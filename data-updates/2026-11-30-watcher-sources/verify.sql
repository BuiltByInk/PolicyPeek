-- Watcher D1, after watch-targets.sql. Expect: 12 manual rows inactive, 2 old Windsurf rows
-- inactive, 2 new Windsurf rows active on their own pinned host, Tabnine untouched.
SELECT 'manual_inactive' AS chk, COUNT(*) AS n, 12 AS expected FROM watch_targets WHERE active = 0 AND tool_slug IN ('freshdesk.com','meshy.ai','midjourney.com','miro.com','otter.ai','perplexity.ai','replit.com','kling.ai','poe.com');
SELECT 'windsurf_old_inactive' AS chk, COUNT(*) AS n, 2 AS expected FROM watch_targets WHERE tool_slug = 'windsurf.com' AND active = 0 AND pinned_host = 'windsurf.com';
SELECT 'windsurf_new_active' AS chk, COUNT(*) AS n, 2 AS expected FROM watch_targets WHERE tool_slug = 'windsurf.com' AND active = 1 AND extra_hosts IS NULL
  AND ((policy_url = 'https://docs.devin.ai/admin/security' AND pinned_host = 'docs.devin.ai') OR (policy_url = 'https://cognition.com/legal/privacy-policy' AND pinned_host = 'cognition.com'));
SELECT 'tabnine_active' AS chk, COUNT(*) AS n, 1 AS expected FROM watch_targets WHERE tool_slug = 'tabnine.com' AND active = 1;
SELECT 'pin_matches_url_host' AS chk, COUNT(*) AS n, 0 AS expected FROM watch_targets WHERE active = 1 AND policy_url NOT LIKE 'https://' || pinned_host || '/%';

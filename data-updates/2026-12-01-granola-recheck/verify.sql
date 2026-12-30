-- Watcher D1, after watch-targets.sql. Each row: n must equal expected.
SELECT 'granola_new_active' AS chk, COUNT(*) AS n, 3 AS expected FROM watch_targets WHERE tool_slug = 'granola.ai' AND active = 1 AND pinned_host = 'docs.granola.ai' AND extra_hosts = '["www.granola.ai","granola.ai"]';
SELECT 'granola_old_retired' AS chk, COUNT(*) AS n, 1 AS expected FROM watch_targets WHERE tool_slug = 'granola.ai' AND policy_url = 'https://www.granola.ai/privacy' AND active = 0 AND extra_hosts = '["docs.granola.ai"]';
SELECT 'zoom_extra_hosts' AS chk, COUNT(*) AS n, 2 AS expected FROM watch_targets WHERE tool_slug = 'zoom.com' AND active = 1 AND extra_hosts = '["zoom.us"]';
SELECT 'cursor_untouched' AS chk, COUNT(*) AS n, 2 AS expected FROM watch_targets WHERE tool_slug = 'cursor.com' AND active = 1 AND extra_hosts IS NULL;
SELECT 'gemini_untouched' AS chk, COUNT(*) AS n, 1 AS expected FROM watch_targets WHERE tool_slug = 'google.com' AND active = 1 AND extra_hosts IS NULL;
SELECT 'no_grok_anywhere' AS chk, COUNT(*) AS n, 0 AS expected FROM watch_targets WHERE extra_hosts LIKE '%grok.com%';
SELECT 'pin_matches_url_host' AS chk, COUNT(*) AS n, 0 AS expected FROM watch_targets WHERE active = 1 AND policy_url NOT LIKE 'https://' || pinned_host || '/%';

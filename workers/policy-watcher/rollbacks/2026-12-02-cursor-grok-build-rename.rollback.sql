-- Rollback for data-updates/2026-12-02-cursor-grok-build-rename/watch-targets.sql. TARGET: policypeek-watcher.
UPDATE watch_targets SET tool_name='Cursor'
WHERE tool_slug='cursor.com' AND tool_name='Grok Build desktop app (formerly Cursor)';
SELECT id, tool_slug, policy_url, tool_name FROM watch_targets WHERE tool_slug='cursor.com' ORDER BY id;

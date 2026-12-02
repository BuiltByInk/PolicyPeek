-- Rollback for data-updates/2026-12-02-cursor-grok-build-rename/watch-targets.sql. TARGET: policypeek-watcher only.
-- Removes the /privacy target that the apply added (it wasn't watched before: targets are seeded from the card's
-- source_urls, which never listed it), turns the help-page target back on, and restores the old name.
DELETE FROM watch_targets WHERE tool_slug='cursor.com' AND policy_url='https://cursor.com/privacy';
UPDATE watch_targets SET active=1
WHERE tool_slug='cursor.com' AND policy_url='https://cursor.com/help/security-and-privacy/privacy' AND active=0;
UPDATE watch_targets SET tool_name='Cursor'
WHERE tool_slug='cursor.com' AND tool_name='Grok Build desktop app (formerly Cursor)';
SELECT id, tool_slug, policy_url, active, tool_name FROM watch_targets WHERE tool_slug='cursor.com' ORDER BY id;

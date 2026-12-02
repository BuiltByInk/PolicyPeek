-- 2 Dec 2026: Cursor -> Grok Build rename, watcher side. TARGET: policypeek-watcher. HELD: run only after rename.sql.
-- Name snapshot only. No policy_url, pinned_host, active or card_status change: both watched URLs are still on
-- cursor.com, and the privacy policy did not move. Keyed on tool_slug and the old name, so a second run changes nothing.
-- Rollback: workers/policy-watcher/rollbacks/2026-12-02-cursor-grok-build-rename.rollback.sql
UPDATE watch_targets SET tool_name='Grok Build desktop app (formerly Cursor)'
WHERE tool_slug='cursor.com' AND tool_name='Cursor';
SELECT id, tool_slug, policy_url, pinned_host, active, card_status, tool_name FROM watch_targets WHERE tool_slug='cursor.com' ORDER BY id;

-- 2 Dec 2026: Cursor -> Grok Build rename, watcher side. TARGET: policypeek-watcher. HELD: run only after rename.sql.
-- Elliot, 2 Dec 2026: cursor.com/help/security-and-privacy/privacy now redirects off cursor.com, so stop watching it.
-- https://cursor.com/data-use (already a target) carries every quoted sentence; keep it. Watch https://cursor.com/privacy too.
-- Result: cursor.com has two active targets, /data-use and /privacy, both pinned to cursor.com. The help-page row is kept
-- with active = 0 (manual check only), the same way the Windsurf URLs were retired, so its history stays.
-- No extra_hosts, and no https, robots, size or timeout limit changes. Idempotent: a second run changes nothing.
-- Rollback: workers/policy-watcher/rollbacks/2026-12-02-cursor-grok-build-rename.rollback.sql
-- 1. Name snapshot.
UPDATE watch_targets SET tool_name='Grok Build desktop app (formerly Cursor)'
WHERE tool_slug='cursor.com' AND tool_name='Cursor';
-- 2. Watch the privacy policy. Copies card_status and tool_name from the existing /data-use row; does nothing if that
--    row is missing (then stop and look) or the privacy target already exists.
INSERT OR IGNORE INTO watch_targets (tool_slug, policy_url, pinned_host, extra_hosts, card_status, tool_name, active)
SELECT 'cursor.com', 'https://cursor.com/privacy', 'cursor.com', NULL, card_status, tool_name, 1
FROM watch_targets WHERE tool_slug='cursor.com' AND policy_url='https://cursor.com/data-use';
-- 3. Retire the redirecting help page, but only once /data-use is an active target, so the card is never left unwatched.
UPDATE watch_targets SET active=0
WHERE tool_slug='cursor.com' AND policy_url='https://cursor.com/help/security-and-privacy/privacy' AND active=1
  AND EXISTS (SELECT 1 FROM watch_targets WHERE tool_slug='cursor.com' AND policy_url='https://cursor.com/data-use' AND active=1);
-- Expect: /data-use active=1, /privacy active=1, /help/... active=0, all three with the new tool_name.
SELECT id, tool_slug, policy_url, pinned_host, active, card_status, tool_name FROM watch_targets WHERE tool_slug='cursor.com' ORDER BY id;

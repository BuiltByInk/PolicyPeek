-- 2 Dec 2026: watcher targets for the v0 re-key. TARGET: the watcher's OWN D1 only (policypeek-watcher). Never policypeek-db.
-- HELD: run only after v0-rekey.sql has been applied. Safe to run twice.
-- 1. Stop watching the vercel.com Privacy Notice for v0 (active = 0; the row and its history stay).
-- 2. Watch v0's own policy under the new slug, pinned to its own host.
-- Rollback: workers/policy-watcher/rollbacks/2026-12-02-v0-rekey-watch-targets.rollback.sql
SELECT 'before' AS snapshot, id, tool_slug, policy_url, pinned_host, card_status, active FROM watch_targets WHERE tool_slug IN ('vercel.com','v0.app') ORDER BY id;
UPDATE watch_targets SET active = 0 WHERE tool_slug = 'vercel.com' AND policy_url = 'https://vercel.com/legal/privacy-notice' AND active = 1;
INSERT OR IGNORE INTO watch_targets (tool_slug, policy_url, pinned_host, extra_hosts, card_status, tool_name, active)
VALUES ('v0.app', 'https://v0.app/policy', 'v0.app', NULL, 'compliant_with_caveats', 'v0', 1);
SELECT 'after' AS snapshot, id, tool_slug, policy_url, pinned_host, card_status, active FROM watch_targets WHERE tool_slug IN ('vercel.com','v0.app') ORDER BY id;

-- Rollback for data-updates/2026-12-01-unclear-stale-recheck/v0-rekey-watch-targets.sql. TARGET: policypeek-watcher only.
DELETE FROM watch_targets WHERE tool_slug = 'v0.app' AND policy_url = 'https://v0.app/policy';
UPDATE watch_targets SET active = 1 WHERE tool_slug = 'vercel.com' AND policy_url = 'https://vercel.com/legal/privacy-notice' AND active = 0;
SELECT id, tool_slug, policy_url, active FROM watch_targets WHERE tool_slug IN ('vercel.com','v0.app') ORDER BY id;

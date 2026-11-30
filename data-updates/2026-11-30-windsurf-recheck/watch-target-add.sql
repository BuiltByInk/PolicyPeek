-- 30 Nov 2026: watcher D1 only (policypeek-watcher). HELD with PR #83's watch-targets.sql; run after it.
-- Adds the Platform Terms of Service, which now carry the Windsurf training/opt-out clause, as a watched target.
-- Pinned to its own host, extra_hosts NULL. All guards unchanged. Safe to run twice.
INSERT OR IGNORE INTO watch_targets (tool_slug, policy_url, pinned_host, extra_hosts, card_status, tool_name, active)
SELECT 'windsurf.com', 'https://cognition.com/legal/platform-terms-of-service', 'cognition.com', NULL, card_status, tool_name, 1
FROM watch_targets WHERE tool_slug = 'windsurf.com' AND policy_url = 'https://docs.devin.ai/admin/security';
SELECT tool_slug, policy_url, pinned_host, active FROM watch_targets WHERE tool_slug = 'windsurf.com' ORDER BY id;

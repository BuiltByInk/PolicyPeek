-- Reverts 2026-12-25-add-watchlist-webhooks.sql. Roll the backend back first.
-- Deletes every saved Teams, Discord and generic webhook, its signing secret and its
-- delivery log. Email and Slack settings, and their log, are not touched.
DROP INDEX IF EXISTS idx_webhook_deliveries_watchlist;
DROP TABLE IF EXISTS webhook_deliveries;
ALTER TABLE watchlists DROP COLUMN webhook_tested_at;
ALTER TABLE watchlists DROP COLUMN webhook_secret;
ALTER TABLE watchlists DROP COLUMN webhook_url;
ALTER TABLE watchlists DROP COLUMN webhook_type;

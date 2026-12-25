-- Lets a watchlist send alerts to Microsoft Teams, Discord or any HTTPS webhook,
-- as well as Slack (25 Dec 2026). TARGET: policypeek-db.
-- NOT APPLIED. Elliot applies it himself, BEFORE deploying the backend that reads it:
--   npx wrangler d1 execute policypeek-db --remote --file=migrations/2026-12-25-add-watchlist-webhooks.sql
--
-- Rules:
--   * Additive only: four nullable columns and one new table. No existing row changes,
--     and the backend that is live now ignores all of it.
--   * A Slack address stays in slack_webhook_url. webhook_type NULL with a
--     slack_webhook_url set means Slack, as before.
--   * webhook_secret is the signing key itself, not a hash: signing a message needs it.
--     The API shows it once and never returns it again.
--   * alert_deliveries only accepts 'email' and 'slack', and SQLite can't change a CHECK
--     without rebuilding the table. The new channels get their own log with the same rules.
-- Rollback: backend/rollbacks/2026-12-25-add-watchlist-webhooks.rollback.sql

ALTER TABLE watchlists ADD COLUMN webhook_type TEXT CHECK (webhook_type IS NULL OR webhook_type IN ('slack', 'teams', 'discord', 'generic'));
ALTER TABLE watchlists ADD COLUMN webhook_url TEXT CHECK (webhook_url IS NULL OR (webhook_url LIKE 'https://%' AND length(webhook_url) <= 2000));
ALTER TABLE watchlists ADD COLUMN webhook_secret TEXT CHECK (webhook_secret IS NULL OR length(webhook_secret) BETWEEN 32 AND 100);
ALTER TABLE watchlists ADD COLUMN webhook_tested_at TEXT;

CREATE TABLE IF NOT EXISTS webhook_deliveries (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  watchlist_id INTEGER NOT NULL REFERENCES watchlists (id) ON DELETE CASCADE,
  alert_type TEXT NOT NULL CHECK (alert_type IN ('change_alert', 'monthly_all_clear')),
  ref_key TEXT NOT NULL CHECK (length(ref_key) BETWEEN 1 AND 120),
  channel TEXT NOT NULL CHECK (channel IN ('teams', 'discord', 'generic')),
  status TEXT NOT NULL CHECK (status IN ('sent', 'failed')),
  error_note TEXT CHECK (error_note IS NULL OR length(error_note) <= 500),
  sent_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  UNIQUE (watchlist_id, alert_type, ref_key, channel)
);

CREATE INDEX IF NOT EXISTS idx_webhook_deliveries_watchlist ON webhook_deliveries (watchlist_id, sent_at);

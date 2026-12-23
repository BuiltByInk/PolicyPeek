-- Adds alert_deliveries (22 Dec 2026): idempotent delivery log for paid
-- watchlist change alerts (Email & Slack) and monthly "All-Clear" attestations.
-- TARGET: policypeek-db.
-- NOT APPLIED. Elliot applies it himself when approving the PR:
--   npx wrangler d1 execute policypeek-db --remote --file=migrations/2026-12-22-add-alert-deliveries.sql
--
-- Rollback: backend/rollbacks/2026-12-22-add-alert-deliveries.rollback.sql

CREATE TABLE IF NOT EXISTS alert_deliveries (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  watchlist_id INTEGER NOT NULL REFERENCES watchlists (id) ON DELETE CASCADE,
  alert_type TEXT NOT NULL CHECK (alert_type IN ('change_alert', 'monthly_all_clear')),
  ref_key TEXT NOT NULL CHECK (length(ref_key) BETWEEN 1 AND 120),
  channel TEXT NOT NULL CHECK (channel IN ('email', 'slack')),
  status TEXT NOT NULL CHECK (status IN ('sent', 'failed')),
  error_note TEXT CHECK (error_note IS NULL OR length(error_note) <= 500),
  sent_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  UNIQUE (watchlist_id, alert_type, ref_key, channel)
);

CREATE INDEX IF NOT EXISTS idx_alert_deliveries_watchlist ON alert_deliveries (watchlist_id, sent_at);

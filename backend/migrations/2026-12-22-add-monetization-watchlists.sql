-- Adds monetization, passwordless auth, and watchlist tables (22 Dec 2026).
-- TARGET: PolicyPeek (policypeek-db).
-- NOT APPLIED automatically. Elliot applies it when approving the PR:
--   npx wrangler d1 execute policypeek-db --remote --file=migrations/2026-12-22-add-monetization-watchlists.sql
--
-- Security & Architecture notes:
--   * Additive only: creates 6 new tables and 4 indexes; never alters existing tables.
--   * Auth tokens (magic_links.token_hash, sessions.token_hash) store SHA-256 hex
--     digests only — never plaintext tokens.
--   * stripe_events tracks processed Stripe webhook event IDs for idempotency.
-- Rollback: backend/rollbacks/2026-12-22-add-monetization-watchlists.rollback.sql

CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  stripe_customer_id TEXT UNIQUE,
  plan TEXT NOT NULL DEFAULT 'free' CHECK (plan IN ('free', 'starter', 'pro')),
  subscription_status TEXT NOT NULL DEFAULT 'inactive' CHECK (subscription_status IN ('inactive', 'trialing', 'active', 'past_due', 'canceled')),
  stripe_subscription_id TEXT UNIQUE,
  current_period_end TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS magic_links (
  token_hash TEXT PRIMARY KEY,
  email TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  used_at TEXT,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS sessions (
  token_hash TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS watchlists (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name TEXT NOT NULL CHECK (length(name) BETWEEN 1 AND 120),
  alert_email TEXT,
  slack_webhook_url TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS watchlist_items (
  watchlist_id TEXT NOT NULL REFERENCES watchlists(id) ON DELETE CASCADE,
  tool_domain TEXT NOT NULL CHECK (length(tool_domain) BETWEEN 3 AND 253),
  added_at TEXT NOT NULL,
  PRIMARY KEY (watchlist_id, tool_domain)
);

CREATE TABLE IF NOT EXISTS stripe_events (
  event_id TEXT PRIMARY KEY,
  event_type TEXT NOT NULL,
  processed_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_magic_links_email ON magic_links (email);
CREATE INDEX IF NOT EXISTS idx_sessions_user_id ON sessions (user_id);
CREATE INDEX IF NOT EXISTS idx_watchlists_user_id ON watchlists (user_id);
CREATE INDEX IF NOT EXISTS idx_watchlist_items_tool_domain ON watchlist_items (tool_domain);

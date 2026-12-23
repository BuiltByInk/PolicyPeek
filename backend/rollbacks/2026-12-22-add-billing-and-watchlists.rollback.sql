-- Rollback for backend/migrations/2026-12-22-add-billing-and-watchlists.sql
-- Drops the six billing/auth/watchlist tables in reverse dependency order.
-- Existing catalog, changelog, and challenge_log tables are untouched.

DROP TABLE IF EXISTS stripe_webhook_events;
DROP TABLE IF EXISTS watchlist_items;
DROP TABLE IF EXISTS watchlists;
DROP TABLE IF EXISTS sessions;
DROP TABLE IF EXISTS magic_link_tokens;
DROP TABLE IF EXISTS users;

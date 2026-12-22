-- Rollback for migrations/2026-12-22-add-monetization-watchlists.sql.
-- TARGET: PolicyPeek (policypeek-db).
-- Drops all added indexes and tables in reverse dependency order.

DROP INDEX IF EXISTS idx_watchlist_items_tool_domain;
DROP INDEX IF EXISTS idx_watchlists_user_id;
DROP INDEX IF EXISTS idx_sessions_user_id;
DROP INDEX IF EXISTS idx_magic_links_email;

DROP TABLE IF EXISTS stripe_events;
DROP TABLE IF EXISTS watchlist_items;
DROP TABLE IF EXISTS watchlists;
DROP TABLE IF EXISTS sessions;
DROP TABLE IF EXISTS magic_links;
DROP TABLE IF EXISTS users;

-- Adds unknown_tool_demand (24 Dec 2026): how often /v2/lookup and /v2/audit were
-- asked about a domain the catalog doesn't have, so weekly triage can add the
-- most-wanted tools first.
-- NOT APPLIED. Elliot applies it by hand, before or after the backend deploy:
-- without the table nothing is counted and the public API answers as before.
--
--   * No personal data: a registrable domain (acme.com, never jira.acme.com), a
--     count and two dates (YYYY-MM-DD). No IP, user, key, full URL or query string.
--   * src/v2/unknownDemand.ts caps the number of rows and deletes stale ones.
-- Rollback: backend/rollbacks/2026-12-24-add-unknown-tool-demand.rollback.sql
CREATE TABLE IF NOT EXISTS unknown_tool_demand (
  domain TEXT PRIMARY KEY,
  hit_count INTEGER NOT NULL DEFAULT 1,
  first_seen_at TEXT NOT NULL,
  last_seen_at TEXT NOT NULL
);

-- Rollback for 2026-11-29-clarify-emails.sql (OUTREACH_DB / policypeek-outreach).
-- Drops only the clarify_* tables. Leaves `suppressions` alone: the
-- policypeek-outreach Worker owns it and it may hold stops from either sender.
-- Export clarify_confirmations first if any rows matter:
--   npx wrangler d1 execute policypeek-outreach --remote --json --command "SELECT * FROM clarify_confirmations"
DROP INDEX IF EXISTS clarify_send_day;
DROP INDEX IF EXISTS clarify_send_once;
DROP TABLE IF EXISTS clarify_send_log;
DROP TABLE IF EXISTS clarify_confirmations;
DROP TABLE IF EXISTS clarify_verdict_reapprovals;
DROP TABLE IF EXISTS clarify_queue;

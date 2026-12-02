-- Rollback for migrations/2026-12-02-add-challenge-log.sql. TARGET: policypeek-db.
-- Drops only challenge_log and its index. This deletes every logged challenge:
-- export them first (GET /v1/admin/challenge-log?format=csv) if you want a copy.
DROP INDEX IF EXISTS idx_challenge_log_tool_key;
DROP TABLE IF EXISTS challenge_log;

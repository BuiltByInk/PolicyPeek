-- Reverts 2026-12-02-add-challenge-log.sql. Drops only challenge_log (and its
-- index); tools, verdicts and every other table are untouched. This deletes
-- every entry Elliot has made: export them first (GET /v1/admin/challenges)
-- if they should be kept.
DROP INDEX IF EXISTS idx_challenge_log_tool_key;
DROP TABLE IF EXISTS challenge_log;

-- Reverts 0006_run_alerts.sql on policypeek-watcher. Roll the worker back to a
-- version that doesn't write runs.source/errors/alert_sent_at FIRST, or its
-- runs INSERT fails.
ALTER TABLE runs DROP COLUMN alert_sent_at;
ALTER TABLE runs DROP COLUMN errors;
ALTER TABLE runs DROP COLUMN source;

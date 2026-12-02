-- Run failure alerts (2 Dec 2026). Own D1 only: policypeek-watcher.
-- Never policypeek-db. NOT applied to any remote database yet.
--
-- Requires 0001_watcher.sql (runs table). Touches only runs.
--
-- source: 'cron' or 'manual'. Only cron runs send a failure email after they
--   finish. NULL on rows written before this migration.
-- errors: newline-separated "host: Error: message" lines, one per queue message
--   that threw on its last attempt. NULL when nothing threw.
-- alert_sent_at: set when the failure email for this run was sent, so a run is
--   emailed at most once even when two hosts finish at the same moment.
--
-- MUST be applied before the new watcher code is deployed: enqueueRun's INSERT
-- names the source column and would fail without it.
ALTER TABLE runs ADD COLUMN source TEXT;
ALTER TABLE runs ADD COLUMN errors TEXT;
ALTER TABLE runs ADD COLUMN alert_sent_at TEXT;

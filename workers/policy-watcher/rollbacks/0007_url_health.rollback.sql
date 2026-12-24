-- Reverts 0007_url_health.sql on policypeek-watcher. Drops only the two tables it
-- added, including any alert history, so export url_health_alert first if you
-- want to keep it. Safe in either order with a worker rollback: newer code
-- without these tables logs url_health_failed and carries on.
DROP INDEX IF EXISTS uq_url_health_alert_open;
DROP TABLE IF EXISTS url_health_alert;
DROP TABLE IF EXISTS url_health;

-- Reverts 0003_public_change_history.sql on policypeek-watcher. The gate never
-- reads these columns, so dropping them doesn't affect it. Re-export the
-- (then empty) public history afterwards: node scripts/export-policy-changes.mjs
DROP VIEW IF EXISTS v_public_change_history;
ALTER TABLE change_log DROP COLUMN approved_at;
ALTER TABLE change_log DROP COLUMN verdict_after;
ALTER TABLE change_log DROP COLUMN verdict_before;
ALTER TABLE change_log DROP COLUMN new_excerpt;
ALTER TABLE change_log DROP COLUMN old_excerpt;
ALTER TABLE change_log DROP COLUMN change_id;

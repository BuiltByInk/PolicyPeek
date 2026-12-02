-- Reverts 0005_snapshot_raw_copy.sql on policypeek-watcher. Roll the worker back
-- to a version that doesn't write raw_r2_key FIRST, or its snapshot INSERT fails.
-- The raw R2 objects (snapshots/<slug>/<url_hash>/raw/...) are left in place;
-- dropping the column only loses the row -> object link.
ALTER TABLE snapshots DROP COLUMN raw_r2_key;

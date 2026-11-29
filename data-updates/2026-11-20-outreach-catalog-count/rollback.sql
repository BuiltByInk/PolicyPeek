-- Roll back the catalog_tools_count update: 70 -> 69. policypeek-outreach ONLY.
-- Guarded: changes the row only while it still reads '70' (a later successful refresh may
-- legitimately have written 70 or more, then do NOT roll back without checking).
UPDATE outreach_settings SET value = '69' WHERE key = 'catalog_tools_count' AND value = '70';
SELECT 'after_rollback' AS snapshot, key, value FROM outreach_settings WHERE key = 'catalog_tools_count';

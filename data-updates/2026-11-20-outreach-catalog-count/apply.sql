-- 29 Nov 2026: refresh outreach_settings.catalog_tools_count 69 -> 70. policypeek-outreach ONLY.
-- PREPARED, NOT RUN. Needs Jump/Elliot's go-ahead. Run with:
--   npx wrangler d1 execute policypeek-outreach --remote --env production -c outreach/wrangler.jsonc --file ../data-updates/2026-11-20-outreach-catalog-count/apply.sql   (from workers/)
-- Why 70: refresh-verdicts.ts writes tools.length of its export (SELECT ... FROM tools, ALL rows of
-- policypeek-db, not_ai_tool included) and loader.ts validateExport refuses an export shorter than
-- max(MIN_CATALOG_TOOLS=66, this value). policypeek-db has 70 rows on 29 Nov (69 rated + hancocyber;
-- Miro is live). Live value read-only on 29 Nov: '69'.
-- NOT required for sends: 70 >= 69 already passes, the next successful refresh writes 70 itself.
-- Guarded: changes the row only while it still reads '69'.
SELECT 'before' AS snapshot, key, value FROM outreach_settings WHERE key = 'catalog_tools_count';
UPDATE outreach_settings SET value = '70' WHERE key = 'catalog_tools_count' AND value = '69';
SELECT 'after' AS snapshot, key, value FROM outreach_settings WHERE key = 'catalog_tools_count';

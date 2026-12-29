-- Read-only. Run straight after apply.sql, on policypeek-watcher. Both results must be 'ok'.
SELECT 'canva_pages_off' AS check_name, CASE WHEN (
  SELECT COUNT(*) FROM watch_targets WHERE tool_slug = 'canva.com' AND active = 0
    AND policy_url IN ('https://www.canva.com/trust/privacy/', 'https://www.canva.com/policies/ai-product-terms/')
) = 2 THEN 'ok' ELSE 'FAIL' END AS result;
SELECT 'no_canva_page_on' AS check_name, CASE WHEN (
  SELECT COUNT(*) FROM watch_targets WHERE tool_slug = 'canva.com' AND active = 1
) = 0 THEN 'ok' ELSE 'FAIL' END AS result;

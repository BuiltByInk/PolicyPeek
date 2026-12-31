-- Read-only. Run straight after apply.sql, on policypeek-watcher. The result must be 'ok'.
SELECT 'unreadable_pages_off' AS check_name, CASE WHEN (
  SELECT COUNT(*) FROM watch_targets WHERE active = 0 AND policy_url IN (
    'https://www.craft.do/terms',
    'https://platform.minimax.io/protocol/privacy-policy',
    'https://gamma.app/terms',
    'https://help.quillbot.com/hc/en-us/articles/360056530894-How-does-Quillbot-use-my-data',
    'https://support.zendesk.com/hc/en-us/articles/4408831944730-Supplemental-terms-Zendesk-s-service-specific-terms',
    'https://support.zendesk.com/hc/en-us/articles/5729714731290-Zendesk-AI-Data-Use-Information'
  ) AND tool_slug IN ('craft.do', 'minimax.io', 'gamma.app', 'quillbot.com', 'zendesk.com')
) = 6 THEN 'ok' ELSE 'FAIL' END AS result;

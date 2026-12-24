-- Read-only. Run after apply.sql on policypeek-db. Every result must be 'ok'.
SELECT 'four tools are free, each with a quote, link and date' AS "check",
  CASE WHEN COUNT(*) = 4 THEN 'ok' ELSE 'FAIL' END AS result
FROM tool_policy_facts f JOIN tools t ON t.id = f.tool_id
WHERE t.domain IN ('openai.com', 'figma.com', 'jetbrains.com', 'meshy.ai') AND f.opt_out_available_on = 'free'
  AND length(json_extract(f.evidence, '$.opt_out_available_on.quote')) > 0
  AND json_extract(f.evidence, '$.opt_out_available_on.url[0]') LIKE 'https://%'
  AND json_extract(f.evidence, '$.opt_out_available_on.checked') = f.last_verified_at
  AND json_extract(f.evidence, '$.opt_out_available_on.origin') = 'consistency-cleanup-2026-12-24:catalog-summary-quote'
UNION ALL
SELECT 'their verdicts are unchanged', CASE WHEN COUNT(*) = 4 THEN 'ok' ELSE 'FAIL' END
FROM tools WHERE domain IN ('openai.com', 'figma.com', 'jetbrains.com', 'meshy.ai')
  AND compliance_status = 'compliant_with_caveats' AND trains_on_user_data = 1 AND opt_out_available = 1
UNION ALL
SELECT 'the other 17 are still unclear', CASE WHEN COUNT(*) = 17 THEN 'ok' ELSE 'FAIL' END
FROM tool_policy_facts f JOIN tools t ON t.id = f.tool_id
WHERE f.opt_out_available_on = 'unclear' AND t.domain IN ('asana.com', 'claude.com', 'deepseek.com', 'elevenlabs.io', 'freshdesk.com', 'granola.ai', 'heygen.com', 'hubspot.com', 'intercom.com', 'kimi.com', 'kling.ai', 'mistral.ai', 'otter.ai', 'photoroom.com', 'recraft.ai', 'slack.com', 'zendesk.com');

-- Read-only verification for data-updates/2026-12-22-optout-availability-triage/apply.sql.
-- TARGET: policypeek-db. Every assertion row must say 'ok'.

SELECT CASE
  WHEN (
    SELECT COUNT(*)
    FROM tool_policy_facts f
    JOIN tools t ON t.id = f.tool_id
    WHERE t.domain IN ('openai.com', 'figma.com', 'granola.ai', 'meshy.ai', 'jetbrains.com', 'claude.com', 'kimi.com', 'mistral.ai', 'kling.ai', 'photoroom.com')
      AND f.trains_by_default = 'yes'
      AND f.opt_out_available_on = 'free'
      AND json_valid(f.evidence) = 1
      AND json_extract(f.evidence, '$.opt_out_available_on.quote') IS NOT NULL
      AND json_array_length(json_extract(f.evidence, '$.opt_out_available_on.url')) >= 1
      AND json_extract(f.evidence, '$.opt_out_available_on.checked') GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]'
  ) = 10
  THEN 'ok'
  ELSE 'FAIL'
END AS ten_tools_updated_with_evidence;

SELECT CASE
  WHEN (
    SELECT COUNT(*)
    FROM tools
    WHERE domain IN ('openai.com', 'figma.com', 'granola.ai', 'meshy.ai', 'jetbrains.com', 'claude.com', 'kimi.com', 'mistral.ai', 'kling.ai', 'photoroom.com')
      AND compliance_status = 'compliant_with_caveats'
      AND trains_on_user_data = 1
      AND opt_out_available = 1
  ) = 10
  THEN 'ok'
  ELSE 'FAIL'
END AS tools_verdicts_unchanged;

SELECT CASE
  WHEN (
    SELECT COUNT(*)
    FROM tool_policy_facts f
    JOIN tools t ON t.id = f.tool_id
    WHERE t.domain IN ('elevenlabs.io', 'intercom.com', 'zendesk.com', 'deepseek.com', 'freshdesk.com', 'heygen.com', 'hubspot.com', 'otter.ai', 'slack.com')
      AND f.opt_out_available_on = 'unclear'
  ) = 9
  THEN 'ok'
  ELSE 'FAIL'
END AS audited_unclear_tools_kept_unclear;

SELECT CASE
  WHEN (
    SELECT COUNT(*)
    FROM tool_policy_facts f
    JOIN tools t ON t.id = f.tool_id
    WHERE t.domain IN ('openai.com', 'figma.com', 'granola.ai', 'meshy.ai', 'jetbrains.com', 'claude.com', 'kimi.com', 'mistral.ai', 'kling.ai', 'photoroom.com')
      AND f.opt_out_available_on = 'unclear'
  ) = 0
  THEN 'ok'
  ELSE 'FAIL'
END AS no_target_tools_remain_unclear;

SELECT 'opt_out_available_on_counts' AS k, opt_out_available_on, COUNT(*) AS n
FROM tool_policy_facts
GROUP BY opt_out_available_on
ORDER BY opt_out_available_on;

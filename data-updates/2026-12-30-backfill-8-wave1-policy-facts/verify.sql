SELECT CASE WHEN COUNT(*) = 8 THEN 'ok' ELSE 'FAIL: expected 8, got ' || COUNT(*) END AS status
FROM tool_policy_facts f JOIN tools t ON t.id = f.tool_id
WHERE t.domain IN ('apollo.io', 'asana.com', 'read.ai', 'recraft.ai', 'rev.com', 'spellbook.com', 'tealhq.com', 'wordtune.com');

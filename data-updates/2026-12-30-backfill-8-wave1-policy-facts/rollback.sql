DELETE FROM tool_policy_facts WHERE tool_id IN (SELECT id FROM tools WHERE domain IN ('apollo.io', 'asana.com', 'read.ai', 'recraft.ai', 'rev.com', 'spellbook.com', 'tealhq.com', 'wordtune.com'));

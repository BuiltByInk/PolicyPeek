-- Undoes apply.sql on policypeek-db. Touches only values that apply.sql wrote (matched
-- by origin), so it is safe to run twice, or if apply.sql stopped at its guard.
UPDATE tool_policy_facts SET
  opt_out_available_on = 'unclear',
  evidence = json_remove(evidence, '$.opt_out_available_on'),
  updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
WHERE opt_out_available_on = 'free'
  AND json_extract(evidence, '$.opt_out_available_on.origin') = 'consistency-cleanup-2026-12-24:catalog-summary-quote'
  AND tool_id IN (SELECT id FROM tools WHERE domain IN ('openai.com', 'figma.com', 'jetbrains.com', 'meshy.ai'));

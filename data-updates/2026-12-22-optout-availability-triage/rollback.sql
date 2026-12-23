-- Rollback for data-updates/2026-12-22-optout-availability-triage/apply.sql.
-- TARGET: policypeek-db. Restores opt_out_available_on='unclear' and removes $.opt_out_available_on
-- from evidence for the 10 tools, guarded on the exact post-apply state so re-running is a no-op.

SELECT 'before_rollback' AS snapshot, t.domain, f.opt_out_available_on, f.last_verified_at
FROM tool_policy_facts f
JOIN tools t ON t.id = f.tool_id
WHERE t.domain IN ('openai.com', 'figma.com', 'granola.ai', 'meshy.ai', 'jetbrains.com', 'claude.com', 'kimi.com', 'mistral.ai', 'kling.ai', 'photoroom.com')
ORDER BY t.domain;

UPDATE tool_policy_facts SET
  opt_out_available_on = 'unclear',
  evidence = json_remove(evidence, '$.opt_out_available_on'),
  updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
WHERE tool_id = (SELECT id FROM tools WHERE domain = 'openai.com')
  AND opt_out_available_on = 'free'
  AND last_verified_at = '2026-10-28'
  AND json_extract(evidence, '$.opt_out_available_on.origin') = 'catalog-summary-quote';

UPDATE tool_policy_facts SET
  opt_out_available_on = 'unclear',
  evidence = json_remove(evidence, '$.opt_out_available_on'),
  updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
WHERE tool_id = (SELECT id FROM tools WHERE domain = 'figma.com')
  AND opt_out_available_on = 'free'
  AND last_verified_at = '2026-11-04'
  AND json_extract(evidence, '$.opt_out_available_on.origin') = 'catalog-summary-quote';

UPDATE tool_policy_facts SET
  opt_out_available_on = 'unclear',
  evidence = json_remove(evidence, '$.opt_out_available_on'),
  updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
WHERE tool_id = (SELECT id FROM tools WHERE domain = 'granola.ai')
  AND opt_out_available_on = 'free'
  AND last_verified_at = '2026-12-02'
  AND json_extract(evidence, '$.opt_out_available_on.origin') = 'web-fetch-2026-12-02';

UPDATE tool_policy_facts SET
  opt_out_available_on = 'unclear',
  evidence = json_remove(evidence, '$.opt_out_available_on'),
  updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
WHERE tool_id = (SELECT id FROM tools WHERE domain = 'meshy.ai')
  AND opt_out_available_on = 'free'
  AND last_verified_at = '2026-11-10'
  AND json_extract(evidence, '$.opt_out_available_on.origin') = 'catalog-summary-quote';

UPDATE tool_policy_facts SET
  opt_out_available_on = 'unclear',
  evidence = json_remove(evidence, '$.opt_out_available_on'),
  updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
WHERE tool_id = (SELECT id FROM tools WHERE domain = 'jetbrains.com')
  AND opt_out_available_on = 'free'
  AND last_verified_at = '2026-10-28'
  AND json_extract(evidence, '$.opt_out_available_on.origin') = 'catalog-summary-quote';

UPDATE tool_policy_facts SET
  opt_out_available_on = 'unclear',
  evidence = json_remove(evidence, '$.opt_out_available_on'),
  updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
WHERE tool_id = (SELECT id FROM tools WHERE domain = 'claude.com')
  AND opt_out_available_on = 'free'
  AND last_verified_at = '2026-10-28'
  AND json_extract(evidence, '$.opt_out_available_on.origin') = 'web-fetch-2026-12-23';

UPDATE tool_policy_facts SET
  opt_out_available_on = 'unclear',
  evidence = json_remove(evidence, '$.opt_out_available_on'),
  updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
WHERE tool_id = (SELECT id FROM tools WHERE domain = 'kimi.com')
  AND opt_out_available_on = 'free'
  AND last_verified_at = '2026-10-24'
  AND json_extract(evidence, '$.opt_out_available_on.origin') = 'd1-raw:pending_checks#114';

UPDATE tool_policy_facts SET
  opt_out_available_on = 'unclear',
  evidence = json_remove(evidence, '$.opt_out_available_on'),
  updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
WHERE tool_id = (SELECT id FROM tools WHERE domain = 'mistral.ai')
  AND opt_out_available_on = 'free'
  AND last_verified_at = '2026-10-24'
  AND json_extract(evidence, '$.opt_out_available_on.origin') = 'catalog-summary-quote';

UPDATE tool_policy_facts SET
  opt_out_available_on = 'unclear',
  evidence = json_remove(evidence, '$.opt_out_available_on'),
  updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
WHERE tool_id = (SELECT id FROM tools WHERE domain = 'kling.ai')
  AND opt_out_available_on = 'free'
  AND last_verified_at = '2026-11-10'
  AND json_extract(evidence, '$.opt_out_available_on.origin') = 'web-fetch-2026-12-23';

UPDATE tool_policy_facts SET
  opt_out_available_on = 'unclear',
  evidence = json_remove(evidence, '$.opt_out_available_on'),
  updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
WHERE tool_id = (SELECT id FROM tools WHERE domain = 'photoroom.com')
  AND opt_out_available_on = 'free'
  AND last_verified_at = '2026-10-24'
  AND json_extract(evidence, '$.opt_out_available_on.origin') = 'web-fetch-2026-12-23';

SELECT 'after_rollback' AS snapshot, t.domain, f.opt_out_available_on, json_extract(f.evidence, '$.opt_out_available_on') AS ev_removed
FROM tool_policy_facts f
JOIN tools t ON t.id = f.tool_id
WHERE t.domain IN ('openai.com', 'figma.com', 'granola.ai', 'meshy.ai', 'jetbrains.com', 'claude.com', 'kimi.com', 'mistral.ai', 'kling.ai', 'photoroom.com')
ORDER BY t.domain;

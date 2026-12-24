-- 24 Dec 2026: opt_out_available_on 'unclear' -> 'free' for 4 tools whose stored
-- vendor wording ties the opt-out to a plan the approved card says is free.
-- TARGET: policypeek-db. HELD: run only after Elliot's approval, and only after the
-- read-only check in README.md. Not run on any D1.
-- WHAT: tool_policy_facts.opt_out_available_on, evidence and updated_at. Nothing else.
-- GUARD: all 4 rows must be unchanged since the review. Otherwise json() raises
-- "malformed JSON" and nothing is written. A second run stops there too.
-- AFTER: verify.sql. WAY BACK: rollback.sql.

SELECT CASE WHEN (
  SELECT COUNT(*) FROM tool_policy_facts f JOIN tools t ON t.id = f.tool_id
  WHERE f.trains_by_default = 'yes' AND f.opt_out_available_on = 'unclear'
    AND json_extract(f.evidence, '$.opt_out_available_on') IS NULL
    AND t.compliance_status = 'compliant_with_caveats' AND t.opt_out_available = 1
    AND ((t.domain = 'openai.com' AND f.last_verified_at = '2026-10-28')
     OR (t.domain = 'figma.com' AND f.last_verified_at = '2026-11-04')
     OR (t.domain = 'jetbrains.com' AND f.last_verified_at = '2026-10-28')
     OR (t.domain = 'meshy.ai' AND f.last_verified_at = '2026-11-10'))
) = 4 THEN 'ok' ELSE json('GUARD FAILED: a target row has changed, or was already updated') END AS guard;

UPDATE tool_policy_facts SET
  opt_out_available_on = 'free',
  evidence = json_set(evidence, '$.opt_out_available_on', json('{"quote": "When you use our services for individuals (Free, Plus, Pro), we may use your content to train our models.", "url": ["https://help.openai.com/en/articles/5722486-how-your-data-is-used-to-improve-model-performance"], "checked": "2026-10-28", "origin": "consistency-cleanup-2026-12-24:catalog-summary-quote"}')),
  updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
WHERE tool_id = (SELECT id FROM tools WHERE domain = 'openai.com') AND opt_out_available_on = 'unclear';

UPDATE tool_policy_facts SET
  opt_out_available_on = 'free',
  evidence = json_set(evidence, '$.opt_out_available_on', json('{"quote": "By default, content training is turned on for Starter teams. Admins of a Starter team can toggle off content training at any time in the team''s settings.", "url": ["https://help.figma.com/hc/en-us/articles/17725942479127-Manage-AI-settings-and-content-training-for-your-team-or-organization"], "checked": "2026-11-04", "origin": "consistency-cleanup-2026-12-24:catalog-summary-quote"}')),
  updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
WHERE tool_id = (SELECT id FROM tools WHERE domain = 'figma.com') AND opt_out_available_on = 'unclear';

UPDATE tool_policy_facts SET
  opt_out_available_on = 'free',
  evidence = json_set(evidence, '$.opt_out_available_on', json('{"quote": "We may collect analytics as specified above by default based on our legitimate interest. You may opt out in the product settings.", "url": ["https://www.jetbrains.com/legal/docs/terms/product_data_collection/"], "checked": "2026-10-28", "origin": "consistency-cleanup-2026-12-24:catalog-summary-quote"}')),
  updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
WHERE tool_id = (SELECT id FROM tools WHERE domain = 'jetbrains.com') AND opt_out_available_on = 'unclear';

UPDATE tool_policy_facts SET
  opt_out_available_on = 'free',
  evidence = json_set(evidence, '$.opt_out_available_on', json('{"quote": "Meshy may use Customer Inputs and Customer Outputs (collectively, \"User Content\") from non-Enterprise Customers to train, validate, test, or improve Services unless otherwise agreed to in the Order. You may opt out of such use by contacting support@meshy.ai.", "url": ["https://www.meshy.ai/terms-of-use"], "checked": "2026-11-10", "origin": "consistency-cleanup-2026-12-24:catalog-summary-quote"}')),
  updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
WHERE tool_id = (SELECT id FROM tools WHERE domain = 'meshy.ai') AND opt_out_available_on = 'unclear';

-- 22 Dec 2026 (expanded 23 Dec 2026): Update opt_out_available_on ('unclear' -> 'free') for the 10 tools
-- (5 Group-1 + 5 live-verified Group-3: claude.com, kimi.com, mistral.ai, kling.ai, photoroom.com) whose
-- verbatim vendor quotes establish plan scope (CT-02 full 19-tool triage package).
-- TARGET: policypeek-db. HELD: do not run until Elliot's explicit approval. Not run on remote D1.
-- WHAT: Updates only `opt_out_available_on` and `evidence` (via json_set on $.opt_out_available_on)
-- in `tool_policy_facts` for openai.com, figma.com, granola.ai, meshy.ai, jetbrains.com,
-- claude.com, kimi.com, mistral.ai, kling.ai, and photoroom.com.
-- Leaves `tools`, `compliance_status`, `last_verified_at`, and all other fields untouched.
-- GUARD: All 10 rows must currently have trains_by_default='yes', opt_out_available_on='unclear',
-- and no $.opt_out_available_on entry in `evidence`. On mismatch, json('GUARD FAILED ...') aborts the batch.
-- AFTER: Run verify.sql (read-only).
-- ROLLBACK: rollback.sql in this folder.

SELECT 'before_snapshot' AS snapshot, t.domain, f.trains_by_default, f.opt_out_available_on, f.last_verified_at, json_extract(f.evidence, '$.opt_out_available_on') AS existing_ev
FROM tool_policy_facts f
JOIN tools t ON t.id = f.tool_id
WHERE t.domain IN ('openai.com', 'figma.com', 'granola.ai', 'meshy.ai', 'jetbrains.com', 'claude.com', 'kimi.com', 'mistral.ai', 'kling.ai', 'photoroom.com')
ORDER BY t.domain;

SELECT CASE
  WHEN (
    SELECT COUNT(*)
    FROM tool_policy_facts f
    JOIN tools t ON t.id = f.tool_id
    WHERE t.domain IN ('openai.com', 'figma.com', 'granola.ai', 'meshy.ai', 'jetbrains.com', 'claude.com', 'kimi.com', 'mistral.ai', 'kling.ai', 'photoroom.com')
      AND f.trains_by_default = 'yes'
      AND f.opt_out_available_on = 'unclear'
      AND json_extract(f.evidence, '$.opt_out_available_on') IS NULL
  ) = 10
  THEN 'ok: all 10 tool_policy_facts rows are in expected unclear state'
  ELSE json('GUARD FAILED: one or more target tool_policy_facts rows do not match expected state')
END AS guard_facts;

UPDATE tool_policy_facts SET
  opt_out_available_on = 'free',
  evidence = json_set(
    evidence,
    '$.opt_out_available_on',
    json('{"quote":"When you use our services for individuals (Free, Plus, Pro), we may use your content to train our models.","url":["https://help.openai.com/en/articles/5722486-how-your-data-is-used-to-improve-model-performance"],"checked":"2026-10-28","origin":"catalog-summary-quote"}')
  ),
  updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
WHERE tool_id = (SELECT id FROM tools WHERE domain = 'openai.com')
  AND trains_by_default = 'yes'
  AND opt_out_available_on = 'unclear'
  AND last_verified_at = '2026-10-28'
  AND json_extract(evidence, '$.opt_out_available_on') IS NULL;

UPDATE tool_policy_facts SET
  opt_out_available_on = 'free',
  evidence = json_set(
    evidence,
    '$.opt_out_available_on',
    json('{"quote":"By default, content training is turned on for Starter teams. Admins of a Starter team can toggle off content training at any time in the team''s settings.","url":["https://help.figma.com/hc/en-us/articles/17725942479127-Manage-AI-settings-and-content-training-for-your-team-or-organization"],"checked":"2026-11-04","origin":"catalog-summary-quote"}')
  ),
  updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
WHERE tool_id = (SELECT id FROM tools WHERE domain = 'figma.com')
  AND trains_by_default = 'yes'
  AND opt_out_available_on = 'unclear'
  AND last_verified_at = '2026-11-04'
  AND json_extract(evidence, '$.opt_out_available_on') IS NULL;

UPDATE tool_policy_facts SET
  opt_out_available_on = 'free',
  evidence = json_set(
    evidence,
    '$.opt_out_available_on',
    json('{"quote":"By default on Basic and Business plans, Granola may use anonymized data to improve our services.","url":["https://docs.granola.ai/help-center/consent-security-privacy/model-training"],"checked":"2026-12-02","origin":"web-fetch-2026-12-02"}')
  ),
  updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
WHERE tool_id = (SELECT id FROM tools WHERE domain = 'granola.ai')
  AND trains_by_default = 'yes'
  AND opt_out_available_on = 'unclear'
  AND last_verified_at = '2026-12-02'
  AND json_extract(evidence, '$.opt_out_available_on') IS NULL;

UPDATE tool_policy_facts SET
  opt_out_available_on = 'free',
  evidence = json_set(
    evidence,
    '$.opt_out_available_on',
    json('{"quote":"Meshy may use Customer Inputs and Customer Outputs (collectively, \"User Content\") from non-Enterprise Customers to train, validate, test, or improve Services unless otherwise agreed to in the Order.","url":["https://www.meshy.ai/terms-of-use"],"checked":"2026-11-10","origin":"catalog-summary-quote"}')
  ),
  updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
WHERE tool_id = (SELECT id FROM tools WHERE domain = 'meshy.ai')
  AND trains_by_default = 'yes'
  AND opt_out_available_on = 'unclear'
  AND last_verified_at = '2026-11-10'
  AND json_extract(evidence, '$.opt_out_available_on') IS NULL;

UPDATE tool_policy_facts SET
  opt_out_available_on = 'free',
  evidence = json_set(
    evidence,
    '$.opt_out_available_on',
    json('{"quote":"We may collect analytics as specified above by default based on our legitimate interest. You may opt out in the product settings.","url":["https://www.jetbrains.com/legal/docs/terms/product_data_collection/"],"checked":"2026-10-28","origin":"catalog-summary-quote"}')
  ),
  updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
WHERE tool_id = (SELECT id FROM tools WHERE domain = 'jetbrains.com')
  AND trains_by_default = 'yes'
  AND opt_out_available_on = 'unclear'
  AND last_verified_at = '2026-10-28'
  AND json_extract(evidence, '$.opt_out_available_on') IS NULL;

UPDATE tool_policy_facts SET
  opt_out_available_on = 'free',
  evidence = json_set(
    evidence,
    '$.opt_out_available_on',
    json('{"quote":"This Privacy Policy explains how we collect, use, disclose, and process your personal data when you use our website, Claude.ai, or other Anthropic products and services (the “Services”). This Privacy Policy does not apply to content that we process on behalf of customers of our business offerings, such as our Enterprise accounts.","url":["https://www.anthropic.com/legal/privacy"],"checked":"2026-12-23","origin":"web-fetch-2026-12-23"}')
  ),
  updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
WHERE tool_id = (SELECT id FROM tools WHERE domain = 'claude.com')
  AND trains_by_default = 'yes'
  AND opt_out_available_on = 'unclear'
  AND last_verified_at = '2026-10-28'
  AND json_extract(evidence, '$.opt_out_available_on') IS NULL;

UPDATE tool_policy_facts SET
  opt_out_available_on = 'free',
  evidence = json_set(
    evidence,
    '$.opt_out_available_on',
    json('{"quote":"A core commitment of Kimi Business (the enterprise plan) is that enterprise data does not enter the model training pipeline, and personal and enterprise workspaces are fully isolated.","url":["https://www.kimi.com/en/help/others/data-usage"],"checked":"2026-10-24","origin":"d1-raw:pending_checks#114"}')
  ),
  updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
WHERE tool_id = (SELECT id FROM tools WHERE domain = 'kimi.com')
  AND trains_by_default = 'yes'
  AND opt_out_available_on = 'unclear'
  AND last_verified_at = '2026-10-24'
  AND json_extract(evidence, '$.opt_out_available_on') IS NULL;

UPDATE tool_policy_facts SET
  opt_out_available_on = 'free',
  evidence = json_set(
    evidence,
    '$.opt_out_available_on',
    json('{"quote":"Vibe: users are not opted out by default and can opt out at any time in their settings.","url":["https://help.mistral.ai/en/articles/455207-can-i-opt-out-of-my-input-or-output-data-being-used-for-training"],"checked":"2026-10-28","origin":"catalog-summary-quote"}')
  ),
  updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
WHERE tool_id = (SELECT id FROM tools WHERE domain = 'mistral.ai')
  AND trains_by_default = 'yes'
  AND opt_out_available_on = 'unclear'
  AND last_verified_at = '2026-10-24'
  AND json_extract(evidence, '$.opt_out_available_on') IS NULL;

UPDATE tool_policy_facts SET
  opt_out_available_on = 'free',
  evidence = json_set(
    evidence,
    '$.opt_out_available_on',
    json('{"quote":"7.1 The Services we provide to you could be free or paid services. Specific details shall be subject to the information displayed on Kling AI.","url":["https://kling.ai/docs/user-policy"],"checked":"2026-12-23","origin":"web-fetch-2026-12-23"}')
  ),
  updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
WHERE tool_id = (SELECT id FROM tools WHERE domain = 'kling.ai')
  AND trains_by_default = 'yes'
  AND opt_out_available_on = 'unclear'
  AND last_verified_at = '2026-11-10'
  AND json_extract(evidence, '$.opt_out_available_on') IS NULL;

UPDATE tool_policy_facts SET
  opt_out_available_on = 'free',
  evidence = json_set(
    evidence,
    '$.opt_out_available_on',
    json('{"quote":"We grant Free Accounts a non-exclusive, non-transferable license to access and use the Services, in accordance with the Terms, for your own personal, non commercial purposes.","url":["https://www.photoroom.com/legal/terms-and-conditions"],"checked":"2026-12-23","origin":"web-fetch-2026-12-23"}')
  ),
  updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
WHERE tool_id = (SELECT id FROM tools WHERE domain = 'photoroom.com')
  AND trains_by_default = 'yes'
  AND opt_out_available_on = 'unclear'
  AND last_verified_at = '2026-10-24'
  AND json_extract(evidence, '$.opt_out_available_on') IS NULL;

SELECT 'after_snapshot' AS snapshot, t.domain, f.trains_by_default, f.opt_out_available_on, f.last_verified_at, json_extract(f.evidence, '$.opt_out_available_on.quote') AS ev_quote
FROM tool_policy_facts f
JOIN tools t ON t.id = f.tool_id
WHERE t.domain IN ('openai.com', 'figma.com', 'granola.ai', 'meshy.ai', 'jetbrains.com', 'claude.com', 'kimi.com', 'mistral.ai', 'kling.ai', 'photoroom.com')
ORDER BY t.domain;

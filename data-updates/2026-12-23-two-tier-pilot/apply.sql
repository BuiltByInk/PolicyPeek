-- Pilot two-tier plan facts & metadata for ChatGPT (openai.com), v0 (v0.app),
-- and Writesonic (writesonic.com). TARGET: policypeek-db.
-- HELD — DO NOT RUN WITHOUT ELLIOT'S EXPLICIT APPROVAL.
--
-- Prerequisites:
--   1. Apply backend/migrations/2026-12-23-add-two-tier-tables-and-views.sql first.
--   2. Verify each tool's headline compliance_status in `tools` still matches the
--      guard below (if any headline verdict moved, this script aborts cleanly).
--
-- Rollback: data-updates/2026-12-23-two-tier-pilot/rollback.sql

-- Guard 1: all three tools must exist with expected headline compliance_status.
SELECT CASE
  WHEN (
    SELECT COUNT(*) FROM tools
    WHERE (domain = 'openai.com' AND compliance_status = 'compliant_with_caveats')
       OR (domain = 'v0.app' AND compliance_status = 'compliant_with_caveats')
       OR (domain = 'writesonic.com' AND compliance_status = 'compliant')
  ) != 3
  THEN json('GUARD FAILED: expected openai.com/v0.app (compliant_with_caveats) and writesonic.com (compliant) in tools')
END;

-- Guard 2: none of the three pilot tools may already have rows in tool_tier_metadata.
SELECT CASE
  WHEN (
    SELECT COUNT(*) FROM tool_tier_metadata m
    JOIN tools t ON t.id = m.tool_id
    WHERE t.domain IN ('openai.com', 'v0.app', 'writesonic.com')
  ) != 0
  THEN json('GUARD FAILED: pilot tool_tier_metadata rows already exist')
END;

-- 1. Metadata rows (wayback_quotes_match = 0 -> proof_label = 'Vendor policy').
INSERT INTO tool_tier_metadata (
  tool_id, tier_relation, verdict_checked_at, policy_url,
  wayback_url, wayback_quotes_match, policy_sha256_hash, policy_captured_at
)
SELECT id, 'different', '2026-10-28',
       'https://help.openai.com/en/articles/5722486-how-your-data-is-used-to-improve-model-performance',
       NULL, 0,
       '79f9e00b48522edb491d751aa57ceda25d23dafcb7e2f6c51cfffb2bad4b6164',
       '2026-12-07'
FROM tools WHERE domain = 'openai.com';

INSERT INTO tool_tier_metadata (
  tool_id, tier_relation, verdict_checked_at, policy_url,
  wayback_url, wayback_quotes_match, policy_sha256_hash, policy_captured_at
)
SELECT id, 'different', '2026-12-02',
       'https://v0.app/policy',
       NULL, 0,
       'cd34b6968e481987f8adb20d012eb514ad705689a36acd8fc2f0a735bafbf455',
       '2026-12-03'
FROM tools WHERE domain = 'v0.app';

INSERT INTO tool_tier_metadata (
  tool_id, tier_relation, verdict_checked_at, policy_url,
  wayback_url, wayback_quotes_match, policy_sha256_hash, policy_captured_at
)
SELECT id, 'same_policy', '2026-10-24',
       'https://writesonic.com/legal/terms',
       NULL, 0,
       '0e9c37adb3df159e494b52cff209f8c5bf248245110ed1360d03e2950b5e86c3',
       '2026-12-11'
FROM tools WHERE domain = 'writesonic.com';

-- 2. Approved plan-tier facts rows.
INSERT INTO tool_plan_facts (
  tool_id, tier, plans, trains_by_default, opt_out, quote, scope_quote,
  policy_url, status, verdict_checked_at, approved_at
)
SELECT id, 'consumer', 'Free, Plus, Pro', 'yes', 'yes',
       'When you use our services for individuals (Free, Plus, Pro), we may use your content to train our models.',
       NULL,
       'https://help.openai.com/en/articles/5722486-how-your-data-is-used-to-improve-model-performance',
       'approved', '2026-10-28', strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
FROM tools WHERE domain = 'openai.com';

INSERT INTO tool_plan_facts (
  tool_id, tier, plans, trains_by_default, opt_out, quote, scope_quote,
  policy_url, status, verdict_checked_at, approved_at
)
SELECT id, 'business', 'Business, Enterprise, Edu, API', 'no', 'not_applicable',
       'By default, we don''t use inputs or outputs from ChatGPT Business, ChatGPT Enterprise, ChatGPT Edu, or our API to improve our models.',
       NULL,
       'https://help.openai.com/en/articles/5722486-how-your-data-is-used-to-improve-model-performance',
       'approved', '2026-10-28', strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
FROM tools WHERE domain = 'openai.com';

INSERT INTO tool_plan_facts (
  tool_id, tier, plans, trains_by_default, opt_out, quote, scope_quote,
  policy_url, status, verdict_checked_at, approved_at
)
SELECT id, 'consumer', 'Hobby, trial Pro', 'yes', 'yes',
       'If you are (a) on a Hobby plan or a trial Pro plan, and have opted out of Model Training as described in Section 3 of our Terms of Service, or (b) on a paid Pro plan and have not opted in to Model Training as described in Section 3 of our Terms of Service, we will not use or share the content you input and output through our AI products for Model Training, as described in Section 3 of our Terms of Service and our Privacy Policy.',
       NULL,
       'https://v0.app/policy',
       'approved', '2026-12-02', strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
FROM tools WHERE domain = 'v0.app';

INSERT INTO tool_plan_facts (
  tool_id, tier, plans, trains_by_default, opt_out, quote, scope_quote,
  policy_url, status, verdict_checked_at, approved_at
)
SELECT id, 'consumer', 'paid Pro', 'no', 'not_applicable',
       'If you are (a) on a Hobby plan or a trial Pro plan, and have opted out of Model Training as described in Section 3 of our Terms of Service, or (b) on a paid Pro plan and have not opted in to Model Training as described in Section 3 of our Terms of Service, we will not use or share the content you input and output through our AI products for Model Training, as described in Section 3 of our Terms of Service and our Privacy Policy.',
       NULL,
       'https://v0.app/policy',
       'approved', '2026-12-02', strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
FROM tools WHERE domain = 'v0.app';

INSERT INTO tool_plan_facts (
  tool_id, tier, plans, trains_by_default, opt_out, quote, scope_quote,
  policy_url, status, verdict_checked_at, approved_at
)
SELECT id, 'business', 'Enterprise', 'no', 'not_applicable',
       'For clarity, we do not use or share data from Enterprise plan customers for Model Training.',
       NULL,
       'https://v0.app/policy',
       'approved', '2026-12-02', strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
FROM tools WHERE domain = 'v0.app';

INSERT INTO tool_plan_facts (
  tool_id, tier, plans, trains_by_default, opt_out, quote, scope_quote,
  policy_url, status, verdict_checked_at, approved_at
)
SELECT id, 'all', 'All plans', 'no', 'not_applicable',
       'Writesonic does not use Customer Data to train or fine-tune any general-purpose, foundation, or large-language model',
       'applies equally to… any Trial or free tier',
       'https://writesonic.com/legal/terms',
       'approved', '2026-10-24', strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
FROM tools WHERE domain = 'writesonic.com';

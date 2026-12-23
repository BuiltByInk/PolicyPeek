-- Adds two-tier verdict storage and read views (23 Dec 2026). TARGET: policypeek-db.
-- NOT APPLIED. Elliot applies it himself when approving the PR:
--   npx wrangler d1 execute policypeek-db --remote --file=migrations/2026-12-23-add-two-tier-tables-and-views.sql
--
-- Supports PR #113 (two-tier cards and tool pages behind TWO_TIER_UI) and
-- scripts/generate-tiers-json.mjs (read-only SELECT on v_card_ui, v_tool_tiers,
-- v_dataset_additions, and tool_plan_facts).
--
-- Rules:
--   * Additive only: two linked tables and three read views; `tools` and
--     rules.ts::computeVerdict are untouched.
--   * Only rows with status = 'approved' feed v_tool_tiers and v_card_ui.
--   * Plan groups inside a tier are joined with '; ' in (worst-verdict, plans)
--     order because plan names can contain commas ("Hobby, trial Pro; paid Pro").
--   * proof_label is 'Verified snapshot' ONLY when wayback_quotes_match = 1 and
--     wayback_url is present; otherwise 'Vendor policy'.
-- Rollback: backend/rollbacks/2026-12-23-add-two-tier-tables-and-views.rollback.sql

CREATE TABLE IF NOT EXISTS tool_plan_facts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  tool_id INTEGER NOT NULL REFERENCES tools (id) ON DELETE CASCADE,
  tier TEXT NOT NULL CHECK (tier IN ('consumer', 'business', 'all')),
  plans TEXT NOT NULL CHECK (length(trim(plans)) > 0),
  trains_by_default TEXT NOT NULL CHECK (trains_by_default IN ('yes', 'no', 'unclear')),
  opt_out TEXT NOT NULL CHECK (opt_out IN ('yes', 'no', 'not_applicable', 'unclear')),
  quote TEXT,
  scope_quote TEXT,
  policy_url TEXT NOT NULL CHECK (policy_url LIKE 'https://%'),
  status TEXT NOT NULL DEFAULT 'proposed' CHECK (status IN ('proposed', 'approved', 'rejected')),
  verdict_checked_at TEXT NOT NULL CHECK (verdict_checked_at GLOB '[0-9][0-9][0-9][0-9]-[0-1][0-9]-[0-3][0-9]'),
  approved_at TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  UNIQUE (tool_id, tier, plans)
);

CREATE INDEX IF NOT EXISTS idx_tool_plan_facts_tool_status ON tool_plan_facts (tool_id, status);

CREATE TABLE IF NOT EXISTS tool_tier_metadata (
  tool_id INTEGER PRIMARY KEY REFERENCES tools (id) ON DELETE CASCADE,
  tier_relation TEXT NOT NULL CHECK (tier_relation IN ('same_policy', 'same_verdict', 'different', 'business_only', 'personal_only')),
  verdict_checked_at TEXT NOT NULL CHECK (verdict_checked_at GLOB '[0-9][0-9][0-9][0-9]-[0-1][0-9]-[0-3][0-9]'),
  policy_url TEXT NOT NULL CHECK (policy_url LIKE 'https://%'),
  wayback_url TEXT CHECK (wayback_url IS NULL OR wayback_url LIKE 'https://web.archive.org/%'),
  wayback_quotes_match INTEGER NOT NULL DEFAULT 0 CHECK (wayback_quotes_match IN (0, 1)),
  policy_sha256_hash TEXT CHECK (policy_sha256_hash IS NULL OR length(policy_sha256_hash) = 64),
  policy_captured_at TEXT CHECK (policy_captured_at IS NULL OR policy_captured_at GLOB '[0-9][0-9][0-9][0-9]-[0-1][0-9]-[0-3][0-9]'),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE VIEW IF NOT EXISTS v_tool_tiers AS
WITH ranked AS (
  SELECT
    p.tool_id,
    p.tier,
    p.plans,
    CASE
      WHEN p.trains_by_default = 'no' THEN 'doesnt_train'
      WHEN p.trains_by_default = 'unclear' THEN 'policy_unclear'
      WHEN p.opt_out = 'yes' THEN 'trains_opt_out'
      ELSE 'trains_no_opt_out'
    END AS verdict,
    CASE
      WHEN p.trains_by_default = 'no' THEN 3
      WHEN p.trains_by_default = 'unclear' THEN 2
      WHEN p.opt_out = 'yes' THEN 1
      ELSE 0
    END AS vrank
  FROM tool_plan_facts p
  WHERE p.status = 'approved'
),
consumer_src AS (
  SELECT tool_id, plans, verdict, vrank
  FROM ranked
  WHERE tier = 'consumer'
  UNION ALL
  SELECT r.tool_id, r.plans, r.verdict, r.vrank
  FROM ranked r
  WHERE r.tier = 'all'
    AND NOT EXISTS (SELECT 1 FROM ranked c WHERE c.tool_id = r.tool_id AND c.tier = 'consumer')
),
business_src AS (
  SELECT tool_id, plans, verdict, vrank
  FROM ranked
  WHERE tier = 'business'
  UNION ALL
  SELECT r.tool_id, r.plans, r.verdict, r.vrank
  FROM ranked r
  WHERE r.tier = 'all'
    AND NOT EXISTS (SELECT 1 FROM ranked b WHERE b.tool_id = r.tool_id AND b.tier = 'business')
),
consumer_agg AS (
  SELECT
    tool_id,
    CASE MIN(vrank)
      WHEN 0 THEN 'trains_no_opt_out'
      WHEN 1 THEN 'trains_opt_out'
      WHEN 2 THEN 'policy_unclear'
      WHEN 3 THEN 'doesnt_train'
    END AS consumer_verdict,
    (
      SELECT group_concat(plans, '; ')
      FROM (
        SELECT c2.plans
        FROM consumer_src c2
        WHERE c2.tool_id = consumer_src.tool_id
        ORDER BY c2.vrank ASC, c2.plans ASC
      )
    ) AS consumer_plans,
    CASE WHEN COUNT(DISTINCT verdict) > 1 THEN 1 ELSE 0 END AS consumer_varies
  FROM consumer_src
  GROUP BY tool_id
),
business_agg AS (
  SELECT
    tool_id,
    CASE MIN(vrank)
      WHEN 0 THEN 'trains_no_opt_out'
      WHEN 1 THEN 'trains_opt_out'
      WHEN 2 THEN 'policy_unclear'
      WHEN 3 THEN 'doesnt_train'
    END AS business_verdict,
    (
      SELECT group_concat(plans, '; ')
      FROM (
        SELECT b2.plans
        FROM business_src b2
        WHERE b2.tool_id = business_src.tool_id
        ORDER BY b2.vrank ASC, b2.plans ASC
      )
    ) AS business_plans,
    CASE WHEN COUNT(DISTINCT verdict) > 1 THEN 1 ELSE 0 END AS business_varies
  FROM business_src
  GROUP BY tool_id
)
SELECT
  t.id AS tool_id,
  c.consumer_verdict,
  c.consumer_plans,
  COALESCE(c.consumer_varies, 0) AS consumer_varies,
  b.business_verdict,
  b.business_plans,
  COALESCE(b.business_varies, 0) AS business_varies
FROM tools t
LEFT JOIN consumer_agg c ON c.tool_id = t.id
LEFT JOIN business_agg b ON b.tool_id = t.id
WHERE c.tool_id IS NOT NULL OR b.tool_id IS NOT NULL;

CREATE VIEW IF NOT EXISTS v_card_ui AS
SELECT
  t.id AS tool_id,
  t.domain,
  m.tier_relation,
  m.verdict_checked_at,
  CASE
    WHEN m.wayback_quotes_match = 1 AND m.wayback_url IS NOT NULL THEN 'Verified snapshot'
    ELSE 'Vendor policy'
  END AS proof_label,
  CASE
    WHEN m.wayback_quotes_match = 1 AND m.wayback_url IS NOT NULL THEN m.wayback_url
    ELSE m.policy_url
  END AS proof_url,
  CASE
    WHEN m.tier_relation IN ('same_policy', 'personal_only') AND v.consumer_verdict IS NOT NULL THEN 'split'
    WHEN m.tier_relation = 'business_only' AND v.business_verdict IS NOT NULL THEN 'split'
    WHEN m.tier_relation IN ('different', 'same_verdict') AND v.consumer_verdict IS NOT NULL AND v.business_verdict IS NOT NULL THEN 'split'
    ELSE 'single'
  END AS layout
FROM tools t
JOIN tool_tier_metadata m ON m.tool_id = t.id
LEFT JOIN v_tool_tiers v ON v.tool_id = t.id;

CREATE VIEW IF NOT EXISTS v_dataset_additions AS
SELECT
  t.domain,
  m.policy_url,
  m.policy_sha256_hash,
  m.policy_captured_at
FROM tools t
JOIN tool_tier_metadata m ON m.tool_id = t.id;

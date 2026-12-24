-- Adds tool_tier_facts (Privacy-as-Code / Tier-Aware Evaluation, 24 Dec 2026):
-- per-context structured, sourced privacy facts for each tool across up to four
-- usage tiers (`consumer_free`, `paid_personal`, `business_team`, `api_sdk`).
--
-- Design invariants:
--   * Linked table rather than columns on `tools`: the canonical consumer verdict
--     row and `backend/src/rules.ts::computeVerdict()` stay completely untouched.
--   * Deterministic context evaluation (`packages/core::evaluateContext()`) reads
--     these facts alongside `tools` + `tool_policy_facts` without ever letting an
--     LLM emit a verdict directly.
--   * Every non-'unclear' value MUST carry verbatim evidence (quote, HTTPS URL(s),
--     verification date) in the `evidence` JSON column. Missing or unverified tier
--     facts stay absent or explicitly 'unclear' -- never guessed.
--   * Rollback is a single DROP TABLE with zero rebuild of `tools`.
--
-- Pure CREATE; safe to apply to an existing database before seeding guarded
-- `data-updates/2026-12-24-tier-facts/apply.sql`.
-- Rollback: backend/rollbacks/2026-12-24-add-tool-tier-facts.rollback.sql

CREATE TABLE IF NOT EXISTS tool_tier_facts (
  tool_id INTEGER NOT NULL REFERENCES tools (id) ON DELETE CASCADE,
  tier TEXT NOT NULL
    CHECK (tier IN ('consumer_free', 'paid_personal', 'business_team', 'api_sdk')),
  trains_by_default TEXT NOT NULL DEFAULT 'unclear'
    CHECK (trains_by_default IN ('yes', 'no', 'not_applicable', 'unclear')),
  opt_out_available TEXT NOT NULL DEFAULT 'unclear'
    CHECK (opt_out_available IN ('yes', 'no', 'not_applicable', 'unclear')),
  opt_out_method TEXT,
  opt_out_url TEXT CHECK (opt_out_url IS NULL OR opt_out_url LIKE 'https://%'),
  zero_data_retention TEXT NOT NULL DEFAULT 'unclear'
    CHECK (zero_data_retention IN ('yes', 'no', 'enterprise_only', 'not_applicable', 'unclear')),
  retention_days INTEGER CHECK (retention_days IS NULL OR retention_days >= 0),
  retention_note TEXT,
  dpa_available TEXT NOT NULL DEFAULT 'unclear'
    CHECK (dpa_available IN ('yes', 'no', 'enterprise_only', 'not_applicable', 'unclear')),
  dpa_url TEXT CHECK (dpa_url IS NULL OR dpa_url LIKE 'https://%'),
  eu_data_residency TEXT NOT NULL DEFAULT 'unclear'
    CHECK (eu_data_residency IN ('yes', 'no', 'enterprise_only', 'not_applicable', 'unclear')),
  source_url TEXT NOT NULL CHECK (source_url LIKE 'https://%'),
  last_verified_at TEXT NOT NULL CHECK (length(last_verified_at) = 10), -- YYYY-MM-DD
  evidence TEXT NOT NULL DEFAULT '{}' CHECK (json_valid(evidence)), -- {field: {quote, url[], checked, origin}}
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  PRIMARY KEY (tool_id, tier)
);

CREATE INDEX IF NOT EXISTS idx_tool_tier_facts_tier ON tool_tier_facts (tier);

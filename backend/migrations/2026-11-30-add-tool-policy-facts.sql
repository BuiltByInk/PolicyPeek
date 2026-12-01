-- Adds tool_policy_facts (Phase 1 structured fields, 30 Nov 2026): one row per
-- tool with the facts shown in the "Policy facts" table on each tool page,
-- emitted into tools.json as `policy_facts`, and published in the open dataset.
--
-- A linked table rather than more columns on `tools`, so:
--   * the verdict row and its rules.ts inputs stay exactly as they are (these
--     facts are display/data only and never feed computeVerdict);
--   * rollback is a single DROP TABLE with no rebuild of `tools`;
--   * every value carries its evidence (quote, vendor URL, date checked) in one
--     JSON column, so a fact can't be stored without its source.
--
-- Values: trains_by_default / zero_data_retention_offered / business_plan_differs
-- are yes|no|unclear. opt_out_available_on is the lowest plan the vendor says the
-- opt-out covers: free|paid|business, none (reviewed card fact: no opt-out),
-- not_applicable (doesn't train by default) or unclear. "unclear" = the stored
-- vendor text does not say; it is never a guess.
--
-- Pure CREATE, no change to existing tables. Apply BEFORE
-- data-updates/2026-11-30-structured-facts/apply.sql and before any
-- tools.json regenerate that expects the table (scripts/tools-json-rows.mjs
-- LEFT JOINs it). Rollback: backend/rollbacks/2026-11-30-add-tool-policy-facts.rollback.sql
CREATE TABLE IF NOT EXISTS tool_policy_facts (
  tool_id INTEGER PRIMARY KEY REFERENCES tools (id),
  trains_by_default TEXT NOT NULL DEFAULT 'unclear' CHECK (trains_by_default IN ('yes', 'no', 'unclear')),
  opt_out_method TEXT,
  opt_out_url TEXT CHECK (opt_out_url IS NULL OR opt_out_url LIKE 'https://%'),
  opt_out_available_on TEXT NOT NULL DEFAULT 'unclear'
    CHECK (opt_out_available_on IN ('free', 'paid', 'business', 'none', 'not_applicable', 'unclear')),
  retention_period TEXT,
  retention_days INTEGER CHECK (retention_days IS NULL OR retention_days >= 0),
  zero_data_retention_offered TEXT NOT NULL DEFAULT 'unclear' CHECK (zero_data_retention_offered IN ('yes', 'no', 'unclear')),
  business_plan_differs TEXT NOT NULL DEFAULT 'unclear' CHECK (business_plan_differs IN ('yes', 'no', 'unclear')),
  business_plan_note TEXT,
  source_url TEXT NOT NULL CHECK (source_url LIKE 'https://%'),
  last_verified_at TEXT NOT NULL, -- YYYY-MM-DD the cited vendor text was read
  evidence TEXT NOT NULL DEFAULT '{}' CHECK (json_valid(evidence)), -- {field: {quote, url[], checked, origin}}
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

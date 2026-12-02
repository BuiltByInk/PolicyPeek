-- Adds challenge_log (2 Dec 2026): a private record of questions Elliot puts to
-- AI vendors about their cards, and what came back. TARGET: policypeek-db.
-- NOT APPLIED. Elliot applies it himself when he approves the PR:
--   npx wrangler d1 execute policypeek-db --remote --file=migrations/2026-12-02-add-challenge-log.sql
--
-- Rules (Elliot, 2 Dec 2026):
--   * Elliot enters every row and outcome himself, through the admin-only form or
--     CSV import (backend/src/challengeLog.ts, behind the admin token). No AI,
--     automation or code reads outreach replies or fills this table in.
--   * Separate from the outreach database (policypeek-outreach): no shared table,
--     no cross-database reads.
--   * Private: never in tools.json, the open dataset, llms.txt or any public file.
--     The only public trace is an optional one-line date on a tool page, behind
--     a flag that is off by default (frontend/src/vendorFeedback.ts).
--   * Additive only: a new table and index, nothing else touched.
-- Rollback: backend/rollbacks/2026-12-02-add-challenge-log.rollback.sql

CREATE TABLE IF NOT EXISTS challenge_log (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  -- The tool's catalogue key (tools.domain) when the challenge was raised. Not a
  -- foreign key: a card can be re-keyed (vercel.com -> v0.app) and the log must
  -- keep what was asked at the time.
  tool_key TEXT NOT NULL CHECK (length(tool_key) BETWEEN 3 AND 253),
  date_raised TEXT NOT NULL CHECK (date_raised GLOB '[0-9][0-9][0-9][0-9]-[0-1][0-9]-[0-3][0-9]'),
  question TEXT NOT NULL CHECK (length(question) BETWEEN 1 AND 2000),
  -- A role address only (privacy@, legal@ ...), never a named person.
  contacted_role_address TEXT CHECK (contacted_role_address IS NULL OR contacted_role_address LIKE '%_@_%._%'),
  -- NULL while the challenge is open.
  outcome TEXT CHECK (outcome IS NULL OR outcome IN ('confirmed', 'corrected', 'disputed', 'no_reply')),
  outcome_date TEXT CHECK (outcome_date IS NULL OR outcome_date GLOB '[0-9][0-9][0-9][0-9]-[0-1][0-9]-[0-3][0-9]'),
  change_made TEXT CHECK (change_made IS NULL OR length(change_made) <= 2000),
  notes TEXT CHECK (notes IS NULL OR length(notes) <= 4000),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  -- An outcome and its date go together.
  CHECK ((outcome IS NULL) = (outcome_date IS NULL))
);
CREATE INDEX IF NOT EXISTS idx_challenge_log_tool_key ON challenge_log (tool_key);

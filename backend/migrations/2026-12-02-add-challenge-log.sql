-- Adds challenge_log (2 Dec 2026): a private record of questions PolicyPeek
-- raised with a vendor about its card, and what came of them. Elliot enters
-- every row himself through the admin-only endpoints in src/admin.ts (single
-- form or CSV import). No AI step, cron or automation reads outreach replies
-- or writes here; the source-scan test in src/challengeLog.test.ts enforces
-- that only admin.ts touches the table.
--
-- Private: lives in policypeek-db next to `tools`, NOT in the outreach D1
-- (policypeek-outreach), and is never in tools.json, the open dataset or any
-- public file. The one optional exception is off by default: with
-- PP_VENDOR_FEEDBACK=1, scripts/generate-tools-json.mjs copies the latest
-- confirmed/corrected outcome and its date (nothing else) onto the tool card.
--
-- tool_key is the catalogue key (tools.domain) as text, not a foreign key, so
-- the history survives a key move (vercel.com -> v0.app) or a removed card.
-- contacted_role_address is a role mailbox (privacy@, dpo@, legal@), never a
-- named person's address.
--
-- outcome: confirmed (vendor agreed with the card) | corrected (card changed
-- after vendor feedback) | disputed (vendor disagrees, card unchanged) |
-- no_reply (default; also "still waiting"). Any outcome other than no_reply
-- needs an outcome_date.
--
-- Pure CREATE, no change to existing tables. NOT APPLIED by the PR that adds
-- it. Apply with:
--   npx wrangler d1 execute policypeek-db --remote --file=./migrations/2026-12-02-add-challenge-log.sql
-- Rollback: backend/rollbacks/2026-12-02-add-challenge-log.rollback.sql
CREATE TABLE IF NOT EXISTS challenge_log (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  tool_key TEXT NOT NULL CHECK (length(tool_key) BETWEEN 1 AND 253),
  date_raised TEXT NOT NULL CHECK (date_raised GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]'),
  question TEXT NOT NULL CHECK (length(question) >= 1),
  contacted_role_address TEXT,
  outcome TEXT NOT NULL DEFAULT 'no_reply' CHECK (outcome IN ('confirmed', 'corrected', 'disputed', 'no_reply')),
  outcome_date TEXT CHECK (outcome_date IS NULL OR outcome_date GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]'),
  change_made TEXT,
  notes TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  CHECK (outcome = 'no_reply' OR outcome_date IS NOT NULL)
);
CREATE INDEX IF NOT EXISTS idx_challenge_log_tool_key ON challenge_log (tool_key);

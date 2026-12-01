-- Clarification emails to AI tool companies (29 Nov 2026).
--
-- TARGET: the OUTREACH_DB binding (D1 "policypeek-outreach"), NOT policypeek-db.
-- STATUS: file only. NOT applied to local-remote or production D1. Elliot applies it
-- himself after reviewing the PR:
--
--   npx wrangler d1 execute policypeek-outreach --remote --file=./migrations/outreach/2026-11-29-clarify-emails.sql
--
-- Rollback: backend/rollbacks/outreach/2026-11-29-clarify-emails.rollback.sql (drops only
-- the clarify_* tables). Kept out of migrations/ so wrangler never applies it.
--
-- Additive only. It creates four new clarify_* tables and touches no existing
-- table. The suppression list is the EXISTING `suppressions` table that the
-- policypeek-outreach Worker already uses, so a "stop" recorded by either sender
-- blocks both. It is created here only if it is missing (fresh/local DB); on the
-- live DB this statement is a no-op. The column list matches the live table.

CREATE TABLE IF NOT EXISTS suppressions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  kind TEXT NOT NULL CHECK (kind IN ('address', 'domain')),
  value TEXT NOT NULL COLLATE NOCASE,
  reason TEXT NOT NULL CHECK (reason IN ('objection', 'bounce', 'complaint', 'manual', 'retention_purged')),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  UNIQUE (kind, value)
);

-- One row per company per policy version. UNIQUE (domain, policy_version) plus the
-- one-initial-one-follow-up index on clarify_send_log means at most 2 emails per
-- company per policy version, enforced by the database, not just the code.
CREATE TABLE clarify_queue (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  -- tools.id in policypeek-db when the row was written. Informational: D1 cannot
  -- join across databases, so `domain` is the key the sender matches on.
  tool_id INTEGER,
  tool_name TEXT NOT NULL,
  domain TEXT NOT NULL COLLATE NOCASE,
  -- Role address only (privacy@, dpo@, dataprotection@, legal@, compliance@;
  -- support@ only with support_fallback = 1). Never a named person.
  role_address TEXT NOT NULL COLLATE NOCASE,
  -- The company's own privacy policy or contact page the address was copied from.
  address_source_url TEXT NOT NULL CHECK (address_source_url LIKE 'https://%'),
  -- NULL = nobody has opened address_source_url and seen the address on it. The
  -- sender never emails an unverified row.
  address_verified_by TEXT,
  address_verified_at TEXT,
  -- Required when the address's domain differs from the tool's domain
  -- (e.g. Notion -> makenotion.com, Zoom -> zoom.us). Say why it's the same company.
  address_domain_exception TEXT,
  -- 1 = Elliot checked there is no privacy/dpo/legal/compliance address, so support@ is OK.
  support_fallback INTEGER NOT NULL DEFAULT 0 CHECK (support_fallback IN (0, 1)),
  -- What PolicyPeek recorded, in one line, plus the exact sentence quoted on the card.
  summary_line TEXT NOT NULL,
  policy_quote TEXT NOT NULL,
  policy_source_url TEXT NOT NULL CHECK (policy_source_url LIKE 'https://%'),
  -- The one specific question for this company.
  question_text TEXT NOT NULL,
  -- tools.compliance_status when the row was written. If the live card's verdict
  -- has changed since, the sender skips the row (the question may no longer fit).
  verdict_at_queue TEXT NOT NULL,
  -- The card's "last checked" date (YYYY-MM-DD) the question is about. A date-only
  -- change is not a new version: a later row with the same policy_quote,
  -- policy_source_url and verdict_at_queue as an earlier row for the company is
  -- never emailed (clarify.ts substanceKey; dates inside the quote are ignored too).
  policy_version TEXT NOT NULL,
  -- Lower = more page views (Cloudflare Web Analytics). NULL sorts last.
  view_rank INTEGER,
  status TEXT NOT NULL DEFAULT 'queued'
    CHECK (status IN ('queued', 'sent', 'followed_up', 'replied', 'stopped')),
  sent_at TEXT,
  followup_at TEXT,
  replied_at TEXT,
  stopped_at TEXT,
  message_id TEXT,
  last_skip_reason TEXT,
  last_skip_at TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  CHECK (address_verified_by IS NULL OR address_verified_at IS NOT NULL),
  CHECK (status <> 'sent' OR sent_at IS NOT NULL),
  CHECK (status <> 'followed_up' OR (sent_at IS NOT NULL AND followup_at IS NOT NULL)),
  UNIQUE (domain, policy_version)
);

-- The daily send log. Every live send is claimed here BEFORE the email goes out;
-- a claimed row counts as sent and is never retried.
--   * Live rows carry slot 1..5 and UNIQUE (send_day, slot): the database itself
--     refuses a 6th live row on any UTC day.
--   * Dry-run rows carry no slot, so they never use up the day's cap.
CREATE TABLE clarify_send_log (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  queue_id INTEGER NOT NULL REFERENCES clarify_queue (id),
  domain TEXT NOT NULL COLLATE NOCASE,
  policy_version TEXT NOT NULL,
  kind TEXT NOT NULL CHECK (kind IN ('initial', 'followup')),
  mode TEXT NOT NULL CHECK (mode IN ('live', 'dry_run')),
  status TEXT NOT NULL CHECK (status IN ('claimed', 'sent', 'failed', 'dry_run')),
  send_day TEXT NOT NULL, -- YYYY-MM-DD, UTC
  slot INTEGER,
  recipient TEXT NOT NULL COLLATE NOCASE,
  subject TEXT NOT NULL,
  message_id TEXT,
  error_code TEXT,
  created_at TEXT NOT NULL,
  sent_at TEXT,
  CHECK ((mode = 'live' AND slot BETWEEN 1 AND 5 AND status IN ('claimed', 'sent', 'failed'))
      OR (mode = 'dry_run' AND slot IS NULL AND status = 'dry_run')),
  UNIQUE (send_day, slot)
);
CREATE UNIQUE INDEX clarify_send_once ON clarify_send_log (queue_id, kind) WHERE mode = 'live';
CREATE INDEX clarify_send_day ON clarify_send_log (send_day, mode);

-- A company's confirmation, pasted in by Elliot. No badge reads this yet.
CREATE TABLE clarify_confirmations (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  queue_id INTEGER REFERENCES clarify_queue (id),
  domain TEXT NOT NULL COLLATE NOCASE,
  company TEXT NOT NULL,
  confirmed_on TEXT NOT NULL, -- YYYY-MM-DD, the date on the company's reply
  quote TEXT NOT NULL,        -- exact words, pasted by Elliot
  approved INTEGER NOT NULL DEFAULT 0 CHECK (approved IN (0, 1)),
  approved_at TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  CHECK (approved = 0 OR approved_at IS NOT NULL)
);

-- Elliot's re-approval of a card's verdict after the 10 Nov ambiguous-cards audit.
-- Only valid while the live verdict still equals `verdict`: if the card changes,
-- the tool is excluded again until he re-approves the new verdict.
CREATE TABLE clarify_verdict_reapprovals (
  domain TEXT PRIMARY KEY COLLATE NOCASE,
  verdict TEXT NOT NULL,
  approved_at TEXT NOT NULL,
  note TEXT
);

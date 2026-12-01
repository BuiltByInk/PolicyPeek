-- Test fixture only: the policypeek-outreach D1 tables that clarify.ts READS
-- (and `suppressions`, which it also inserts into), copied from the live schema
-- (sqlite_master, read-only query, 29 Nov 2026). Owned by the separate
-- policypeek-outreach Worker; this repo never creates or migrates them.
CREATE TABLE outreach_contacts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  tool_slug TEXT NOT NULL,
  tool_name TEXT NOT NULL,
  tool_domain TEXT NOT NULL,
  kind TEXT NOT NULL CHECK (kind IN ('held', 'ambiguous_live')),
  contact_email TEXT NOT NULL COLLATE NOCASE,
  role TEXT NOT NULL CHECK (role IN ('privacy', 'dpo', 'legal', 'compliance', 'dataprotection', 'gdpr', 'press')),
  contact_source_url TEXT NOT NULL CHECK (contact_source_url LIKE 'https://%'),
  policy_url TEXT NOT NULL CHECK (policy_url LIKE 'https://%'),
  policy_label TEXT NOT NULL,
  question_text TEXT NOT NULL,
  vetted_by TEXT NOT NULL,
  vetted_at TEXT NOT NULL,
  domain_match_exception TEXT,
  on_held_tracker INTEGER NOT NULL DEFAULT 0 CHECK (on_held_tracker IN (0, 1)),
  status TEXT NOT NULL DEFAULT 'paused' CHECK (status IN ('eligible', 'sent_by_hand', 'paused', 'resolved')),
  paused_reason TEXT,
  hand_sent_at TEXT,
  hand_sent_source TEXT,
  resolved_at TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  UNIQUE (tool_slug, contact_email)
);
CREATE TABLE outreach_sends (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  contact_id INTEGER NOT NULL REFERENCES outreach_contacts (id),
  tool_slug TEXT NOT NULL,
  contact_email TEXT NOT NULL COLLATE NOCASE,
  recipient_domain TEXT NOT NULL,
  kind TEXT NOT NULL CHECK (kind IN ('initial', 'followup')),
  status TEXT NOT NULL CHECK (status IN ('claimed', 'sent', 'failed')),
  message_id TEXT,
  error_code TEXT,
  claimed_at TEXT NOT NULL,
  sent_at TEXT,
  UNIQUE (tool_slug, contact_email, kind)
);
CREATE TABLE card_gate (
  tool_slug TEXT PRIMARY KEY,
  flagged INTEGER NOT NULL DEFAULT 1 CHECK (flagged IN (0, 1)),
  passes INTEGER NOT NULL DEFAULT 0 CHECK (passes IN (0, 1)),
  gate_reason TEXT NOT NULL,
  card_confirmed INTEGER NOT NULL DEFAULT 0 CHECK (card_confirmed IN (0, 1)),
  confirmed_by TEXT,
  confirmed_at TEXT,
  flag_source TEXT NOT NULL,
  basis TEXT NOT NULL DEFAULT 'blocked',
  verdict_at_load TEXT,
  live_verdict TEXT,
  verdict_as_of TEXT
);
CREATE TABLE suppressions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  kind TEXT NOT NULL CHECK (kind IN ('address', 'domain')),
  value TEXT NOT NULL COLLATE NOCASE,
  reason TEXT NOT NULL CHECK (reason IN ('objection', 'bounce', 'complaint', 'manual', 'retention_purged')),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  UNIQUE (kind, value)
);

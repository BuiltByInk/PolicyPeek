-- tools: the published, rated set of tools/domains.
CREATE TABLE IF NOT EXISTS tools (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  domain TEXT NOT NULL UNIQUE,
  -- 'compliant_with_caveats' added 2026-08-18 (Elliot's ruling): trains on
  -- user data by default with an opt-out is a materially weaker guarantee
  -- than opt-in/off-by-default, so it's split out of plain 'compliant' --
  -- see rules.ts::computeVerdict. SQLite has no `ALTER TABLE ... ADD CHECK`
  -- / can't alter an existing CHECK constraint in place, so any local D1
  -- created before this change needs a fresh migration, same as the
  -- auto_published column note below: drop the local D1 file and re-run
  -- `npm run db:migrate:local`. Do not run this against any real/deployed
  -- database.
  compliance_status TEXT NOT NULL DEFAULT 'unrated'
    -- 'not_ai_tool' added 2026-09-18: site extracted cleanly but isn't an AI
    -- product (rules.ts::detectNotAiTool). Existing databases need
    -- migrations/2026-09-18-add-not-ai-tool-status.sql -- same in-place-CHECK
    -- limitation as the 'compliant_with_caveats' note above.
    CHECK (compliance_status IN ('not_compliant', 'compliant', 'compliant_with_caveats', 'unrated', 'shared_domain_unverified', 'not_ai_tool')),
  data_retention TEXT,
  trains_on_user_data INTEGER CHECK (trains_on_user_data IN (0, 1)),
  gdpr_mentioned INTEGER CHECK (gdpr_mentioned IN (0, 1)),
  -- added 2026-09-13 (Phase 2.5i): the fact that decides compliant_with_caveats
  -- vs. not_compliant in rules.ts::computeVerdict was previously only ever
  -- read in-memory from a pending_check's extracted_facts JSON blob at
  -- verdict-compute time, never copied here -- so once a row was published
  -- there was no durable record of which specific fact justified the
  -- caveats bucket over a flat rejection. NULL means "not recorded/not
  -- recoverable", same tri-state convention as trains_on_user_data.
  opt_out_available INTEGER CHECK (opt_out_available IN (0, 1)),
  source_urls TEXT NOT NULL DEFAULT '[]', -- JSON array of strings
  verified INTEGER NOT NULL DEFAULT 0 CHECK (verified IN (0, 1)),
  -- true when the only public policy for this tool lives on a domain shared
  -- with unrelated products (e.g. a Google/Microsoft AI feature whose policy
  -- is on the parent company's apex domain). Hard-overrides compliance_status
  -- to 'shared_domain_unverified' in rules.ts -- see computeVerdict.
  shared_domain INTEGER NOT NULL DEFAULT 0 CHECK (shared_domain IN (0, 1)),
  -- true when this row was published by evaluateAutoPublish (autoPublish.ts)
  -- rather than a human hitting the admin approve endpoint. Purely
  -- observability -- doesn't change how the row is served or verified.
  auto_published INTEGER NOT NULL DEFAULT 0 CHECK (auto_published IN (0, 1)),
  -- true when source_urls was fetched via the Wayback Machine fallback
  -- (waybackFallback.ts) because the vendor's live page actively blocks
  -- automated fetchers, not because the vendor doesn't exist. Always
  -- forces a human-queue result in evaluateAutoPublish, never auto-publishes.
  sourced_from_archive INTEGER NOT NULL DEFAULT 0 CHECK (sourced_from_archive IN (0, 1)),
  summary TEXT, -- one-line reason shown alongside the badge
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  -- Recheck bookkeeping (migrations/2026-09-19-add-last-checked.sql). On the
  -- live table these were added by ALTER, so they sit last there too.
  last_checked_at TEXT, -- policy page last read and result confirmed/accepted
  last_attempt_at TEXT, -- last recheck attempt, successful or not
  last_check_note TEXT,  -- why the last attempt didn't confirm the entry, else NULL
  manual_override INTEGER NOT NULL DEFAULT 0 CHECK (manual_override IN (0, 1))  -- 1 = hand-curated; rechecks never auto-publish over it
);

CREATE INDEX IF NOT EXISTS idx_tools_domain ON tools (domain);

-- pending_checks: staging area for submitted domains awaiting extraction + admin review.
CREATE TABLE IF NOT EXISTS pending_checks (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  domain TEXT NOT NULL,
  -- optional human-friendly product name ("Kagi", not "kagi.com"). Carried
  -- into tools.name on approval when present; falls back to domain when
  -- absent (e.g. the browser extension's check-this-site flow, which has
  -- no product name to offer). Never overwrites an existing tools.name on
  -- a recheck -- see approvePendingCheck.
  name TEXT,
  is_recheck INTEGER NOT NULL DEFAULT 0 CHECK (is_recheck IN (0, 1)),
  status TEXT NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'extracted', 'approved', 'rejected')),
  source_url TEXT,
  raw_fetch TEXT, -- fetched policy text, HTML chrome stripped (see htmlClean.ts), truncated
  extracted_facts TEXT, -- JSON: facts only, no verdict (see backend agent notes)
  extraction_error TEXT,
  -- carried into tools.shared_domain on approval; set before approving a
  -- pending row whose only public policy lives on a shared corporate domain.
  shared_domain INTEGER NOT NULL DEFAULT 0 CHECK (shared_domain IN (0, 1)),
  -- see tools.sourced_from_archive above; archived_source_url is the actual
  -- web.archive.org snapshot URL fetched, for citation on the tool page.
  sourced_from_archive INTEGER NOT NULL DEFAULT 0 CHECK (sourced_from_archive IN (0, 1)),
  archived_source_url TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE INDEX IF NOT EXISTS idx_pending_checks_status ON pending_checks (status);
CREATE INDEX IF NOT EXISTS idx_pending_checks_domain ON pending_checks (domain);

-- compliance_changelog: audit trail of every compliance_status change.
CREATE TABLE IF NOT EXISTS compliance_changelog (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  tool_id INTEGER NOT NULL REFERENCES tools (id),
  old_status TEXT,
  new_status TEXT NOT NULL,
  note TEXT,
  changed_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE INDEX IF NOT EXISTS idx_changelog_tool_id ON compliance_changelog (tool_id);

-- tool_policy_facts: structured, sourced facts per tool (Phase 1, 30 Nov 2026,
-- migrations/2026-11-30-add-tool-policy-facts.sql -- see that file for value
-- meanings). Display/data only: never read by rules.ts::computeVerdict.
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

-- api_keys: hashed API keys, resolved to a pricing tier on each request.
CREATE TABLE IF NOT EXISTS api_keys (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  key_hash TEXT NOT NULL UNIQUE, -- SHA-256 hex digest of the raw key; raw key is never stored
  tier TEXT NOT NULL DEFAULT 'free' CHECK (tier IN ('free', 'paid')),
  label TEXT,
  revoked INTEGER NOT NULL DEFAULT 0 CHECK (revoked IN (0, 1)),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE INDEX IF NOT EXISTS idx_api_keys_hash ON api_keys (key_hash);

-- anonymous_check_log: server-side authoritative daily-cap enforcement for
-- POST /v1/check requests made without a registered API key (or with an
-- invalid/revoked one -- same "degrade to free" treatment as resolveTier
-- already applies to GET /v1/lookup, see auth.ts). Identity is the caller's
-- IP -- see DECISIONS_NEEDED.md for the shared-IP/CGNAT/VPN tradeoff that
-- choice carries; a client-supplied anonymous token was the alternative and
-- is trivially resettable, which is worse for a real cost control.
--
-- (client_ip, day_bucket) PRIMARY KEY -- changed 2026-09-06 from an
-- AUTOINCREMENT id + a rolling-24h SELECT-then-INSERT (see
-- DECISIONS_NEEDED.md's concurrency findings: that shape let concurrent
-- requests all read "0 checks so far" before any of them had recorded one,
-- bypassing the cap entirely -- confirmed 2/2, 5/5, 10/10 in testing). The
-- PRIMARY KEY makes the reservation atomic: only one INSERT for the same
-- (ip, day) can ever succeed, so the write itself is the check, with no
-- separate read-then-decide step to race. This does trade the old rolling-
-- 24h window for a coarser UTC-calendar-day bucket -- a real, deliberate
-- behavior change (a check right before midnight UTC frees up again sooner
-- than a true 24h window would), not just a mechanical fix, per Elliot's
-- 2026-09-06 sign-off on the proposed fix in DECISIONS_NEEDED.md.
CREATE TABLE IF NOT EXISTS anonymous_check_log (
  client_ip TEXT NOT NULL,
  day_bucket TEXT NOT NULL, -- UTC calendar day, 'YYYY-MM-DD'
  checked_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  PRIMARY KEY (client_ip, day_bucket)
);

-- Known bug last build: a trigger scoped to UPDATE OF compliance_status only
-- silently misses the admin-approval INSERT path (a brand new tool never gets
-- a changelog row). Both triggers below are required, not just the UPDATE one.

CREATE TRIGGER IF NOT EXISTS trg_tools_changelog_on_insert
AFTER INSERT ON tools
BEGIN
  INSERT INTO compliance_changelog (tool_id, old_status, new_status, note)
  VALUES (NEW.id, NULL, NEW.compliance_status, 'trigger: insert');
END;

CREATE TRIGGER IF NOT EXISTS trg_tools_changelog_on_update
AFTER UPDATE OF compliance_status ON tools
WHEN OLD.compliance_status IS NOT NEW.compliance_status
BEGIN
  INSERT INTO compliance_changelog (tool_id, old_status, new_status, note)
  VALUES (NEW.id, OLD.compliance_status, NEW.compliance_status, 'trigger: update');
END;

-- challenge_log: private record of vendor challenges and outcomes, entered
-- by Elliot only (2 Dec 2026; migrations/2026-12-02-add-challenge-log.sql).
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

-- Customer accounts, magic-link sessions, Stripe subscriptions, and watchlists
-- (22 Dec 2026; migrations/2026-12-22-add-billing-and-watchlists.sql).
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  email TEXT NOT NULL UNIQUE CHECK (length(email) BETWEEN 5 AND 254 AND email LIKE '%_@_%._%'),
  stripe_customer_id TEXT UNIQUE,
  plan TEXT NOT NULL DEFAULT 'free' CHECK (plan IN ('free', 'starter', 'pro')),
  subscription_status TEXT NOT NULL DEFAULT 'none'
    CHECK (subscription_status IN ('none', 'trialing', 'active', 'past_due', 'canceled', 'unpaid', 'incomplete', 'incomplete_expired', 'paused')),
  stripe_subscription_id TEXT UNIQUE,
  current_period_end TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE INDEX IF NOT EXISTS idx_users_stripe_customer_id ON users (stripe_customer_id);

CREATE TABLE IF NOT EXISTS magic_link_tokens (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  email TEXT NOT NULL CHECK (length(email) BETWEEN 5 AND 254 AND email LIKE '%_@_%._%'),
  token_hash TEXT NOT NULL UNIQUE,
  expires_at TEXT NOT NULL,
  used_at TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE INDEX IF NOT EXISTS idx_magic_link_tokens_email ON magic_link_tokens (email);
CREATE INDEX IF NOT EXISTS idx_magic_link_tokens_expires ON magic_link_tokens (expires_at);

CREATE TABLE IF NOT EXISTS sessions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  token_hash TEXT NOT NULL UNIQUE,
  expires_at TEXT NOT NULL,
  revoked_at TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE INDEX IF NOT EXISTS idx_sessions_user_id ON sessions (user_id);
CREATE INDEX IF NOT EXISTS idx_sessions_expires ON sessions (expires_at);

CREATE TABLE IF NOT EXISTS watchlists (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  name TEXT NOT NULL CHECK (length(name) BETWEEN 1 AND 120),
  alert_email TEXT CHECK (alert_email IS NULL OR alert_email LIKE '%_@_%._%'),
  slack_webhook_url TEXT CHECK (slack_webhook_url IS NULL OR slack_webhook_url LIKE 'https://hooks.slack.com/%'),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE INDEX IF NOT EXISTS idx_watchlists_user_id ON watchlists (user_id);

CREATE TABLE IF NOT EXISTS watchlist_items (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  watchlist_id INTEGER NOT NULL REFERENCES watchlists (id) ON DELETE CASCADE,
  domain TEXT NOT NULL CHECK (length(domain) BETWEEN 3 AND 253),
  custom_policy_url TEXT CHECK (custom_policy_url IS NULL OR custom_policy_url LIKE 'https://%'),
  added_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  UNIQUE (watchlist_id, domain)
);

CREATE INDEX IF NOT EXISTS idx_watchlist_items_watchlist_id ON watchlist_items (watchlist_id);
CREATE INDEX IF NOT EXISTS idx_watchlist_items_domain ON watchlist_items (domain);

CREATE TABLE IF NOT EXISTS stripe_webhook_events (
  event_id TEXT PRIMARY KEY,
  event_type TEXT NOT NULL,
  received_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

-- Paid watchlist alert & monthly "All-Clear" delivery log
-- (22 Dec 2026; migrations/2026-12-22-add-alert-deliveries.sql).
CREATE TABLE IF NOT EXISTS alert_deliveries (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  watchlist_id INTEGER NOT NULL REFERENCES watchlists (id) ON DELETE CASCADE,
  alert_type TEXT NOT NULL CHECK (alert_type IN ('change_alert', 'monthly_all_clear')),
  ref_key TEXT NOT NULL CHECK (length(ref_key) BETWEEN 1 AND 120),
  channel TEXT NOT NULL CHECK (channel IN ('email', 'slack')),
  status TEXT NOT NULL CHECK (status IN ('sent', 'failed')),
  error_note TEXT CHECK (error_note IS NULL OR length(error_note) <= 500),
  sent_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  UNIQUE (watchlist_id, alert_type, ref_key, channel)
);

CREATE INDEX IF NOT EXISTS idx_alert_deliveries_watchlist ON alert_deliveries (watchlist_id, sent_at);

-- Two-tier verdict storage and read views
-- (23 Dec 2026; migrations/2026-12-23-add-two-tier-tables-and-views.sql).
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

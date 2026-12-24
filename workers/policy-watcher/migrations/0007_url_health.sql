-- Watched-URL health (24 Dec 2026). Own D1 only: policypeek-watcher.
-- Never policypeek-db. NOT applied to any remote database yet.
--
-- Additive: two new tables, no existing table is altered. The watcher only
-- records here. Nothing reads these rows back to change watch_targets, so a
-- suggested URL goes live only when a person changes it.
--
-- Apply before deploying the code that writes here. Without it the watcher
-- still runs, but logs url_health_failed for each target and records no alerts.

-- One row per watched URL that currently has a problem; deleted once it is healthy.
-- kind: not_found          HTTP 404 or 410
--       dns_tls            the hostname or its certificate failed
--       permanent_redirect 301/308 hops lead to candidate_url
-- consecutive_runs counts runs in a row with the same kind (and candidate). Any
-- other outcome that reached the site ends the streak. A run that never
-- requested the page (robots.txt, skipped) leaves it as it is.
CREATE TABLE IF NOT EXISTS url_health (
  tool_slug TEXT NOT NULL,
  policy_url TEXT NOT NULL,
  kind TEXT NOT NULL CHECK (kind IN ('not_found', 'dns_tls', 'permanent_redirect')),
  consecutive_runs INTEGER NOT NULL DEFAULT 1 CHECK (consecutive_runs >= 1),
  http_status INTEGER,
  candidate_url TEXT CHECK (candidate_url IS NULL OR candidate_url LIKE 'https://%'),
  first_seen_at TEXT NOT NULL,
  last_seen_at TEXT NOT NULL,
  last_run_id TEXT NOT NULL,
  PRIMARY KEY (tool_slug, policy_url)
);

-- What a person should look at.
-- alert_type: permanent_redirect (has a candidate_url) or gone (404/410 on 3+ runs).
-- http_status: the 301/308 or the 404/410 that raised it.
-- candidate_http_status: what the candidate answered. NULL = never requested,
--   because it is on a host this target is not pinned to.
-- status: open -> approved | dismissed (set by a person) or resolved (set by the
--   watcher when the problem goes away or a different candidate replaces it).
CREATE TABLE IF NOT EXISTS url_health_alert (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  run_id TEXT NOT NULL,
  tool_slug TEXT NOT NULL,
  policy_url TEXT NOT NULL,
  alert_type TEXT NOT NULL CHECK (alert_type IN ('permanent_redirect', 'gone')),
  candidate_url TEXT CHECK (candidate_url IS NULL OR candidate_url LIKE 'https://%'),
  http_status INTEGER NOT NULL,
  candidate_http_status INTEGER,
  consecutive_runs INTEGER NOT NULL CHECK (consecutive_runs >= 1),
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'approved', 'dismissed', 'resolved')),
  CHECK ((alert_type = 'permanent_redirect') = (candidate_url IS NOT NULL))
);
CREATE UNIQUE INDEX IF NOT EXISTS uq_url_health_alert_open ON url_health_alert (tool_slug, policy_url, alert_type) WHERE status = 'open';

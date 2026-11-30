-- Pre-deploy follow-up (30 Nov 2026). Own D1 only (policypeek-watcher /
-- policypeek-watcher-dev). Never applied to policypeek-db.

-- Host pin is now EXACT. Any other host a target may legitimately redirect to
-- (www. variant, a legal. subdomain) must be listed here explicitly, as a JSON
-- array of exact hostnames, e.g. '["www.example.com"]'. NULL = pinned host only.
ALTER TABLE watch_targets ADD COLUMN extra_hosts TEXT;

-- The card's current published status, copied from the READ-ONLY policypeek-db
-- export by scripts/seed-watch-targets.ts. The watcher compares a fresh verdict
-- against this; it never reads or writes policypeek-db itself.
ALTER TABLE watch_targets ADD COLUMN card_status TEXT;
ALTER TABLE watch_targets ADD COLUMN tool_name TEXT;

-- Idempotent results on queue retry: one row per target per run.
-- (watch_targets is UNIQUE (tool_slug, policy_url), so this is run + target.)
CREATE UNIQUE INDEX IF NOT EXISTS uq_results_run_target ON results (run_id, tool_slug, policy_url);

-- One verdict evaluation per detected change, ever. Claimed BEFORE any model
-- call, so a retried queue message never pays for (or double-queues) the same
-- change twice. Also used for the per-run model-call budget.
CREATE TABLE IF NOT EXISTS verdict_evals (
  change_id INTEGER PRIMARY KEY,
  run_id TEXT NOT NULL,
  created_at TEXT NOT NULL,
  outcome TEXT NOT NULL DEFAULT 'pending' CHECK (outcome IN ('pending', 'proposed', 'queued', 'skipped'))
);
CREATE INDEX IF NOT EXISTS idx_verdict_evals_run ON verdict_evals (run_id);

-- Link a proposal back to its change (column existed since 0002 but was unused).
CREATE INDEX IF NOT EXISTS idx_proposed_change ON proposed_publishes (change_id);

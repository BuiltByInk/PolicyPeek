-- Public change history (Phase 2, 30 Nov 2026). Own D1 only: policypeek-watcher.
-- Never policypeek-db. NOT applied to any remote database yet.
--
-- Requires 0001_watcher.sql, 0002_gate_and_queue.sql and
-- 0003_exact_hosts_idempotency_verdicts.sql (PR #50; all three recorded in
-- policypeek-watcher's d1_migrations as of 30 Nov 2026). Touches only
-- change_log, which 0003 does not change.
--
-- Adds the fields the public /changes/ page and per-tool "Policy history" show,
-- to the existing neutral change_log. Purely additive and nullable: the watcher's
-- gate and its INSERTs into change_log are unchanged and keep working (they leave
-- these columns NULL). The columns are filled only by Elliot's publish step
-- (scripts/approve-policy-change.mjs prints the UPDATE for him to run).
--
-- "Published" = approved_at set by that step AND publishable = 1 AND, for a
-- verdict-direction change, elliot_approved = 1. Raw proposals
-- (proposed_publishes, elliot_queue, unapproved change_log rows) are never exported.
ALTER TABLE change_log ADD COLUMN change_id INTEGER; -- changes.id this entry describes
ALTER TABLE change_log ADD COLUMN old_excerpt TEXT CHECK (old_excerpt IS NULL OR length(old_excerpt) BETWEEN 1 AND 300);
ALTER TABLE change_log ADD COLUMN new_excerpt TEXT CHECK (new_excerpt IS NULL OR length(new_excerpt) BETWEEN 1 AND 300);
ALTER TABLE change_log ADD COLUMN verdict_before TEXT CHECK (verdict_before IS NULL OR verdict_before IN ('doesnt_train', 'trains_opt_out', 'trains_no_opt_out', 'policy_unclear', 'company_wide', 'not_ai_tool'));
ALTER TABLE change_log ADD COLUMN verdict_after TEXT CHECK (verdict_after IS NULL OR verdict_after IN ('doesnt_train', 'trains_opt_out', 'trains_no_opt_out', 'policy_unclear', 'company_wide', 'not_ai_tool'));
ALTER TABLE change_log ADD COLUMN approved_at TEXT; -- ISO time Elliot published it

-- The only thing scripts/export-policy-changes.mjs reads.
CREATE VIEW IF NOT EXISTS v_public_change_history AS
SELECT id, detected_at, approved_at, tool_slug, tool_name, policy_url, summary,
       verdict_direction_changed, old_excerpt, new_excerpt, verdict_before, verdict_after
FROM change_log
WHERE approved_at IS NOT NULL
  AND publishable = 1
  AND (verdict_direction_changed = 0 OR elliot_approved = 1)
  AND policy_url LIKE 'https://%';

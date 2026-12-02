-- Rollback for data-updates/2026-12-01-new-tools-batch1/apply.sql. TARGET: policypeek-db.
-- Removes only the three rows that apply.sql added: guarded on domain AND the exact 1 Dec last_checked_at AND
-- manual_override=1, so a row someone has since rechecked or that existed before is never touched.
-- Child rows first (foreign keys; D1 enforces them): facts, then the compliance_changelog rows the insert trigger
-- wrote for these new ids (they exist only because of apply.sql), then the cards.
-- Watcher rollback: workers/policy-watcher/rollbacks/2026-12-01-new-tools-batch1-watch-targets.rollback.sql
DELETE FROM tool_policy_facts WHERE tool_id=(SELECT id FROM tools WHERE domain='canva.com' AND last_checked_at='2026-12-01T12:00:00.000Z' AND manual_override=1) AND last_verified_at='2026-12-01';
DELETE FROM tool_policy_facts WHERE tool_id=(SELECT id FROM tools WHERE domain='descript.com' AND last_checked_at='2026-12-01T12:00:00.000Z' AND manual_override=1) AND last_verified_at='2026-12-01';
DELETE FROM tool_policy_facts WHERE tool_id=(SELECT id FROM tools WHERE domain='synthesia.io' AND last_checked_at='2026-12-01T12:00:00.000Z' AND manual_override=1) AND last_verified_at='2026-12-01';
DELETE FROM compliance_changelog WHERE tool_id=(SELECT id FROM tools WHERE domain='canva.com' AND last_checked_at='2026-12-01T12:00:00.000Z' AND manual_override=1 AND compliance_status='unrated');
DELETE FROM compliance_changelog WHERE tool_id=(SELECT id FROM tools WHERE domain='descript.com' AND last_checked_at='2026-12-01T12:00:00.000Z' AND manual_override=1 AND compliance_status='unrated');
DELETE FROM compliance_changelog WHERE tool_id=(SELECT id FROM tools WHERE domain='synthesia.io' AND last_checked_at='2026-12-01T12:00:00.000Z' AND manual_override=1 AND compliance_status='unrated');
DELETE FROM tools WHERE domain='canva.com' AND last_checked_at='2026-12-01T12:00:00.000Z' AND manual_override=1 AND compliance_status='unrated';
DELETE FROM tools WHERE domain='descript.com' AND last_checked_at='2026-12-01T12:00:00.000Z' AND manual_override=1 AND compliance_status='unrated';
DELETE FROM tools WHERE domain='synthesia.io' AND last_checked_at='2026-12-01T12:00:00.000Z' AND manual_override=1 AND compliance_status='unrated';
SELECT COUNT(*) AS remaining FROM tools WHERE domain IN ('canva.com', 'descript.com', 'synthesia.io');

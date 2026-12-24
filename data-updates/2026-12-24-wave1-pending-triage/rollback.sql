-- Guarded rollback for data-updates/2026-12-24-wave1-pending-triage/apply.sql.
-- TARGET: policypeek-db. Restores pre-apply state cleanly and aborts on second run.

SELECT CASE
  WHEN (
    (SELECT COUNT(*) FROM tools t JOIN tool_policy_facts f ON f.tool_id = t.id
     WHERE t.domain IN ('airtable.com', 'augmentcode.com', 'calendly.com', 'clay.com', 'framer.com', 'linear.app', 'superhuman.com')
       AND f.last_verified_at = '2026-12-24') = 7
    AND (SELECT COUNT(*) FROM pending_checks WHERE id IN (261, 275, 284, 288, 289, 290, 297) AND status = 'approved') = 7
  )
  THEN 'ok: post-apply state matches expected 7 tools and 7 approved pending_checks'
  ELSE json('GUARD FAILED: target rows do not match post-apply state')
END AS guard_rollback;

DELETE FROM compliance_changelog
WHERE tool_id IN (
  SELECT id FROM tools WHERE domain IN ('airtable.com', 'augmentcode.com', 'calendly.com', 'clay.com', 'framer.com', 'linear.app', 'superhuman.com')
);

DELETE FROM tool_policy_facts
WHERE tool_id IN (
  SELECT id FROM tools WHERE domain IN ('airtable.com', 'augmentcode.com', 'calendly.com', 'clay.com', 'framer.com', 'linear.app', 'superhuman.com')
)
AND last_verified_at = '2026-12-24';

DELETE FROM tools
WHERE domain IN ('airtable.com', 'augmentcode.com', 'calendly.com', 'clay.com', 'framer.com', 'linear.app', 'superhuman.com');

UPDATE pending_checks
SET status = 'extracted', updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
WHERE id IN (261, 275, 284, 288, 289, 290, 297)
  AND status = 'approved';

SELECT 'after_rollback_tools' AS snapshot, COUNT(*) AS remaining_target_tools
FROM tools
WHERE domain IN ('airtable.com', 'augmentcode.com', 'calendly.com', 'clay.com', 'framer.com', 'linear.app', 'superhuman.com');

SELECT 'after_rollback_pending' AS snapshot, id, domain, status
FROM pending_checks
WHERE id IN (261, 275, 284, 288, 289, 290, 297)
ORDER BY id;

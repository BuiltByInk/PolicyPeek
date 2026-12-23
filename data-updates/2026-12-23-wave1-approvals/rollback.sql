-- Rollback for 2026-12-23-wave1-approvals
DELETE FROM compliance_changelog
WHERE tool_id IN (
  SELECT id FROM tools WHERE domain IN ('raycast.com','cohere.com','recraft.ai','rev.com','tealhq.com','asana.com','retool.com','spellbook.com')
);
DELETE FROM tool_policy_facts
WHERE tool_id IN (
  SELECT id FROM tools WHERE domain IN ('raycast.com','cohere.com','recraft.ai','rev.com','tealhq.com','asana.com','retool.com','spellbook.com')
);
DELETE FROM tools
WHERE domain IN ('raycast.com','cohere.com','recraft.ai','rev.com','tealhq.com','asana.com','retool.com','spellbook.com');
UPDATE pending_checks
SET status = 'extracted', updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now')
WHERE id IN (264, 265, 273, 280, 283, 286, 309, 311)
  AND status = 'approved';

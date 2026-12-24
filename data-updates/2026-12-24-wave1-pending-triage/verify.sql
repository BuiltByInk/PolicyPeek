-- Read-only verification for data-updates/2026-12-24-wave1-pending-triage/apply.sql.
-- TARGET: policypeek-db. Every assertion row must return 'ok'.

SELECT CASE
  WHEN (
    SELECT COUNT(*)
    FROM tools
    WHERE verified = 1 AND (
      (domain = 'airtable.com' AND compliance_status = 'compliant' AND trains_on_user_data = 0 AND opt_out_available = 0)
      OR (domain = 'augmentcode.com' AND compliance_status = 'not_compliant' AND trains_on_user_data = 1 AND opt_out_available = 0)
      OR (domain = 'calendly.com' AND compliance_status = 'compliant' AND trains_on_user_data = 0 AND opt_out_available = 0)
      OR (domain = 'clay.com' AND compliance_status = 'compliant' AND trains_on_user_data = 0 AND opt_out_available = 0)
      OR (domain = 'framer.com' AND compliance_status = 'compliant_with_caveats' AND trains_on_user_data = 1 AND opt_out_available = 1)
      OR (domain = 'linear.app' AND compliance_status = 'compliant' AND trains_on_user_data = 0 AND opt_out_available = 0)
      OR (domain = 'superhuman.com' AND compliance_status = 'compliant_with_caveats' AND trains_on_user_data = 1 AND opt_out_available = 1)
    )
  ) = 7
  THEN 'ok'
  ELSE 'FAIL'
END AS tools_inserted_with_expected_verdicts;

SELECT CASE
  WHEN (
    SELECT COUNT(*)
    FROM pending_checks
    WHERE id IN (261, 275, 284, 288, 289, 290, 297)
      AND status = 'approved'
  ) = 7
  THEN 'ok'
  ELSE 'FAIL'
END AS pending_checks_marked_approved;

SELECT CASE
  WHEN (
    SELECT COUNT(*)
    FROM tool_policy_facts f
    JOIN tools t ON t.id = f.tool_id
    WHERE t.domain IN ('airtable.com', 'augmentcode.com', 'calendly.com', 'clay.com', 'framer.com', 'linear.app', 'superhuman.com')
      AND f.last_verified_at = '2026-12-24'
      AND json_valid(f.evidence) = 1
      AND json_extract(f.evidence, '$.trains_by_default.quote') IS NOT NULL
  ) = 7
  THEN 'ok'
  ELSE 'FAIL'
END AS tool_policy_facts_synced_with_evidence;

SELECT CASE
  WHEN (
    SELECT COUNT(*)
    FROM compliance_changelog c
    JOIN tools t ON t.id = c.tool_id
    WHERE t.domain IN ('airtable.com', 'augmentcode.com', 'calendly.com', 'clay.com', 'framer.com', 'linear.app', 'superhuman.com')
      AND c.old_status IS NULL
      AND c.new_status = t.compliance_status
  ) = 7
  THEN 'ok'
  ELSE 'FAIL'
END AS changelog_rows_written_by_trigger;

SELECT CASE
  WHEN (
    SELECT COUNT(*)
    FROM tools t
    LEFT JOIN tool_policy_facts f ON f.tool_id = t.id
    WHERE f.tool_id IS NULL
  ) = 0
  THEN 'ok'
  ELSE 'FAIL'
END AS zero_tools_without_facts;

SELECT CASE
  WHEN (
    SELECT COUNT(*)
    FROM tools t
    JOIN tool_policy_facts f ON f.tool_id = t.id
    WHERE t.compliance_status IN ('unrated', 'shared_domain_unverified', 'not_ai_tool')
      AND f.trains_by_default <> 'unclear'
  ) = 0
  THEN 'ok'
  ELSE 'FAIL'
END AS unclear_badges_keep_unclear_facts;

-- 13 Dec 2026: restore Gemini (google.com) opt_out_available = 1 after a wrong automatic re-check. Elliot's request, 13 Dec 2026.
-- TARGET: policypeek-db. HELD: do not run until Elliot's explicit yes to run it. Not applied anywhere.
-- WHAT HAPPENED: re-check pending_checks #227 (10 Dec 2026 04:01 UTC, auto-approved) set opt_out_available 1 -> 0 and
-- last_checked_at -> 2026-12-10T04:01:05.726Z. Its own extracted relevant_clauses include "If this setting is off: Your
-- future chats won't be used to train generative AI models, unless you provide feedback." and "You can stop your future
-- chats from being reviewed to train generative AI models anytime in your Gemini History settings.", so the opt-out was in
-- front of the extractor and it still returned false.
-- EVIDENCE (read live 13 Dec 2026, https://support.google.com/gemini/answer/13594961, Privacy Hub last updated 2 Dec 2026):
--   "If History is off and you don't submit feedback, Google also does not use your future chats to train generative AI models."
-- CHANGE: opt_out_available only. compliance_status stays shared_domain_unverified (shared-domain override), so no
-- changelog row. last_checked_at stays 2026-12-10 (the re-check did run). trains_on_user_data, summary, sources unchanged.
-- GUARD: the exact post-re-check row. If anything differs, the file stops and changes nothing.
-- Rollback: backend/rollbacks/data-updates/2026-12-13-gemini-opt-out-restore.rollback.sql
SELECT 'before_snapshot' AS snapshot, id, name, domain, compliance_status, trains_on_user_data, opt_out_available, shared_domain, last_checked_at, updated_at FROM tools WHERE domain='google.com';
SELECT CASE WHEN (SELECT COUNT(*) FROM tools WHERE domain='google.com' AND name='Gemini' AND compliance_status='shared_domain_unverified' AND trains_on_user_data=1 AND opt_out_available=0 AND shared_domain=1 AND manual_override=0 AND last_checked_at='2026-12-10T04:01:05.726Z' AND json_array_length(source_urls)=1 AND json_extract(source_urls,'$[0]')='https://support.google.com/gemini/answer/13594961')=1 THEN 'ok: google.com is the 10 Dec re-checked row' ELSE json('GUARD FAILED: google.com is not the expected 10 Dec row') END AS guard_row;
UPDATE tools SET
  opt_out_available=1,
  updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now')
WHERE domain='google.com' AND compliance_status='shared_domain_unverified' AND opt_out_available=0 AND last_checked_at='2026-12-10T04:01:05.726Z';
SELECT 'after' AS snapshot, id, name, domain, compliance_status, trains_on_user_data, opt_out_available, last_checked_at, updated_at FROM tools WHERE domain='google.com';

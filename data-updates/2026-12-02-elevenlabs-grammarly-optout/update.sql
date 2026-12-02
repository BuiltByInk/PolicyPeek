-- 2 Dec 2026: ElevenLabs + Grammarly, set tools.opt_out_available = 1 (was NULL). Elliot's request after consistency check #105.
-- TARGET: policypeek-db. HELD: do not run until Elliot's explicit yes to run it. Not applied anywhere.
-- WHY: both cards are compliant_with_caveats and quote a real opt-out, but opt_out_available is NULL, which rules.ts
-- (computeVerdict) reads as "no opt-out" -> not_compliant. The vendor pages, re-read 2 Dec 2026, confirm a real opt-out
-- (see README.md), so the flag is what's wrong, not the verdict.
-- ONE COLUMN ONLY: tools.opt_out_available (+ updated_at). Verdict, summary, sources, last_checked_at and every
-- tool_policy_facts field are unchanged (opt_out_available_on stays 'unclear' for ElevenLabs, 'free' for Grammarly).
-- compliance_status isn't updated, so the changelog trigger doesn't fire. tools.opt_out_available isn't in the open
-- dataset, so the published 2026-12-02 snapshot stays correct.
-- GUARD: both cards exactly as in tools.json today. If either differs, the file stops and changes nothing (D1 batch).
-- Then: regenerate tools.json; the PR's tools.json already matches.
-- Rollback: backend/rollbacks/data-updates/2026-12-02-elevenlabs-grammarly-optout.rollback.sql
SELECT 'before_snapshot' AS snapshot, id, name, domain, compliance_status, trains_on_user_data, opt_out_available, last_checked_at FROM tools WHERE domain IN ('elevenlabs.io','grammarly.com') ORDER BY domain;
SELECT CASE WHEN (SELECT COUNT(*) FROM tools t JOIN tool_policy_facts f ON f.tool_id=t.id WHERE t.domain='elevenlabs.io' AND t.compliance_status='compliant_with_caveats' AND t.trains_on_user_data=1 AND t.opt_out_available IS NULL AND t.shared_domain=0 AND t.last_checked_at='2026-10-15T16:02:55.792Z' AND f.trains_by_default='yes' AND f.opt_out_available_on='unclear' AND f.opt_out_method='''Data use'' menu in the ''Terms and Privacy'' section of your account')=1 THEN 'ok: elevenlabs.io is the 15 Oct card' ELSE json('GUARD FAILED: elevenlabs.io is not the expected 15 Oct card') END AS guard_elevenlabs;
SELECT CASE WHEN (SELECT COUNT(*) FROM tools t JOIN tool_policy_facts f ON f.tool_id=t.id WHERE t.domain='grammarly.com' AND t.compliance_status='compliant_with_caveats' AND t.trains_on_user_data=1 AND t.opt_out_available IS NULL AND t.shared_domain=0 AND t.last_checked_at='2026-11-09T11:53:00.000Z' AND f.trains_by_default='yes' AND f.opt_out_available_on='free' AND f.opt_out_method='Switch off the Product Improvement and Training toggle at account.grammarly.com/security/privacy')=1 THEN 'ok: grammarly.com is the 9 Nov card' ELSE json('GUARD FAILED: grammarly.com is not the expected 9 Nov card') END AS guard_grammarly;
UPDATE tools SET
  opt_out_available=1,
  updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now')
WHERE domain IN ('elevenlabs.io','grammarly.com') AND compliance_status='compliant_with_caveats' AND trains_on_user_data=1 AND opt_out_available IS NULL;
SELECT 'after' AS snapshot, id, name, domain, compliance_status, trains_on_user_data, opt_out_available, last_checked_at FROM tools WHERE domain IN ('elevenlabs.io','grammarly.com') ORDER BY domain;

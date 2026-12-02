-- 2 Dec 2026: Granola structured facts follow the card to docs.granola.ai. TARGET: policypeek-db.
-- HELD: needs Elliot's yes. Not applied anywhere. Verdict, card text and source_urls are unchanged (already live).
-- Why: the live card cites the two docs.granola.ai pages, but tool_policy_facts still pointed at www.granola.ai/privacy,
-- so the facts builder could no longer verify its quotes (5 frontend tests failed). Values below are exactly what
-- scripts/build-policy-facts.mjs produces from facts.source.mjs + web-evidence.json (sentences read 2 Dec 2026).
-- Opt-out link: Granola's model-training help page, which names the setting ("Use my data to improve models for everyone").
-- Guarded on the 27 Nov facts row and the docs.granola.ai card. Rollback: backend/rollbacks/data-updates/2026-12-02-granola-facts.rollback.sql
SELECT 'before_snapshot' AS snapshot, f.* FROM tool_policy_facts f JOIN tools t ON t.id=f.tool_id WHERE t.domain='granola.ai';
SELECT CASE WHEN (SELECT COUNT(*) FROM tool_policy_facts WHERE tool_id=(SELECT id FROM tools WHERE domain='granola.ai' AND json_extract(source_urls,'$[0]')='https://docs.granola.ai/help-center/policies/privacy-policy') AND source_url='https://www.granola.ai/privacy' AND opt_out_url='https://www.granola.ai/privacy' AND last_verified_at='2026-11-27' AND trains_by_default='yes')=1 THEN 'ok: granola.ai facts are the 27 Nov row' ELSE json('GUARD FAILED: granola.ai facts are not the expected 27 Nov row') END AS guard_row;
UPDATE tool_policy_facts SET
  opt_out_url='https://docs.granola.ai/help-center/consent-security-privacy/model-training',
  source_url='https://docs.granola.ai/help-center/policies/privacy-policy',
  last_verified_at='2026-12-02',
  evidence='{"trains_by_default": {"quote": "We only use de-identified data to train AI models, which you can opt-out of within your Granola account settings", "url": ["https://docs.granola.ai/help-center/policies/privacy-policy"], "checked": "2026-12-02", "origin": "web-fetch-2026-12-02"}, "opt_out_method": {"quote": "You can opt out at any time.", "url": ["https://docs.granola.ai/help-center/consent-security-privacy/model-training"], "checked": "2026-12-02", "origin": "web-fetch-2026-12-02"}}',
  updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now')
WHERE tool_id=(SELECT id FROM tools WHERE domain='granola.ai' AND json_extract(source_urls,'$[0]')='https://docs.granola.ai/help-center/policies/privacy-policy') AND source_url='https://www.granola.ai/privacy' AND opt_out_url='https://www.granola.ai/privacy' AND last_verified_at='2026-11-27' AND trains_by_default='yes';
SELECT 'after' AS snapshot, f.trains_by_default, f.opt_out_method, f.opt_out_url, f.source_url, f.last_verified_at FROM tool_policy_facts f JOIN tools t ON t.id=f.tool_id WHERE t.domain='granola.ai';

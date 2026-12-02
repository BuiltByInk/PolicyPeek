-- Rollback for data-updates/2026-12-02-regen/granola-facts-update.sql. TARGET: policypeek-db.
-- Restores the 27 Nov facts row exactly (values from the live row read on 2 Dec 2026). Guarded on the 2 Dec values.
UPDATE tool_policy_facts SET
  opt_out_url='https://www.granola.ai/privacy',
  source_url='https://www.granola.ai/privacy',
  last_verified_at='2026-11-27',
  evidence='{"trains_by_default":{"quote":"We only use de-identified data to train AI models, which you can opt-out of within your Granola account settings","url":["https://www.granola.ai/privacy"],"checked":"2026-11-27","origin":"d1-raw:pending_checks#189"},"opt_out_method":{"quote":"We only use de-identified data to train AI models, which you can opt-out of within your Granola account settings","url":["https://www.granola.ai/privacy"],"checked":"2026-11-27","origin":"d1-raw:pending_checks#189"}}',
  updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now')
WHERE tool_id=(SELECT id FROM tools WHERE domain='granola.ai') AND last_verified_at='2026-12-02' AND opt_out_url='https://docs.granola.ai/help-center/consent-security-privacy/model-training';
SELECT f.opt_out_url, f.source_url, f.last_verified_at FROM tool_policy_facts f JOIN tools t ON t.id=f.tool_id WHERE t.domain='granola.ai';

-- 13 Dec 2026: Cursor (cursor.com) -> "Policy unclear" (unrated). Elliot's decision, 13 Dec 2026. Pages re-read 13 and 15 Dec 2026.
-- TARGET: policypeek-db. HELD: verdict-direction change. Do not run until Elliot's explicit yes. Not run anywhere (local or remote).
-- WHY: both current pages (https://docs.grok.com/build/agents-window/help/security-and-privacy/privacy, last updated 9 Dec 2026,
-- and https://cursor.com/data-use, last updated 3 Sep 2026) say Privacy Mode stops training, that Cursor may train with Privacy Mode
-- off, and (docs.grok.com) that Privacy Mode is on by default for teams and Enterprise. Neither says whether it starts on or off for
-- individual Free/Pro users, so "Trains by default, you can opt out" can't be sourced. rules.ts gives "unrated" when
-- trains_on_user_data is NULL (training by default unknown); opt_out_available stays 1 (Privacy Mode is the opt-out).
-- WHAT: 1 guarded UPDATE of the cursor.com tools row, 1 guarded UPDATE of its tool_policy_facts row. Run as one file
-- (wrangler D1 runs a file as one batch): a failed GUARD (json('GUARD FAILED ...') is invalid JSON, so it errors) rolls back both.
-- The compliance_changelog row (compliant_with_caveats -> unrated, note 'trigger: update') is written by trg_tools_changelog_on_update.
-- No manual changelog INSERT: it would duplicate the trigger's row.
-- GUARD = the live row as last read from D1 (13 Dec 2026 SELECT, mirrored in main's tools.generated.json): the 9 Nov card, verdict,
-- flags, manual_override=1 (set 9 Nov) and the exact 9 Nov summary. Two held PRs may or may not have run first, so the guard accepts
-- both states for those columns only: name 'Cursor' or the 2 Dec rename (rename.sql), first source the old help page or docs.grok.com
-- (13 Dec sources.sql). This UPDATE sets both to their approved values, so it SUPERSEDES rename.sql and sources.sql for the tools row:
-- don't run either afterwards (their guards expect compliant_with_caveats and would stop anyway). The 2 Dec watcher file
-- (policypeek-watcher, watch-targets.sql) is separate and still applies.
-- AFTER: verify.sql (read-only), then scripts/refresh-site.mjs. The PR's tools.json / tools.generated.json already match the result.
-- ROLLBACK: rollback.sql in this folder.

SELECT 'before_snapshot' AS snapshot, id, name, domain, compliance_status, trains_on_user_data, opt_out_available, shared_domain, manual_override, auto_published, last_checked_at, last_check_note, source_urls, updated_at FROM tools WHERE domain='cursor.com';
SELECT 'before_snapshot_facts' AS snapshot, f.* FROM tool_policy_facts f JOIN tools t ON t.id=f.tool_id WHERE t.domain='cursor.com';

SELECT CASE WHEN (SELECT COUNT(*) FROM tools WHERE domain='cursor.com' AND name IN ('Cursor','Grok Build desktop app (formerly Cursor)') AND compliance_status='compliant_with_caveats' AND trains_on_user_data=1 AND opt_out_available=1 AND shared_domain=0 AND manual_override=1 AND last_checked_at='2026-11-09T11:53:00.000Z' AND json_array_length(source_urls)=2 AND json_extract(source_urls,'$[0]') IN ('https://cursor.com/help/security-and-privacy/privacy','https://docs.grok.com/build/agents-window/help/security-and-privacy/privacy') AND json_extract(source_urls,'$[1]')='https://cursor.com/data-use' AND summary='"If you enable Privacy Mode in Cursor''s settings: Customer Data will not be used for training by Cursor. Cursor maintains zero data retention (ZDR) agreements with all providers, and AI model providers will not store or train on your data." "To opt out of training: open Cursor Settings (Mac: Cmd+Shift+J; Windows/Linux: Ctrl+Shift+J), click General in the sidebar, then toggle Privacy Mode on." "If you choose to turn off Privacy Mode: we may use and store codebase data, prompts, editor actions, code snippets, and other code data and actions to improve our AI features and train our models." "Non-ZDR models will be designated as such or require an admin to opt-in to enable the model for your workspace." For teams, Privacy Mode is enabled by default; admins can enforce it organisation-wide. Abuse/risk classifiers may still store flagged prompts per provider policy. Sources: cursor.com/help/security-and-privacy/privacy (fetched 9 November 2026); cursor.com/data-use, last updated 3 September 2026.')=1 THEN 'ok: cursor.com is the live 9 Nov card' ELSE json('GUARD FAILED: cursor.com is not the expected 9 Nov card') END AS guard_tools;
SELECT CASE WHEN (SELECT COUNT(*) FROM tool_policy_facts WHERE tool_id=(SELECT id FROM tools WHERE domain='cursor.com') AND trains_by_default='yes' AND opt_out_available_on='unclear' AND ((source_url='https://cursor.com/help/security-and-privacy/privacy' AND last_verified_at='2026-11-09') OR (source_url='https://cursor.com/data-use' AND last_verified_at='2026-12-13')))=1 THEN 'ok: cursor.com facts row is the 9 Nov or 13 Dec row' ELSE json('GUARD FAILED: cursor.com tool_policy_facts row is not the expected row') END AS guard_facts;

UPDATE tools SET
  name='Grok Build desktop app (formerly Cursor)',
  compliance_status='unrated',
  trains_on_user_data=NULL,
  summary='Cursor is now the Grok Build desktop app. Its privacy help page says: "Privacy Mode ensures your code is never used for training by Grok Build or other AI model providers." Cursor''s data use page says: "If you choose to turn off “Privacy Mode”: we may use and store codebase data, prompts, editor actions, code snippets, and other code data and actions to improve our AI features and train our models." On defaults, the help page says: "For teams, Privacy Mode is enabled by default for all team members." and "Privacy Mode is on by default for Enterprise teams." Neither page says whether Privacy Mode starts on or off for individual Free or Pro users, so it is unclear whether an individual account is trained on by default. To turn Privacy Mode on, open Grok Build Settings (Cmd+Shift+J / Ctrl+Shift+J), click General in the sidebar, then toggle Privacy Mode on. With Privacy Mode on, the data use page adds: "Cursor maintains zero data retention (ZDR) agreements with all providers, and AI model providers will not store or train on your data." Sources: docs.grok.com/build/agents-window/help/security-and-privacy/privacy (last updated 9 December 2026) and cursor.com/data-use (last updated 3 September 2026), re-read 13 December 2026 and again 15 December 2026.',
  source_urls=json_array('https://docs.grok.com/build/agents-window/help/security-and-privacy/privacy','https://cursor.com/data-use'),
  last_checked_at='2026-12-15T12:00:00.000Z',
  last_check_note=NULL,
  auto_published=0,
  manual_override=1,
  updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now')
WHERE domain='cursor.com' AND name IN ('Cursor','Grok Build desktop app (formerly Cursor)') AND compliance_status='compliant_with_caveats' AND trains_on_user_data=1 AND opt_out_available=1 AND shared_domain=0 AND manual_override=1 AND last_checked_at='2026-11-09T11:53:00.000Z' AND json_array_length(source_urls)=2 AND json_extract(source_urls,'$[0]') IN ('https://cursor.com/help/security-and-privacy/privacy','https://docs.grok.com/build/agents-window/help/security-and-privacy/privacy') AND json_extract(source_urls,'$[1]')='https://cursor.com/data-use' AND summary='"If you enable Privacy Mode in Cursor''s settings: Customer Data will not be used for training by Cursor. Cursor maintains zero data retention (ZDR) agreements with all providers, and AI model providers will not store or train on your data." "To opt out of training: open Cursor Settings (Mac: Cmd+Shift+J; Windows/Linux: Ctrl+Shift+J), click General in the sidebar, then toggle Privacy Mode on." "If you choose to turn off Privacy Mode: we may use and store codebase data, prompts, editor actions, code snippets, and other code data and actions to improve our AI features and train our models." "Non-ZDR models will be designated as such or require an admin to opt-in to enable the model for your workspace." For teams, Privacy Mode is enabled by default; admins can enforce it organisation-wide. Abuse/risk classifiers may still store flagged prompts per provider policy. Sources: cursor.com/help/security-and-privacy/privacy (fetched 9 November 2026); cursor.com/data-use, last updated 3 September 2026.';

UPDATE tool_policy_facts SET
  trains_by_default='unclear',
  opt_out_method=NULL,
  opt_out_url=NULL,
  opt_out_available_on='unclear',
  retention_period=NULL,
  retention_days=NULL,
  zero_data_retention_offered='unclear',
  business_plan_differs='unclear',
  business_plan_note=NULL,
  source_url='https://docs.grok.com/build/agents-window/help/security-and-privacy/privacy',
  last_verified_at='2026-12-15',
  evidence='{}',
  updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now')
WHERE tool_id=(SELECT id FROM tools WHERE domain='cursor.com') AND trains_by_default='yes' AND opt_out_available_on='unclear' AND ((source_url='https://cursor.com/help/security-and-privacy/privacy' AND last_verified_at='2026-11-09') OR (source_url='https://cursor.com/data-use' AND last_verified_at='2026-12-13'));

SELECT 'after' AS snapshot, id, name, domain, compliance_status, trains_on_user_data, opt_out_available, manual_override, last_checked_at, source_urls FROM tools WHERE domain='cursor.com';
SELECT 'after_facts' AS snapshot, f.trains_by_default, f.opt_out_available_on, f.source_url, f.last_verified_at FROM tool_policy_facts f JOIN tools t ON t.id=f.tool_id WHERE t.domain='cursor.com';
SELECT 'after_changelog' AS snapshot, c.* FROM compliance_changelog c JOIN tools t ON t.id=c.tool_id WHERE t.domain='cursor.com' ORDER BY c.id DESC LIMIT 2;

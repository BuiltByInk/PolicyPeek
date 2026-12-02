-- Rollback for data-updates/2026-12-01-new-tools-batch1/watch-targets.sql. TARGET: policypeek-watcher only.
-- Deletes exactly the rows it added, keyed on (tool_slug, policy_url).
DELETE FROM watch_targets WHERE tool_slug='canva.com' AND policy_url='https://www.canva.com/trust/privacy/';
DELETE FROM watch_targets WHERE tool_slug='canva.com' AND policy_url='https://www.canva.com/policies/ai-product-terms/';
DELETE FROM watch_targets WHERE tool_slug='descript.com' AND policy_url='https://www.descript.com/privacy';
DELETE FROM watch_targets WHERE tool_slug='synthesia.io' AND policy_url='https://www.synthesia.io/legal/privacy-policy';

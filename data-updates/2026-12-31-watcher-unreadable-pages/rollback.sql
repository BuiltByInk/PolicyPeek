-- Undoes apply.sql: the nightly watcher fetches the six pages again.
-- TARGET: policypeek-watcher, the watcher's OWN database. Never policypeek-db (it has no watch_targets, so this stops there).
-- HELD: Elliot runs this by hand; agents never do. Safe to run twice.
UPDATE watch_targets SET active = 1 WHERE tool_slug = 'craft.do' AND policy_url = 'https://www.craft.do/terms';
UPDATE watch_targets SET active = 1 WHERE tool_slug = 'minimax.io' AND policy_url = 'https://platform.minimax.io/protocol/privacy-policy';
UPDATE watch_targets SET active = 1 WHERE tool_slug = 'gamma.app' AND policy_url = 'https://gamma.app/terms';
UPDATE watch_targets SET active = 1 WHERE tool_slug = 'quillbot.com' AND policy_url = 'https://help.quillbot.com/hc/en-us/articles/360056530894-How-does-Quillbot-use-my-data';
UPDATE watch_targets SET active = 1 WHERE tool_slug = 'zendesk.com' AND policy_url = 'https://support.zendesk.com/hc/en-us/articles/4408831944730-Supplemental-terms-Zendesk-s-service-specific-terms';
UPDATE watch_targets SET active = 1 WHERE tool_slug = 'zendesk.com' AND policy_url = 'https://support.zendesk.com/hc/en-us/articles/5729714731290-Zendesk-AI-Data-Use-Information';

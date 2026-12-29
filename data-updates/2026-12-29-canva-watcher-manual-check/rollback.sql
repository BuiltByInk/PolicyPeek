-- Undoes apply.sql: the nightly watcher fetches Canva's two pages again.
-- TARGET: policypeek-watcher, the watcher's OWN database. Never policypeek-db (it has no watch_targets, so this stops there).
-- HELD: Elliot runs this by hand; agents never do. Safe to run twice.
UPDATE watch_targets SET active = 1 WHERE tool_slug = 'canva.com' AND policy_url = 'https://www.canva.com/trust/privacy/';
UPDATE watch_targets SET active = 1 WHERE tool_slug = 'canva.com' AND policy_url = 'https://www.canva.com/policies/ai-product-terms/';

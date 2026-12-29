-- 29 Dec 2026: stop the nightly watcher fetching Canva's two pages. www.canva.com refuses the watcher with HTTP 403.
-- TARGET: policypeek-watcher, the watcher's OWN database. Never policypeek-db (it has no watch_targets, so this stops there).
-- HELD: Elliot runs this by hand; agents never do.
-- Changes active only. No card, verdict, snapshot, result or queue row is touched. Safe to run twice.
-- AFTER: verify.sql. WAY BACK: rollback.sql.
UPDATE watch_targets SET active = 0 WHERE tool_slug = 'canva.com' AND policy_url = 'https://www.canva.com/trust/privacy/';
UPDATE watch_targets SET active = 0 WHERE tool_slug = 'canva.com' AND policy_url = 'https://www.canva.com/policies/ai-product-terms/';

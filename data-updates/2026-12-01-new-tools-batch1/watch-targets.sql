-- 1 Dec 2026: watcher targets for new tools batch 1 part 1. TARGET: the watcher's OWN D1 only
-- (policypeek-watcher). Never policypeek-db. HELD: run only after apply.sql is approved and applied.
-- pinned_host = the URL's own host, extra_hosts NULL, card_status = the card's verdict. Safe to run twice.
-- Rollback: workers/policy-watcher/rollbacks/2026-12-01-new-tools-batch1-watch-targets.rollback.sql
INSERT OR IGNORE INTO watch_targets (tool_slug, policy_url, pinned_host, extra_hosts, card_status, tool_name, active)
VALUES ('canva.com', 'https://www.canva.com/trust/privacy/', 'www.canva.com', NULL, 'unrated', 'Canva Magic Studio', 1);
INSERT OR IGNORE INTO watch_targets (tool_slug, policy_url, pinned_host, extra_hosts, card_status, tool_name, active)
VALUES ('canva.com', 'https://www.canva.com/policies/ai-product-terms/', 'www.canva.com', NULL, 'unrated', 'Canva Magic Studio', 1);
INSERT OR IGNORE INTO watch_targets (tool_slug, policy_url, pinned_host, extra_hosts, card_status, tool_name, active)
VALUES ('descript.com', 'https://www.descript.com/privacy', 'www.descript.com', NULL, 'unrated', 'Descript', 1);
INSERT OR IGNORE INTO watch_targets (tool_slug, policy_url, pinned_host, extra_hosts, card_status, tool_name, active)
VALUES ('synthesia.io', 'https://www.synthesia.io/legal/privacy-policy', 'www.synthesia.io', NULL, 'unrated', 'Synthesia', 1);
SELECT tool_slug, policy_url, pinned_host, card_status, active FROM watch_targets WHERE tool_slug IN ('canva.com', 'descript.com', 'synthesia.io') ORDER BY tool_slug, id;

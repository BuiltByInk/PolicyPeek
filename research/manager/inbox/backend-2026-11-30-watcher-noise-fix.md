# Watcher noise fix + size cap (30 Nov 2026) — for manager / Elliot

- **What:** normaliser v2 (chrome, cookie banners, dates, tracking params, reorder), raw cap 500 KB → 5 MB with a 500 KB normalised-text cap, over-cap pages fail instead of being diffed, one-time re-baseline of old snapshots, rollbacks moved out of migrations folders, `workers_dev: true` in the production block too.
- **Why impactful:** runtime behaviour of the (undeployed) watcher, and the production worker would be reachable on workers.dev (POST /admin/run only, token-gated; everything else 404).
- **Not done:** no deploy, no D1 migration, cron still commented out.
- **Elliot decides:** production workers.dev exposure vs. a custom route; whether a pure "Last updated" date bump should alert (v2 ignores it).

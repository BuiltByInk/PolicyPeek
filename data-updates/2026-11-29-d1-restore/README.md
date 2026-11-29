# D1 restore, 29 Nov 2026 (applied on live, Elliot's explicit OK in chat)

Restores four drifted fields in live D1 (`policypeek-db`,
`95eb15f7-cce3-4d50-bba4-ffa2f3163f8c`) to the committed
`frontend/data/tools.json` values. Background:
`data-updates/2026-11-29-d1-drift/README.md`. Root-cause fix: PR #74
(merged, **not yet deployed**).

- **Export before writing:** `before.json` holds the full rows (`SELECT *`) at
  2026-11-29T13:05:48Z, plus a D1 Time Travel bookmark:
  `00001bd7-00000000-00005132-34c721519d2e2460458b8efbd6c2d2ca`.
- **Applied** through the Cloudflare API, one guarded UPDATE per row. Each
  applied only if `updated_at` still matched the export, and each changed
  exactly 1 row:

```sql
UPDATE tools SET summary = 'Company-wide policy, not product-verified — the only available source is Vercel''s general Privacy Notice, which was never scoped to v0 specifically and has no v0-specific policy text to verify facts against.'
  WHERE id = 3 AND domain = 'vercel.com' AND updated_at = '2026-10-25T04:01:02.349Z';
UPDATE tools SET data_retention = NULL, auto_published = 0
  WHERE id = 4 AND domain = 'lumalabs.ai' AND updated_at = '2026-10-26T04:01:07.790Z';
UPDATE tools SET data_retention = 'Load Balancer Logs: 7 days; Virtual Machine Logs: 7 days; Sentry: 90 days; Assistant threads: 1 day (default, auto-delete); Reported threads: 30 days; Web page summaries: max 1 day'
  WHERE id = 10 AND domain = 'kagi.com' AND updated_at = '2026-11-18T04:01:12.184Z';
UPDATE tools SET data_retention = 'User Content retained for periods described in ''Data Retention'' section (specific periods not stated in provided text)'
  WHERE id = 8 AND domain = 'you.com' AND updated_at = '2026-11-22T04:01:16.877Z';
```

- **Confirmed** by re-SELECT. Only those columns changed; `updated_at`,
  `last_checked_at` and every other column were left as they were.
- **Rollback:** put back the values in `before.json` (the same four columns),
  or use D1 Time Travel to the bookmark above. That restores the whole
  database to that moment, so prefer the per-row rollback.

Still to do: deploy PR #74. Until then, the live worker's recheck can
overwrite these rows again. vercel.com and lumalabs.ai are already past the
30-day recheck window, but about 34 older rows are ahead of them in the
3-per-day queue.

# Watch the 91 vendors of waves 8 and 9, 29 December 2026

**HELD.** Nothing has been run on any D1. Adds one policy page per new vendor to the policy watcher's own database,
`policypeek-watcher`, so the nightly run checks it for changes.

It covers every card in the five packages of 27 December: 19 + 20 + 16 vendors in wave 8, and 18 + 18 in wave 9.

## What is added

- **91 rows, 90 of them switched on.** One page per vendor, always one the card cites: normally the first, which is its main source.
- **Freshworks is added switched off** (`active = 0`). Its only cited page, `freshworks.com/terms/supplemental-terms/`, refused the
  watcher with HTTP 403 in November, and the Freshdesk card's copy of that page was switched off for it. Switched on, it would
  probably set off the failure email every night, as Canva did. Re-read it by hand.
- **Ten use another cited page**, because the first is a home, product, help or security page:

  | Vendor | First cited page | Watched instead |
  |---|---|---|
  | krisp.ai | Home page | AI security page, which holds the training wording |
  | reclaim.ai | Home page | Privacy policy |
  | usemotion.com | Security page | Master subscription agreement |
  | d-id.com | Product page | Privacy policy |
  | gamma.app | Help page | Terms |
  | beautiful.ai | Help page | Security page |
  | lepton.ai | Product page | NVIDIA's privacy policy |
  | bamboohr.com | Help page | AI addendum |
  | xero.com | Product page | Terms, new for existing customers from 28 December |
  | pandadoc.com | Help page | AI addendum |

- **The other 72 cited pages are not watched.** A change on one of them goes unnoticed. For example, Gamma's help page describes
  where its opt-out is. `workers/policy-watcher/scripts/seed-watch-targets.ts` adds every cited page of every card.

`pinned_host` is the page's own host and `extra_hosts` is empty, as in earlier packages. The watcher refuses a redirect to any other host.

## Pages most likely to fail

No page was fetched with the watcher itself, which is not a browser. These are the likely problems:

- **Help centres:** Lucid, QuillBot and Greenhouse. The watcher was refused by similar help centres at Miro, Otter and Midjourney.
- **Pages that may need JavaScript:** Workday's documentation, and LM Studio's privacy page, which had trouble loading during research.
- **Milvus** cites only its home page, so expect changes that have nothing to do with its policy.
- **Freepik and Magnific** share one page, so one change is reported twice.

After the first nightly run, list the problems with:

```sql
SELECT r.tool_slug, r.policy_url, r.status, r.reason FROM results r
WHERE r.run_id = (SELECT run_id FROM runs ORDER BY started_at DESC LIMIT 1)
  AND r.status IN ('failed', 'blocked_robots', 'flagged_redirect', 'skipped');
```

Switch off a page that can't be read with `UPDATE watch_targets SET active = 0 WHERE tool_slug = '...' AND policy_url = '...';`
and check it by hand from then on.

## Files

| File | What |
|---|---|
| `generate.mjs` | Builds the SQL from the five vendor packages. `--check` confirms it is current. |
| `apply.sql` | Adds the 91 rows. Stops, writing nothing, if a page is already watched with different details. Safe to run twice. |
| `verify.sql` | Read-only. 2 results, both must say `ok`. |
| `rollback.sql` | Deletes the 91 rows. Keeps any whose host settings changed since, and all recorded history. Safe to run twice. |

Tested on local SQLite only: `scripts/tests/watcher-sync-wave8-wave9-2026-12-29.test.mjs`.

## To release (Elliot)

No deploy is needed. All 91 cards are already in the 29 December export of the live catalogue. From `workers/`:

```sh
npx wrangler d1 execute policypeek-watcher --remote --env production -c policy-watcher/wrangler.jsonc \
  --file ../data-updates/2026-12-29-watcher-sync-wave8-wave9/apply.sql
npx wrangler d1 execute policypeek-watcher --remote --env production -c policy-watcher/wrangler.jsonc \
  --file ../data-updates/2026-12-29-watcher-sync-wave8-wave9/verify.sql
```

Both `verify.sql` results must say `ok`. The way back is the same command with `rollback.sql`.

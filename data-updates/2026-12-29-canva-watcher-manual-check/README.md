# Canva: switch the watcher to manual checks, 29 December 2026

**HELD.** Nothing has been run on any D1. Sets Canva's two pages to `active = 0` in the watcher's own database,
`policypeek-watcher`, so the nightly run stops requesting them.

## Why it keeps failing

`www.canva.com` refuses the watcher with HTTP 403. It isn't a wrong URL, a redirect, robots.txt or a parsing fault.

From read-only queries on `policypeek-watcher`, 29 December:

| Check | Result |
|---|---|
| Runs, 3 to 29 December | 27 of 27 failed with `http_403`, on both pages |
| Snapshots saved | None, so no Canva change could ever have been detected |
| robots.txt | Loads (HTTP 200), so the watcher reaches the host and is refused on the pages |
| Other active pages with a failure count | None |

Twelve pages that couldn't be watched were switched off on 30 November (`2026-11-30-watcher-sources`), most of them for
HTTP 403. Canva was added after that, in `2026-12-01-new-tools-batch1`, and never got the same check.

It matters because any failed page triggers the nightly failure email. Canva had the only failing pages in 11 of the last 14
runs, so the email arrives every night and a real failure is easy to miss.

## Why not fix the fetch

- **Pretending to be a browser** would get round a block Canva chose. The watcher identifies itself honestly, and that stays.
- **Another Canva page** would be on the same host, and wouldn't carry the wording the card quotes. Research on
  24 December found the main privacy policy loads for a different reader but states no default. It wasn't tried with the watcher.

## What this means for the card

Canva will have **no watched page**, so someone has to re-read both pages by hand. That is already true in practice.

Both were read on 29 December through a web reader, from copies stored on 28 December:

- **The verdict still fits.** Neither page states the default for personal accounts, so "Policy unclear" stands.
- **One detail looks out of date.** The card cites the AI Product Terms as "effective 26 June 2026". The page now says
  "Last updated: 30 November 2026". Open it in a browser before changing the card. This package doesn't touch the card.

## Files

| File | What |
|---|---|
| `apply.sql` | Sets the two rows to `active = 0`. Safe to run twice. |
| `verify.sql` | Read-only. 2 results, both must say `ok`. |
| `rollback.sql` | Sets them back to `active = 1`. Safe to run twice. |

Tested on local SQLite only: `scripts/tests/canva-watcher-manual-check-2026-12-29.test.mjs`.

## To release (Elliot)

No deploy is needed. From `workers/`, save the current rows first, then apply and verify:

```sh
npx wrangler d1 execute policypeek-watcher --remote --env production -c policy-watcher/wrangler.jsonc --json \
  --command "SELECT * FROM watch_targets WHERE tool_slug = 'canva.com'" > canva-watch-targets-before.json
npx wrangler d1 execute policypeek-watcher --remote --env production -c policy-watcher/wrangler.jsonc \
  --file ../data-updates/2026-12-29-canva-watcher-manual-check/apply.sql
npx wrangler d1 execute policypeek-watcher --remote --env production -c policy-watcher/wrangler.jsonc \
  --file ../data-updates/2026-12-29-canva-watcher-manual-check/verify.sql
```

Don't commit the saved JSON file.

The next nightly run should check two fewer pages and send no email, unless something else fails. Two Canva rows stay open in
`elliot_queue` (ids 19 and 21, `fetch_failed_3x`). They are left for you to clear once you have re-read the pages.

Running `seed-watch-targets.ts` again won't switch the pages back on, because it leaves `active` alone.

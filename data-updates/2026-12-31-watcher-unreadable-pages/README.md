# Six pages the watcher can't read: switch to manual checks, 31 December 2026

**HELD.** Nothing has been run on any D1. Sets six pages to `active = 0` in `policypeek-watcher`, so the nightly run stops
requesting them. All six failed in `run-2026-12-31T02-00-40-111Z`.

| Vendor | Page | Why |
|---|---|---|
| gamma.app | Terms | HTTP 403, a bot check. Same result when fetched again on 31 December |
| quillbot.com | Help article on data use | HTTP 403. Seen in this run only |
| zendesk.com | Supplemental terms | HTTP 403. Also refused the 30 December review |
| zendesk.com | AI Data Use Information | HTTP 403. Also refused the 30 December review |
| craft.do | Terms | The HTML holds no text without JavaScript |
| minimax.io | API privacy policy | The policy text is only inside a script, which the watcher strips |

This follows playbook 4. We don't work around a block. Afterwards none of these pages is watched, so someone has to re-read
them by hand. No card is changed. The MiniMax card also cites `www.minimax.io/audio/doc/privacy-policy.html`. It covers a different
product and wasn't tested, so it isn't added here.

Not included:

- **workday.com:** a bug in our normaliser, fixed in `workers/policy-watcher/src/normalise.ts` (v4).
- **deepgram.com:** HTTP 429. It may be temporary, so check its failure count first.

## To release (Elliot)

From `workers/`. First look at the failure counts, and leave out any page that has been read successfully:

```sh
npx wrangler d1 execute policypeek-watcher --remote --env production -c policy-watcher/wrangler.jsonc \
  --command "SELECT tool_slug, policy_url, active, consecutive_failures FROM watch_targets WHERE tool_slug IN ('craft.do','minimax.io','gamma.app','quillbot.com','zendesk.com','deepgram.com')"
npx wrangler d1 execute policypeek-watcher --remote --env production -c policy-watcher/wrangler.jsonc \
  --file ../data-updates/2026-12-31-watcher-unreadable-pages/apply.sql
npx wrangler d1 execute policypeek-watcher --remote --env production -c policy-watcher/wrangler.jsonc \
  --file ../data-updates/2026-12-31-watcher-unreadable-pages/verify.sql
```

`verify.sql` must say `ok`. The way back is `rollback.sql`.
Tested on local SQLite only: `scripts/tests/watcher-unreadable-pages-2026-12-31.test.mjs`.

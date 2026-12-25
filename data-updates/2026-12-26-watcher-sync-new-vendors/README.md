# Watch the 57 new vendors, 26 December 2026

**HELD.** Nothing has been run on any D1. Adds one policy page per new vendor to the policy watcher's own database,
`policypeek-watcher`, so the nightly run checks it for changes.

It covers every card in the four packages of 25 December: 19 developer, 12 enterprise, 17 wave 6 and 9 wave 7 vendors.

## What is watched

- **One page per vendor**, always one the card cites: normally the first, which is its main source. The pages are in `apply.sql`.
- **Four use another cited page**, because the first isn't the policy itself:

  | Vendor | First cited page | Watched instead |
  |---|---|---|
  | augmentcode.com | Pricing page | Professional terms of service |
  | continue.dev | Home page | Terms |
  | docusign.com | Help page | AI attachment to the terms |
  | typeform.com | Launch blog post | Service terms |

- **The other 84 cited pages are not watched.** A change on one of them goes unnoticed. For example, Docusign's help page
  holds its opt-out. `workers/policy-watcher/scripts/seed-watch-targets.ts` adds every cited page of every
  card, so running it after this would add those 84 as well.

`pinned_host` is the page's own host and `extra_hosts` is empty, as in earlier packages. The watcher refuses a redirect to any other host.

## Skipped: none

- **Company-wide policies** (Vercel and Atlassian, `shared_domain_unverified`) are included. The watcher has no rule against
  them, and they keep that status as `card_status`. `vercel.com` is also on the watcher's recheck list, so its changes always go to a person.
- **Blocked pages.** Pages that refused to load during research were never cited, so none are here. For example,
  Box's terms gave HTTP 403, so its AI FAQ is watched instead.
- **Not tested:** no page was fetched with the watcher itself, which is not a browser. Some may still refuse it, load without
  their text, or be ruled out by robots.txt. Box's help centre is a likely one.

## After the first nightly run

A page the watcher can't read is listed in the nightly failure email, and joins Elliot's queue after three failures in a row.
List the problems with:

```sql
SELECT r.tool_slug, r.policy_url, r.status, r.reason FROM results r
WHERE r.run_id = (SELECT run_id FROM runs ORDER BY started_at DESC LIMIT 1)
  AND r.status IN ('failed', 'blocked_robots', 'flagged_redirect', 'skipped');
```

Switch off a page that can't be read with `UPDATE watch_targets SET active = 0 WHERE tool_slug = '...' AND policy_url = '...';`
and check it by hand from then on.

## If you skipped a vendor package

This adds all 57, and the watcher can't see which cards exist. After `verify.sql`, switch off the vendors that have no card:

```sql
-- Skipped 3g, 2026-12-25-new-dev-ai-vendors
UPDATE watch_targets SET active = 0 WHERE tool_slug IN ('groq.com', 'together.ai', 'fireworks.ai', 'openrouter.ai', 'huggingface.co', 'replicate.com', 'deepgram.com', 'assemblyai.com', 'pinecone.io', 'langchain.com', 'cerebras.ai', 'modal.com', 'cartesia.ai', 'voyageai.com', 'bfl.ai', 'fal.ai', 'wandb.ai', 'langfuse.com', 'helicone.ai');
-- Skipped 3h, 2026-12-25-new-enterprise-ai-vendors
UPDATE watch_targets SET active = 0 WHERE tool_slug IN ('linear.app', 'vercel.com', 'databricks.com', 'snowflake.com', 'posthog.com', 'sentry.io', 'datadoghq.com', 'vapi.ai', 'retellai.com', 'glean.com', 'qodo.ai', 'hebbia.com');
-- Skipped 3i, 2026-12-25-new-wave6-vendors
UPDATE watch_targets SET active = 0 WHERE tool_slug IN ('atlassian.com', 'loom.com', 'coderabbit.ai', 'cognition.ai', 'augmentcode.com', 'e2b.dev', 'browserbase.com', 'firecrawl.dev', 'exa.ai', 'tavily.com', 'portkey.ai', 'braintrust.dev', 'arize.com', 'krea.ai', 'framer.com', 'clickup.com', 'airtable.com');
-- Skipped 3j, 2026-12-25-new-wave7-vendors
UPDATE watch_targets SET active = 0 WHERE tool_slug IN ('continue.dev', 'docusign.com', 'dropbox.com', 'box.com', 'gong.io', 'clay.com', 'coda.io', 'webflow.com', 'typeform.com');
```

If you run the package later, set the same rows back to `active = 1`. Running `apply.sql` again doesn't.

## Files

| File | What |
|---|---|
| `generate.mjs` | Builds the SQL from the four vendor packages. `--check` confirms it is current. |
| `apply.sql` | Adds the 57 rows. Stops, writing nothing, if a page is already watched with different details. Safe to run twice. |
| `verify.sql` | Read-only. 2 results, both must say `ok`. |
| `rollback.sql` | Deletes the 57 rows. Keeps any whose host settings changed since, and all recorded history. Safe to run twice. |

Tested on local SQLite only: `scripts/tests/watcher-sync-new-vendors-2026-12-26.test.mjs`.

## To release (Elliot)

This is step 8c of `DEPLOY_RUNBOOK_2026-12-24_PRIVACY_AS_CODE.md`, after steps 3g to 3j and 8b.
If a vendor package changes before launch, run `generate.mjs` again. A test fails until you do.

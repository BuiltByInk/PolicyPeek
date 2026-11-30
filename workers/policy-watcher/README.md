# Policy watcher (Tasks 2–4)

Not deployed. Do not run `wrangler deploy`, do not apply migrations to any remote D1, and do not bind this worker to `policypeek-db` or `policypeek-outreach`.

This worker has its own D1 (`policypeek-watcher` / `policypeek-watcher-dev`, both created; migrations 0001–0002 applied to both, do not re-run), an R2 snapshot bucket, and a queue. It never writes live badges. A passing auto-publish gate writes a `proposed_publishes` row and a publishable `change_log` row only. A verdict-direction change is recorded with `publishable=0` and `elliot_approved=0` until Elliot signs it off. Failures and three consecutive fetch failures go to `elliot_queue`.

The default nightly path fetches, normalises, hashes and diffs. It makes no model call when the hash is unchanged. When a change is detected, the queue consumer runs the verdict step (`evaluatePending.ts`): two independent Anthropic calls (`model.ts`, same model as the backend; the second never sees the first's output) and then the gate. At most 10 changes per run get model calls. The rest, and any change with no API key, no `card_status`, or only a PDF, go to `elliot_queue` with a reason. Each change is evaluated at most once (`verdict_evals`). Auto-publish requires all four of: every relied-on quote still verbatim; the same verdict direction; an independent second opinion that agrees; and the tool not being on the held, 10 Nov recheck, or medium-flag lists.

Host pin is exact. A target that redirects to another host (including a `www.` variant) must list it in `watch_targets.extra_hosts` as a JSON array, e.g. `UPDATE watch_targets SET extra_hosts = '["www.example.com"]' WHERE tool_slug = 'example.com';`. Every redirect hop is checked against the pin and that host's robots.txt before it is requested. Results are idempotent per run and target, so a retried queue message does nothing twice.

`card_status` and `tool_name` come from the read-only policypeek-db export via `scripts/seed-watch-targets.ts`. Re-run the seed after a badge changes; it upserts those two columns only.

Weekly new-tool selection (`weeklyNewTools.ts`) is code only. Batch size is configurable, clamped 5–10 (default 8). It does not research or add tools by itself. Cards must cite the vendor's own page and pass the same gate.

Normaliser v2 (30 Nov 2026, noise fix after the 15:38 manual run): main content first (`<main>`, `role="main"`, `<article>`, used only when it holds most of the page's text), depth-aware removal of nav/header/footer/aside/form/dialog, ARIA chrome roles and cookie/consent banners (OneTrust, Cookiebot, Didomi, Usercentrics, generic `cookie-banner` etc. as whole class/id tokens, so a "cookie policy" section is kept), human-readable dates and relative times, tracking/cache-busting URL params, and exact site-chrome lines ("Accept all cookies", "Was this page helpful?"). A change that only reorders lines is `ok_unchanged` (`reordered_lines_only`). Snapshots carry `normaliser` in R2 metadata. A target whose last snapshot came from an older normaliser, or from a body cut at the old 500 KB cap, is re-baselined once (`ok_first`, reason `rebaselined ...`, no `changes` row), so the first run after deploying v2 reports no changes.

Size limits: 5 MB raw download (was 500 KB; DeepL, Anthropic and docs.devin.ai exceeded it, mostly inline JS), 500 KB of normalised text. A page over either cap fails (`body_over_cap` / `text_over_cap`) and is never snapshotted or diffed, so a half-read page can't produce a change; three failures in a row go to `elliot_queue` as before.

Rollbacks live in `rollbacks/`, never `migrations/` (`wrangler d1 migrations apply` runs every .sql in `migrations_dir`). A test enforces this for the watcher and backend.

Local tests: from `workers/`, `npm test` and `npm run typecheck`. Migrations 0001–0002 are applied to both remote DBs. 0003 must be applied before this version runs (see the deploy steps on PR #50).

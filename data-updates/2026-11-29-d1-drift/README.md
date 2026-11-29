# D1 vs committed tools.json drift (read-only check, 29 Nov 2026)

Read-only `SELECT`s against live D1 (`policypeek-db`, id
`95eb15f7-cce3-4d50-bba4-ffa2f3163f8c`; the Cloudflare dashboard shows it as
"PolicyPeek") through the Cloudflare MCP connector, compared with
`frontend/data/tools.json` at `origin/main` (d0d7c9f). **Nothing was written to
D1. There is no apply.sql here.** Any restore needs Elliot's explicit OK naming
it, and an export of the affected rows first.

The policy wording was checked against the live pages on 29 Nov 2026
(kagi.com/privacy, you.com/privacy, lumalabs.ai/legal/privacy-policy).

| Domain | Field | Live D1 | Committed tools.json | Recommendation |
|---|---|---|---|---|
| vercel.com | summary | Generic shared-domain line ("Policy text is shared across multiple company products…") | Product-specific: Vercel's general Privacy Notice was never scoped to v0 | **Restore committed.** It explains why v0 is unverified. Verdict is the same either way. |
| vercel.com | last_checked_at | 2026-10-25 | 2026-09-01 | Keep D1 (a real later check, verdict unchanged). |
| lumalabs.ai | data_retention | Paragraph quote cut off mid-word: "…Followi…" | null | **Restore committed (null)** for now. Truncated text would show a broken sentence. If wanted later, replace it with a complete, steward-approved sentence from the policy. |
| lumalabs.ai | auto_published | 1 (true) | false | **Restore committed (false).** The row was human-approved. `auto_published` drives the "Reviewed by a human" line (types.ts), so true would wrongly drop that claim. |
| lumalabs.ai | last_checked_at | 2026-10-26 | 2026-09-18 | Keep D1. |
| kagi.com | data_retention | Adds "(sampled)" to Sentry; drops "Web page summaries: max 1 day" and "(default)" on Assistant threads | Includes the web-summary period and the default note | **Restore committed.** The live policy still states the summaries "not more than a day" period. Optionally add "(sampled)", which the policy also supports. |
| kagi.com | last_checked_at | 2026-11-18 | 2026-10-16 | Keep D1. |
| microsoft.com | data_retention | "By default, we store conversation activity for 18 months." | "18 months by default" | **Keep D1.** Same meaning, fuller wording close to the source. |
| microsoft.com | last_checked_at | 2026-11-29 | 2026-10-18 | Keep D1. |
| you.com | data_retention | Pointer to the Data Retention section + de-identified/aggregated reuse | Pointer + "(specific periods not stated in provided text)" | **Restore committed.** The live policy gives no fixed periods; the committed text says so, and D1's version loses that. |
| you.com | last_checked_at | 2026-11-22 | 2026-10-17 | Keep D1. |
| abacus.ai | last_checked_at | 2026-11-04T10:30:44Z | 2026-11-04T00:00:00Z | Keep D1 (same day, the actual time of the check). |
| amazon.com | last_checked_at | 2026-11-21 | 2026-10-16 | Keep D1 (a later recheck, verdict unchanged). |
| figma.com | last_checked_at | 2026-11-04T10:30:44Z | 2026-11-04T00:00:00Z | Keep D1. |

All eight rows also carry `opt_out_available` in D1. Committed rows don't
(only Midjourney's does); the generator fix in this PR adds it.

## Cause (seen in code, not fixed here)

When a recheck auto-publishes an unchanged verdict, the `UPDATE` in
`backend/src/admin.ts` (around line 248) rewrites `summary`, `data_retention`
and the other fact columns from the fresh extraction and sets
`auto_published = 1`. For shared-domain tools the summary becomes the generic
line at `admin.ts:79`. That matches the vercel.com, lumalabs.ai, kagi.com and
you.com drift: steward-approved text overwritten, and a human-approved row
re-marked as auto-published. A one-off D1 restore will drift again on the next
recheck unless this changes. That needs a
Backend Agent change (for example, keep steward-approved fields when the verdict
is unchanged) and a security pass. It's flagged for the manager, not made here.

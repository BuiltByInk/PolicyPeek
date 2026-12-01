# OUTREACH_DB migrations: clarification emails (29 Nov 2026)

These files target the **policypeek-outreach** D1 (binding `OUTREACH_DB`), not
policypeek-db. None of them has been applied anywhere. Code: `backend/src/clarify.ts`.

| File | What it does |
|---|---|
| `2026-11-29-clarify-emails.sql` | Adds `clarify_queue`, `clarify_send_log`, `clarify_confirmations`, `clarify_verdict_reapprovals`. Reuses the existing `suppressions` table (no-op on live). |
| `../../rollbacks/outreach/2026-11-29-clarify-emails.rollback.sql` | Drops only the `clarify_*` tables. Lives in `backend/rollbacks/` so `wrangler d1 migrations apply` can never run it. |
| `2026-11-29-clarify-seed.sql` | First 15 rows. **No address is verified**, so nothing sends until each is checked. |

## Turning it on (Elliot, in this order)

1. **Pause or retire the old sender first.** The `policypeek-outreach` Worker is live
   (`OUTREACH_ENABLED=true`, `OUTREACH_MODE=live`, 09:00 UTC Mon–Fri, its own 5/day cap).
   This sender counts the old Worker's sends, but the old Worker does not count these,
   so with both running a day could reach 10. To pause it:
   `npx wrangler d1 execute policypeek-outreach --remote --command "UPDATE outreach_settings SET value = '1' WHERE key = 'paused'"`
2. Snapshot, then apply the migration:
   `npx wrangler d1 export policypeek-outreach --remote --output=outreach-before-clarify.sql`
   `npx wrangler d1 execute policypeek-outreach --remote --file=./migrations/outreach/2026-11-29-clarify-emails.sql`
3. Apply the seed: `... --file=./migrations/outreach/2026-11-29-clarify-seed.sql`
4. For each seed row, open `address_source_url`, check the exact address is on the
   company's own page, fix it if not, then mark it verified:
   `UPDATE clarify_queue SET address_verified_by = 'Elliot', address_verified_at = '2026-12-01' WHERE id = 7;`
5. For any audit-flagged card you're happy with (ChatGPT, Notion, HeyGen, Perplexity,
   Intercom are in the seed), re-approve its current verdict:
   `curl -X POST https://api.getpolicypeek.com/v1/admin/clarify/reapprovals -H "X-Admin-Token: $ADMIN_TOKEN" -H "content-type: application/json" -d '{"domain":"openai.com","verdict":"compliant_with_caveats"}'`
6. Security review of the `OUTREACH_DB` write access and the unpinned `CLARIFY_EMAIL`
   binding, then deploy the backend. `OUTREACH_AUTOSEND` ships as `"off"`.
7. Dry run: set `OUTREACH_AUTOSEND` = `dry_run` (Workers → policypeek-backend →
   Settings → Variables). At the next 10:00 UTC tick it logs each email it would send
   (Workers Logs, event `clarify_dry_run`) and writes `mode = 'dry_run'` rows to
   `clarify_send_log`. Any time: `GET /v1/admin/clarify/preview` (no writes).
8. Live: set `OUTREACH_AUTOSEND` = `on`. Off again: any other value, or delete it.

## Day to day

- Replies arrive only in Proton. Nothing reads them.
- A reply: `POST /v1/admin/clarify/queue/<id>/replied` (stops the follow-up).
- "stop": `POST /v1/admin/clarify/queue/<id>/stopped` (also suppresses the address and domain for both senders).
- A confirmation: `POST /v1/admin/clarify/confirmations` with
  `{"domain","company","confirmed_on":"YYYY-MM-DD","quote","approved":true|false,"queue_id"}`;
  approve later with `POST /v1/admin/clarify/confirmations/<id>/approve`. No badge uses this yet.
- New rows: `INSERT INTO clarify_queue (...)` with `verdict_at_queue` = the card's current
  `compliance_status` and `policy_version` = its last-checked date. A date bump alone is not a
  new version: if the quote, source page and verdict match an earlier row for that company
  (dates ignored), the new row is never emailed (skip reason `date_only_change_of_row_<id>`).

## Rules the code enforces

- Max 5 live sends a UTC day across this sender and `outreach_sends`; the table also refuses a 6th (`slot` 1–5).
- One follow-up, 14+ days after the first, only if the row is still `sent`. Max 2 per company per policy version (one row per `(domain, policy_version)`, one initial + one follow-up per row). A row that differs from an earlier one only by dates doesn't count as a new version.
- Role addresses only (privacy, dpo, dataprotection, legal, compliance; support only with `support_fallback = 1`), on the company's domain or with a recorded exception, copied from a page on the company's own site, and checked by a person.
- Skipped: suppressed address/domain; any company the old outreach Worker already has; tools not in the published catalog; shared-domain and not-an-AI-tool cards; a card whose verdict changed since the row was queued; audit-flagged cards without a re-approval of the current verdict.
- Template: fixed copy, banned sales/accusation wording (outside the company's own quote), links only to the card and the company's policy page, the fixed footer.

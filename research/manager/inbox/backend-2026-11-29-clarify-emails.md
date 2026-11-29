# Backend: automated clarification emails (clarify.ts), 29 Nov 2026

Requested by Elliot (via Grok), PR only. Escalate to Elliot: this changes what data
is sent, adds a schema, and widens OUTREACH_DB from read-only to read-write.

**What.** `backend/src/clarify.ts`: up to 5 neutral emails a UTC day to AI tool
companies' role addresses asking them to confirm or correct the card's reading; one
follow-up at 14 days. Off by default (`OUTREACH_AUTOSEND`), dry-run mode, admin
endpoints behind ADMIN_TOKEN. Migration + seed for OUTREACH_DB, files only.

**Files.** `backend/src/clarify.ts`, `clarify.test.ts`, `index.ts` (Env, one admin
route, 10:00 UTC tick of the */15 cron), `outreachDbScan.test.ts` (rules widened for
clarify.ts), `wrangler.toml` (`[vars] OUTREACH_AUTOSEND = "off"`, new unpinned
`CLARIFY_EMAIL` send_email binding), `backend/migrations/outreach/*`,
`backend/test-fixtures/outreach/legacy-schema.sql`.

**Risk.** Security posture: first writes to OUTREACH_DB from this Worker, first HTTP
route that touches OUTREACH_DB (admin only), and a send binding not pinned to Elliot.
Overlap: the separate `policypeek-outreach` Worker already sends clarification
emails live and reads replies (`policypeek-outreach-reply`); both must not run at once.

**Undo.** Leave `OUTREACH_AUTOSEND` off; revert the PR; run the rollback SQL.

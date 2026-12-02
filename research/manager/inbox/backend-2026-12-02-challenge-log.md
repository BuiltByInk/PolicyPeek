# Backend: private challenge log, 2 Dec 2026 (PR only; Elliot's request)

Impactful under the sign-off rule (schema, a new auth path, a CSP exception, data stored),
so it needs Elliot's review in the PR. Nothing applied: the migration is a file only.

- **Schema:** new table `challenge_log` in policypeek-db (`backend/migrations/2026-12-02-add-challenge-log.sql`,
  additive; rollback `backend/rollbacks/2026-12-02-add-challenge-log.rollback.sql`). Not in the outreach DB.
- **Who writes it:** Elliot only, via admin JSON endpoints (X-Admin-Token) or an HTML form. No cron, check,
  recheck or outreach code imports it (enforced by a test). No AI reads replies or fills it in.
- **New auth path:** the form page accepts HTTP Basic auth whose password is ADMIN_TOKEN (constant-time),
  because a browser form can't send X-Admin-Token. Only that one route accepts Basic; it doesn't open the API.
- **CSP exception:** only `/v1/admin/challenge-log/form` gets `form-action 'self'`; still no scripts or other
  origins. Form POSTs must be same-origin (CSRF guard).
- **Public trace:** optional tool-page line ("Vendor confirmed on …" / "Corrected after vendor feedback on …"),
  flag `SHOW_VENDOR_FEEDBACK = false`. Its data file holds only domain → {outcome, date}.

## Summary
<!-- Briefly describe what this PR changes and why. -->

## Security Review (`SECURITY.md`)
- [ ] `node scripts/security-pr-check.mjs --base origin/main` passes with zero blockers
- [ ] `node scripts/predeploy-check.mjs --warn` passes locally
- [ ] Reviewed against all applicable domains in [`SECURITY.md`](SECURITY.md):
  - [ ] Auth / timing-safe secret comparison / server-side entitlement checks
  - [ ] SSRF-safe fetches (`backend/src/ssrf.ts`) & untrusted input/LLM sanitization
  - [ ] Parameterized D1 SQL (`.bind(...)`), XSS escaping, and HTTP security headers
  - [ ] Concurrency & rate-limiting invariants (no check-then-act races)
  - [ ] Billing/webhook signature verification & no live Stripe/Resend keys or calls
  - [ ] Paired rollback in `backend/rollbacks/` for any `backend/migrations/*.sql` (or 4-file `data-updates/` package)
  - [ ] `backend/src/rules.ts` and `backend/src/autoPublish.ts` invariants preserved (or explicitly flagged for Elliot's approval)
  - [ ] No secrets, `.env`/`.dev.vars`, private keys, or `anonymous_check_log` client IPs tracked

## Verification & Rollback
- **Commands run:**
- **Rollback plan:**

# PolicyPeek Security Policy & PR Security Review Standard

This document is the authoritative security policy for **PolicyPeek** (`getpolicypeek.com`, `api.getpolicypeek.com`, the browser extension, and Cloudflare Workers). It serves two purposes:

1. **Vulnerability Disclosure Policy** (surfaced in GitHub's Security tab and aligned with `https://getpolicypeek.com/.well-known/security.txt`).
2. **Mandatory Pull Request Security Review Standard** — every PR targeting `main` (human- or agent-authored) is checked against this rubric automatically in CI (`scripts/security-pr-check.mjs`) and by a read-only security reviewer before merge.

---

## 1. Reporting a Vulnerability

If you discover a security vulnerability in PolicyPeek, please report it privately rather than opening a public issue:

- **Contact:** `hello@getpolicypeek.com` (see also `frontend/public/.well-known/security.txt`)
- **Include:** Affected URL/endpoint/component, reproduction steps or proof of concept, and impact assessment.
- **Response target:** Acknowledgement within 72 hours; remediation timeline coordinated privately prior to disclosure.
- **In scope:** `getpolicypeek.com`, `api.getpolicypeek.com`, the PolicyPeek browser extension, and code in this repository.
- **Out of scope:** Denial-of-service / volumetric load testing against live production infrastructure, social engineering, or third-party platforms outside our control.

---

## 2. PR Security Review Policy & Merge-Blocking Rules

Every PR targeting `main` must pass **both**:

1. **Automated Security Gate (CI):**
   - `.github/workflows/security-review.yml` runs `node scripts/security-pr-check.mjs` against the PR diff.
   - `.github/workflows/ci.yml` runs `node scripts/predeploy-check.mjs --warn` (backend Vitest + `tsc`, frontend Astro build, `npm audit`, secret/env-file leak checks, client-IP dump checks, and `scripts/tests/*.test.mjs`).
2. **Structured Security Review (Agent / Maintainer):**
   - A read-only reviewer (never solely the author of a security-sensitive change) audits the full PR diff (`git diff origin/main...HEAD`) against the 8 domains in Section 3 and issues either `APPROVED` or `BLOCKERS`.

### Severity & Merge Gate

| Severity | Meaning | Merge Action |
|---|---|---|
| **CRITICAL** | Exploitable auth bypass, SSRF bypass, SQL injection, XSS, leaked production secret, or unguarded live-infra mutation | **BLOCK MERGE** — fix and re-review |
| **HIGH** | Missing timing-safe secret compare, concurrency/rate-limit bypass, missing D1 migration rollback, weakened verdict/auto-publish gate, unverified webhook signature | **BLOCK MERGE** — fix and re-review |
| **MEDIUM** | Defense-in-depth gap, missing input cap, overly broad CORS/permissions, incomplete audit/error handling | Fix before merge, or record explicit accepted risk + follow-up signed off by Elliot |
| **LOW** | Hardening suggestion or minor hygiene improvement | Advisory — fix opportunistically or log |

### Mandatory Human Sign-Off Triggers

Even if automated checks pass, any PR touching the following high-risk surfaces **requires Elliot's explicit approval** before merge:

- Verdict or publish invariants: `backend/src/rules.ts`, `backend/src/autoPublish.ts`
- Auth, SSRF, rate-limiting, or security headers: `backend/src/auth.ts`, `backend/src/ssrf.ts`, `backend/src/rateLimit.ts`, `backend/src/securityHeaders.ts`, `backend/src/cors.ts`
- Database schemas or data updates: `backend/migrations/*`, `data-updates/*`
- Deployment/CI configuration: `**/wrangler.toml`, `**/wrangler.jsonc`, `.github/workflows/*`
- Privacy/telemetry posture: any new analytics, third-party client requests, or user data collection (must update the privacy policy first)

---

## 3. Eight-Domain PR Security Audit Checklist

Reviewers must check every applicable domain below against the PR diff (`git diff origin/main...HEAD`).

### Domain 1 — Authentication, Authorization & Secrets Comparison
- [ ] Every admin or privileged route enforces `requireAdminToken()` (or `requireAdminBasic()` strictly on `/v1/admin/challenge-log/form`) in `backend/src/auth.ts`.
- [ ] All secret/token comparisons are **timing-safe** (SHA-256 digest + constant-time byte loop via `timingSafeEqual` or `crypto.subtle.timingSafeEqual`). Plain `===`, `==`, or `!==` against `ADMIN_TOKEN`, webhook secrets, or session tokens is a **HIGH** blocker.
- [ ] API keys are stored only as cryptographic hashes (`api_keys.key_hash` via SHA-256), never plaintext.
- [ ] Paid/workspace/entitlement checks are enforced server-side from verified D1 session/key state — never trusted from client-supplied headers, query params, or request bodies (prevent IDOR and privilege escalation).
- [ ] Admin routes never return permissive CORS headers.

### Domain 2 — SSRF, Outbound Fetches & Untrusted Content
- [ ] Every outbound fetch of a user-submitted, rechecked, or external policy URL goes through `safeFetchTextWithFinalUrl()` in `backend/src/ssrf.ts` (enforcing `http`/`https`, ports 80/443, no URL credentials, blocked private/loopback/link-local/metadata/CGNAT/reserved IPv4 & IPv6 ranges, Cloudflare DoH resolution with fail-closed behavior, manual redirect validation up to 5 hops, 20s timeout, and 500 KB body cap).
- [ ] Redirect destination validation (`check.ts`) still flags cross-site redirects and HTTPS-to-HTTP downgrades for human review.
- [ ] Untrusted page HTML and LLM extraction responses are treated as hostile: stripped of control/invisible characters, length-capped (`sanitizeFacts`, `textUtil.ts`), and validated against strict schemas (non-boolean facts coerce to `null`).
- [ ] Request body and field size limits remain enforced (16 KB JSON body cap, 2,048-char `source_url`, 100-char `name`, 253-char hostname).

### Domain 3 — Injection, XSS & HTTP Security Headers
- [ ] **SQL Injection:** Every D1 query uses `.prepare("... ? ...").bind(...)`. String interpolation (`${...}`) or string concatenation of untrusted or dynamic input into SQL is a **CRITICAL** blocker.
- [ ] **XSS:** Every rendered LLM-extracted string, tool name, URL, or user input is safely escaped. Any use of Astro `set:html`, `innerHTML`, `dangerouslySetInnerHTML`, or raw HTML template strings (such as `backend/src/challengeLog.ts`) is explicitly sanitized/escaped and reviewed.
- [ ] **No dynamic code execution:** No `eval()`, `new Function()`, or untrusted script injection.
- [ ] **Security Headers:** `withSecurityHeaders()` in `backend/src/securityHeaders.ts` remains applied to all Worker responses (`HSTS`, lock-down `CSP`, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: no-referrer`, `Permissions-Policy`, `X-Robots-Tag: noindex`). Frontend `_middleware.js` preserves `Vary: Accept` and never serves HTML as Markdown or traverses outside static assets.

### Domain 4 — Concurrency, Rate Limiting & Abuse Controls
- [ ] No check-then-act races on rate-limit caps or publish gates (see `security/review-2026-09-06-concurrency.md`).
- [ ] Free-tier daily slot reservation (`tryReserveDailySlot` in `backend/src/rateLimit.ts`) remains atomic (`INSERT OR IGNORE` on `(client_ip, day_bucket)`), enforces `GLOBAL_DAILY_CHECK_CAP`, and releases slots on validation/fetch errors before returning `202`.
- [ ] Auto-publish writes (`tryAutoPublishAtomic`) remain guarded with compare-and-swap / conflict handling so concurrent writers cannot silently overwrite a changed verdict.
- [ ] Client IP identity (`getClientIp` in `backend/src/clientIp.ts`) trusts `CF-Connecting-IP`, only accepts `X-Forwarded-For` on `localhost`, normalizes IPv6 to `/64` and IPv4-mapped IPv6 to IPv4, and falls back to `"unknown"`. `X-PP-Client-IP` (from the MCP server) counts only with a matching `INTERNAL_MCP_SECRET`, compared in constant time (`backend/src/internalClient.ts`).

### Domain 5 — Billing, Webhooks & Transactional Email (Stripe / Resend)
- [ ] Stripe webhook handlers verify the `Stripe-Signature` header against the raw request body using a timing-safe comparison before parsing or acting on any event payload.
- [ ] Webhook handlers are idempotent across retries and out-of-order delivery.
- [ ] No live Stripe (`sk_live_*`, `rk_live_*`, `whsec_*`) or Resend (`re_*`) keys, charges, customers, or emails are hardcoded or triggered in code, build steps, or tests.
- [ ] Transactional emails escape/sanitize dynamic fields and prevent header injection.

### Domain 6 — Data Integrity, D1 Migrations & Rollback Safety
- [ ] Every new schema migration in `backend/migrations/<name>.sql` has a paired, valid rollback in `backend/rollbacks/<name>.sql` (or matching rollback filename).
- [ ] Every D1 data update package under `data-updates/<dir>/` includes all four files: `apply.sql`, `verify.sql`, `rollback.sql`, and `README.md`, with guarded `WHERE` clauses.
- [ ] Production D1 (`PolicyPeek`) remains the sole catalog source of truth; `frontend/data/tools.json` is never treated as an independent write target, and the Astro build never calls live APIs.
- [ ] No tracked `.sql` dumps, logs, or responses leak `anonymous_check_log` client IPs.

### Domain 7 — PolicyPeek Core Invariants & Privacy
- [ ] **Facts vs. Verdicts:** `backend/src/extraction.ts` outputs structured facts only; `computeVerdict()` in `backend/src/rules.ts` remains the sole deterministic authority for the six `ComplianceStatus` values.
- [ ] **Review Gate:** `backend/src/autoPublish.ts` is not weakened or bypassed (Wayback sources, first-time favourable verdicts, null critical facts, and recheck status flips still queue for review).
- [ ] **Privacy:** Any new cookie, local storage key, third-party request, analytics beacon, or persisted user field has a corresponding privacy policy review.

### Domain 8 — Secrets Hygiene, Supply Chain & CI/CD Boundaries
- [ ] No `.env`, `.dev.vars`, `*.pem`, `*.key`, or secret-looking strings are tracked or introduced.
- [ ] `npm audit` passes cleanly for `backend/` (`--omit=dev`) and `frontend/`.
- [ ] No PR code or workflow executes unauthorized live mutations (`wrangler deploy`, `wrangler pages deploy`, `wrangler secret`, or remote D1 writes).
- [ ] GitHub Actions workflows declare least-privilege `permissions:` (default `contents: read`), avoid untrusted `pull_request_target` code execution, and do not interpolate untrusted PR titles/bodies directly into shell `run:` commands.

---

## 4. Executing a PR Security Review

### Step 1 — Run Automated Checks Locally
```bash
# Deterministic PR diff security scanner (compares HEAD against origin/main)
node scripts/security-pr-check.mjs --base origin/main

# Full pre-deploy security & build gate
node scripts/predeploy-check.mjs --warn
```

### Step 2 — Inspect the Full PR Diff
```bash
git diff --stat origin/main...HEAD
git diff origin/main...HEAD
```

### Step 3 — Emit the Standardized Security Verdict

Every reviewer (human or Reviewer Agent) reports **only** one of the following verdicts:

- **`APPROVED`** — followed by 1–3 concise bullets confirming:
  - Commit range / HEAD SHA reviewed
  - Automated check status (`security-pr-check.mjs` and `predeploy-check.mjs`)
  - Auth, SSRF, D1/rollback, billing/email, and architecture-invariant posture (plus any dashboard-only controls noted as unverified from repo)
- **`BLOCKERS`** — prioritized most severe first, with each item specifying:
  - **Severity:** `CRITICAL` | `HIGH` | `MEDIUM`
  - **Location:** `path/to/file.ts:line` (symbol)
  - **Issue & Risk:** Concrete exploit or failure mode
  - **Required Fix:** Specific remediation (in words; reviewer remains read-only)

---

## 5. Dashboard-Only Controls (Not Verifiable From Repo)

Reviewers must never assume these controls are active from code alone; verify them in the Cloudflare / vendor dashboards during releases (see `DEPLOY_RUNBOOK_*.md`):

- Cloudflare WAF / edge rate-limiting rules on `/v1/lookup`, `/v1/check`, and `/v1/admin/*`
- Anthropic API monthly spend limit and key rotation
- `ADMIN_TOKEN` entropy and rotation in Cloudflare Workers secrets
- Stripe webhook endpoint secret and live/test mode isolation
- Workers observability & alert secret configuration (`ALERT_BOT_TOKEN`, `ALERT_CHAT_ID`)

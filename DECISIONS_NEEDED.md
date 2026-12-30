# Decisions Needed

This file holds decisions and questions that are still open or waiting on Elliot. Any agent may append a new dated entry under its own heading; only the docs agent marks entries resolved or superseded. Settled entries move, unchanged, to `DECISIONS_ARCHIVE.md` (split done 2026-09-19, manager decision M10). Status notes marked "docs agent" were checked against the code and `changelog.md` on 2026-09-19; production state is never read by the docs agent, so anything that depends on it is marked "verify".

## What is open right now

Rows 1-7 are items still waiting on Elliot (some from the archived 2026-09-19 security-audit entry, some tracked elsewhere). Rows 9-14 and 16-17 are the entries kept in full below (rows 8 and 15 moved to `DECISIONS_ARCHIVE.md` on 2026-12-23; row 17 lives inside row 16's entry). Row 18 is a one-line entry kept only in this table.

| # | Item | Date | Status | Needed from Elliot |
|---|---|---|---|---|
| 1 | Deploy core release (code fixes + SEO first; hold `/pricing` & `/stack` until Stripe checkout is ready; apply 5 opt-out D1 fixes in a separate follow-up PR) | 2026-12-23 | [ ] **Ready for Elliot's live deploy sign-off (2026-12-23).** Core PRs (#116, #117, #121), Gemini extraction (#119, #120), AEO/SEO (#122–#124), monetization MVP (`2142edd`, `f53aa87`, `60f04fe`; `/pricing` & `/watchlist` unlinked from main nav, `/stack` held in Draft PR #129), and 10-tool opt-out triage (#125) are merged on `main`. Live D1 already reflects `tool_policy_facts` and the 10-tool opt-out update per `2026-12-23T14:36:45Z` `refresh-site.mjs` snapshot (`supabase.com` newly present). | Approve live steps: confirm billing migrations (`2026-12-22-*`) & Draft PR #128 status before backend deploy; run `wrangler deploy` (`backend/`); sync `facts.source.mjs` in follow-up PR & run `node scripts/refresh-site.mjs --deploy`. |
| 2 | Anthropic monthly spend limit and email usage alert (audit item 2) | 2026-12-22 | Dashboard setting, not in the repo. Kept as pre-deploy manual checklist item. | Verify in Anthropic console before deploying. |
| 3 | Cloudflare rate-limit rules and `ADMIN_TOKEN` strength (audit item 4) | 2026-12-23 | [ ] **Manual live Cloudflare check (2026-12-23).** Dashboard-only / live secret items cannot be changed from the repo. Recommended WAF rules (free-plan priority order): `/v1/admin/*` 10 req/min/IP, `POST /v1/check` 5 req/min/IP, `/v1/lookup` 120 req/min/IP. Confirm `ADMIN_TOKEN` is 64 hex chars (`openssl rand -hex 32`) or rotate via `npx wrangler secret put ADMIN_TOKEN`. | Apply/verify the 3 WAF rate-limit rules in Cloudflare dashboard and confirm/rotate `ADMIN_TOKEN` before deploying `policypeek-backend`. |
| 4 | Stuck-pending Telegram alert secrets (audit item 6) | 2026-12-22 | [x] **Resolved 2026-12-22: retired.** Rely on `ALERT_EMAIL` (`elliotink@pm.me` in `backend/wrangler.toml`) only; no Telegram bot needed. | Nothing (ready to archive). |
| 5 | `not_ai_tool` boilerplate rule: confirm the reading used (audit item 8) | 2026-09-19 | [x] **Confirmed in `backend/src/rules.ts`** (`2026-09-19`, "go with recs" on the distinctive-categories guard). | Nothing (ready to archive). |
| 6 | Marketing & launch decisions (audit item 9) | 2026-12-22 | [x] **Resolved 2026-12-22.** Plain-English badge labels are already in `verdicts.ts`/`about.astro`; keep `PolicyPeek` name; use Cloudflare Web Analytics (free, cookieless); hold `/pricing` until Stripe checkout is ready; focus on SEO indexing first once live, revisit `r/SideProject` later (no rush on Chrome Web Store). | Nothing (ready to archive). |
| 7 | Scrub client IPs from GitHub history | 2026-12-22 | **Deferred until after core release** (Elliot, 2026-12-22) so active PRs/branches aren't disrupted mid-release. | Run after core release is merged and active PRs are closed. |
| 8 | JetBrains / Ideogram / Luma AI opt-out correction (plus the two entries that carry its evidence) | 2026-12-23 | [x] **Resolved & archived 2026-12-23.** Verified via `changelog.md` (2026-09-18: pending ids 4, 5, 6 approved as `not_compliant`), `DEPLOY_RUNBOOK_2026-09-19.md` step 4b (corrected 2026-09-19 confirming superseded), and `frontend/data/tools.json` (`ideogram.ai` and `lumalabs.ai` remain `not_compliant`; `jetbrains.com` later updated to `compliant_with_caveats` with `manual_override: true` in `data-updates/2026-10-28-audit/`). Moved with both evidence entries to `DECISIONS_ARCHIVE.md`. | Nothing (archived). |
| 9 | Adobe Firefly: new evidence | 2026-12-22 | [x] **Resolved 2026-12-22: parked as known gap** (anti-bot/edge-case tool; focus on clean fetchable tools first). | Nothing (ready to archive). |
| 10 | Adobe Firefly: still unreachable, strategy pick | 2026-12-22 | [x] **Resolved 2026-12-22: option 3 (accept the gap for now).** | Nothing (ready to archive). |
| 11 | Domain/policy-link validator too strict on subdomains | 2026-09-17 | [x] **Fixed in source, verified by tests 2026-10-09** (`backend/src/submitFlow.e2e.test.ts`, `frontend/tests/submit-form.test.mjs`): `midjourney.com` + a `docs.midjourney.com` link is accepted end to end. Such a first submission always waits for a person (security review H2), it never auto-publishes. Live site still unverified. The reverse case (website `app.acme.com`, policy on `acme.com`) is now accepted and always held for review (row 16, item 2). | After the next deploy, submit a subdomain policy link once on the live site; then archive. |
| 12 | `/about` claim vs. practice; third batch paused | 2026-12-22 | [x] **Resolved 2026-12-22.** `/about` now honestly describes auto-publish vs human review. Catalog growth pause is lifted once the core release deploys. | Nothing (ready to archive once core release is live). |
| 13 | Third research batch, 17 tools, not piped | 2026-12-22 | [x] **Unpaused after core deploy (2026-12-22).** Prioritize clean, fetchable tools (Wave-1 SaaS + clean batch items) and park anti-bot/edge-case tools (Kling, etc.) as known gaps. | Nothing; proceed with clean fetchable tools after core deploy. |
| 14 | Second batch leftovers: Suno, Character.AI | 2026-12-22 | [x] **Resolved 2026-12-22.** Character.AI parked as known gap (JS-only SPA); revisit Suno after clean Wave-1 SaaS batch if desired. | Nothing (ready to archive). |
| 15 | IP-based identity for the anonymous daily check cap | 2026-12-23 | [x] **Resolved 2026-12-23 (accepted as-is).** Verified current implementation (`backend/src/rateLimit.ts`, `backend/src/auth.ts`, `backend/wrangler.toml`): `CF-Connecting-IP` identity (`X-Forwarded-For` localhost-only), `/64` IPv6 normalization, UTC day bucket, `GLOBAL_DAILY_CHECK_CAP = 200`, and daily `30 3 * * *` purge cron. Kept as deliberate cost control; revisit only if real traffic hits shared-IP friction. Moved to `DECISIONS_ARCHIVE.md`. | Nothing (archived). |
| 16 | Submit-flow reliability pass: questions only you can answer | 2026-10-09 | [x] **Resolved 2026-10-09.** Elliot ruled on all five; items 1, 2 and 4 built and tested, item 3 kept as is on purpose (documented in `admin.ts` `handleApprove`), item 5 moved to row 17. | Nothing (deploy is row 1). |
| 17 | Frontend `npm audit` advisories | 2026-12-22 | [x] **Patched on `fix/core-windows-tests-and-audit`** (`semver` advisory resolved). | Merge `fix/core-windows-tests-and-audit`. |
| 18 | Frontend `npm audit` waiver: GHSA-fc5q-39xc-vjpf (picomatch ReDoS) | 2026-11-18 | [x] **Resolved 2026-11-29: waiver removed.** | Nothing. |
| 19 | Structured policy facts (Phase 1): review the proposed CSV, then apply | 2026-12-23 | [x] **Reviewed & verified locally 2026-12-23.** `node scripts/build-policy-facts.mjs` passes across all 73 catalog tools (`42/18/13` yes/no/unclear); local SQLite verification of `2026-11-30-add-tool-policy-facts.sql` + `apply.sql` + `verify.sql` + rollback passed (`facts_rows=73`, `tools_without_facts=0`, `unsourced=0`, idempotent). Files are merged on `main`; `2026-12-23T14:36:45Z` `refresh-site.mjs` pull indicates live D1 already has `tool_policy_facts` populated for those 73 tools (plus `supabase.com` newly added with `policy_facts: null`). | Optionally run read-only `data-updates/2026-11-30-structured-facts/verify.sql` on remote D1; add `supabase.com` + 10 Group-1 `opt_out_available_on` entries to `facts.source.mjs` in the follow-up catalog sync PR. |

Pointer: the resolved 2026-09-19 entry "security audit decisions - 1-3 and 6 built locally, 4 is dashboard-only, 5 still unverified" is the top entry of `DECISIONS_ARCHIVE.md`; its items still awaiting Elliot are rows 1-6 above.

---

## Open (2026-12-27): found while finishing the wave 8 catalogue

- [ ] **DeepSeek's API no longer fails the `api-zero-training` check.** Its new API plan row records EU data residency only and
      leaves training `unclear`. A plan row replaces the card's verdict, so the API plan went from "Trains by default, you can opt
      out" (a failure) to "Policy unclear" (a warning). Mistral's API plan already behaves this way. The row is in live D1 too.
      Options: add a sourced training answer to the row, or make an `unclear` plan row fall back to the card's verdict. The second
      changes how plans are judged, so nothing was changed.
- [ ] **Rechecks can't keep up with 283 tools.** Five a run, each tool every 30 days, covers 150 tools (`MAX_RECHECKS_PER_RUN`
      and `RECHECK_AFTER_DAYS`). Raising either costs more model calls or checks less often.
- [ ] **The 91 vendors of waves 8 and 9 aren't in the nightly policy watcher.** The held package
      `data-updates/2026-12-29-watcher-sync-wave8-wave9` adds them. Freshworks goes in switched off, because its page refuses the watcher.

## Open (2026-12-26): found in the post-launch QA

- [ ] **Cloudflare hides email addresses in the HTML.** On 19 tool pages, opt-out addresses such as support@kling.ai are sent as
      "[email protected]" and restored by script. Search engines, AI crawlers and visitors without JavaScript don't see them. Turn
      off Email Address Obfuscation in the Cloudflare dashboard.
- [x] **`/tools/gemini.com` and `/tools/chatgpt.ai` redirects.** Removed (Elliot, 2026-12-26).
- [x] **Company-wide cards contradict themselves.** The "Trains on user data" row now says "Varies by product" (Elliot, 2026-12-26).
- [ ] **CLI and MCP release.** The lookup fixes reach npm users only with a new version of `policypeek` and `@policypeek/mcp`.
      v0.2.0 is prepared (2026-12-30), not published. Elliot: runbook steps 9c and 9d, then 9e for the MCP Registry.

## Open (2026-12-25): found while finishing the launch catalogue

- [ ] **Raycast and Retool have no policy facts in the 30 December live D1 export**, though the repo has them. The held package
      `data-updates/2026-12-30-backfill-8-wave1-policy-facts` restores apollo.io, asana.com, read.ai, recraft.ai, spellbook.com,
      tealhq.com and wordtune.com, but not these two. A `refresh-site.mjs` pull would blank them in `tools.json` and fail CI again.
- [ ] **Stability AI and 23 other cards:** `data-updates/2026-12-30-remaining-freshness-refresh` isn't in the 30 December export, so
      Stability AI is still "Policy unclear" on the site. Check whether the package ran on live D1, then pull `tools.json` again.
- [x] **Package 3f (`2026-12-25-wave3-verdict-corrections`) would refuse to run on live D1.** Replaced by
      `2026-12-27-dev-catalog-deepening`, which is live. Don't run 3f.
- [ ] **The 22 December opt-out package is live.** All ten cards say the opt-out is on the free plan. The 24 December review
      found the evidence too weak for eight: openai, jetbrains, granola, claude, kimi, mistral, kling, photoroom. The repo
      mirrors live. Keep them, or set those eight back to `unclear`.
- [ ] **Extension update:** the content script now matches 228 sites (was 193 on 27 December, 144 on 25 December, 81 before). Chrome may ask existing users to approve this again.

## Open (2026-12-24): publishing the editor extension

Built on `feat/vscode-extension`. Not published. Steps are in `packages/vscode-extension/PUBLISHING.md`.

- [ ] **Publisher accounts.** Create the `policypeek` publisher on the VS Code Marketplace, and the same name on Open VSX for
      Cursor and Windsurf. Only you can do this, and neither name has been checked.
- [ ] **After approval:** set `EDITOR_EXTENSION_RELEASED` to true in `frontend/src/devtools.ts` and add the store links to
      `/developers/#editor`. The site says "Coming soon" until then.
- [ ] **Store text.** The README becomes the public listing. Please read it before publishing.
- [ ] **Licence file.** The other packages say MIT but have no licence file. This one adds an MIT `LICENSE` in the name of
      PolicyPeek. Change the name if the owner should be a person or company.
- [x] **Default policy.** With no `policypeek.json`, the extension and the CLI both use `startup-default` (Elliot, 2026-12-24).
- [ ] **The GitHub Action still differs.** Without a preset it uses the stricter `api-zero-training`, so a pull request can fail
      on a vendor the editor only warns about. Keep that, or use `startup-default` there too?

---

## Open (2026-12-24): Pro API keys and Trust Report

Built on `feat/pro-api-keys-and-trust-center`. Not deployed; the migration is not applied (runbook step 2b).

- [ ] **The privacy notice is out of date, and must be fixed before accounts go live.** `/privacy/` says "There are no
      accounts" and "the site sets no cookies". Sign-in, already on `main`, stores email addresses, sessions, billing ids and
      watchlists, and sets a `pp_session` cookie. This change adds key names and when each key was last used. The new wording needs your decision
      on how long each is kept, because nothing deletes them today.
- [ ] **The Trust Report is mostly gaps for now.** DPA status is on file for 1 to 3 of 87 tools per plan, and retention days
      for 6 or 7. The report says "Not on file" and counts the gaps. Sourcing DPA and retention facts for the most-used tools
      would make it worth paying for.
- [ ] **Security review of the new key endpoints** (the charter requires one after an endpoint milestone).

How it behaves, in case you want it changed:

- Lapsed customers can't list or revoke keys (403), but their keys unlock nothing until they pay again.
- A revoked key gets 403 where Pro is required. On a plain `/v1/check` it counts as no key: the free daily check applies, as
  the charter says.
- "Verified" appears only for a document signed by PolicyPeek. Other reports say "Not signed".

---

## Open (2026-12-24): rate limits, consistency package and launch kit

Built on `feat/workers-ratelimit-and-directory-kit`. Nothing is deployed, submitted or run on D1.

- [ ] **Is the 22 December opt-out package live?** Row 1 says yes, the package says no. Run the read-only check in
      `data-updates/2026-12-24-consistency-cleanup/README.md`. If it is live, decide whether to keep the eight values the new
      review found too weak: OpenAI, JetBrains, Granola, Claude, Kimi, Mistral, Kling and Photoroom.
- [ ] **Approve the two-tool package** (Figma, Meshy) if the check shows `unclear`.
- [ ] **Signing limit:** 20 a minute per IP was the agent's choice. The others follow your ruling (60) and row 3 (120).
- [ ] **Row 3:** one Free-zone rule now has to cover its paths, at a looser rate. Confirm, or upgrade the zone.
- [ ] **GitHub Marketplace needs a separate public repository** with `action.yml` at its root. Create one?
- [x] **Licence:** MIT, with a `LICENSE` file at the root (Elliot, 2026-12-24).
- [ ] **Privacy page:** the "Limited Use" sentence Chrome needs is on `/privacy/` (not deployed). Still open: the page
      could also say that the API counts requests per IP address for a minute to enforce limits.

---

## Open (2026-12-24): how the Drift Pulse decides "tightened" and "loosened"

Elliot asked for the counts; the rule below is the agent's choice and needs his OK before deploy, because it is a public claim
about vendors. It doesn't touch `rules.ts`. Code: `driftOf` in `frontend/src/policyChanges.ts`.

- Direction uses only the approved before and after verdicts, in the order "no opt-out", "opt-out available", "doesn't train".
- A move to or from "Policy unclear", "Company-wide policy" or "Not an AI tool" gets no direction and its own count.
- Same verdict before and after counts as "Wording only", even if the new wording reads as stricter or looser.
## Ruled (2026-12-24): Privacy-as-Code release

Elliot ruled on all seven questions. Tracks A to F and Phase 2 are built on `claude/eloquent-turing-a9a7u9`; nothing is
deployed or published. Audit: `security/2026-12-24-privacy-as-code-audit.md`. Release steps:
`DEPLOY_RUNBOOK_2026-12-24_PRIVACY_AS_CODE.md`.

1. **Tier facts: approved.** `STATUS` is `"approved"`, and the bundled snapshots include the 24 rows. The quotes come from
   evidence stored in the repo; vendor pages were not re-read. Production D1 still needs runbook steps 2 and 3.
2. **npm names:** `DEV_TOOLS_RELEASED` stays `false` until Elliot claims `policypeek` and `@policypeek` and publishes `v0.1.0`.
3. **`/v2/audit` rate limit:** a Cloudflare rule at 60 requests per minute per IP (runbook step 5). The rule also covers
   `/mcp`, which would otherwise be a way round it.
4. **API v2 free fields: intentional.** Public facts stay free so the MCP server, CLI and Action get used. Pro covers
   signed AI-PBOMs, watchlists and alerts, and higher limits.
5. **`submit_tool_check` on the remote MCP server needs a Pro key.** The API confirms the key is active. The local server
   still offers it without one.
6. **Extension 0.2.0 with 83 named sites: approved as is.**
7. **Starter registry: replaced** by the checked 86-vendor registry, now the default in `packages/core`.

**Still open, for Elliot:**

- [x] **Which Cloudflare plan is the zone on?** Free zone with Workers Paid (Elliot, 2026-12-24). The limits now run inside
      the Workers, with one Free-zone WAF rule as a second layer (runbook step 5).
- [ ] **Independent review.** The same agent wrote and audited this code. Decide whether the Security agent or a person
      should review it before the deploy.
- [ ] **Two failing `workers/policy-watcher` tests and 11 development-tool advisories in `workers/`**, both older than this
      work. Suggest one separate fix.
- [ ] **Row 1 is out of date:** PRs #128 and #129 are merged, so the next backend deploy also ships billing and watchlists.
      Runbook step 0 checks that their migrations are live.

---

## Ruled (2026-10-09): submit-flow reliability pass, questions for Elliot

Branch `claude/submit-flow`, not merged, not deployed. The submit flow
(`SubmitTool.astro` -> `POST /v1/check` -> `pending_checks` -> auto-publish or
admin approve -> `/v1/lookup`) was traced end to end and is now covered by
`backend/src/submitFlow.e2e.test.ts` (real `schema.sql` in SQLite, real SSRF
wrapper) and `frontend/tests/submit-form.test.mjs` (headless browser). The clear
bugs are fixed (see `changelog.md`, 2026-10-09). The items below change policy,
cost or dependencies, so they were left as they are:

1. **Duplicate submissions of a new domain that is still waiting in the queue.**
   A second submission (another visitor, or a paid key) runs a second fetch and
   LLM call and adds a second queue row. Approving both works (the second is a
   no-op update). Options: (a) leave it; (b) when an unapproved row for the same
   domain already exists, answer 202 with that row's id, run nothing, and give
   the daily check back. (b) saves spend and queue noise but changes what the
   API does.
2. **A submitted subdomain whose policy is on the parent domain** (website
   `app.acme.com`, policy `acme.com/privacy`) is refused with
   `source_url_domain_mismatch`. Allowing it widens which hosts a submission can
   make the checker fetch, so it is your call, not a bug fix.
3. **Re-approving an already-approved queue row** rewrites the published entry
   with that row's facts, even if a newer check has published since. The runbook
   relies on this (step 4, the hancocyber.com re-approve), so it was not blocked.
   Keep as is, or refuse it unless an explicit `?force=1` is passed? Approving a
   *rejected* row also still publishes; say if that should be refused.
4. **"No readable text" threshold.** The new refusal only triggers when the
   page has no text at all after stripping scripts. A page with only a cookie
   banner or a "please enable JavaScript" line still goes to the LLM and then to
   the queue as unrated-looking. Keep it at "empty only", or set a minimum
   length?
5. **Frontend `npm audit`: 4 new advisories (3 high, 1 moderate)** in indirect
   dependencies (`http-cache-semantics`, `sharp`, `smol-toml`, `source-map-js`).
   `scripts/predeploy-check.mjs` fails on this, so it blocks a deploy. Lockfile
   unchanged by this pass. The fix is `npm audit fix` in `frontend/`, which is
   a dependency upgrade and needs your OK.

> **Elliot's rulings (2026-10-09), built the same day on `claude/submit-flow`, not deployed:**
> 1. **Built.** A new tool with a row still waiting in the queue (extracted, or pending with no error) reuses that row: `202` with its `pending_check_id`, `status: "already_queued"`, `already_queued: true`; no fetch, no LLM call, no second row, and the visitor's daily check is given back. The site form and the extension say it's already waiting for review. A failed-extraction row, a rejected row or a published domain doesn't trigger it. Two submissions arriving at the same instant can still both be queued.
> 2. **Built.** A subdomain site with its policy on its parent site (bounded by the registrable domain from the Public Suffix List, so `someapp.vercel.app` can't use `vercel.app`) is accepted and always held for review with the reason "the policy is on the parent site", on first submission, later resubmissions and the daily recheck. It never auto-publishes.
> 3. **Kept as is, intentionally.** Re-approving an approved row and approving a rejected row both still publish; the runbook's hancocyber.com re-approve relies on the first. Comment added above `handleApprove` in `backend/src/admin.ts`.
> 4. **Built.** Readable text under 1,000 characters (`THIN_CONTENT_CHARS`, `backend/src/htmlClean.ts`) is accepted but held for review with the reason "thin content (N characters ...)", and every row in `GET /v1/admin/pending` carries `thin_content: true|false`. A page with no text at all is still refused. The 1,000 figure was picked by the agent (a cookie banner is a few hundred characters, real policies are thousands); change the constant if you want another line.
> 5. **Not touched here**, by instruction. Tracked as row 17.

---

## Open (2026-09-17, post-launch): domain/policy-link validator too strict on subdomains

> **Status note (docs agent, 2026-09-19):** Possibly stale, verify. Current source allows subdomains: `isSourceHostAllowedForDomain` in `backend/src/check.ts` accepts the domain itself or a dot-boundary subdomain, and `frontend/src/components/SubmitTool.astro` applies the same rule. The error text quoted below no longer appears in `frontend/src`, `extension` or `backend/src`, and `changelog.md` (2026-09-19) says the entry looks fixed. Not confirmed against the live deploy (the changelog records the 2026-09-17 launch deploy and marks later work not deployed). Check after the next deploy by submitting a subdomain policy link.

> **Status note (2026-10-09, submit-flow pass):** Confirmed in source by tests: `midjourney.com` with a `docs.midjourney.com/...` link is accepted by the API and sent by the site form, then queued for a person (never auto-published, by the H2 rule). Live still unverified. See row 16 for the reverse case.

Submitting `midjourney.com` with policy link `docs.midjourney.com/hc/...`
was rejected by "Check the domain and policy link — one of them doesn't
look right." `openai.com` (with a same-subdomain policy link) worked
fine. Needs a decision on whether the validator should allow
same-registrable-domain subdomains (`docs.`, `www.`, `legal.`, etc.)
while still blocking genuine cross-domain mismatches. Check whether an
existing rule already covers this before changing anything — don't
conflate with the separate Bolt.new recheck already in flight from
Phase 2.5f. Not investigated or fixed here — log only.

## Open (2026-09-13, Phase 2.5j update): Adobe Firefly — new evidence found, still not clean enough to call it resolved

> **Status note (docs agent, 2026-09-19):** Open. Adobe Firefly is not in `frontend/data/tools.json`, and `scripts/batch-submit.mjs` holds it (adobe.com is in `sharedDomains.ts`, so it would publish as `shared_domain_unverified`). Needs Elliot's pick among the strategies in the entry below. Production state not checkable from here.

Attempted strategy (a) from the entry below: tried Firefly/Adobe-specific URLs via a different fetch path (this session's own web-fetch tool, **not** the backend's actual SSRF-safe fetcher/Cloudflare Workers egress — flagging that distinction because it matters, see caveat at the end).

Results:
- `helpx.adobe.com/firefly/faq.html` — **403 Forbidden**.
- `helpx.adobe.com/acrobat/desktop/use-acrobat-ai/understand-usage-policies/content-usage-handling.html` — **403 Forbidden**.
- `business.adobe.com/resources/sdk/adobe-firefly-data-and-content-usage.html` (the existing candidate already in `research/tool_sources.json`) — **timed out after 60s**, consistent with the original "hangs indefinitely" diagnosis. Still structurally blocked, at least via this fetch path too.
- `adobe.com/legal/licenses-terms/adobe-gen-ai-user-guidelines.html` — **loaded successfully**, but it's an acceptable-use/content-credentials guide, not a privacy policy — no explicit training-data or opt-out statement, not usable as a source.
- **`adobe.com/privacy/policy.html`** — the exact URL previously diagnosed as hanging indefinitely against the backend's fetcher — **loaded successfully this time**, and contains genuinely on-point language: *"Subject to your opt-out rights... we may perform analytics with Cloud Content to help us understand how our users are using our Services,"* with *"These features are off by default and, should you choose to enable them, you can always disable these features,"* and a pointer to `helpx.adobe.com/manage-account/using/machine-learning-faq.html` for the actual opt-out mechanism. Read plainly, this points toward `trains_on_user_data: false` (off-by-default) rather than the `not_compliant`/`compliant_with_caveats` split the original framing assumed.

**Why I'm not calling this "solved" and moving on:**
1. **Fetch-path caveat.** This used a different fetcher/network path than the backend's actual extraction pipeline — different egress IP/ASN and likely different bot-detection treatment. Adobe's block on this exact URL was diagnosed as Akamai-style bot detection, which is commonly IP/ASN-based, not just user-agent-based — so this reachability result doesn't confirm the backend's own `safeFetchText` pipeline (running from Cloudflare Workers) would succeed if retried. Someone would need to actually retry it through the real pipeline to know.
2. **Shared-domain concern.** `adobe.com/privacy/policy.html` is Adobe's umbrella privacy policy covering every Adobe product, not a Firefly-specific page — this is exactly the pattern `CLAUDE.md`'s `shared_domain_unverified` override describes ("the tool's only public policy lives on a domain shared with unrelated products... a product-specific source page on that same shared domain does not resolve this — see the Amazon Q Developer precedent"). Whether this policy is specific enough to Firefly to source a verdict from, or whether it should route to `shared_domain_unverified` instead, is itself a judgment call I'm surfacing, not deciding.

So: strategy (a) didn't cleanly fail (there's real, favorable-looking language now visible) and didn't cleanly succeed either (fetch-path and shared-domain questions both open). Didn't attempt strategy (b) (archive.today) since (a) produced this ambiguous result rather than a clean failure to fall through on. Your call on how to proceed — retry through the real pipeline, treat this as `shared_domain_unverified`, or something else.

---

## Open (2026-09-13, Phase 2.5i): Adobe Firefly — still unreachable, needs a strategy pick (surfacing options only, not choosing)

> **Status note (docs agent, 2026-09-19):** Open. Needs Elliot's strategy pick (see status note on the entry above).

Recap of where this stands (full history: "Update (2026-08-18)" and
"Confirmed, not just suspected (2026-08-17)" entries further down): the
live page hangs indefinitely against two different fetchers (Akamai-style
bot detection stalling the connection, not a clean 403 — a longer
timeout can't fix an indefinite hang), and the Wayback Machine fallback
that rescued Windsurf doesn't work here either — archive.org itself
returns 429 specifically for Adobe URLs (ruled out as a generic
IP-rate-limit via an interleaved control test against Windsurf's URL from
the same session, which succeeded). No further retries were planned
without a new approach.

Three concrete next strategies, not picking one:

1. **Try a Firefly-specific URL instead of the corporate domain.** Both
   attempts so far used `adobe.com/privacy/policy.html` and
   `business.adobe.com` — Adobe's main corporate properties, likely
   behind Adobe's heaviest bot protection. Firefly has its own product
   pages (e.g. a `firefly.adobe.com` FAQ/legal page, if one states privacy
   terms) that may sit on different infrastructure, the same way Microsoft
   Copilot's FAQ page turned out to be reachable/extractable when its main
   product page wasn't (see the Copilot provenance entries below). Cheapest
   option to try — just a different URL through the existing pipeline, no
   new code.
2. **Try an archive source other than the Wayback Machine.** archive.org
   specifically seems to throttle/block Adobe content — a different
   on-demand or pre-existing archive (archive.today/archive.ph, or
   checking whether Common Crawl's index has a snapshot) might not have
   the same restriction. Would need `waybackFallback.ts`'s pattern
   extended to a second archive provider, or a one-off manual fetch if
   this is a single-tool exception rather than a general capability worth
   building.
3. **Accept the gap.** Adobe Firefly stays absent from the catalog,
   documented as a known, deliberate exclusion rather than an oversight.
   Reasonable if neither option above is worth the engineering time for
   one tool — revisit if it comes up again (e.g. a user submits it via
   `POST /v1/check` and hits the same wall live).

Not evaluated: browser-fingerprint-level evasion of Adobe's bot detection
(spoofing TLS/header fingerprints to look like a real browser). Technically
possible but meaningfully more engineering and ongoing-maintenance cost
than the above for a single catalog entry, and closer to actively working
around a vendor's anti-automation measures than the archive-fallback
approach already in place — flagging that it exists as an option only if
Elliot specifically wants to consider it, not recommending it.

## Open, blocks further catalog growth (2026-08-18 night): `/about`'s "a human reviews it" claim doesn't match actual practice

> **Status note (docs agent, 2026-09-19):** Possibly stale, verify. Source-level parts of the plan are done: `about.astro` and `index.astro` describe auto-publish honestly and the tool page reads `auto_published`. Not confirmed: what the live site shows (deploy pending, runbook step 5), and whether the practice of showing Elliot the extracted quotes and source links at approval was adopted (`GET /v1/admin/pending` returns `extracted_facts`, including `relevant_clauses`, and `source_url`, so the material is there, but I found no code or doc that makes it the routine). New sourcing batches are also paused by manager decision M1 (`research/manager/decision_log.md`). Needed: Elliot says whether the review-integrity fix is enough to reconsider the pause.

Elliot flagged this himself, unprompted, after tonight's publishes: he
approved Amazon Q Developer, DeepL, and Windsurf by reading a chat summary
and saying "go ahead" — not by opening the source docs and checking the
extracted facts against them himself, which is what `/about` explicitly
promises ("Nothing reaches the tools list without someone checking the
extracted facts against the actual source before approving it").

Two distinct gaps, not one:

1. **Auto-publish (tier A) bypasses human review entirely, by design** —
   this was Elliot's own approved three-tier design (see the "three-tier
   auto-publish is live" entry below), but `/about`'s copy was never
   updated to reflect it and still makes a blanket "a human always
   reviews it" claim. `tools.auto_published` exists in the schema but
   isn't surfaced anywhere on the public site — a visitor has no way to
   tell which tools got which treatment.
2. **"Admin approval" in practice has meant trusting an agent's chat
   summary**, not independently checking extracted facts against the
   linked source the way the copy describes.

**Elliot's decision (2026-08-18 night): fix both** — tighten the actual
review practice (surface `auto_published` publicly; for anything routed
through manual approval, hand Elliot the real `relevant_clauses` quotes +
source links directly instead of a paraphrase, so approval means actually
looking at primary text) *and* rewrite `/about`'s methodology copy to
honestly describe the two-track system as it actually works. Neither has
been implemented yet — this is the plan, not the fix.

**The third research batch (17 tools, `research/third_batch_summary.md`)
is explicitly paused** — do not run it through the check/extraction
pipeline until this is sorted. Don't resume it on your own judgment; wait
for Elliot to confirm the review-integrity fix is in place first.

## Update (2026-08-18): third research batch sourced, 17 tools, not yet piped

> **Status note (docs agent, 2026-09-19):** Open, paused. New sourcing batches are paused by manager decision M1 (`research/manager/decision_log.md`). The questions below (Devin and Cognition domain identity, Perplexity Comet, tier-scoped Gamma and Recraft, Pika, Kling) still need Elliot before anything is submitted. `scripts/batch-submit.mjs` holds `devin` for the `crossDomainSources.ts` reason.

Research Agent's weekly pass (`CLAUDE.md`'s Growth Loop cadence). Full
writeup in `research/third_batch_summary.md`, URLs in `research/tool_list.md`
and `research/tool_sources.json`. Sourcing only — nothing here has touched
`POST /v1/check`, the extraction pipeline, or `frontend/data/tools.json`.

Worth your eyes before it's run through the pipeline, roughly in order of
how much judgment they need:

- **Devin (Cognition) is a sharper version of the still-open Bolt.new-style
  "disjoint domain" question.** Product is at `devin.ai`; the governing
  Privacy Policy/ToS/DPA all live on `cognition.ai`/`cognition.com`. Worse
  than Bolt.new/StackBlitz: Cognition's single privacy policy explicitly
  names *both* "Devin and Windsurf" as covered products — so one legal
  document spans two differently-branded, differently-domained consumer
  products. The `crossDomainSources.ts` mechanism (see the entry below)
  could technically point one or both at `cognition.com`, but which
  domain(s) get the product-facing `tools` row, and whether one shared
  policy covering two products is even the right shape for that mechanism,
  is a real design call, not a mechanical add — not resolved tonight,
  flagging as the likely next candidate for that allowlist.
- **Perplexity Comet** — same-vendor, same-apex-domain (`perplexity.ai`)
  multi-product case, genuinely different from the AWS/Vercel
  "unrelated products crammed onto one company's domain" shape the
  `shared_domain` heuristic was built for. Worth deciding whether the
  heuristic should treat "two products, same company, same domain,
  different privacy notices" differently before this one goes through.
  Direct fetch to its privacy notice 403'd twice — sourced from a
  WebSearch summary, not an independently confirmed fetch.
- **Tier-scoped answers, same pattern as DeepL**: Gamma (free tier trains
  by default, Team/Business don't; DeepL precedent from the deep-dive above
  argues for rating the free tier with an explicit summary caveat) and
  Recraft (a different axis — content ownership/visibility by tier, not
  training, which does have a tier-independent opt-out).
- **Pika** — client-rendered SPA, same failure mode already fixed for
  Character.AI (`extraction.ts`'s fail-fast on empty extracted text); expect
  null training facts unless the fetcher clears the JS wall.
- **Kling AI** — lowest-confidence entry in the batch: every direct fetch
  attempt returned HTTP 446 (unusual, possibly geo/bot-block), so facts are
  WebSearch-summary-only, not fetch-confirmed. China-based parent
  (Kuaishou) also raises an international-transfer/GDPR-adequacy question
  beyond what sourcing alone can answer. Recommend a follow-up fetch
  attempt before this one goes through extraction with any confidence.
- Also flagged, lower stakes: Continue.dev's possible (unconfirmed)
  acquisition by Cursor/Anysphere — would eventually mirror the
  Devin/Windsurf shape if confirmed; Gamma/Teal/Perplexity Comet all had at
  least one 403'd direct-fetch source, WebSearch-summary-only for those
  specific claims.
- Two tools were skipped outright, not guessed: Cleo AI (privacy pages
  403 across every domain variant tried) and Sora (would just duplicate
  OpenAI's already-sourced ChatGPT policy, not real new coverage).

## For review whenever convenient (2026-08-17): 4 items from the second research batch — 3 of 4 now resolved, see status notes

> **Status note (docs agent, 2026-09-19):** Partly open. Three of the four items are resolved in the entry itself. Suno and Character.AI are still held (`HELD` in `scripts/batch-submit.mjs`; runbook 4b): Suno's policy URL is on suno.ai while the product and terms are on suno.com, so an identity domain has to be picked, and Character.AI's legal pages are client-rendered. The 2026-09-13 legacy-backlog ruling (archived) lists suno.ai and character.ai among the 9 not being migrated; resubmit fresh if wanted.

Full detail in `research/second_batch_summary.md`. Original text kept below
for context; status notes added 2026-08-18 rather than deleting history.

- **Amazon Q Developer** (`aws.amazon.com`) and **v0** (`vercel.com`) sit on
  shared apex domains — the `shared_domain` heuristic (`sharedDomains.ts`)
  will fire on these automatically once submitted, same as Gemini/Copilot.
  No action needed unless you disagree they're shared.
  **Status: resolved.** Both published. v0 auto-published in the overnight
  run (see "Ran overnight" above). Amazon Q Developer was published
  2026-08-18 per Elliot's live go-ahead, correctly still flagged
  `shared_domain_unverified` — see the "Published (2026-08-18)" entry above
  for the reasoning on why a good product-specific source page didn't
  change that call.
- **Character.AI** — legal pages are a client-rendered SPA; the fetcher may
  only get an empty shell instead of real policy text on submission. Worth
  a manual look if it comes back `unrated` with null facts.
  **Status: partially resolved.** The suspected extraction crash was
  confirmed real and fixed (`extraction.ts` now fails fast with an honest
  `empty_extracted_text` reason instead of sending garbage to Haiku) — see
  "Ran overnight" above. Character.AI itself is still not published; its
  legal pages still don't render without JS, so it still needs a non-SPA
  source before it can get real facts. Left alone tonight per Elliot's
  explicit instruction.
- **DeepL** and **Suno** have genuinely different data-training answers for
  free vs. paid tiers — not an extraction bug, needs a decision on which
  tier PolicyPeek rates (same "which product line" question as GitHub
  Copilot's Free/Pro vs Business/Enterprise split, already noted in
  `tool_sources.json`).
  **Status: DeepL resolved, Suno still open.** DeepL published 2026-08-18,
  rated on the free tier with an explicit tier-caveat summary sentence
  noting Pro/API differs — see "Published (2026-08-18)" above. Suno is
  still blocked on the JSON-parse extraction bug noted in "Ran overnight"
  above (unrelated to the tier question itself) and hasn't reached the
  point where the tier decision is even needed yet. Left alone tonight per
  Elliot's explicit instruction.


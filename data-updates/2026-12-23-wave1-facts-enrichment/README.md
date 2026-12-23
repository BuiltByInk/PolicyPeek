# 23 Dec 2026: Wave-1 Structured Policy Facts Audit & Enrichment (3 tools)

**Held proposal only.** Nothing here has been run against `policypeek-db` (local or remote), and `frontend/data/tools.json` + `data-updates/2026-11-30-structured-facts/facts.source.mjs` are intentionally unchanged until remote D1 apply is approved.

## Why

Following the 73 -> 87 live catalog expansion (`279c9eb`), all 14 newly added tools (`apollo.io`, `asana.com`, `cohere.com`, `dust.tt`, `harvey.ai`, `raycast.com`, `read.ai`, `recraft.ai`, `retool.com`, `rev.com`, `spellbook.com`, `supabase.com`, `tealhq.com`, `wordtune.com`) were live-audited on their currently cited `source_urls[0]` pages:

### 1. Enrichable Structured Facts (3 tools, verbatim quotes on cited pages)

| Domain | Field(s) | Proposed Value | Verbatim quote & source |
|---|---|---|---|
| `recraft.ai` | `business_plan_differs`, `business_plan_note` | `yes` — Group Workspace subscriptions and API content are not used to train Recraft's models | `"Content submitted through a Group Workspace subscription, or through our API, is not used to train Recraft's models, and no opt-out is needed for that content."` (`recraft.ai/legal/privacy`, Sec. 4.6) |
| `supabase.com` | `retention_period`, `retention_days` | `60` days after account closure (Contact information) | `"(f) Contact information – if you have an account with us, we retain this for as long as you have an account on our services, and for 60 days after you close your account."` (`supabase.com/privacy`, Sec. 3) |
| `tealhq.com` | `retention_period`, `retention_days`, `zero_data_retention_offered` | `30` days after account deletion; ZDR `yes` (Anthropic Claude on Bedrock route via OpenRouter) | `"When you delete your account, we delete or anonymize your personal information within 30 days, except where we are required to retain it for legal or legitimate business purposes."` & `"The request goes through OpenRouter, an AI routing service, to Anthropic's Claude model running on Amazon Bedrock, on a route that requires zero data retention."` (`tealhq.com/privacy-policy`) |

### 2. New `opt_out_listed_but_availability_unclear` Audit (`asana.com`, `recraft.ai`)

The 14-tool expansion added 2 new `compliant_with_caveats` entries flagged by `node scripts/check-catalogue-consistency.mjs` (bringing total findings from 19 to 21):

- **`asana.com` (`Asana AI`)**: Live-checked `asana.com/terms/privacy-statement` (`200 OK`, 43,472 chars). States `"To opt out of data contributions for LLM analysis of usage patterns to improve our products and services, you may change your settings in the Admin Console."` without explicitly stating Free vs Paid plan eligibility for the opt-out on that page. **Confirmed stays `"unclear"`** (alongside the 9 Group-2 tools from `data-updates/2026-12-22-optout-availability-triage/`).
- **`recraft.ai` (`Recraft`)**: Live-checked `www.recraft.ai/legal/privacy` (`200 OK`, 38,897 chars). Section 4.6 grants self-serve opt-out in account profile settings and exempts Group Workspace & API, while Section 4.7 describes Free Tier community gallery rules, without explicitly stating whether Free Tier accounts can toggle the Section 4.6 profile opt-out. **Confirmed stays `"unclear"`** pending explicit plan wording.

*(Note: `dust.tt` sub-processors apply ZDR, but Dust itself states `"Internal Development"` model-training use, so ZDR stays `"unclear"`. `cohere.com` Section 2.3 notes Enterprise controls vs de-identified trial/research use, flagged for separate reviewer note without altering `facts.source.mjs`.)*

## Files in This Package

| File | Purpose | Status |
|---|---|---|
| `apply.sql` | Guarded UPDATE of `tool_policy_facts` for `recraft.ai`, `supabase.com`, `tealhq.com` | **Held** |
| `verify.sql` | Read-only D1 verification checks (all rows must return `ok`) | Run after `apply.sql` |
| `rollback.sql` | Guarded rollback restoring pre-enrichment fields and removing `web-fetch-2026-12-23` evidence keys | Held |
| `web-evidence.json` | Verbatim vendor quotes recorded from live pages on `2026-12-23` | Verified |
| `scripts/tests/wave1-facts-enrichment-2026-12-23.test.mjs` | Automated `node:sqlite` test verifying `locate()`, `apply.sql`, `verify.sql`, re-run guard, and `rollback.sql` | Passing locally |

## Apply & Regen Order (only after Elliot's explicit approval)

1. Ensure `data-updates/2026-11-30-structured-facts/apply.sql` has been applied on remote D1 so `tool_policy_facts` rows exist for the 14 new tools.
2. Run `data-updates/2026-12-23-wave1-facts-enrichment/apply.sql` and `verify.sql` via `wrangler d1 execute PolicyPeek --remote`.
3. In a follow-up repo sync PR, add the `b` / `r` / `z` entries to `data-updates/2026-11-30-structured-facts/facts.source.mjs` + `web-evidence.json`, run `node scripts/build-policy-facts.mjs --write`, and run `node scripts/refresh-site.mjs` (and `--deploy` if approved).

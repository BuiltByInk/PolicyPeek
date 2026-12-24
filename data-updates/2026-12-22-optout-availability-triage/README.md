# 22–23 Dec 2026: Complete 19-Tool Triage of `opt_out_available_on = "unclear"`

> **Replaced on 24 December 2026** by `data-updates/2026-12-24-consistency-cleanup/`, which keeps four of these ten tools.
> Don't run both. That README starts with a check of whether this package is already live.

**Held proposal only (`CT-02` complete 19/19 audit).** Nothing here has been run against `policypeek-db` (local or remote), and `frontend/data/tools.json` + the immutable `2026-12-02` open dataset snapshot are intentionally unchanged until remote D1 apply + snapshot regen are approved.

## Why

`node scripts/check-catalogue-consistency.mjs` reports **19** `opt_out_listed_but_availability_unclear` findings across 19 tools (`opt_out_method` is populated, `opt_out_available_on` is `"unclear"`).

Per PolicyPeek's structured-facts rule (`scripts/build-policy-facts.mjs` and `data-updates/2026-11-30-structured-facts/facts.source.mjs`), `opt_out_available_on` may only move from `"unclear"` when backed by a **verbatim vendor quote** from a URL already cited on the card (stored in `tools.json` summaries, `frontend/src/qa.ts`, `d1-evidence.json`, or `web-evidence.json`).

## Full 19-Tool Triage Matrix (19/19 Audited)

### Group 1 — Ready Now (10 tools: `unclear` → `free` via verbatim quotes)

These 10 tools (5 initial + 5 live-checked on `2026-12-23`) carry word-for-word vendor quotes on cited card URLs confirming the opt-out applies to free/individual/non-Enterprise tiers:

| Domain | Tool | Proposed `opt_out_available_on` | Verbatim quote & source |
|---|---|---|---|
| `openai.com` | ChatGPT | `free` | `"When you use our services for individuals (Free, Plus, Pro), we may use your content to train our models."` (`tools.json` summary; `help.openai.com/.../5722486`, `2026-10-28`) |
| `figma.com` | Figma AI | `free` | `"By default, content training is turned on for Starter teams. Admins of a Starter team can toggle off content training at any time in the team's settings."` (Starter = Figma's free plan; `tools.json` summary; `help.figma.com/.../17725942479127`, `2026-11-04`) |
| `granola.ai` | Granola | `free` | `"By default on Basic and Business plans, Granola may use anonymized data to improve our services."` (Basic = Granola's free plan; `web-evidence.json` `web-fetch-2026-12-02` on `docs.granola.ai/help-center/consent-security-privacy/model-training`, `2026-12-02`) |
| `meshy.ai` | Meshy | `free` | `"Meshy may use Customer Inputs and Customer Outputs (collectively, \"User Content\") from non-Enterprise Customers to train, validate, test, or improve Services unless otherwise agreed to in the Order."` (non-Enterprise = Free & Pro; `tools.json` summary; `meshy.ai/terms-of-use`, `2026-11-10`) |
| `jetbrains.com` | JetBrains AI Assistant | `free` | `"We may collect analytics as specified above by default based on our legitimate interest. You may opt out in the product settings."` (free Non-commercial licence; `tools.json` summary; `jetbrains.com/legal/docs/terms/product_data_collection/`, `2026-10-28`) |
| `claude.com` | Claude | `free` | `"This Privacy Policy explains how we collect, use, disclose, and process your personal data when you use our website, Claude.ai, or other Anthropic products and services (the “Services”). This Privacy Policy does not apply to content that we process on behalf of customers of our business offerings, such as our Enterprise accounts."` (`web-evidence.json` `web-fetch-2026-12-23` on `anthropic.com/legal/privacy`, live-verified `2026-12-23`) |
| `kimi.com` | Kimi | `free` | `"A core commitment of Kimi Business (the enterprise plan) is that enterprise data does not enter the model training pipeline, and personal and enterprise workspaces are fully isolated."` (`d1-raw:pending_checks#114`, `2026-10-24`; re-verified live `2026-12-23` on `kimi.com/en/help/others/data-usage`; note live page now says `1-5 working days` instead of `5-7 working days`) |
| `mistral.ai` | Mistral Vibe (formerly Le Chat) | `free` | `"Vibe: users are not opted out by default and can opt out at any time in their settings."` (`tools.json` summary; `help.mistral.ai/en/articles/455207-...`, `2026-10-28`; re-verified live `2026-12-23`) |
| `kling.ai` | Kling AI | `free` | `"7.1 The Services we provide to you could be free or paid services. Specific details shall be subject to the information displayed on Kling AI."` (`web-evidence.json` `web-fetch-2026-12-23` on `kling.ai/docs/user-policy`, live-verified `2026-12-23`; Section 4.7.4 opt-out via `support@kling.ai` applies to `the Services` without a paid gate) |
| `photoroom.com` | Photoroom | `free` | `"We grant Free Accounts a non-exclusive, non-transferable license to access and use the Services, in accordance with the Terms, for your own personal, non commercial purposes."` (`web-evidence.json` `web-fetch-2026-12-23` on `photoroom.com/legal/terms-and-conditions`, live-verified `2026-12-23`; Section 2.2 `Data Control` opt-out applies to anyone using `the Services`) |

### Group 2 — Audited & Confirmed Stays `"unclear"` on Currently Cited URLs (9 tools)

All 9 remaining tools were live-checked and confirmed not to state plan-tier eligibility for the opt-out on their currently cited card URLs:

| Domain | Tool | Status | Reason |
|---|---|---|---|
| `elevenlabs.io` | ElevenLabs | Keep `unclear` | Audited `2026-12-02` (`data-updates/2026-12-02-elevenlabs-grammarly-optout/README.md`, pinned by `scripts/tests/optout-flag-recheck-2026-12-02.test.mjs`): `elevenlabs.io/privacy-policy` does not name which plans have the opt-out. |
| `intercom.com` | Intercom Fin | Keep `unclear` | Live-checked `2026-12-23` (`200 OK`): excludes `"Customers on a trial account"` and offers opt-out to `"Customers"`, but cited article `11993352` does not state whether a free plan exists (needs pricing/plan URL if moving to `paid`). |
| `zendesk.com` | Zendesk AI | Keep `unclear` | Live-checked `2026-12-23` (`200 OK`): confirms `"Customer may opt out"` and BAA/contract exclusions, but neither cited article (`4408831944730`, `5729714731290`) specifies free vs paid plan eligibility for Zendesk AI. |
| `deepseek.com` | DeepSeek | Keep `unclear` | Live-checked `2026-12-23` (`200 OK`): `deepseek-terms-of-use.html` Section 4.3 gives `"Improve the model for everyone"` opt-out without naming free vs paid plan tiers. |
| `freshdesk.com` | Freshdesk Freddy | Keep `unclear` | Live-checked `2026-12-23` (`200 OK`): `freshworks.com/terms/supplemental-terms/` defines `Free Services` in Section 1(b) and `Customers` opt-out in Section 4(c), without explicitly stating which plans include Freddy AI or the opt-out. |
| `heygen.com` | HeyGen | Keep `unclear` | Live-checked `2026-12-23` (`200 OK`): `heygen.com/privacy` gives email opt-out without naming free vs paid plan tiers. |
| `hubspot.com` | HubSpot | Keep `unclear` | Live-checked `2026-12-23` (`200 OK`): `knowledge.hubspot.com/.../hubspot-ai-mode-training` gives Super Admin toggle (and auto opt-out for Sensitive Data accounts) without naming free vs paid tiers on the page itself. |
| `otter.ai` | Otter.ai | Keep `unclear` | Live-checked `2026-12-23`: `otter.ai/privacy-policy` (`200 OK`) does not name plan tiers for the Feedback & Training opt-out; `help.otter.ai` returned HTTP `403`. |
| `slack.com` | Slack AI | Keep `unclear` | Live-checked `2026-12-23` (`200 OK`): `privacy-principles` and `Security-for-AI-features-in-Slack` do not distinguish free vs paid plans for the `feedback@slack.com` workspace-owner opt-out. |

## Files in This Package

| File | Purpose | Status |
|---|---|---|
| `apply.sql` | Guarded UPDATE of `tool_policy_facts` (`opt_out_available_on = 'free'` + `evidence.opt_out_available_on`) for the 10 Group-1 tools | **Held** |
| `verify.sql` | Read-only D1 verification checks (all rows must return `ok`) | Run after `apply.sql` |
| `rollback.sql` | Guarded rollback restoring `opt_out_available_on = 'unclear'` and removing `$.opt_out_available_on` from `evidence` | Held |
| `scripts/tests/optout-availability-triage-2026-12-22.test.mjs` | Automated `node:sqlite` test exercising schema + migrations, `locate()` quote checks, `apply.sql`, `verify.sql`, guard rejection on re-run, catalogue finding reduction (`19` → `9`), and `rollback.sql` | Passing locally |

## Apply & Regen Order (only after Elliot's explicit approval)

1. Run `apply.sql` against `policypeek-db` (`wrangler d1 execute PolicyPeek --remote --file=data-updates/2026-12-22-optout-availability-triage/apply.sql`).
2. Run `verify.sql` against `policypeek-db` and confirm every check returns `ok`.
3. In a follow-up repo sync PR:
   - Add `a: ["free", ...]` entries for the 10 Group-1 tools in `data-updates/2026-11-30-structured-facts/facts.source.mjs` (pinning `u: 1` for `jetbrains.com`).
   - Run `node scripts/build-policy-facts.mjs --write`, `node scripts/refresh-site.mjs`, `node scripts/snapshot-dataset.mjs` (if bumping dated dataset snapshot), and `node scripts/build-dataset-changelog.mjs`.
4. Expect `node scripts/check-catalogue-consistency.mjs` findings to drop from **19** to **9** (the 9 genuinely silent-on-plan-tier cards audited above).

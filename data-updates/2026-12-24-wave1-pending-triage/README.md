# 24 Dec 2026: Wave-1 `pending_checks` Triage & Guarded Approval Package (7 Ready Tools)

**HELD — Draft PR only.** Nothing here has been executed against remote `policypeek-db` or `policypeek-watcher`, and `frontend/data/tools.json` + `frontend/src/categories.ts` are intentionally unchanged until Elliot approves and applies this SQL to live D1.

## Scope & Triggering Queue State (`2026-12-24`, read-only D1 inspection)

Live `policypeek-db` currently holds **87** published tools and **52** `status = 'extracted'` rows in `pending_checks` (plus **12** Wave-1 tools stuck in `status = 'pending'` from transient `gemini_api_503` spikes during the `2026-12-23T15:55–16:03Z` batch submit).

Live-auditing the **22** new Wave-1/backlog `extracted` tools (`#261`–`#314`) against their primary vendor privacy, Terms of Service, AI Notice, and AI Addendum pages revealed why they stalled as `trains_on_user_data = null`: `raw_fetch` is capped at 20,000 characters on general `/privacy` pages or the vendor publishes AI model-training commitments on a dedicated AI Terms / Security / Community ToS page.

### 1. Ready Now (7 tools — verbatim-verified `2026-12-24`, included in `apply.sql`)

| `pending_checks.id` | Domain | Tool | Verdict | Primary Source(s) | Verbatim Evidence Summary |
|---:|---|---|---|---|---|
| `284` | `airtable.com` | Airtable AI | `compliant` | `airtable.com/company/ai-terms`, `airtable.com/company/privacy` | `"Airtable will not use, or permit the Third-Party AI Providers or others to use, Input, Output, or any other Customer Data to train generative artificial intelligence models."` (`retention_days = 30` Free/Team/Pro/Plus; ZDR `yes` & `business_plan_differs = yes` for Business/Enterprise Scale) |
| `288` | `augmentcode.com` | Augment Code | `not_compliant` *(Free/Community tier; Pro/Ent differ)* | `augmentcode.com/legal/community-terms-of-service`, `professional-terms-of-service`, `privacy-policy` | Free Community Terms require training license (`"as a condition of your access to the Solution, you grant us the right to use your Customer Code, Output, and Usage Data to train the artificial intelligence models... including those of Company and our third-party model providers"`). Pro/Enterprise Terms promise never to train (`business_plan_differs = yes`). |
| `289` | `calendly.com` | Calendly | `compliant` | `calendly.com/security`, `calendly.com/legal/privacy-notice` | `"Calendly does not sell customer data or use customer data to train AI models. Third-party AI providers are prohibited from using customer data to train their models."` |
| `290` | `clay.com` | Clay | `compliant` | `clay.com/legal/terms-of-service`, `clay.com/privacy` | `"Clay will not use Customer Data, including Inputs and Outputs, to train or fine-tune any AI model without the prior express approval of Customer, except to train, fine-tune, or provide context or memory to a model solely for Customer's benefit and use within Customer's Clay Workspace."` |
| `297` | `framer.com` | Framer AI | `compliant_with_caveats` | `framer.com/legal/ai-notice`, `framer.com/legal/privacy-statement` | `"Unless AI model training is disabled in the applicable Workspace settings, Customers on a non-Enterprise plan grant Framer a worldwide, non-exclusive license to use their Inputs and Outputs to train and improve Framer's AI models."` (`opt_out_available_on = free`; Enterprise never trains) |
| `261` | `linear.app` | Linear | `compliant` | `linear.app/legal/ai-addendum`, `linear.app/dpa` | `"Linear will not use Customer Data, including Prompts or Outputs, to train, fine-tune, or otherwise improve Linear's own AI models."` AI subprocessors barred from training and required to use ZDR where supported (`zero_data_retention_offered = yes`). Note: `linear.app/privacy` now redirects to `linear.app/legal/ai-addendum`. |
| `275` | `superhuman.com` | Superhuman | `compliant_with_caveats` | `superhuman.com/legal/privacy-policy` | `"We also use information we collect to train our AI models. You can decide whether Superhuman can use your user content to train our AI models by adjusting the available training control(s) in your account settings."` (`business_plan_differs = yes` for Organizational accounts) |

*(Note: Unlike `2026-12-23-wave1-approvals`, this `apply.sql` inserts both `tools` and synchronized `tool_policy_facts` rows in one guarded batch so `tools_without_facts = 0` holds immediately.)*

### 2. Held / Needs Elliot Judgment or Alternate Source (15 extracted tools — NOT in `apply.sql`)

- **Nuanced / split-scope (5 tools — held for Elliot's call):**
  - `#276` `speechify.com` — Privacy policy says third-party AI providers are opt-in and barred from training (`"none may use it to train its AI models"`), **but** references `"to improve our algorithms as described in the User Content section of our Terms of Service"`, and `speechify.com/terms/` had no `"User Content"` section visible on fetch.
  - `#287` `atlassian.com` — `atlassian.com/trust/ai` bars third-party LLMs from storing/training on Rovo inputs/outputs, **but** states Atlassian may use metadata to fine-tune self-hosted open-source models subject to data contribution settings, and `privacy-policy` mentions `"development, training, or fine-tuning of machine learning and artificial intelligence models"`.
  - `#295` `dropbox.com` — `dropbox.com/ai-principles` promises `"We will not build generative AI models using customer content without consent"`, **but** `help.dropbox.com/security/privacy-policy-faq` states search/keyword/topic/Answers ML models `"may be trained on your documents and metadata"`.
  - `#303` `helpscout.com` — `helpscout.com/company/legal/ai-transparency/` promises no global OpenAI retraining, **but** states Help Scout tunes per-customer LoRA adapters on limited samples (`"tune a LoRA adapter for tone or clarity"`), and ToS allows aggregating de-identified data into Help Scout-owned `"Training Datasets"`.
  - `#291` `clickup.com` — `clickup.com/terms/ai` covers HIPAA/ZDR and third-party providers, but is silent on whether ClickUp trains models on non-HIPAA Customer Data.
- **Silent or SPA-blocked on checked pages (10 tools — would be `unrated` if published today):**
  - `#263` `sentry.io`, `#277` `continue.dev`, `#279` `sudowrite.com`, `#282` `elicit.com`, `#293` `datadoghq.com`, `#298` `glean.com`, `#301` `groq.com`, `#304` `huggingface.co`, `#310` `rippling.com`, `#314` `typeform.com`.

### 3. Pending Transient Failures (`status = 'pending'`, retry-eligible via `POST /v1/check`)

- **12 Wave-1/backlog tools** hit transient `gemini_api_503` during `2026-12-23T15:55–16:03Z`: `bfl.ai` (`#274`), `donotpay.com` (`#281`), `consensus.app` (`#292`), `docusign.com` (`#294`), `gong.io` (`#299`), `grain.com` (`#300`), `make.com` (`#305`), `openrouter.ai` (`#306`), `pipedrive.com` (`#307`), `together.ai` (`#313`), `webflow.com` (`#315`), `writer.com` (`#316`).
- **4 legacy backlog tools** (`#11` `zed.dev`, `#12` `warp.dev`, `#13` `fathom.ai`, `#14` `krisp.ai`) are stuck from `2026-09-18` `anthropic_api_401` and need fresh re-submission or rejection cleanup.

## Local Verification

Verified via `node --test scripts/tests/wave1-pending-triage-2026-12-24.test.mjs` (`node:sqlite` against `backend/schema.sql` seeded with all 87 `tools.json` rows + the 7 `extracted` `pending_checks` rows):
- `apply.sql` passes pre-check guard, inserts 7 `tools` + 7 `tool_policy_facts` + 7 `compliance_changelog` rows, and marks all 7 `pending_checks` rows `approved`.
- `verify.sql` returns `'ok'` on all 6 assertion queries.
- Re-running `apply.sql` aborts immediately at `guard_precheck` with zero mutations.
- `rollback.sql` restores exact pre-apply state, and re-running `rollback.sql` aborts immediately at `guard_rollback`.

## Post-Approval Execution Order (Elliot Only)

1. Export remote D1 backup:
   `npx wrangler d1 export policypeek-db --remote -c backend/wrangler.toml --output=backups/policypeek-pre-triage-20261224.sql`
2. Apply & verify:
   `npx wrangler d1 execute policypeek-db --remote -c backend/wrangler.toml --file=data-updates/2026-12-24-wave1-pending-triage/apply.sql`
   `npx wrangler d1 execute policypeek-db --remote -c backend/wrangler.toml --file=data-updates/2026-12-24-wave1-pending-triage/verify.sql`
3. Sync static site & follow-up repo metadata:
   - Run `node scripts/refresh-site.mjs` (without `--deploy` until ready to publish).
   - In the follow-up catalog sync PR: add `categories.ts` entries + `first-published.json` + `facts.source.mjs` / `web-evidence.json` + updated `research/tool_sources.json` primary AI URLs (`airtable.com/company/ai-terms`, `framer.com/legal/ai-notice`, `linear.app/legal/ai-addendum`, `calendly.com/security`, `clay.com/legal/terms-of-service`, `augmentcode.com/legal/community-terms-of-service`), then rebuild dataset snapshot & changelog.

# Developer tools and verdict corrections, 27 December 2026

> **Update, 27 December 2026: this package is live.** The text below was written before it was applied.

**HELD. Nine verdict changes and 30 plan rows, for Elliot to approve.** Nothing here has been run on any D1, and the
live site is unchanged. Every vendor page was read live on 27 December 2026 (UTC).

**This replaces packages 3e and 3f** (`2026-12-24-supabase-cohere-verdicts` and `2026-12-25-wave3-verdict-corrections`).
Don't run those two after it. They would stop and change nothing.

## Verdict changes

| Tool | Now | New | Why |
|---|---|---|---|
| Rev | `compliant` | `not_compliant` | Its terms let it train its own speech models on your content. No opt-out found. |
| Harvey | `not_compliant` | `compliant` | Its platform agreement rules out training. |
| InVideo | `not_compliant` | `compliant_with_caveats` | It trains, but you can turn that off. |
| Synthesia | `unrated` | `compliant` | Its governance page and customer terms rule it out. |
| Dust | `not_compliant` | `compliant` | Its security page and help pages both rule out training. |
| Supabase | `not_compliant` | `compliant` | Its terms rule out training without written consent. |
| Cohere | `compliant` | `not_compliant` | Free trial inputs are used to improve its models. Only paid accounts can opt out. |
| Databricks | `unrated` | `not_compliant` | Free Edition terms allow training on your content. No opt-out found. Paid plans differ. |
| Replit | `unrated` | `not_compliant` | It uses your content to improve its models. Only Pro users can opt out. |

`computeVerdict()` in `backend/src/rules.ts` gives each verdict from the facts. None is typed in by hand, and the rules
are not changed. The quotes are in `sources.mjs`, and each source page is in `evidence/`. The generator refuses a quote that
isn't there word for word.

## Please check these

- **Databricks** is rated on Free Edition, like other cards with a free plan. Paid customers have a different promise:
  Databricks doesn't use their content to train generative AI models it offers to third parties.
- **Replit**: the page says "We use content you provide" and names only Enterprise as an exception. It doesn't mention free
  accounts by name. Replit's own legal pages refuse automated readers, so they were not read again.
- **Cohere** says "improve", not "train", about trial inputs.
- **Synthesia** says "pre-train", not "train". Its customer terms close most of that gap.
- **Rev** excludes generative AI training. Its speech models are still AI models trained on customer content.
- **Dust**: its contract terms are on a site that could not be reached.
- **CodeRabbit's new business row** says it doesn't train, from its customer agreement. Its privacy policy says it uses
  open-source projects "to train our systems", so its card stays `unrated`.
- **GitHub's new business row**: Copilot's business terms say prompts "are not used for any other purpose", and GitHub's
  Copilot page limits training to individual subscribers. The terms cover plans bought directly from GitHub.

To drop a verdict change, remove the tool from `sources.mjs`, run `generate.mjs --refresh-before`, and update the test.

## Plan rows

21 new rows:

| Tool | Plan | What it adds |
|---|---|---|
| Rev, InVideo, Synthesia, Databricks | free | Training, matching the card |
| Supabase | free | No training, DPA, EU region |
| Cohere | free | Trains |
| Cohere | business | Trains with an opt-out, 30 days, DPA, zero retention on Enterprise |
| Replit | free, paid personal | Trains, opt-out is for Pro only |
| Dust | business | No training, EU region |
| CodeRabbit, GitHub | business | No training, DPA |
| Databricks | business | DPA |
| Datadog | business | DPA, EU site |
| Snowflake | business | EU region |
| Qodo | business | DPA on Enterprise |
| Arize | free, business | EU region |
| DeepSeek | API | No EU residency: data is stored in China |
| E2B, Portkey | API | DPA |

9 existing rows get a missing fact: ElevenLabs (EU residency, all four plans), Supabase (EU region on both paid plans, plus a DPA
on the personal one), DeepSeek free (no EU residency), Hugging Face business (DPA on Enterprise) and Firecrawl API (DPA).

What stays `unrated` or unknown, and why: `research/2026-12-27-dev-catalog-deepening.md`.

## Why 3e and 3f stopped, and what is different here

- **Dust's text had changed.** `before.json` is now built from `frontend/data/tools.json`, not typed.
- **14 live cards have no `tool_policy_facts` row**, including Cohere, Dust, Harvey, Rev and Supabase. The old guard needed one.
  Here a missing row is fine: `apply.sql` adds it, and `rollback.sql` removes it again. A row that is there but different
  still stops the package.
- **`manual_override` isn't in `tools.json`**, so the guard can't check it. `apply.sql` notes the live value and sets it to 1,
  so rechecks can't publish over these cards. `rollback.sql` puts the old value back.

The guard does not compare the stored evidence quotes. For a facts row that was already there, rollback restores the quotes as
they are in this repo.

## Files

| File | What |
|---|---|
| `before.json` | The cards, facts and plan rows as in the catalogue snapshots. Rollback restores this. |
| `sources.mjs` | The new facts, quotes and card text. |
| `evidence/` | The quoted passages, with URL and read time. |
| `generate.mjs` | Writes the SQL. `--check` confirms it is current. `--refresh-before` rebuilds `before.json`. |
| `apply.sql` | Guarded. A second run stops and changes nothing. |
| `verify.sql` | Read-only. Five results, all must say `ok`. |
| `rollback.sql` | Puts everything back. Safe to run twice. Leaves anything edited since. |

Test: `node --test scripts/tests/dev-catalog-deepening-2026-12-27.test.mjs`

## To release (Elliot)

1. Follow section 12 of `DEPLOY_RUNBOOK_2026-12-24_PRIVACY_AS_CODE.md`: `apply.sql`, then `verify.sql`. Best before 31 December,
   when the daily recheck can pick up Synthesia.
2. `node scripts/refresh-site.mjs`, without the deploy option. Expect nine changed tools.
3. Ask an agent to finish the catalogue pull request. These are outside this package's folder limits, so they are not done here:
   - Update the nine tools in `data-updates/2026-11-30-structured-facts/facts.source.mjs`, then run `build-policy-facts.mjs --write`.
   - Add the 30 plan rows to `scripts/generate-registry-snapshot.mjs` and rebuild the bundled data.
   - Update the guides that mention Replit, Supabase, Cohere or Synthesia. The patch in the 3e package
     no longer applies, but its Supabase wording can be reused.
4. Merge it when CI is green, then deploy the site.

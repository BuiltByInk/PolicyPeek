# Correct the Supabase and Cohere verdicts, 24 December 2026

**HELD. Two verdict changes, prepared at Elliot's request.** Nothing here has been run
on any D1, and the live site is unchanged. Both ratings use the free plan, as usual.
All pages were read on 24 December 2026.

| Tool | Now | New | Why |
|---|---|---|---|
| Supabase | `not_compliant` | `compliant` | Its terms rule out training on customer data without written consent, with no plan limit. The old quote only said it collects queries to its AI tool. |
| Cohere | `compliant` | `not_compliant` | Free trial inputs and outputs are used to improve its models, and no opt-out for trial accounts was found. The old quote covered private and cloud deployments only. |

`computeVerdict()` in `backend/src/rules.ts` gives both new verdicts from the new facts.
The rules are not changed. These are PolicyPeek corrections, not vendor policy changes,
so no public change-history entry is proposed.

## Quotes

- **Supabase**, https://supabase.com/terms (section 8, Customer Data): "To the extent
  Supabase utilizes artificial intelligence to provide features to Customer via the
  Services, and in Supabase's provision of the AI Tools, Supabase will not use, nor allow
  any third-party to use, Customer Data, Customer's AI Input, or any AI Output to train,
  fine-tune, or otherwise improve any artificial intelligence or machine learning model,
  without Customer's prior written consent."
- **Cohere**, https://cohere.com/privacy (sections 2.3 and 10.2): "We may use this input
  and output data to conduct research and development. This includes analyzing usage trends
  and using inputs/outputs to improve the performance and safety of Cohere Products." and
  "Analyzing usage patterns and using Trial or Research User Inputs/Outputs to improve the
  performance and safety of our AI models."
- **Cohere, paid accounts**, https://cohere.com/enterprise-data-commitments: "You can opt
  out from your prompts and generations being used to train Cohere models in your dashboard
  settings at any time."

**Judgement call on Cohere:** the page says "improve ... our AI models", not "train", and
Cohere says its products are not for personal use. Rating the paid platform instead would
give `compliant_with_caveats`.

## Files

| File | What |
|---|---|
| `rows.json` | Both cards, facts and evidence, before and after. The source for the SQL. |
| `generate.mjs` | Writes the three SQL files. `--check` confirms they are current. |
| `apply.sql` | Guarded update of `tools` and `tool_policy_facts` for the two tools. Sets `manual_override = 1`, so rechecks can't publish over them. |
| `verify.sql` | Read-only. Three results, all must say `ok`. |
| `rollback.sql` | Puts both tools back. Safe to run twice. |
| `after-apply-frontend.patch` | The coding tools guide, its description and test, and the sources for the structured facts. Apply only after the refresh: tests fail if the guide and `tools.json` disagree. |

## To release (Elliot)

1. Optional, first: `data-updates/2026-12-23-wave1-facts-enrichment/`. It also edits
   Supabase's facts. Run it before this package or not at all: afterwards its guard stops
   it, which also blocks its Recraft and Teal updates.
2. Run `apply.sql`, then `verify.sql`. If the guard fails, nothing is written: a card has
   changed since the review, or its facts row is missing on the live database.
3. `node scripts/refresh-site.mjs`, without the deploy option. Expect two changed tools.
4. `git apply data-updates/2026-12-24-supabase-cohere-verdicts/after-apply-frontend.patch`
5. `node scripts/build-policy-facts.mjs --write`, then `node scripts/snapshot-dataset.mjs`,
   then `node scripts/generate-registry-snapshot.mjs`.
6. Commit, run `node scripts/build-dataset-changelog.mjs` and commit its output.
7. Build, run the front-end tests, and deploy.

The published CLI, MCP and GitHub Action bundles keep the old verdicts until their next
release.

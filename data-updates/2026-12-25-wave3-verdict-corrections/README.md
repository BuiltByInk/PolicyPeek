# Wave 3 verdict corrections, 25 December 2026

**HELD. Five verdict changes and four tier rows, for Elliot to approve.** Nothing here has
been run on any D1, and the live site is unchanged. All pages were read live on
24 December 2026 (UTC).

| Tool | Now | New | Why |
|---|---|---|---|
| Rev | `compliant` | `not_compliant` | Its terms let it train its own speech models on customer content. No opt-out found. |
| Harvey | `not_compliant` | `compliant` | Its platform agreement rules out training. The old quote was about public court data. |
| InVideo | `not_compliant` | `compliant_with_caveats` | Its new policy (19 November 2026) added a setting to turn training off. |
| Synthesia | `unrated` | `compliant` | Its governance page and customer terms answer what the privacy policy left open. |
| Dust | `not_compliant` | `compliant` | Its security page rules out training. The old quote covers device and usage data only. |

`computeVerdict()` in `backend/src/rules.ts` gives each new verdict from the new facts.
The generator calls it directly, so no verdict is typed in by hand. The rules are not changed.

The other ten tools stay as they are. Reasons:
`research/2026-12-25-wave3-verdict-corrections.md`.

## Quotes

- **Rev**, https://www.rev.com/legal/terms (section 4.2): "If you subscribe to any of Rev’s
  speech-to-text services, your Customer Content will be analyzed by our ASR models and other
  Rev artificial intelligence models and may be used for continuous training of those models."
- **Harvey**, https://www.harvey.ai/legal/platform-agreement (section 11.8): "Harvey will not
  train any AI models using Your Content or Customer Data."
- **InVideo**, https://invideo.io/privacy-policy/ (section 3): "We and our Affiliates may use
  your User Data (as defined in our Terms of Service) to research, train, fine-tune, evaluate
  and otherwise develop and improve artificial intelligence and machine-learning models" and
  "Everywhere else, you can stop these uses at any time by turning off model training in your
  privacy settings, or by deleting your account."
- **Synthesia**, https://www.synthesia.io/ai-governance: "Synthesia does not use customer data,
  including inputs or outputs, to pre-train its AI components and any processing of customer
  data that requires, or results in, the fine-tuning of AI components is based on the written
  instructions of customers". Also https://www.synthesia.io/legal/customer-terms-of-service:
  "not use or process Customer Data for any purpose without Customer’s prior written instructions".
- **Dust**, https://dust.tt/home/security: "Your data is never used to train models."

`evidence/` holds each quoted passage with its URL and read date. The generator refuses a
quote that is not there word for word.

## Judgement calls to check

- **Dust** is the least certain. The promise is one line on a security page. Dust's contract
  terms are on a Notion site that could not be reached from here.
- **Synthesia** says "pre-train", not "train". The contract line closes most of that gap. Its
  privacy policy also lets it improve its models with other information, which can include
  inputs to "Synthesia's own AI powered experiences".
- **Rev** excludes generative AI training, and says "may be used". Its speech models are still
  AI models trained on customer content.
- **Rev and Synthesia:** the fetch tool returned only the first part of their terms word for
  word (about 76% and 72%), and a summary of the rest. The summaries mention no training opt-out.
- **InVideo** also shares data with third parties for their own models. The opt-out covers that
  too. `opt_out_available_on` is `free` because only Business and Enterprise plans are treated
  separately, and the pricing page mentions a Free plan.

To drop a tool, remove it from `sources.mjs`, run `generate.mjs`, and remove it from the test.

## Tier rows

| Tool | Tier | Trains by default | Opt-out | Verdict |
|---|---|---|---|---|
| Rev | `consumer_free` | yes | not found (`unclear`) | `not_compliant` |
| InVideo | `consumer_free` | yes | yes | `compliant_with_caveats` |
| Synthesia | `consumer_free` | no | `not_applicable` | `compliant` |
| Dust | `business_team` | no | `not_applicable` | `compliant` |

Wave 3 (`2026-12-25-tier-facts-wave3`) already holds the paid and business rows for Rev,
Harvey, InVideo and Synthesia. They agree with these verdicts, so they are not repeated. The
two packages work in either order.

## Files

| File | What |
|---|---|
| `before.json` | The five cards and their facts as reviewed. `rollback.sql` restores exactly this. |
| `sources.mjs` | The new facts, quotes and card text. |
| `generate.mjs` | Writes the three SQL files. `--check` confirms they are current. |
| `apply.sql` | Guarded update of `tools` and `tool_policy_facts`, plus the tier rows. Sets `manual_override = 1`, so rechecks can't publish over the cards. |
| `verify.sql` | Read-only. Five results, all must say `ok`. |
| `rollback.sql` | Puts everything back. Safe to run twice. |

Test: `node --test scripts/tests/wave3-verdict-corrections-2026-12-25.test.mjs`

## To release (Elliot)

1. Apply `backend/migrations/2026-12-24-add-tool-tier-facts.sql` if it is not applied yet.
2. Run `apply.sql`, then `verify.sql`. If a guard fails, nothing is written: a card has changed
   since the review, or a tier row already exists.
3. `node scripts/refresh-site.mjs`, without the deploy option. Expect five changed tools.
4. Update these tools' entries in `data-updates/2026-11-30-structured-facts/facts.source.mjs`
   before running `scripts/build-policy-facts.mjs --write`. It still holds the old quotes.
5. Check the HeyGen guide in `frontend/src/guides.ts`, which compares Synthesia.
6. Rebuild the snapshots, run the front-end tests, and deploy.

Steps 4 and 5 are outside this package's folder limits, so they are not prepared here.

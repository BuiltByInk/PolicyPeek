# AI developer tools, batch 1: DPA, retention and EU facts, 29 December 2026

**HELD, for Elliot to approve.** Nothing here has been run on any D1, and the live site is unchanged.
It adds 10 plan rows and fills gaps in 29 more, across 22 of the 30 tools. **No published verdict changes**, on a card or
on a plan: the package writes to `tool_tier_facts` only.

Every quote comes from the vendor's own page, read live on 29 December 2026 (UTC). What stays unknown, and why, is in
`research/2026-12-29-deepening-batch1-dev.md`.

## What it adds

| Tool | Plan | Facts added |
|---|---|---|
| OpenAI | API | 30-day retention, with a note on exceptions |
| Claude | API | DPA link, 30-day retention, no EU storage |
| Claude | business | DPA link, note on zero retention |
| Cursor | business | DPA and link |
| Cursor | paid personal (new) | No DPA |
| GitHub Copilot | business | DPA link, note on prompts |
| Windsurf | business | DPA and link, note on retention |
| JetBrains | business | DPA and link |
| Tabnine | business | Zero retention |
| Sourcegraph | business | DPA and link |
| CodeRabbit | business | No EU storage |
| OpenRouter | free, paid personal, business | DPA link |
| OpenRouter | API | DPA and link |
| Mistral | API | DPA and link, EU hosting, note on zero retention |
| Mistral | business | DPA and link, EU hosting, no zero retention |
| Mistral | paid personal (new) | Trains with an opt-out, EU hosting, no zero retention |
| Cohere | API | DPA link |
| Deepgram | API | Zero retention once you opt out |
| AssemblyAI | API | DPA link, EU region |
| ElevenLabs | API | DPA and link |
| ElevenLabs | business | DPA link |
| Supabase | free, paid personal, business | DPA link |
| Neon | free, business (new) | DPA, EU region |
| LangChain | free, business | DPA link, EU region |
| Langfuse | free, paid personal, business | DPA link |
| Sentry | free, business (new) | Trains, DPA and link, EU region, retention |
| PostHog | free, business (new) | Trains with an opt-out, DPA and link, EU region, no zero retention, retention note |
| Linear | free, business (new) | No training, DPA and link, EU region |

Nothing new was found for Augment, Groq (already complete), Together, Fireworks, Hugging Face, Replicate, DeepSeek or Pinecone.

## Please check these

- **OpenAI, Claude and Mistral API zero retention is left as unknown.** Each vendor offers it, but only after approving or
  enabling it for you. "Yes" would let everyone pass a zero-retention rule, and "Enterprise plans only" isn't what they say.
  The notes on those rows record the condition. The API and the bundled CLI data carry notes. The site's reports don't show them.
- **Deepgram's "yes"** depends on opting out of model training, like the existing AssemblyAI row.
- **EU "yes" means you can pick an EU region**, except Mistral, where it is the default. Linear and Sentry keep some account
  data in the US, and PostHog staff and subprocessors may access data from outside the EU.
- **Mistral's EU default** has exceptions: its US endpoint, and temporary transfers for some features.
- **CodeRabbit's "no"** rests on its privacy policy: "The servers which process your personal data are located in the United States."
- **Claude's "no"** is about where API data is stored. Its page says "us" is the only choice today.
- **Sentry**: the opt-out is left as unknown on both rows, because no page mentions one. The verdict is `not_compliant` either way.
- **Neon** has no DPA link. Its terms point to a Databricks file that was not opened.
- **OpenRouter's DPA page** shows a version that takes effect on 10 January 2027.
- **Langfuse** now uses ClickHouse's DPA, which names Langfuse Cloud.

To drop a fact, remove it from `sources.mjs`, then run `generate.mjs`. If you remove a whole row from `FILLED_TIERS`,
run `generate.mjs --refresh-before` instead.

## Files

| File | What |
|---|---|
| `before.json` | The card verdicts and plan rows as in the catalogue snapshot. Rollback restores this. |
| `sources.mjs` | The new facts and the quote behind each one. |
| `evidence/` | The quoted passages, with URL and read time. |
| `generate.mjs` | Writes the SQL, and refuses a quote that isn't in `evidence/` word for word. `--check` confirms the SQL is current. |
| `apply.sql` | Guarded. Stops and writes nothing if a verdict or a plan row changed. A second run stops too. |
| `verify.sql` | Read-only. Four results, all must say `ok`. |
| `rollback.sql` | Puts everything back. Safe to run twice. Leaves anything edited since. |

Test: `node --test scripts/tests/deepening-batch1-dev-2026-12-29.test.mjs`

## To release (Elliot)

1. Run `apply.sql`, then `verify.sql`, as in section 12 of `DEPLOY_RUNBOOK_2026-12-24_PRIVACY_AS_CODE.md`.
2. Ask an agent to refresh the catalogue snapshot and add these rows to `scripts/generate-registry-snapshot.mjs`. Both are
   outside this package's folder limits. Reports, guides and the CLI keep the old facts until then.
3. Merge that when CI is green, then deploy the site.

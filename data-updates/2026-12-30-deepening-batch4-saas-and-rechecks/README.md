# SaaS and developer tools, batch 4: DPA, retention and EU facts, 30 December 2026

**HELD, for Elliot to approve.** Nothing here has been run on any D1, and the live site is unchanged.
It adds 12 plan rows and fills gaps in 25 more, across 21 of the 30 tools. **No published verdict changes**, on a card or
on a plan: the package writes to `tool_tier_facts` only.

Every quote comes from the vendor's own page or PDF, read live on 30 December 2026 (UTC). What stays unknown, and why, is in
`research/2026-12-30-deepening-batch4-saas-and-rechecks.md`. So are the Tabnine and Smartsheet rechecks.

## What it adds

| Tool | Plan | Facts added |
|---|---|---|
| Ahrefs | free, paid personal | DPA and link |
| Ahrefs | business (new) | Trains on your content, DPA and link |
| Apollo | free | DPA and link, retention note |
| Apollo | business | Retention note |
| Braintrust | business | Retention note, EU region |
| Clay | business | Retention note |
| Coda | business | DPA and link, retention note |
| Docusign | business (new) | Trains with an opt-out, DPA and link |
| E2B | API | EU region |
| Exa | API (new) | Trains on your queries, DPA, retention note, EU region |
| Firecrawl | API | Retention note |
| LlamaIndex | free, paid personal, API | DPA and link, retention note, EU region |
| LlamaIndex | business (new) | Doesn't train, DPA and link, retention note, EU region |
| Mailchimp | free, paid personal, business (all new) | DPA and link |
| Mixpanel | free (new) | Doesn't train, DPA and link, retention note, EU region |
| Mixpanel | business | DPA and link, retention note, EU region |
| Modal | API | Retention note |
| Reclaim | free, business | Retention note |
| Semrush | free, paid personal, business | DPA and link, retention note |
| Smartsheet | business | DPA and link, retention note |
| Snowflake | business | Retention note |
| Superhuman * | business (new) | DPA and link |
| Typeform | free (new) | DPA and link, retention note |
| Typeform | paid personal (new) | DPA and link |
| Typeform | business (new) | DPA and link, EU storage on Enterprise only |
| Weights & Biases | free, paid personal | Retention note, no EU storage |
| Weights & Biases | business | Retention note, EU region |
| Workday | business | DPA and link |

\* Marked in the catalogue as a company-wide policy. **This row won't show anywhere yet**: the site, the CLI and the MCP server all
stop at that mark before they read plan facts.

Nothing was added for 9 tools:

- **Help Scout, Klaviyo, Qdrant, Segment and Weaviate:** their sites are blocked in this cloud environment, so nothing was read.
- **Rippling:** its legal pages loaded empty.
- **Helicone and Pipedrive:** nothing new was found beyond what is already on file.
- **Tabnine:** batch 1 already writes its plan row. Its recheck is in the research file.

No zero-retention value was added. Exa's needs a Growth or Enterprise plan and has to be turned on, so it's in the note.

## Please check these

- **Smartsheet's verdict looks out of date.** The quote behind "compliant" is gone from the live site. The research file recommends
  "unrated". This package doesn't change the verdict or the training facts. It only adds the DPA and retention note.
- **Docusign's business row** follows its AI terms, which cover its agreement management products (IAM and CLM). Docusign says it doesn't
  use eSignature alone for AI training if you have a Master Services Agreement.
- **Exa's EU region** is a separate team that its sales staff set up. Its DPA is in its trust centre, so there is no link.
- **E2B's EU region** is on every plan, but you need a payment method and have to ask support.
- **Weights & Biases' EU "yes"** is for Dedicated Cloud only. The pages don't say which plan that needs. The standard cloud is in North America.
- **An EU region is a choice, not the default,** for Mixpanel. LlamaIndex and
  Braintrust tie it to the account you create. Braintrust says full GDPR compliance needs its version that runs in your own cloud.
- **Modal's zero-retention "yes" was already on file,** and it doesn't cover Functions. The new note says so.
- **Ahrefs' DPA link** is the version for customers outside the US.
- **Workday's DPA link** is the version for customers outside the US and Australia.
- **LlamaIndex's business row** follows its public terms. A signed contract can say something else.
- **Mailchimp, Superhuman and Typeform** rows leave training as unknown, like their cards.

To drop a fact, remove it from `sources.mjs`, then run `generate.mjs`. If you remove a whole row from `FILLED_TIERS`, or every row for
a tool, run `generate.mjs --refresh-before` instead.

## Files

| File | What |
|---|---|
| `before.json` | The card verdicts, company-wide marks and plan rows as in the catalogue snapshot. Rollback restores this. |
| `sources.mjs` | The new facts and the quote behind each one. |
| `evidence/` | The quoted passages, with URL and read time. Files starting `flagged-` are for the two rechecks. |
| `generate.mjs` | Writes the SQL, and refuses a quote that isn't in `evidence/` word for word. `--check` confirms the SQL is current. |
| `apply.sql` | Guarded. Stops and writes nothing if a verdict, a company-wide mark or a plan row changed. A second run stops too. |
| `verify.sql` | Read-only. Four results, all must say `ok`. |
| `rollback.sql` | Puts everything back. Safe to run twice. Leaves anything edited since. |

Test: `node --test scripts/tests/deepening-batch4-saas-and-rechecks-2026-12-30.test.mjs`

## To release (Elliot)

1. Run `apply.sql`, then `verify.sql`, as in section 12 of `DEPLOY_RUNBOOK_2026-12-24_PRIVACY_AS_CODE.md`. Batches 1 to 3 can run
   before or after: the packages share no plan rows. Run this one **before** any change to Smartsheet's verdict, or its guard
   will stop it.
2. Ask an agent to refresh the catalogue snapshot and add these rows to `scripts/generate-registry-snapshot.mjs`. Both are
   outside this package's folder limits. Reports, guides and the CLI keep the old facts until then.
3. Merge that when CI is green, then deploy the site.

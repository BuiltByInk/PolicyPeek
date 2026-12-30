# Business tools, batch 2: DPA, retention and EU facts, 30 December 2026

**HELD, for Elliot to approve.** Nothing here has been run on any D1, and the live site is unchanged.
It adds 6 plan rows and fills gaps in 23 more, across 21 of the 30 tools. **No published verdict changes**, on a card or
on a plan: the package writes to `tool_tier_facts` only.

Every quote comes from the vendor's own page, read live on 30 December 2026 (UTC). What stays unknown, and why, is in
`research/2026-12-30-deepening-batch2-business.md`.

## What it adds

| Tool | Plan | Facts added |
|---|---|---|
| Notion | business | DPA link, EU storage on Enterprise only |
| Figma | free | EU storage on Enterprise only |
| Figma | business | DPA and link, EU storage on Enterprise only |
| Loom | business (new) | DPA and link, retention note |
| Grammarly | business | DPA and link |
| Zapier | business | DPA and link, retention note, no EU storage |
| HubSpot | free | DPA and link |
| HubSpot | business | DPA and link, EU region |
| Intercom | business | DPA link, retention note |
| Gong | business (new) | DPA and link, retention note, EU region |
| Fireflies | free, paid personal | Retention note |
| Fireflies | business | DPA link, retention note |
| Perplexity | business | DPA and link |
| Runway | free (new), paid personal (new) | Trains, DPA on Enterprise only and link |
| Jasper | paid personal | No EU storage |
| Descript | paid personal, business | Retention note |
| Airtable | free | EU storage on Enterprise only |
| Airtable | business | DPA and link, retention note, EU storage on Enterprise only |
| Asana | business | DPA and link, EU storage on Enterprise only |
| monday.com | free | DPA and link, EU storage on Enterprise only |
| monday.com | business | EU storage on Enterprise only |
| ClickUp | business | DPA and link |
| Datadog | business | Retention note |
| Slack | business | DPA and link, retention note |
| Brex | business (new) | DPA and link |
| Ramp | business (new) | DPA and link, retention note |

Nothing was added for OpenAI, Canva, Zoom, Otter, Midjourney, Copy.ai, Miro, Retool or Dropbox. No row gets a zero-retention
value: every such claim found covers only the AI providers, or needs the vendor's agreement.

## Please check these

- **Some plan rows were left out because they would show a different verdict.** Runway Enterprise and the Perplexity API both say
  they don't train on your data, while their cards say they do. Adding those rows changes what a plan shows, so that is your call.
- **monday.com's EU "Enterprise only"** follows its FAQ. Its trust centre also mentions EU accounts on other plans, but says
  only Enterprise keeps all customer data in the EU.
- **EU storage has limits everywhere.** Most vendors keep account data elsewhere, and the EU option covers stored data only.
  Notion and Asana's Enterprise customers have to ask for existing data to be moved.
- **Gong's "yes"** is for new customers. The default is the US.
- **Jasper's "no"** rests on its security page: the app is hosted in two US regions.
- **Asana's EU quote** is from its announcement page, which has no date. Its trust page still lists a European data centre.
- **Notion, Slack and Fireflies DPA links** go to the page where you get or sign the DPA, not to its text.
- **Grammarly's DPA** is now Superhuman's, and **Loom's** is Atlassian's. Both vendors' own links lead there.
- **Loom, Gong, Brex and Ramp** rows leave training as unknown, like their cards.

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

Test: `node --test scripts/tests/deepening-batch2-business-2026-12-30.test.mjs`

## To release (Elliot)

1. Run `apply.sql`, then `verify.sql`, as in section 12 of `DEPLOY_RUNBOOK_2026-12-24_PRIVACY_AS_CODE.md`. Batch 1 can run
   before or after: the two packages share no plan rows.
2. Ask an agent to refresh the catalogue snapshot and add these rows to `scripts/generate-registry-snapshot.mjs`. Both are
   outside this package's folder limits. Reports, guides and the CLI keep the old facts until then.
3. Merge that when CI is green, then deploy the site.

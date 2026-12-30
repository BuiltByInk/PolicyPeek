# Cloud and AI tools, batch 3: DPA, retention and EU facts, 30 December 2026

**HELD, for Elliot to approve.** Nothing here has been run on any D1, and the live site is unchanged.
It adds 17 plan rows and fills gaps in 32 more, across 29 of the 30 tools. **No published verdict changes**, on a card or
on a plan: the package writes to `tool_tier_facts` only.

Every quote comes from the vendor's own page or PDF, read live on 30 December 2026 (UTC). What stays unknown, and why, is in
`research/2026-12-30-deepening-batch3-cloud-and-ai.md`.

## What it adds

| Tool | Plan | Facts added |
|---|---|---|
| Google * | business (new) | DPA and link, retention note |
| Microsoft * | business (new) | DPA and link, retention note |
| Amazon * | business (new) | DPA and link, EU region |
| Atlassian * | business | DPA and link, retention note, EU region |
| Cloudflare * | business (new) | DPA and link, EU storage on Enterprise only |
| Cloudflare * | API (new) | Zero retention, DPA and link, retention note |
| Vercel * | business (new) | DPA and link, retention note |
| Auth0 * | business (new) | DPA on Enterprise only, retention note, EU region |
| Netlify | free, paid personal | DPA and link |
| Netlify | business (new) | Doesn't train, DPA and link |
| Fly.io | paid personal, business | DPA and link, retention note |
| Render | business (new) | DPA and link, retention note, EU region |
| Railway | business (new) | DPA and link, retention note, EU region |
| Upstash | business (new) | DPA and link, EU region |
| Clerk | business (new) | DPA and link, retention note |
| Databricks | business | DPA link |
| Harvey | business | Retention note |
| Hebbia | business (new) | Doesn't train, DPA and link |
| Dust | business | Retention note |
| Glean | business (new) | DPA and link, EU region |
| Synthesia | free, paid personal | Retention note, EU storage |
| Synthesia | business | DPA and link, retention note, EU storage |
| HeyGen | paid personal, business | No EU storage |
| Krisp | paid personal (new) | Doesn't train, retention note |
| Krisp | business | Retention note |
| Granola | free | Retention note, no EU storage |
| Granola | business | DPA and link, retention note, no EU storage |
| Fathom | free, paid personal, business | Retention note, no EU storage |
| tl;dv | free, paid personal, business | Retention note, EU storage |
| Webflow | free, business | DPA and link, retention note, EU storage on Enterprise only |
| Webflow | paid personal (new) | Doesn't train, DPA and link, retention note, EU storage on Enterprise only |
| Framer | free, paid personal | DPA and link |
| Framer | business (new) | Trains with an opt-out, DPA and link |
| n8n | paid personal | DPA and link, retention note, EU storage |
| n8n | business | DPA link, retention note, EU storage |
| Raycast | free, paid personal | DPA and link, retention note, no EU storage |
| Raycast | business | Retention note, no EU storage |
| Box | business | EU storage on Enterprise only |

\* Marked in the catalogue as a company-wide policy. **These facts won't show anywhere yet**: the site, the CLI and the MCP server all
stop at that mark before they read plan facts.

Nothing was added for Gamma: its site refused the browser, and its help pages state none of these facts. Only Cloudflare's Workers AI
gets a zero-retention value. Every other claim found covers only the AI providers, or needs the vendor's agreement.

## Please check these

- **The new rows for the six company-wide tools leave training as unknown** (Atlassian already had its row). Google Workspace and Cloudflare Workers AI both say they don't train on
  your data. If you ever lift the mark for one of them, add that fact first, or the plan will show as "unrated".
- **Those rows describe one product, not the whole company.** Google's note is about Gemini in Workspace, Microsoft's is about
  Copilot, Amazon's EU fact is about Amazon Q Developer Pro, and Atlassian's note is about Rovo.
- **Amazon's EU "yes"** covers the features AWS lists. Other content may be stored in the US.
- **Cloudflare's EU "Enterprise only"** is about where traffic is inspected and logs are kept, through a paid add-on.
- **An EU region is a choice, not the default,** for Atlassian, Auth0, Render, Railway, Upstash, Glean and Amazon. Account data can still sit elsewhere.
- **Framer's business row covers its non-Enterprise plans.** Framer says it doesn't train on Enterprise customers' data.
- **Fly.io and Glean's DPAs** only take effect once you sign them. n8n's link goes to the page where you sign.
- **n8n's facts** are for n8n Cloud. If you host it yourself, the data is on your own servers.
- **Webflow's DPA on the free plan** follows its own wording: it's part of the online terms, which cover every plan.
- **Databricks and Glean DPA links** lead to a PDF. The evidence files name the PDF that was read.
- **Render, Railway, Upstash, Clerk and Glean** rows leave training as unknown, like their cards.

To drop a fact, remove it from `sources.mjs`, then run `generate.mjs`. If you remove a whole row from `FILLED_TIERS`, or every row for
a tool, run `generate.mjs --refresh-before` instead.

## Files

| File | What |
|---|---|
| `before.json` | The card verdicts, company-wide marks and plan rows as in the catalogue snapshot. Rollback restores this. |
| `sources.mjs` | The new facts and the quote behind each one. |
| `evidence/` | The quoted passages, with URL and read time. |
| `generate.mjs` | Writes the SQL, and refuses a quote that isn't in `evidence/` word for word. `--check` confirms the SQL is current. |
| `apply.sql` | Guarded. Stops and writes nothing if a verdict, a company-wide mark or a plan row changed. A second run stops too. |
| `verify.sql` | Read-only. Four results, all must say `ok`. |
| `rollback.sql` | Puts everything back. Safe to run twice. Leaves anything edited since. |

Test: `node --test scripts/tests/deepening-batch3-cloud-and-ai-2026-12-30.test.mjs`

## To release (Elliot)

1. Run `apply.sql`, then `verify.sql`, as in section 12 of `DEPLOY_RUNBOOK_2026-12-24_PRIVACY_AS_CODE.md`. Batches 1 and 2 can run
   before or after: the packages share no plan rows.
2. Ask an agent to refresh the catalogue snapshot and add these rows to `scripts/generate-registry-snapshot.mjs`. Both are
   outside this package's folder limits. Reports, guides and the CLI keep the old facts until then.
3. Merge that when CI is green, then deploy the site.

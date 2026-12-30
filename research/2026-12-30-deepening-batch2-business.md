# Business tools, batch 2: what the vendors say, 30 December 2026

30 tools, checked for a DPA, zero data retention (ZDR), retention and EU data residency. The changes are in
`data-updates/2026-12-30-deepening-batch2-business/`, held for Elliot. No verdict changes.

## Method

- Vendor pages only, read live on 30 December 2026 (UTC) in the pre-installed Chromium. Runway's DPA is a PDF, read as text.
  Web search was used to find page addresses, never as a source.
- A fact is filled only if the page says it. Everything else stays `unclear` or empty.
- Each quote is stored in the package's `evidence/` folder, and the generator checks it word for word.
- Sites that refused the browser were left alone.
- 7 vendor hosts were added to this cloud environment's allowed list, with Elliot's approval, so their pages could be read.
- Runway was asked for as runwayml.com. The catalogue lists it as `runway.com`.

## Rules used for the unclear cases

Same as batch 1, plus two:

- **ZDR that covers only the AI providers** is not counted. The tool itself still keeps data.
- **EU storage limited to "eligible" customers, or to some non-Enterprise plans,** stays `unclear`. No value in the table fits it.
- **A new plan row is added only if it shows the same verdict as today.** A tool without a row shows its card's verdict, so a row
  with unknown training would turn it to "unrated", and a "doesn't train" row would turn it green.

## Tool by tool

| Tool | Added | Still unknown, and why |
|---|---|---|
| OpenAI | Nothing | DPA, business and Enterprise pages: openai.com and help.openai.com refuse automated readers. The API page was re-read and has nothing beyond batch 1 |
| Notion | Business: DPA link, EU on Enterprise | ZDR: Enterprise only, for AI providers only, and not for every model |
| Figma | Free and business: EU on Enterprise. Business: DPA | ZDR and retention: not stated on the pages read. Free plan DPA: not clear it applies |
| Canva | Nothing | Every page refused the browser |
| Zoom | Nothing | EU hosting is for European customers on "eligible paid accounts". The DPA is a file on a host that isn't allowed here |
| Loom | Business: DPA, retention note | EU: a German region exists for new workspaces, but the page doesn't say which plans get it |
| Grammarly | Business: DPA | EU: the DPA says data may be processed in the US and elsewhere, with no storage location |
| Zapier | Business: DPA, no EU, retention note | ZDR: covers OpenAI only |
| HubSpot | Free and business: DPA. Business: EU | Free plan EU: assigned by location at sign-up, and changing it needs a paid plan |
| Intercom | Business: DPA link, retention note | EU: only new workspaces on the Advanced and Expert plans, on a contract |
| Gong | Business: DPA, EU, retention note | Training: the page rules out generative models only |
| Fireflies | Retention note on three plans. Business: DPA link | ZDR: the policy covers outside vendors. EU: not stated. The API row was left alone |
| Otter | Nothing | Its terms include a DPA, but the training opt-out is on a help site that refuses the browser, so no row could be added without changing the verdict |
| Perplexity | Business: DPA | ZDR: "only for eligible Enterprise customers". EU: not stated |
| Midjourney | Nothing | Its documentation refused the browser |
| Runway | Free and personal: trains, DPA on Enterprise | Opt-out: none found. Enterprise: see below |
| Jasper | Personal: no EU | DPA: written for Jasper for Business customers |
| Copy.ai | Nothing | ZDR covers AI providers only. Data is stored in the US and EU, with no choice offered. No DPA page found |
| Descript | Personal and business: retention note | No DPA page found. Custom retention is an Enterprise option |
| Airtable | Free and business: EU on Enterprise Scale. Business: DPA, retention note | ZDR: covers AI providers only, on the higher plans |
| Miro | Nothing | EU storage is included on all plans and there is a DPA, but the training facts are on a help site that refuses the browser |
| Asana | Business: DPA, EU on Enterprise | ZDR and retention: not stated |
| monday.com | Free: DPA. Free and business: EU on Enterprise | ZDR and retention: not stated |
| ClickUp | Business: DPA | ZDR: covers AI partners only. EU was already on file |
| Retool | Nothing | Its DPA covers every plan, but see below on training |
| Datadog | Business: retention note | DPA and EU were already on file |
| Slack | Business: DPA, retention note | EU: Business+ and Enterprise only, set up through sales |
| Brex | Business: DPA | EU, ZDR, retention period and training: not stated |
| Ramp | Business: DPA, retention note | ZDR: covers OpenAI only. EU: not stated |
| Dropbox | Nothing | Business teams have a DPA and some can use EU servers, but the training quote doesn't say if it covers teams |

## Things to know

- **Retool's card may need a second look.** Its `compliant` verdict rests on one sentence that covers Google Workspace data only:
  "With respect to Google Workspace APIs, Retool does not retain user data obtained through Google Workspace APIs to develop, improve,
  or train generalized AI and/or ML models." Not changed here.
- **Runway Enterprise doesn't train.** "Under your Enterprise agreement, Runway excludes your inputs and outputs from model training."
  (`https://runway.com/solutions/enterprise`). A business row would turn that plan from red to green.
- **The Perplexity API doesn't train.** "Perplexity shall not use (or authorize third parties to use) Customer Content to train, retrain,
  fine-tune or otherwise improve any generative artificial intelligence models."
  (`https://www.perplexity.ai/hub/legal/perplexity-api-terms-of-service`). An API row would show a better verdict than the card.
- **Copy.ai's Enterprise page** says "Never use your data to train AI models". Its card is `unrated`.
- **Grammarly's opt-out** is now called "Data Training", not "Product Improvement and Training". The steps are the same.

## Pages that could not be read

| Vendor | Page | Why |
|---|---|---|
| OpenAI | openai.com, help.openai.com | 403, refuses automated readers |
| Canva | Trust, DPA and AI terms pages | 403, refuses automated readers |
| Midjourney | docs.midjourney.com | 403, refuses automated readers |
| Miro, ClickUp, Otter, monday.com | Help centres | 403, refuses automated readers |
| Zoom, Dropbox | DPA files | On hosts outside the allowed list |
| Notion | DPA text | On a host outside the allowed list |

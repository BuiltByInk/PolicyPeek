# Cloud and AI tools, batch 3: what the vendors say, 30 December 2026

30 tools, checked for a DPA, zero data retention (ZDR), retention and EU data residency. The changes are in
`data-updates/2026-12-30-deepening-batch3-cloud-and-ai/`, held for Elliot. No verdict changes.

## Method

- Vendor pages only, read live on 30 December 2026 (UTC) in the pre-installed Chromium. PDFs were read as text.
  Web search was used to find page addresses, never as a source.
- A fact is filled only if the page says it. Everything else stays `unclear` or empty.
- Each quote is stored in the package's `evidence/` folder, and the generator checks it word for word.
- Sites that refused the browser were left alone.
- 30 vendor hosts were added to this cloud environment's allowed list, with Elliot's approval, so their pages could be read.
- All 30 domains are in the catalogue under the names given.

## Rules used for the unclear cases

Same as batches 1 and 2, plus three:

- **"Europe" isn't always the EU.** If a vendor's European area also covers Switzerland, the UK or Norway, EU stays `unclear`.
- **Company-wide tools** (Google, Microsoft, Amazon, Atlassian, Cloudflare, Vercel, Auth0) can have plan rows, but the verdict
  code ignores them. New rows there leave training as `unclear`.
- **Retention that differs by plan or product** goes in the note. The days column stays empty.

## Tool by tool

| Tool | Added | Still unknown, and why |
|---|---|---|
| Google | Business: DPA, retention note | EU: Workspace offers a "Europe" region that it doesn't define as the EU |
| Microsoft | Business: DPA, retention note | EU: the EU Data Boundary also covers Norway, Iceland, Liechtenstein and Switzerland |
| Amazon | Business: DPA, EU | Retention: no period found for Amazon Q. The free tier was left out: it stores content in the US |
| Atlassian | Business: DPA, EU, retention note | ZDR: covers the AI providers only. The free plan was left alone |
| Cloudflare | Business: DPA, EU on Enterprise. API: ZDR, DPA, retention note | API EU: not stated for Workers AI |
| Vercel | Business: DPA, retention note | EU: no storage promise found. ZDR: covers the AI Gateway only, and the setting for AI providers is separate |
| Netlify | Free, personal and business: DPA. Business: doesn't train | EU and retention: not stated |
| Fly.io | Personal and business: DPA, retention note | EU: snapshots and account data are kept in the US whatever region you pick |
| Render | Business: DPA, EU, retention note | Training and ZDR: not stated |
| Railway | Business: DPA, EU, retention note | Training and ZDR: not stated |
| Upstash | Business: DPA, EU | Training, ZDR and retention: not stated |
| Clerk | Business: DPA, retention note | Training: the terms rule out training other companies' foundation models only. EU: not stated |
| Auth0 | Business: DPA on Enterprise, EU, retention note | DPA link: the current file is on a host that wasn't opened |
| Databricks | Business: DPA link | EU: its Europe area also covers Switzerland and the UK. ZDR: covers model partners only |
| Harvey | Business: retention note | EU: offered as "EU or Switzerland" |
| Hebbia | Business: doesn't train, DPA | EU: its security page offers regional processing, while its privacy page says data is in the US |
| Dust | Business: retention note | DPA: listed only as a custom Enterprise term. ZDR: covers model providers only. EU was already on file |
| Glean | Business: DPA, EU | Training: the clear "no" found is in an addendum for certain AI models only. ZDR: covers AI providers only |
| Synthesia | Free, personal and business: EU, retention note. Business: DPA | ZDR: not stated. Free and personal DPA: not clear it applies |
| HeyGen | Personal and business: no EU | ZDR: needs a signed addendum. The free plan was left out, see below |
| Krisp | Personal: doesn't train. Personal and business: retention note | EU: the default is the US, and an EU region exists for voice translation only |
| Granola | Free and business: no EU, retention note. Business: DPA | ZDR: not stated |
| Fathom | Free, personal and business: no EU, retention note | ZDR: not stated |
| tl;dv | Free, personal and business: EU, retention note | DPA link: its trust centre is on a host that couldn't be reached |
| Gamma | Nothing | gamma.app refuses automated readers. Its help pages state none of these facts |
| Webflow | Free, personal and business: DPA, EU on Enterprise, retention note. Personal: doesn't train | ZDR: not stated |
| Framer | Free, personal and business: DPA. Business: trains, with an opt-out | EU: hosted in the US, with extra servers in Europe and Asia |
| n8n | Personal and business: DPA link, EU, retention note | ZDR: not stated |
| Raycast | Free, personal and business: no EU, retention note. Free and personal: DPA | ZDR: covers the AI providers only |
| Box | Business: EU on Enterprise | DPA: box.com refuses automated readers |

## Things to know

- **Company-wide tools hide useful facts.** Google says "Workspace does not use customer data for training models without customer's
  prior permission or instruction." Cloudflare says "Cloudflare does not use Customer Content processed by Workers AI to train AI
  models." Neither is in the package, because the card's mark overrides plan facts.
- **Vercel trains on some plans.** Its terms cover people "on a Hobby plan or trial Pro plan": "you agree that we may use Your Content to
  train our artificial intelligence (“AI”) and machine learning models". On paid Pro it's off unless you opt in.
  No row was added for Hobby, and the business row leaves training as unknown.
- **Framer Enterprise doesn't train.** "Framer will not use the Inputs or Outputs of Customers on an Enterprise plan to train Framer's AI
  models." The business row follows the other plans, so it matches the card.
- **HeyGen's free plan** has no row. Adding one would show a different verdict from the card, so that is Elliot's call.
- **Granola and Claude Fable 5.** Granola says Anthropic keeps chats that use that model for 30 days.

## Pages that could not be read

| Vendor | Page | Why |
|---|---|---|
| Gamma | gamma.app | 403, refuses automated readers |
| Box | box.com | 403, refuses automated readers |
| Webflow | help.webflow.com | 403, refuses automated readers |
| tl;dv | trust.tldv.io | On a host outside the allowed list |
| Fly.io | Some documentation pages | Lead to a host outside the allowed list |
| Auth0 | Current DPA file | On a host that wasn't opened |
| Raycast, Glean | Trust centres | Loaded empty |

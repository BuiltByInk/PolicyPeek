# AI developer tools, batch 1: what the vendors say, 29 December 2026

30 tools, checked for a DPA, zero data retention (ZDR), retention days and EU data residency. The changes are in
`data-updates/2026-12-29-deepening-batch1-dev/`, held for Elliot. No verdict changes.

## Method

- Vendor pages only, read live on 29 December 2026 (UTC) in the pre-installed Chromium. No blogs, no search snippets.
- A fact is filled only if the page says it. Everything else stays `unclear` or empty.
- Each quote is stored in the package's `evidence/` folder, and the generator checks it word for word.
- Sites that refused the browser were left alone.
- 16 vendor hosts were added to this cloud environment's allowed list, with Elliot's approval, so their pages could be read.

## Rules used for the unclear cases

- **ZDR that needs the vendor's approval** stays `unclear`, with a note. No value in the table fits it.
- **ZDR only at the model providers** (Cursor, Windsurf, Sourcegraph) is not counted. The tool itself may still keep data.
- **EU residency is "yes"** only if a specific EU region can be chosen, or is the default. A "Europe" area that also covers Switzerland,
  Norway or the UK stays `unclear`, as with Databricks on 27 December.
- **Different retention periods for different data** go in the note, not in `retention_days`.

## Tool by tool

| Tool | Added | Still unknown, and why |
|---|---|---|
| OpenAI | API: 30 days | DPA and business plan: openai.com and help.openai.com refuse automated readers. API ZDR needs OpenAI's approval. EU: sales approval needed, and the region is "Europe (EEA + Switzerland)" |
| Claude | DPA link. API: 30 days, no EU storage | API ZDR is enabled by the account team. Team and Enterprise apps aren't eligible, except Claude Code on Enterprise. The personal plan's training default was not clear enough for a new row |
| Cursor | Business: DPA. Personal: no DPA | ZDR covers its model providers only. No EU statement found. Training on the personal plan is left `unclear`, like the card |
| GitHub Copilot | Business: DPA link | ZDR: prompts from the CLI and similar tools are kept. EU: one page says the region includes Norway and Switzerland |
| Windsurf | Business: DPA | ZDR covers model providers only. The terms are for business use, so the personal plan has no DPA fact |
| JetBrains | Business: DPA | ZDR, retention and EU: not stated on the pages read |
| Tabnine | Business: ZDR | DPA: the page returned a server error |
| Sourcegraph | Business: DPA | ZDR covers its partner models only. No EU statement found |
| Augment | Nothing | DPA: "please contact us". "Data Residency Options" doesn't name a region |
| CodeRabbit | Business: no EU storage | ZDR: review caches expire within seven days, other data is kept |
| Groq | Nothing, already complete | None |
| Together | Nothing | No DPA page found. No EU statement found |
| Fireworks | Nothing | The DPA and terms pages redirect to a host that could not be reached. EU regions need a quota from Fireworks |
| OpenRouter | DPA link on all plans. API: DPA | EU for the API: in-region routing is for Business and Enterprise, and the region also covers the UK and Switzerland |
| Hugging Face | Nothing | The DPA is on Enterprise and has no public link |
| Replicate | Nothing | API data is deleted after an hour by default (already on file). No DPA page found |
| DeepSeek | Nothing | Its terms and privacy policy mention no DPA or ZDR |
| Mistral | API and business: DPA, EU. Business and personal: no ZDR | API ZDR needs Mistral's approval. API training default is still not stated |
| Cohere | API: DPA link | EU residency: not stated on the pages read |
| Deepgram | API: ZDR once opted out | No public DPA link found |
| AssemblyAI | API: DPA link, EU region | Free plan: the pages don't say which of these cover it |
| ElevenLabs | API: DPA. Business: DPA link | Free and personal: the DPA speaks of "entities", so it isn't clear it covers individuals |
| Supabase | DPA link on all three plans | ZDR doesn't fit a database, and none is stated |
| Neon | Free and business: DPA, Frankfurt region | Training stays unknown, like the card. The DPA is a Databricks file that was not opened |
| Pinecone | Nothing | The pages read name no EU region |
| LangChain | DPA link, EU region | ZDR: not stated. It has no paid personal plan |
| Langfuse | DPA link | ZDR: not stated |
| Sentry | Free and business rows: trains, DPA, Frankfurt, retention | ZDR and opt-out: no statement found |
| PostHog | Free and business rows: trains with an opt-out, DPA, Frankfurt, no ZDR | None of the four main facts |
| Linear | Free and business rows: no training, DPA, EU region | ZDR and retention: not stated |

## Things to know

- **An existing OpenRouter fact may need a second look.** Its business row says EU residency "yes", but the EU region also covers
  the UK and Switzerland. By the rule above it would be `unclear`. This package doesn't change it.
- **CodeRabbit's stored DPA link** now redirects to `https://www.coderabbit.ai/legal/dpa`. It still works, so it was left.
- **Mistral's opt-out page** no longer has the "Vibe (Teams)" sentence quoted on the existing business row. It now says Enterprise is
  opted out by default. The business row's training facts were not changed.
- **OpenAI's 30 days** is for abuse monitoring logs. Some endpoints, such as threads, keep data until you delete it.
- **Claude's 30 days** has exceptions, including the Files API. Content flagged for a policy violation can be kept for up to 2 years.

## Pages that could not be read

| Vendor | Page | Why |
|---|---|---|
| OpenAI | openai.com, help.openai.com | 403, refuses automated readers |
| Tabnine | tabnine.com/dpa | 502 server error |
| Fireworks | /dpa, /terms-of-service | Redirect to a host outside the allowed list |
| Cursor | cursor.com/pricing | Connection failed |
| Databricks (for Neon) | databricks.com/legal/dpa | File download, not opened |
| Together, Replicate, Augment | Guessed DPA addresses | 404 |

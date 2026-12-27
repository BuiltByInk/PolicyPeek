# Developer tools audit, 27 December 2026

Every page below was read live on 27 December 2026 (UTC), from the vendor's own site. The changes are in
`data-updates/2026-12-27-dev-catalog-deepening/`, held for Elliot.

## Result

- **2 of the 25 developer tools move from `unrated` to a verdict:** Databricks and Replit, both `not_compliant`.
- **2 more change verdict:** Supabase (`compliant`) and Cohere (`not_compliant`).
- **16 stay `unrated`**, because the vendor still doesn't answer the training question for the plan the card is rated on.
- **5 keep their current verdict:** GitHub, Bolt, Lovable, DeepSeek and ElevenLabs.
- Outside developer tools, Rev, Harvey, InVideo, Synthesia and Dust get the corrections planned in 3f.

## The 17 tools to audit

| Tool | Card | What the pages say | Added |
|---|---|---|---|
| Databricks | **`not_compliant`** | Free Edition terms: a "perpetual, irrevocable, and worldwide license", used to "train and improve AI models". No opt-out in the full page. Paid terms rule out training generative AI models offered to third parties, but allow Inputs and Outputs "to develop, improve, operate, and support" the service. | Free: trains. Business: DPA |
| OpenRouter | `unrated` | OpenRouter itself doesn't train. Some model providers may. One page says training providers are off until you switch them on, another tells you to opt out. The default is not stated clearly. | Nothing new |
| Hugging Face | `unrated` | Neither the privacy policy nor the terms covers training on private Hub content. | Business: DPA on Enterprise |
| Replicate | `unrated` | Training on customer data is not mentioned. | Nothing new |
| Pinecone | `unrated` | Data is "only used for servicing API calls", but the agreement doesn't mention training. | Nothing new |
| fal | `unrated` | The general terms and the API terms disagree. API and Enterprise rows already say no training. | Nothing new |
| Weights & Biases | `unrated` | The terms allow product improvement, and don't mention training. | Nothing new |
| Helicone | `unrated` | Training is not mentioned. | Nothing new |
| CodeRabbit | `unrated` | The customer agreement rules out training on customer code. The privacy policy says "We use OSS to train our systems." | Business: no training, DPA |
| E2B | `unrated` | Training is not mentioned. | API: DPA |
| Firecrawl | `unrated` | Training is not mentioned. | API: DPA |
| Portkey | `unrated` | Training is not mentioned. | API: DPA |
| Arize | `unrated` | Its privacy policy rules out training on inputs to its AI features without consent. The pages read don't say the same for the traces you send. | Free and business: EU region |
| Qodo | `unrated` | The general terms allow Qodo "to train and improve" its models. Its pricing page says "Qodo does not train models on your code." Its Enterprise terms rule training out. | Business: DPA on Enterprise |
| Datadog | `unrated` | The agreement allows aggregated or anonymised customer data "to develop and improve Datadog products and services", and doesn't mention training. | Business: DPA, EU site |
| Glean | `unrated` | The terms, DPA and AI addendum could not be read (see below). | Nothing new |
| Snowflake | `unrated` | "Snowflake never uses your Customer Data to train models made available to our customer base." That doesn't cover its internal models. The legal pages could not be read. | Business: EU region |

## Plan gaps on the top developer tools

| Tool | Filled | Still missing, and why |
|---|---|---|
| GitHub | Business: no training, DPA | API: no vendor page read covers it |
| Supabase | Free: no training, DPA, EU region. EU region on the paid plans. | API: the terms don't treat it separately |
| Replit | Free and paid personal: trains, opt-out for Pro only | API: no page found |
| Bolt | None | API: the terms describe no separate API plan |
| Lovable | None | API: the AI Gateway terms don't say whether calls are treated differently |
| DeepSeek | API and free: no EU residency | API training: the Open Platform terms are silent, and the opt-out is only described for the app. No paid personal or business plan was found |
| Cohere | Free: trains. Business: full row | Paid personal: Cohere says it isn't for personal use |
| ElevenLabs | EU residency: Enterprise only | None |

## Things to know

- **Firecrawl's DPA:** its pricing page says it signs one "on a paid plan", and its security page says Enterprise. The free plan has none.
- **Supabase's DPA** doesn't cover free use of its Turso service. Choosing the general "Europe" region can mean London or Zurich,
  so pick an exact EU region.
- **Databricks EU residency** is left unknown. Its "Europe" area also covers Switzerland and the UK.
- **ElevenLabs** may still process data outside the EU, even with EU storage.
- **Snowflake and Datadog:** the EU region is your choice at setup, not the default.

## Pages that could not be read

| Vendor | Page | Why |
|---|---|---|
| Glean | Terms, DPA, AI addendum | They redirect to `glean.com`, which this environment doesn't allow |
| Replit | Terms, privacy policy, Pro agreement | Replit refuses automated readers (HTTP 403). Its help pages were used instead |
| Snowflake | Legal pages | Snowflake refuses automated readers (HTTP 403) |
| Dust | Contract terms | On a Notion site this environment doesn't allow |
| Arize, Databricks | DPA documents | PDF files that were not opened |

Adding `glean.com` to the environment's allowed hosts is the one change most likely to settle another card.

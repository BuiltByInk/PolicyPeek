# Tier facts wave 3: research summary, 25 December 2026

**Outcome:** 64 rows for 32 of the 48 remaining tools. Package:
`data-updates/2026-12-25-tier-facts-wave3/` (held, nothing run on production D1). Its
README lists every row, quote, caveat and omission. This note covers the published
verdicts that need Elliot's review, the tools with no rows, and how the pages were read.

## Read date

The pages were read on **24 December 2026 (UTC)**, late in the evening. The package
keeps the requested 25 December name, but every row records 24 December.

## Published verdicts to review

Nothing in `tools` was changed. Quotes are from the live pages.

### Contradicted by a live page

| Tool | Published | What the page says | Suggested check |
|---|---|---|---|
| rev.com | `compliant` | [Terms](https://www.rev.com/legal/terms), "Use of ASR and AI": "If you subscribe to any of Rev’s speech-to-text services, your Customer Content will be analyzed by our ASR models and other Rev artificial intelligence models and may be used for continuous training of those models." No training opt-out in the terms or privacy policy. Generative AI training is excluded. | Likely `not_compliant`. The stored quote covers only Rev's service providers. |
| harvey.ai | `not_compliant` | [Platform agreement](https://www.harvey.ai/legal/platform-agreement), "No Training": "Harvey will not train any AI models using Your Content or Customer Data." | Likely `compliant`. The stored quote is about public court data. |
| invideo.io | `not_compliant` | [Privacy policy](https://invideo.io/privacy-policy/), effective 19 November 2026: "you can stop these uses at any time by turning off model training in your privacy settings". Off by default in the EEA and UK. | Likely `compliant_with_caveats`. The stored summary says there is no opt-out setting; the policy changed after that check. |

### In doubt

| Tool | Published | What was found |
|---|---|---|
| read.ai | `not_compliant` | The [privacy policy](https://www.read.ai/privacy-policy) describes an opt-in programme: "You may choose to opt-in or opt-out at any time, via your account settings." It also lists model training "consistent with your account settings". |
| remove.bg | `not_compliant` | The [privacy page](https://www.remove.bg/privacy) has a choice per image: "Choose if you do NOT want us to use this image for quality improvements." The stored summary says no such opt-out exists. |
| you.com | `compliant` | The [privacy policy](https://you.com/privacy) (September 2026) says content does not train its models. The [terms](https://you.com/terms) (August 2024) say content may be used to "provide, maintain, train and improve the Services". |
| dust.tt | `not_compliant` | The [security page](https://dust.tt/home/security) says "Your data is never used to train models." The verdict rests on "machine learning" in a list of internal development uses. |
| poe.com | `not_compliant` | The [privacy center](https://poe.com/pages/privacy-center) answers "In most cases, no." to whether chats train models. Only third-party developer bots may. |
| wordtune.com | `not_compliant` | The [privacy policy](https://www.wordtune.com/privacy-policy) offers an email opt-out from aggregating content. Whether that covers training is not clear. |
| heygen.com | `compliant_with_caveats` | The [terms](https://www.heygen.com/terms) give Free plan content a perpetual training licence, including to third parties, and name an opt-out for paid plans only. The privacy policy offers one to everybody. |
| retool.com | `compliant` | The [terms](https://docs.retool.com/legal/customer-terms-of-service) bar model providers from training on customer data. No page read says whether Retool itself trains. |
| spellbook.com | `compliant` | The [terms](https://spellbook.com/legal/terms-of-service) bar third-party model providers from training, and say memory data does not train "generalized AI models". No general statement about Spellbook's own models. |

### `unrated` tools whose pages now give an answer

| Tool | What the page says | Verdict it points to |
|---|---|---|
| descript.com | [Terms](https://www.descript.com/terms): used to "train, improve, and develop its models and technologies (unless you have opted out of such use)" | `compliant_with_caveats` |
| synthesia.io | [AI governance page](https://www.synthesia.io/ai-governance): "Synthesia does not use customer data, including inputs or outputs, to pre-train its AI components". Fine-tuning only on the customer's written instructions. | `compliant` |
| stability.ai | [Terms](https://stability.ai/terms-of-service): training with an opt-out in account settings. They name Brand Studio, Stable Audio and the API, but not DreamStudio, which is the catalogue entry. | Decide first whether the entry should still be DreamStudio |

## Where the plan changes the answer

| Tool | Tier | Published verdict | Tier verdict |
|---|---|---|---|
| Rev | `paid_personal`, `business_team` | `compliant` | `not_compliant` |
| Harvey | `business_team` | `not_compliant` | `compliant` |
| InVideo | `paid_personal` | `not_compliant` | `compliant_with_caveats` |
| InVideo | `business_team` | `not_compliant` | `compliant` |
| VEED | `paid_personal`, `business_team` | `not_compliant` | `compliant` |
| Ideogram | `api_sdk` | `not_compliant` | `compliant` |
| Photoroom | `api_sdk` | `compliant_with_caveats` | `compliant` |
| Descript | `paid_personal`, `business_team` | `unrated` | `compliant_with_caveats` |
| Stability AI | `api_sdk` | `unrated` | `compliant_with_caveats` |
| Synthesia | `paid_personal`, `business_team` | `unrated` | `compliant` |

No `consumer_free` row changes a published verdict. The generator and the test both
refuse one that would.

## Tools with no rows

| Tool | Why | What would unblock it |
|---|---|---|
| buffer.com | Pages read do not say whether content trains models. The 238,000-character legal page was read in part | Read the rest of `buffer.com/legal` |
| canva.com | Terms and trust pages return HTTP 403. The privacy policy states no default | Someone reads the pages in a browser |
| copy.ai | No statement about training on customer content | A clearer vendor page. `trust.copy.ai` was not reachable |
| dust.tt | Security and privacy pages disagree | The verdict review above |
| hancocyber.com | `not_ai_tool`; tier facts are ignored | Nothing, skipped by design |
| mailchimp.com | Machine learning use is stated, but "select preferences about your data" is not clearly a training opt-out | Intuit's privacy statement (`www.intuit.com` was not reachable) |
| meshy.ai | The live terms are dated 1 January 2027, after the read date | Seed after 1 January 2027 |
| midjourney.com | `docs.midjourney.com` returns HTTP 403; `www.midjourney.com` was not reachable | Someone reads the pages in a browser |
| miro.com | The AI terms are conditional ("seeks to use"). The help page returns HTTP 403 | Someone reads the help page in a browser |
| otter.ai | `help.otter.ai` returns HTTP 403. A row without its opt-out would turn the verdict red on missing evidence | Someone reads the page in a browser |
| poe.com | Training depends on the bot, not the plan | The verdict review above |
| read.ai | The default is not clear | The verdict review above. `support.read.ai` was not reachable |
| remove.bg | The opt-out is per image, and the terms redirect to a Canva help page | The verdict review above |
| retool.com | No statement about Retool's own training | A clearer vendor page |
| spellbook.com | No general statement about Spellbook's own models | A clearer vendor page |
| you.com | Privacy policy and terms disagree | The verdict review above |

## How the pages were read

- All pages were fetched live with WebFetch through the web-fetch agent. No curl, wget
  or browser script was used. HTTP 403 pages were recorded and not retried.
- Quoted paragraphs were copied by script from the raw text WebFetch returned, with any
  model-written summary of a long page cut off first. The generator then matches each
  quote word for word.
- Long terms were read to the end where a later exception could change a row. For
  example, Ahrefs' training clause sits past the first 40,000 characters.
- Plan names came from vendor pricing pages. `www.tealhq.com/pricing` returned HTTP 403
  and `retool.com` was not reachable. Teal's plans came from its terms.

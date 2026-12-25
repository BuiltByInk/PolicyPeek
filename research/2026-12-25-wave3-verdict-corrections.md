# Wave 3 verdict corrections: what changed and what did not, 25 December 2026

Follows `research/2026-12-25-tier-facts-wave3.md`, which listed 15 published verdicts to
review. Every page was read again, live, on **24 December 2026 (UTC)**.

**Outcome:** five verdicts have clear evidence for a change. Ten stay as they are. The five are
in `data-updates/2026-12-25-wave3-verdict-corrections/` (held, nothing run on D1).

| Group | Changed | Left alone |
|---|---|---|
| Contradicted (3) | Rev, Harvey, InVideo | none |
| In doubt (9) | Dust | Read AI, remove.bg, You.com, Poe, Wordtune, HeyGen, Retool, Spellbook |
| Unrated (3) | Synthesia | Descript, Stability AI |

Quotes and reasons for the five are in the package README.

## Why Dust moved from "in doubt" to a change

Wave 3 read the security page and the privacy policy as contradicting each other. Read in
full, they do not:

- The [platform privacy policy](https://dust.tt/home/platform-privacy) defines "Internal
  Development" to include "machine learning". It gives that purpose to three kinds of data only:
  identifiers (IP address, cookie and device IDs), device and technical data, and page interactions.
- It says it "does not cover the Personal Data Dust collects, uses, and discloses when acting as
  a Data Processor", which is where customer content sits.
- The [security page](https://dust.tt/home/security) says "Your data is never used to train models."

The published verdict therefore rests on a line about device and usage data. Not read:
Dust's contract terms (`dust-tt.notion.site`) and its docs (`docs.dust.tt`), both unreachable.

## Left alone

| Tool | Published | What the pages say | Why no change | What would settle it |
|---|---|---|---|---|
| descript.com | `unrated` | [Terms](https://www.descript.com/terms): used "to train, improve, and develop its models and technologies (unless you have opted out of such use)". [Privacy policy](https://www.descript.com/privacy): turn off "Share Data with Descript". [Pricing](https://www.descript.com/pricing), under Enterprise: "AI and data controls: opt-out of training, custom retention" | If only Enterprise can opt out of training, free users get `not_compliant`. If the setting covers training, they get `compliant_with_caveats` | Descript's help article on the setting (`help.descript.com` was unreachable) |
| stability.ai | `unrated` | The [terms](https://stability.ai/terms-of-service) and [privacy policy](https://stability.ai/privacypolicy) describe training with an opt-out for Brand Studio, Stable Audio and the API. Neither names DreamStudio. The [DreamStudio policy](https://stability.ai/ds-pp) says nothing on training | The card is for DreamStudio | Elliot decides whether the card should cover a current product instead |
| read.ai | `not_compliant` | Two Read AI articles say it "does not train on customer data by default" ([one](https://www.read.ai/articles/ai-and-privacy-what-your-company-should-know), [two](https://www.read.ai/articles/avoid-these-security-and-compliance-traps-when-implementing-a-notetaker)). The [privacy policy](https://www.read.ai/privacy-policy) says demographics inferred from audio and video are used "to improve our models", with no opt-in mentioned, and lists model training as a legitimate interest "consistent with your account settings" | Marketing articles and the legal text do not agree. The published verdict is probably too harsh | `trust.read.ai/faq` and `support.read.ai` (unreachable). A search summary says they call the programme opt-in only |
| remove.bg | `not_compliant` | The [privacy policy](https://www.remove.bg/privacy) still says uploads are analysed "to train our algorithms, models and AI products". The per-image choice belongs to a feedback form for contributing an image | The choice does not switch off the training in the policy | The programme's conditions page now redirects to a Canva help page. Remove.bg is moving to Canva, so the card needs a review soon |
| you.com | `compliant` | The [privacy policy](https://you.com/privacy) (22 September 2026) says "We do not use the substance of your prompts, files, or generated outputs to train or fine-tune our own models". The [terms](https://you.com/terms) (27 August 2024) allow use to "provide, maintain, train and improve the Services" | The newer and more specific page supports the published verdict. Nothing says which one wins | You.com updates its terms |
| poe.com | `not_compliant` | [Privacy center](https://poe.com/pages/privacy-center): "In most cases, no. Only third-party developer bots and apps are permitted to use your chats to train their models." | The answer depends on the bot. Developer bots may train and no opt-out is described | Elliot decides how to rate a tool where only some bots train |
| wordtune.com | `not_compliant` | The [privacy policy](https://www.wordtune.com/privacy-policy) lists "developing, enhancing, training, improving" products, and an email opt-out from "aggregating your data" | The opt-out does not mention training | A clearer vendor page |
| heygen.com | `compliant_with_caveats` | The [terms](https://www.heygen.com/terms) give Free plan content a perpetual training licence and name an opt-out for paid plans only. The [privacy policy](https://www.heygen.com/privacy) offers an opt-out with no plan limit. Both are dated 22 December 2026 | The two pages disagree for free users. **Highest priority:** if the terms win, free users get `not_compliant` | Ask HeyGen whether the email opt-out covers Free plan content |
| retool.com | `compliant` | [Agents FAQ](https://docs.retool.com/agents/concepts/faq): "Neither Retool nor the providers of the third-party models will use agent inputs or outputs to train or fine-tune models." [App security](https://docs.retool.com/build/apps/concepts/security): "Retool does not use chat history to train or fine-tune internal models" | The verdict holds. This answers the doubt for the features those pages cover | Nothing. The card could cite these pages, because its quote covers Google Workspace data only |
| spellbook.com | `compliant` | The [terms](https://spellbook.com/legal/terms-of-service) bar third-party model providers from training, and say memory data does not train "generalized AI models" | No page read makes a general statement about Spellbook's own models | The rest of the terms, which the fetch tool only summarised |

## Knock-on for wave 3 (#166)

- **Descript:** wave 3 seeds `paid_personal` and `business_team` as trains by default with an
  opt-out. The pricing page lists the training opt-out under Enterprise only. **Hold those two
  rows** until the setting's scope is known. This branch does not edit that package.
- **Dust and Retool** were left out of wave 3. Dust now has a `business_team` row in this
  package. Retool could have rows in a later wave.

## How the pages were read

- Live, with the WebFetch tool through the web-fetch agent. No curl, wget or browser.
- Quotes were copied by script from the raw page text, not from the agents' reports.
- Long pages came back cut off, with a model-written summary of the rest: the terms of Rev,
  Synthesia, Descript, HeyGen, Read AI, Retool, Spellbook and InVideo, and the privacy policies
  of Harvey, HeyGen, Read AI, Retool and You.com. Nothing is quoted from those summaries.
- Unreachable from here: `help.descript.com`, `trust.read.ai`, `support.read.ai`,
  `docs.dust.tt` and `dust-tt.notion.site`. Someone can open these in a browser.

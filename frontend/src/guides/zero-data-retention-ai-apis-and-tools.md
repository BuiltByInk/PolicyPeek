# Zero Data Retention (ZDR) in AI APIs & Tools (2026)

21 of the {{RATED_COUNT}} AI tools in PolicyPeek's catalog explicitly mention a Zero Data Retention (ZDR) option in their published policies: 15 do not train on your data by default, 1 trains by default with an opt-out, and 5 train on consumer or default tiers unless you upgrade to an enterprise or ZDR agreement.

*Last checked: 27 December 2026*

Zero Data Retention means a vendor commits not to store your prompts, code, or model outputs after returning a response—beyond transient in-memory processing. For engineering leads evaluating LLM inference APIs, AI coding assistants, or browser-automation tools, ZDR is often the cleanest technical safeguard against data leakage.

In practice, "ZDR offered" does **not** always mean zero retention on the free or self-serve plan. Several vendors restrict ZDR to enterprise contracts, require an explicit ZDR addendum, or still keep 30-day abuse/reliability logs by default until you enable ZDR.

## All 21 AI tools and APIs offering Zero Data Retention

Every row below comes from PolicyPeek's verified catalog and links to the tool's full policy card, quoted clauses, and primary source URLs.

| Tool | PolicyPeek verdict | Trains by default? | Published retention / plan note | Last checked |
|---|---|---|---|---|
| [Baseten](https://getpolicypeek.com/tools/baseten.co/) | Doesn't train on your data | No | ZDR by default on model APIs and dedicated inference; queued (async) requests kept up to 72 hours | 27 Dec 2026 |
| [Browserbase](https://getpolicypeek.com/tools/browserbase.com/) | Doesn't train on your data | No | ZDR offered; see published privacy policy | 25 Dec 2026 |
| [Cerebras](https://getpolicypeek.com/tools/cerebras.ai/) | Doesn't train on your data | No | Inputs and outputs not retained | 25 Dec 2026 |
| [DeepInfra](https://getpolicypeek.com/tools/deepinfra.com/) | Doesn't train on your data | No | ZDR on models it hosts; Google and Anthropic models follow those companies' own policies | 27 Dec 2026 |
| [Fireflies.ai](https://getpolicypeek.com/tools/fireflies.ai/) | Doesn't train on your data | No | Account personal info deleted within 30 days of closure; ZDR offered | 8 Nov 2026 |
| [Fireworks AI](https://getpolicypeek.com/tools/fireworks.ai/) | Doesn't train on your data | No | Responses API: up to 30 days by default; ZDR offered | 25 Dec 2026 |
| [Groq](https://getpolicypeek.com/tools/groq.com/) | Doesn't train on your data | No | Up to 30 days for reliability and abuse logs; ZDR offered | 25 Dec 2026 |
| [LM Studio](https://getpolicypeek.com/tools/lmstudio.ai/) | Doesn't train on your data | No | Local models stay on your device; ZDR or equivalent terms for its paid cloud features | 27 Dec 2026 |
| [Modal](https://getpolicypeek.com/tools/modal.com/) | Doesn't train on your data | No | ZDR offered; see published terms | 25 Dec 2026 |
| [Notion AI](https://getpolicypeek.com/tools/notion.com/) | Doesn't train on your data | No | Free/Plus/Business: AI provider keeps data ≤30 days; Enterprise: mostly ZDR | 28 Oct 2026 |
| [Novita AI](https://getpolicypeek.com/tools/novita.ai/) | Doesn't train on your data | No | ZDR on models it hosts; other companies' models follow their own terms | 27 Dec 2026 |
| [Raycast AI](https://getpolicypeek.com/tools/raycast.com/) | Doesn't train on your data | No | ZDR offered; see published privacy policy | 23 Dec 2026 |
| [Sourcegraph Cody](https://getpolicypeek.com/tools/sourcegraph.com/) | Doesn't train on your data | No | ZDR offered; see Cody terms notice | 30 Nov 2026 |
| [Tabnine](https://getpolicypeek.com/tools/tabnine.com/) | Doesn't train on your data | No | ZDR offered; see published privacy docs | 24 Oct 2026 |
| [Together AI](https://getpolicypeek.com/tools/together.ai/) | Doesn't train on your data | No | ZDR offered; see published privacy policy | 25 Dec 2026 |
| [Voyage AI](https://getpolicypeek.com/tools/voyageai.com/) | Trains, opt-out available | Yes | Trains by default with opt-out; ZDR offered | 25 Dec 2026 |
| [AssemblyAI](https://getpolicypeek.com/tools/assemblyai.com/) | Trains, no opt-out found | Yes | Consumer/default terms allow training; ZDR offered separately | 25 Dec 2026 |
| [Cognition (Devin)](https://getpolicypeek.com/tools/cognition.ai/) | Trains, no opt-out found | Yes | Enterprise: never trained on without express prior written consent; ZDR offered | 25 Dec 2026 |
| [Exa](https://getpolicypeek.com/tools/exa.ai/) | Trains, no opt-out found | Yes | Default terms allow training; ZDR offered separately | 25 Dec 2026 |
| [Vapi](https://getpolicypeek.com/tools/vapi.ai/) | Trains, no opt-out found | Yes | Default terms allow training; ZDR offered separately | 25 Dec 2026 |
| [Windsurf](https://getpolicypeek.com/tools/windsurf.com/) | Trains, no opt-out found | Yes | Enterprise: never trained on without express prior written consent; ZDR offered | 30 Nov 2026 |

Download this table as CSV at `/guides/zero-data-retention-ai-apis-and-tools.csv`, or download the full CC BY 4.0 catalog at [getpolicypeek.com/data/](https://getpolicypeek.com/data/).

## Three traps to watch for in ZDR claims

1. **Default 30-day abuse logs still apply until ZDR is enabled.** Several inference APIs—including [Groq](https://getpolicypeek.com/tools/groq.com/) and [Fireworks AI](https://getpolicypeek.com/tools/fireworks.ai/)—do not train on your data by default, but retain logs for up to 30 days for abuse monitoring or Responses API state unless you opt into ZDR or disable stateful endpoints.
2. **"ZDR offered" can be Enterprise-only.** Tools like [Windsurf](https://getpolicypeek.com/tools/windsurf.com/), [Cognition (Devin)](https://getpolicypeek.com/tools/cognition.ai/), and [Notion AI](https://getpolicypeek.com/tools/notion.com/) restrict zero data retention (or non-training guarantees) to Enterprise plans. A developer signing up on a free or individual tier does not get the Enterprise policy.
3. **Subprocessors and third-party model providers.** Workspace tools and agent platforms often route prompts to upstream LLM providers. Check whether ZDR covers both the vendor's own servers and its upstream model subprocessors, and confirm you have a signed DPA if you handle UK or EU personal data.

## How to verify ZDR before shipping an AI SDK

- **Check the exact plan you are paying for**, not just the vendor's marketing security page. See our guide on [consumer vs business vs API AI plans](https://getpolicypeek.com/guides/consumer-vs-business-vs-api-ai-plans/).
- **Run an automated check in CI.** Use the [PolicyPeek CLI and GitHub Action](https://getpolicypeek.com/developers/) to detect new AI SDKs in pull requests and flag vendors whose published policy conflicts with your team's rules.
- **Keep dated evidence for security reviews.** Export your stack's verdicts and source links from [getpolicypeek.com/stack/](https://getpolicypeek.com/stack/) when answering customer questionnaires.

## FAQ

### What is Zero Data Retention (ZDR) in an AI API?

Zero Data Retention means the AI provider processes your prompt and returns the completion without storing the input or output on disk afterwards. Even when a provider does not train on API data, standard APIs often keep prompts for up to 30 days for abuse monitoring unless ZDR is enabled.

### Does Zero Data Retention automatically mean a vendor does not train on my data?

Usually, yes—if data is not stored, it cannot be used for future model training. However, ZDR is frequently an Enterprise-only add-on. Five tools in PolicyPeek's catalog offer ZDR on paid or enterprise agreements while their default consumer terms still allow training without an opt-out.

### Which AI inference APIs offer Zero Data Retention without training by default?

In PolicyPeek's catalog, Baseten, Cerebras, DeepInfra, Fireworks AI, Groq, Modal, Novita AI, and Together AI all state they do not train on customer data by default and offer Zero Data Retention options. Always confirm whether ZDR is active by default on your tier or requires an account toggle or enterprise addendum.

### How can my engineering team enforce AI data-retention rules in GitHub pull requests?

You can add the PolicyPeek GitHub Action or CLI to your repository so pull requests automatically list any newly added AI SDKs alongside each vendor's published training verdict, retention notes, and primary policy source links.

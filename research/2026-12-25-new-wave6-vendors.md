# Wave 6 vendors: AI agents and workplace tools

**Status, 25 December 2026: 17 of 20 vendors have a held package. Continue, Leonardo.Ai and Udio do not.** Package names
were checked for all 20. None of the 20 was in `frontend/data/tools.json` or in the other
`2026-12-25-new-*` packages as a card. Atlassian and Loom had been left out of the enterprise package.

The package and the points to decide are in `data-updates/2026-12-25-new-wave6-vendors/`.

## Policy pages

| Domain | Read | Not read |
|---|---|---|
| atlassian.com | Four `support.atlassian.com` pages on data contribution | Privacy policy, customer agreement, DPA and AI trust pages (only menus load) |
| loom.com | `www.loom.com/ai` | `loom.com/privacy` and `loom.com/security` redirect to Atlassian pages that load only menus; `atlassian.com/legal/product-terms` not tried |
| coderabbit.ai | Privacy policy, terms, DPA, FAQ, plans | Trust center |
| cognition.ai | Terms, privacy policy, DPA, enterprise terms, Devin security pages | Pricing |
| augmentcode.com | Community, Professional and Enterprise terms, privacy policy, pricing, security | – |
| e2b.dev | Terms, privacy policy, security, pricing | `docs.e2b.dev`, trust center |
| browserbase.com | Privacy policy, terms, pricing, zero data retention docs | Security page (sign-up gate), trust center |
| firecrawl.dev | Privacy policy, terms, security docs, enterprise, pricing | Trust center |
| exa.ai | Privacy policy, terms (PDF), security docs, pricing | DPA, master agreement |
| tavily.com | Terms, privacy policy, FAQ, EU page | Trust center |
| portkey.ai | Privacy policy, terms, part of the DPA | `docs.portkey.ai` |
| braintrust.dev | Terms, DPA, privacy notice, pricing | `docs.braintrust.dev`, trust center |
| arize.com | Privacy policy, most of the terms, pricing, Alyx docs | DPA (PDF), last part of the terms |
| krea.ai | Privacy policy, terms, business terms, enterprise, API docs | – |
| framer.com | AI Notice, terms, privacy statement, DPA, security | Trust center |
| clickup.com | Terms, AI terms, privacy policy, DPA, security, Brain | `help.clickup.com` (HTTP 403) |
| airtable.com | AI terms, terms, privacy policy, AI provider list | DPA form |
| continue.dev | Docs home and FAQ, which don't cover user data | Privacy policy, terms (`continue.dev` did not resolve) |
| leonardo.ai | API and pricing FAQs, which don't cover training | Privacy policy, terms (HTTP 403) |
| udio.com | Help articles, which don't cover training on user content | Privacy policy, terms (no text loads) |

**Next step:** `continue.dev`, `docs.e2b.dev` and `docs.portkey.ai` were added to the environment's allowlist
on 25 December, but still failed in the session that asked. A new session may be able to read them.
Leonardo.Ai and Udio need someone to open their policies in a browser.

Cognition also owns Windsurf, which already has a card. Both cards rest on the same terms.

## Registry identifiers

For `packages/core/src/registry/catalog-fingerprints.json`, which must cover exactly the domains in
`tools.json`. Add these only once a card is published.

Checked on 25 December 2026. Each package exists on npm or PyPI, and its author, maintainers or
repository point to the vendor. Variables and hosts were found by searching the published package files.
A dash means nothing was confirmed, not that nothing exists.

| Domain | npm | PyPI | Env vars | API / MCP hosts |
|---|---|---|---|---|
| coderabbit.ai | `coderabbit` (CLI) | – | – | – |
| cognition.ai | `devin` (CLI) | – | – | – |
| augmentcode.com | `@augmentcode/auggie`, `@augmentcode/auggie-sdk` | `auggie-sdk`, `augment-sdk` | `AUGMENT_API_TOKEN`, `AUGMENT_API_URL`, `AUGMENT_SESSION_AUTH` | `api.augmentcode.com`, per-tenant under it |
| continue.dev | `@continuedev/cli`, `@continuedev/sdk` | – | `CONTINUE_API_KEY` | `api.continue.dev`, `proxy.continue.dev` |
| e2b.dev | `e2b`, `@e2b/code-interpreter`, `@e2b/desktop`, `@e2b/cli` | `e2b`, `e2b-code-interpreter`, `e2b-desktop` | `E2B_API_KEY`, `E2B_ACCESS_TOKEN`, `E2B_DOMAIN`, `E2B_API_URL` | `api.e2b.app` (the SDK default), `workspace-api.e2b.dev` |
| browserbase.com | `@browserbasehq/sdk`, `@browserbasehq/stagehand`, `@browserbasehq/mcp`, `@browserbasehq/mcp-server-browserbase` | `browserbase`, `stagehand` | `BROWSERBASE_API_KEY`, `BROWSERBASE_PROJECT_ID`, `BROWSERBASE_BASE_URL` | `api.browserbase.com`, `api.stagehand.browserbase.com`, `mcp.browserbase.com` |
| firecrawl.dev | `firecrawl`, `@mendable/firecrawl-js`, `firecrawl-mcp`, `firecrawl-cli` | `firecrawl`, `firecrawl-py` | `FIRECRAWL_API_KEY`, `FIRECRAWL_API_URL` | `api.firecrawl.dev`, `mcp.firecrawl.dev` |
| exa.ai | `exa-js`, `exa-mcp-server`, `@exalabs/ai-sdk` | `exa-py`; by LangChain: `langchain-exa` | `EXA_API_KEY`, `EXA_BASE_URL` | `api.exa.ai`, `api.eu.exa.ai`, `mcp.exa.ai` |
| tavily.com | `@tavily/core`, `@tavily/ai-sdk`, `tavily-mcp`; by LangChain: `@langchain/tavily` | `tavily-python`, `langchain-tavily` | `TAVILY_API_KEY` | `api.tavily.com`, `mcp.tavily.com` |
| portkey.ai | `portkey-ai`, `@portkey-ai/gateway`, `@portkey-ai/vercel-provider` | `portkey-ai` | `PORTKEY_API_KEY`, `PORTKEY_BASE_URL` | `api.portkey.ai` |
| braintrust.dev | `braintrust`, `autoevals`, `@braintrust/proxy` | `braintrust`, `autoevals` | `BRAINTRUST_API_KEY`, `BRAINTRUST_API_URL`, `BRAINTRUST_APP_URL` | `api.braintrust.dev`, `gateway.braintrust.dev` |
| arize.com | `@arizeai/phoenix-client`, `@arizeai/phoenix-otel`, `@arizeai/phoenix-mcp`, `@arizeai/openinference-core` | `arize`, `arize-otel`, `arize-phoenix`, `arize-phoenix-client`, `arize-phoenix-otel` | `ARIZE_API_KEY`, `ARIZE_SPACE_ID`, `PHOENIX_API_KEY`, `PHOENIX_COLLECTOR_ENDPOINT` | `api.arize.com`, `otlp.arize.com`, `otlp.eu-west-1a.arize.com`, `app.phoenix.arize.com` |
| krea.ai | – | – | – | – |
| leonardo.ai | `@leonardo-ai/sdk` | `leonardo-ai-sdk` | – | `cloud.leonardo.ai` |
| udio.com | – | – | – | – |
| framer.com | `framer`, `framer-plugin`, `framer-api` | – | `FRAMER_API_KEY` | – |
| atlassian.com | `@forge/api`, `@forge/llm` | – | – | – |
| loom.com | `@loomhq/record-sdk`, `@loomhq/loom-embed` | – | – | – |
| clickup.com | – | – | – | `api.clickup.com` (seen in a community client only) |
| airtable.com | `airtable`, `@airtable/blocks` | – | `AIRTABLE_API_KEY` | `api.airtable.com` |

Phoenix, OpenInference, Stagehand, the Portkey gateway and Continue can run without calling the vendor's
service. Decide whether finding one should count as using it.

### Do not add

- npm `framer-motion`: now the independent Motion project (`motiondivision/motion`), not Framer.
- npm `clickup`, PyPI `clickup`: individuals' projects.
- npm `airtable-mcp-server`, PyPI `pyairtable`, PyPI `airtable`: community clients.
- PyPI `devin`: an unrelated starter template. PyPI `cognition`: published by Polyaxon.
- PyPI `continuedev`: version 0.1.104, with only an individual's name and email. Ownership not confirmed.

Not found on npm: `krea`, `@krea/sdk`, `udio`, `leonardo-ai`, `@clickup/mcp`, `@coderabbitai/cli`,
`@cognition/sdk`. No wheel on PyPI: `coderabbit`, `krea`, `udio`, `framer`, `loom`, `leonardo-ai`, `devin-sdk`.

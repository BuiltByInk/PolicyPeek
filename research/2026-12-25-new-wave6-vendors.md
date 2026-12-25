# Wave 6 vendors: AI agents and workplace tools

**Status, 25 December 2026: 2 of 20 vendors have a held package. 18 could not be read.** Package names
were checked for all 20. None of the 20 was in `frontend/data/tools.json` or in the other
`2026-12-25-new-*` packages as a card. Atlassian and Loom had been left out of the enterprise package.

The package and the points to decide are in `data-updates/2026-12-25-new-wave6-vendors/`.

## Policy pages

| Domain | Read | Not read |
|---|---|---|
| atlassian.com | Four `support.atlassian.com` pages on data contribution | Privacy policy, customer agreement, DPA and AI trust pages (only menus load) |
| loom.com | `www.loom.com/ai` | `loom.com/privacy` and `loom.com/security` redirect to Atlassian pages that load only menus; `atlassian.com/legal/product-terms` not tried |
| The other 18 | Nothing | Every host failed to resolve |

**Next step for the 18:** start a new session on the PolicyPeek environment. These hosts were added to
its allowlist on 25 December, but the running session kept its earlier network rules:

`www.coderabbit.ai`, `docs.coderabbit.ai`, `cognition.ai`, `cognition.com`, `docs.devin.ai`,
`www.augmentcode.com`, `docs.augmentcode.com`, `www.continue.dev`, `docs.continue.dev`, `e2b.dev`,
`www.browserbase.com`, `docs.browserbase.com`, `www.firecrawl.dev`, `docs.firecrawl.dev`, `exa.ai`,
`docs.exa.ai`, `www.tavily.com`, `docs.tavily.com`, `portkey.ai`, `www.braintrust.dev`, `arize.com`,
`www.krea.ai`, `leonardo.ai`, `docs.leonardo.ai`, `www.udio.com`, `help.udio.com`, `www.framer.com`,
`clickup.com`, `help.clickup.com`, `www.airtable.com`, `support.airtable.com`.

Cognition also owns Windsurf, which already has a card. Check for overlap when rating it.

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

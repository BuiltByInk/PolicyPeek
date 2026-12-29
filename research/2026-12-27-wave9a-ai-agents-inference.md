# Wave 9a vendors: AI agents, inference and developer tools

**Status, 27 December 2026: 18 of 20 vendors have a new held card.** Letta and Supermaven could not be read.

The package and the points to decide are in `data-updates/2026-12-27-wave9a-ai-agents-inference/`.

## Two incidents to know about

Both are from the vendors' own notices, read live. Neither changes a verdict.

- **Mem0:** between 6 and 8 December 2026, an attacker used an internal secret to access 721 accounts. If Mem0 contacted you, it advises
  replacing your Mem0 API keys and any model provider keys stored there.
  [Notice](https://mem0.ai/blog/postmortem-december-2026-security-incident)
- **Novita:** some MiniMax requests between 28 May and 11 November 2026 were sent on to MiniMax, including requests that arrived through
  OpenRouter. If those contained keys or passwords, Novita advises replacing them.
  [Notice](https://novita.ai/blog/minimax-requests-privacy-notice/)

## Policy pages

Read live in a browser and searched in full for training wording. Search results were used only to find pages, never as evidence.

| Domain | Read | Not read |
|---|---|---|
| ollama.com | Privacy policy, terms | Cloud FAQ |
| lmstudio.ai | App privacy policy, app terms, Hub privacy policy | Hub terms |
| greptile.com | Security page, terms, privacy policy, DPA, pricing | – |
| graphite.com (was graphite.dev) | Privacy and security docs, code indexing docs, terms, privacy policy | DPA (PDF) |
| mintlify.com | Terms, privacy policy | DPA |
| gitbook.com | AI policy, terms, privacy statement, security FAQ | DPA (PDF) |
| dify.ai | Privacy policy, terms | DPA |
| crewai.com | Terms, privacy policy | Any negotiated enterprise contract |
| mastra.ai | Terms, DPA, privacy policy (doesn't cover training) | – |
| mem0.ai | Privacy policy, terms | DPA |
| getzep.com | Terms, privacy policy | DPA |
| baseten.co | Terms, DPA, zero data retention policy, security page | Security practices, privacy policy |
| anyscale.com | Terms, privacy notice | DPA |
| runpod.io | Terms, privacy policy, DPA, AI agent policy | – |
| lambda.com (was lambda.ai) | Terms, privacy policy | DPA (only by agreement) |
| deepinfra.com | Privacy policy, terms, data privacy docs | DPA |
| novita.ai | Terms, privacy policy | – |
| lepton.ai | Redirects to NVIDIA's DGX Cloud Lepton page. NVIDIA privacy policy, DGX Cloud terms | NVIDIA cloud agreement. Lepton's old policy pages are gone (404) |
| letta.com | – | Everything (bot check) |
| supermaven.com | – | Everything ("This deployment is temporarily paused") |

**Next step:** open Letta's privacy policy (`https://www.letta.com/privacy-policy/`) by hand. Supermaven looks shut down, so it may not need a card.

## Registry identifiers

For `packages/core/src/registry/catalog-fingerprints.json`, which must cover exactly the domains in
`tools.json`. Add these only once a card is published.

Checked on 27 December 2026. Each package exists on npm or PyPI, and its author, maintainers, scope or repository point to the
vendor. Variables and hosts were found by searching the published package files. Nothing was installed or run. A dash means
nothing was confirmed, not that nothing exists.

| Domain | npm | PyPI | Env vars | API hosts |
|---|---|---|---|---|
| ollama.com | `ollama` | `ollama` | `OLLAMA_API_KEY`, `OLLAMA_HOST` | `ollama.com` |
| lmstudio.ai | `@lmstudio/sdk`, `@lmstudio/lms-isomorphic` | `lmstudio` | – | – |
| greptile.com | `greptile` | – | `GREPTILE_API_KEY` | – |
| graphite.com | `@withgraphite/graphite-cli` | – | – | – |
| mintlify.com | `mintlify`, `mint`, `@mintlify/cli`, `@mintlify/components` | – | `MINTLIFY_SESSION_TOKEN`, `MINTLIFY_API_URL` | `mcp.mintlify.com` |
| gitbook.com | `@gitbook/api`, `@gitbook/cli`, `@gitbook/embed` | – | `GITBOOK_TOKEN` | `api.gitbook.com` |
| dify.ai | `dify-client` | `dify-client`, `dify-plugin` | – | `api.dify.ai` |
| crewai.com | – | `crewai`, `crewai-tools` | `CREWAI_USER_PAT`, `CREWAI_PERSONAL_ACCESS_TOKEN`, `CREWAI_PLATFORM_INTEGRATION_TOKEN`, `CREWAI_PLUS_URL`, `CREWAI_TRACING_ENABLED` | `app.crewai.com` |
| mastra.ai | `@mastra/core`, `mastra`, `@mastra/memory`, `@mastra/client-js` | – | `MASTRA_API_TOKEN`, `MASTRA_PLATFORM_ACCESS_TOKEN`, `MASTRA_GATEWAY_API_KEY`, `MASTRA_ORG_ID`, `MASTRA_PROJECT_ID` | `gateway-api.mastra.ai`, `platform.mastra.ai`, `observability.mastra.ai` |
| mem0.ai | `mem0ai`, `@mem0/vercel-ai-provider` | `mem0ai` | `MEM0_API_KEY` | `api.mem0.ai` |
| getzep.com | `@getzep/zep-cloud`, `@getzep/zep-js` | `zep-cloud`, `graphiti-core` | `ZEP_API_KEY` | `api.getzep.com` |
| baseten.co | – | `baseten`, `truss`, `baseten-performance-client` | `BASETEN_API_KEY` | `api.baseten.co`, `inference.baseten.co` |
| anyscale.com | – | `anyscale` | `ANYSCALE_CLI_TOKEN`, `ANYSCALE_HOST` | `api.anyscale.com`, `console.anyscale.com` |
| runpod.io | `runpod-sdk`, `@runpod/mcp-server` | `runpod` | `RUNPOD_API_KEY`, `RUNPOD_ENDPOINT_ID`, `RUNPOD_POD_ID` | `api.runpod.ai`, `api.runpod.io`, `mcp.runpod.io` |
| lambda.com | – | – | – | – |
| deepinfra.com | `deepinfra` | `deepinfra` | `DEEPINFRA_API_KEY` | `api.deepinfra.com` |
| novita.ai | `novita-sdk` | `novita-client`, `novita-sandbox` | `NOVITA_API_KEY`, `NOVITA_DOMAIN` | `api.novita.ai` |
| lepton.ai | – | `leptonai` (now published for NVIDIA DGX Cloud Lepton) | `LEPTON_WORKSPACE_ID`, `LEPTON_WORKSPACE_TOKEN` | – |
| letta.com (no card) | `@letta-ai/letta-client`, `@letta-ai/letta-code` | `letta`, `letta-client` | `LETTA_API_KEY`, `LETTA_BASE_URL` | `api.letta.com` |
| supermaven.com (no card) | – | – | – | – |

### Not the vendor's: don't add these

| Package | Registry | Whose |
|---|---|---|
| `crewai` | npm | An individual's JavaScript project. The PyPI package is official |
| `greptile` | PyPI | An unrelated search-and-replace tool. The npm package is official |
| `gitbook` | PyPI | An individual |
| `supermaven` | npm | A security placeholder, with no maintainer |
| `@ai-sdk/deepinfra` | npm | Vercel. It does call DeepInfra |

Not confirmed either way: `baseten` on npm (published by a Baseten employee, version 0.0.2, not opened), `zep-python` on PyPI (no author details)
and `ray` on PyPI (published by the Ray project, not under Anyscale's name).

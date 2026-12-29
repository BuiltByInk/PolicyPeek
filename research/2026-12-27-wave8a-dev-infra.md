# Wave 8a vendors: developer infrastructure

**Status, 27 December 2026: 19 of 20 vendors have a new held card.** CodeSandbox could not be read.

The package and the points to decide are in `data-updates/2026-12-27-wave8a-dev-infra/`.

## Security note: PyMilvus

Milvus' home page carries an advisory that PyMilvus **3.0.6** and **3.1.0rc122** contained malicious code, and says to upgrade to 3.0.7.
Both versions are now gone from PyPI.
If anything of yours installed either version, read the advisory linked from milvus.io. Only 3.0.7 was looked at here, as text,
and no package in this file was installed or run.

## Policy pages

"Live" means opened in a browser on 27 December 2026. "Fetched" means read through a fetch tool, which can return a copy up to
a few days old. Only live pages are quoted on cards.

| Domain | Live | Fetched | Not read |
|---|---|---|---|
| stackblitz.com | Privacy policy, most of it | – | Terms, DPA |
| codesandbox.io | – | – | Everything (bot check) |
| netlify.com | Privacy statement | – | Subscription agreement and DPA (PDF). Search results show both rule out training too |
| render.com | Terms, most of it | Privacy policy, DPA | – |
| fly.io | Security questionnaire, part of it | – | Terms, privacy statement |
| railway.com | Privacy policy, most of it | Terms, enterprise agreement | DPA |
| neon.com | Platform terms, Databricks customer agreement | Databricks privacy notice | – |
| turso.tech | Pricing page | Privacy policy (March 2024) | DPA. `/terms-of-use` leads off the site |
| upstash.com | Privacy policy | Terms, Context7 addendum | DPA |
| clerk.com | Terms, most of it | Privacy policy | DPA |
| auth0.com | Legal page | Okta model cards for Auth0 Guide and bot protection | Okta agreements and privacy policy |
| cloudflare.com | Responsible AI page, Workers AI data usage | – | Privacy policy, subscription agreements |
| litellm.ai | Data privacy and security page | – | Privacy policy (no link found), hosted version's terms |
| llamaindex.ai | Terms | – | DPA |
| weaviate.io | DPA, most of it | Cloud agreement, privacy policy | – |
| qdrant.tech | Cloud service agreement, searched in full | Privacy policy | DPA |
| milvus.io | Home page | Zilliz terms and privacy policy | – |
| unstructured.io | Platform terms, dedicated instance questions | – | Privacy policy, DPA |
| apify.com | General terms and privacy policy, most of both | – | DPA, Actor terms |
| composio.dev | Data retention page | Privacy policy | Terms, DPA |

**Next step:** open CodeSandbox's privacy policy and terms by hand. It belongs to Together AI, whose own pages say training is opt-in,
but nothing read shows that those cover CodeSandbox.

## Registry identifiers

For `packages/core/src/registry/catalog-fingerprints.json`, which must cover exactly the domains in
`tools.json`. Add these only once a card is published.

Checked on 27 December 2026. Each package exists on npm or PyPI, and its author, maintainers, scope or repository point to the
vendor. Variables and hosts were found by searching the published package files. A dash means nothing was confirmed, not
that nothing exists.

| Domain | npm | PyPI | Env vars | API hosts |
|---|---|---|---|---|
| stackblitz.com | `@stackblitz/sdk`, `@webcontainer/api` | – | – | – |
| codesandbox.io (no card) | `@codesandbox/sdk`, `@codesandbox/sandpack-react`, `@codesandbox/sandpack-client` | – | `CSB_API_KEY` | `api.codesandbox.io` |
| netlify.com | `netlify-cli`, `netlify`, `@netlify/functions`, `@netlify/blobs`, `@netlify/ai`, `@netlify/mcp`, `@netlify/sdk`, `@netlify/api` | – | `NETLIFY_AUTH_TOKEN`, `NETLIFY_SITE_ID`, `NETLIFY_DATABASE_URL` | `api.netlify.com`, `mcp.netlify.com` |
| render.com | `@renderinc/sdk` | `render-sdk`, `render` | `RENDER_API_KEY` | `api.render.com` |
| fly.io | `@flydotio/dockerfile` | – | – | – |
| railway.com | `@railway/cli`, `railway` | – | `RAILWAY_TOKEN`, `RAILWAY_API_TOKEN` | `backboard.railway.com` |
| neon.com | `@neondatabase/serverless`, `@neondatabase/api-client`, `neonctl`, `neon` | `neon-api` | `NEON_API_KEY` | `console.neon.tech` |
| turso.tech | `@libsql/client`, `@tursodatabase/database`, `@tursodatabase/serverless`, `@tursodatabase/sync`, `@tursodatabase/api` | `pyturso` | `TURSO_DATABASE_URL`, `TURSO_AUTH_TOKEN` | `api.turso.tech`, hosts under `turso.io` |
| upstash.com | `@upstash/redis`, `@upstash/vector`, `@upstash/qstash`, `@upstash/workflow`, `@upstash/ratelimit`, `@upstash/search`, `@upstash/box`, `@upstash/context7-mcp` | `upstash-redis`, `upstash-vector`, `qstash`, `upstash-workflow`, `upstash-ratelimit` | `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`, `UPSTASH_VECTOR_REST_URL`, `UPSTASH_VECTOR_REST_TOKEN`, `UPSTASH_SEARCH_REST_URL`, `UPSTASH_SEARCH_REST_TOKEN`, `QSTASH_TOKEN`, `QSTASH_URL`, `UPSTASH_BOX_API_KEY`, `CONTEXT7_API_KEY` | `qstash.upstash.io`, `us-east-1.box.upstash.com`, `mcp.context7.com` |
| clerk.com | `@clerk/nextjs`, `@clerk/backend`, `@clerk/react`, `@clerk/express`, `@clerk/clerk-js` | `clerk-backend-api` | `CLERK_SECRET_KEY`, `CLERK_PUBLISHABLE_KEY`, `CLERK_JWT_KEY` | `api.clerk.com` |
| auth0.com | `auth0`, `@auth0/auth0-react`, `@auth0/nextjs-auth0`, `@auth0/auth0-spa-js`, `@auth0/ai`, `@auth0/auth0-mcp-server` | `auth0-python`, `auth0-ai`, `auth0-server-python`, `auth0-fastapi` | `AUTH0_DOMAIN`, `AUTH0_CLIENT_ID`, `AUTH0_CLIENT_SECRET`, `AUTH0_SECRET` | per-customer, under `auth0.com` |
| cloudflare.com | `wrangler`, `cf`, `cloudflare`, `agents`, `@cloudflare/sandbox`, `@cloudflare/workers-types` | `cloudflare`, `workers-py` | `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`, `CLOUDFLARE_API_KEY`, `CLOUDFLARE_EMAIL` | `api.cloudflare.com` |
| litellm.ai | – | `litellm`, `litellm-proxy-extras` | `LITELLM_API_KEY`, `LITELLM_PROXY_API_KEY`, `LITELLM_PROXY_API_BASE`, `LITELLM_MASTER_KEY`, `LITELLM_LICENSE` | – |
| llamaindex.ai | `llamaindex`, `@llamaindex/llama-cloud`, `@llamaindex/liteparse`, `llama-cloud-services` | `llama-index`, `llama-index-core`, `llama-cloud`, `llama-cloud-services`, `llama-parse` | `LLAMA_CLOUD_API_KEY`, `LLAMA_PARSE_API_KEY` | `api.cloud.llamaindex.ai`, `api.cloud.eu.llamaindex.ai` |
| weaviate.io | `weaviate-client`, `weaviate-ts-client` | `weaviate-client` | – | – |
| qdrant.tech | `@qdrant/js-client-rest`, `@qdrant/js-client-grpc` | `qdrant-client`, `fastembed` | – | per-customer, under `cloud.qdrant.io` |
| milvus.io | `@zilliz/milvus2-sdk-node`, `@zilliz/claude-context-mcp` | `pymilvus`, `milvus-lite` | `MILVUS_URI`, `MILVUS_ADDRESS`, `MILVUS_TOKEN` | `api.cloud.zilliz.com` (Zilliz Cloud) |
| unstructured.io | `unstructured-client` | `unstructured`, `unstructured-client`, `unstructured-ingest`, `unstructured-inference` | – | `api.unstructuredapp.io`, `platform.unstructuredapp.io` |
| apify.com | `apify`, `apify-client`, `apify-cli`, `crawlee`, `@apify/actors-mcp-server` | `apify`, `apify-client`, `crawlee` | `APIFY_TOKEN`, `APIFY_PROXY_PASSWORD` | `api.apify.com` |
| composio.dev | `@composio/core`, `@composio/client`, `@composio/openai` | `composio`, `composio-client`, `composio-openai`, `composio-core` | `COMPOSIO_API_KEY` | `backend.composio.dev` |

Many of these are general hosting, database or sign-in packages, not AI features. Decide whether finding `wrangler`, `@clerk/nextjs` or
`@libsql/client` in a project should count as using the vendor's AI.

Self-hosted tools need the same care. `litellm`, `qdrant-client`, `weaviate-client`, `pymilvus`, `unstructured`, `llama-index` and `crawlee` can all
run without sending anything to the vendor. The Unstructured card is red for its hosted platform, not for the open-source `unstructured` package.

### Do not add

- npm `litellm`: a different author's project.
- PyPI `neon-client`: a personal project. PyPI `railway`: last released in 2020.
- PyPI `mcp-server-qdrant`, `weaviate-agents`, `libsql`, `llama-index-workflows`, `together-sandbox`: no author or repository listed, so ownership is not
  confirmed. `QDRANT_URL` and `QDRANT_API_KEY` appear only in `mcp-server-qdrant`, so they are left out too.

Deprecated on npm: `@clerk/clerk-react`, `@clerk/agent-toolkit`, `@railway/mcp-server`, `@neondatabase/toolkit`,
`@neondatabase/mcp-server-neon`, `@cloudflare/ai`, `workers-ai-provider`, `ai-gateway-provider`, `@llamaindex/core`, `weaviate-agents`,
`composio-core`, `@composio/mcp`. Older projects may still use them.

Not found on npm: `@renderinc/mcp-server`, `@composio/cli`. Not found on PyPI: `codesandbox`, `netlify`, `flyctl`, `turso`, `context7`.

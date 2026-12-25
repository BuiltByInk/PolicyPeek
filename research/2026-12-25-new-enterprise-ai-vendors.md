# New enterprise AI vendors: research, started 24 December 2026

**Status, 25 December 2026: 12 of 15 vendors have a held package, 3 could not be read.** The package,
its verdicts and the points to decide are in `data-updates/2026-12-25-new-enterprise-ai-vendors/`.
Nothing has been applied.

`perplexity.ai` is already in `frontend/data/tools.json`, so Hebbia takes its place. The brief
named `hebbia.ai`; the card uses `hebbia.com`, where its policy pages are.
None of the other 14 domains is in the catalogue.

## Registry identifiers (for `packages/core/src/registry.ts`)

The entries themselves live in `packages/core/src/registry/catalog-fingerprints.json`,
which must cover exactly the domains in `tools.json`. Add these only after the cards
are published.

Checked on 24 December 2026 against npm and PyPI. Ownership was judged from the
maintainers, author or repository each registry shows. Env var names and hosts were
found by searching the published package files, unless marked otherwise. A blank means
not verified, not that none exists.

| Domain | npm | PyPI | Env var names | API / MCP hosts |
|---|---|---|---|---|
| linear.app | `@linear/sdk` | – | – | `mcp.linear.app` (seen in the `vercel` package only) |
| atlassian.com | `@forge/api`, `@forge/llm`, `@atlaskit/rovo-triggers` | – | – | `api.atlassian.com` (seen in the community client `atlassian-python-api`) |
| vercel.com | `vercel`, `@vercel/sdk`, `@ai-sdk/gateway` | – | `VERCEL_TOKEN`, `AI_GATEWAY_API_KEY`, `VERCEL_OIDC_TOKEN` | `api.vercel.com`, `ai-gateway.vercel.sh` |
| databricks.com | `@databricks/sql`, `@databricks/sdk-experimental`, `@databricks/ai-sdk-provider` | `databricks-sdk`, `databricks-sql-connector`, `databricks-langchain` | `DATABRICKS_HOST`, `DATABRICKS_TOKEN`, `DATABRICKS_CLIENT_SECRET` | per-workspace, under `cloud.databricks.com` |
| snowflake.com | `snowflake-sdk` | `snowflake-connector-python`, `snowflake-ml-python`, `snowflake-snowpark-python` | `SNOWFLAKE_ACCOUNT`, `SNOWFLAKE_HOST`, `SNOWFLAKE_TOKEN`, `SNOWFLAKE_USER`, `SNOWFLAKE_PASSWORD` | per-account, no single host |
| posthog.com | `posthog-js`, `posthog-node`, `@posthog/ai`, `@posthog/mcp` | `posthog` | `POSTHOG_API_KEY` | `us.i.posthog.com`, `eu.i.posthog.com`, `us.posthog.com`, `eu.posthog.com` |
| sentry.io | `@sentry/node`, `@sentry/browser`, `@sentry/cli`, `@sentry/mcp-server` | `sentry-sdk` | `SENTRY_DSN`, `SENTRY_AUTH_TOKEN` | `us.sentry.io`, `de.sentry.io`, `mcp.sentry.dev` |
| datadoghq.com | `dd-trace`, `@datadog/datadog-api-client`, `@datadog/browser-rum` | `ddtrace`, `datadog`, `datadog-api-client` | `DD_API_KEY`, `DD_APP_KEY`, `DD_SITE`, `DATADOG_API_KEY`, `DATADOG_APP_KEY` | `api.datadoghq.com`, `api.datadoghq.eu`, `api.us3.datadoghq.com` |
| loom.com | `@loomhq/record-sdk`, `@loomhq/loom-embed` | – | – | `www.loom.com` (website, not an API host) |
| gamma.app | – | – | – | – |
| vapi.ai | `@vapi-ai/server-sdk`, `@vapi-ai/web`, `@vapi-ai/mcp-server`, `@vapi-ai/cli` | `vapi-server-sdk`, `vapi-python` | `VAPI_API_KEY`, `VAPI_TOKEN` | `api.vapi.ai`, `mcp.vapi.ai` |
| retellai.com | `retell-sdk`, `retell-client-js-sdk` | `retell-sdk` | `RETELL_API_KEY` | `api.retellai.com` |
| glean.com | `@gleanwork/api-client`, `@gleanwork/mcp-server`, `@gleanwork/local-mcp-server` | `glean-api-client`, `glean-indexing-sdk` | `GLEAN_API_TOKEN`, `GLEAN_INSTANCE`, `GLEAN_SERVER_URL`, `GLEAN_INDEXING_API_TOKEN` | per-customer: `<instance>-be.glean.com` |
| qodo.ai | `@qodo/command`, `@qodo/gen` | `pr-agent` (author QodoAI, repository now `the-pr-agent/pr-agent`; check before use) | `QODO_API_KEY` | `api.qodo.ai`, `api.gen.qodo.ai`, `api.ng.command.qodo.ai` |
| hebbia.com | – | – | – | – |

### Do not add: name collisions

- PyPI `gamma`: unrelated science package. npm `gamma-api`: publisher is not Gamma.
- PyPI `glean`: OpenStack config tool.
- PyPI `qodo`: unrelated point-of-sale project.
- npm `atlassian-mcp`: one individual's project, not Atlassian's.
- PyPI `linear-api`, `atlassian-python-api`, `jira`: clients for the vendors' APIs; vendor
  ownership not confirmed. `linear-api` reads `LINEAR_API_KEY`.

Not found on the registry: npm `hebbia`, `@hebbia/sdk`, `@gamma-app/sdk`,
`@retellai/mcp-server`, `@datadog/mcp-server`. No wheel found on PyPI: `hebbia`, `loom`.

## Policy pages, read on 25 December 2026

The quotes and URLs used are in the package's `sources.mjs`. This table records what could and
could not be read, so the next session doesn't repeat it.

| Domain | Read | Not read |
|---|---|---|
| linear.app | AI addendum, DPA, privacy, terms | |
| vercel.com | March 2026 terms changelog; most of the terms and privacy notice | End of the terms and privacy notice |
| databricks.com | AI trust page, partner-powered AI page, customer agreement, privacy notice | DPA text, service-specific terms |
| snowflake.com | Two docs pages: AI overview, Cortex Analyst | All three `www.snowflake.com` legal pages (HTTP 403) |
| posthog.com | AI access page, AI FAQ, training blog post | Terms, privacy and DPA (only menus load) |
| sentry.io | Service data usage page, terms, privacy | |
| datadoghq.com | Service terms, privacy, most of the MSA | Last 34,000 characters of the MSA (definitions) |
| vapi.ai | Terms, privacy, zero data retention page | Pricing, DPA |
| retellai.com | Terms, privacy | DPA |
| glean.com | Privacy, website terms with service agreement, security | `trust.glean.com` |
| qodo.ai | Terms, business terms, privacy, pricing, DPA | `docs.qodo.ai` (did not resolve) |
| hebbia.com | Privacy, security, first part of the services agreement | Rest of the agreement; `hebbia.ai` did not resolve |
| atlassian.com | Nothing usable | `www.atlassian.com` loads only menus; `support.atlassian.com` did not resolve |
| loom.com | Product page only | `loom.com/privacy` redirects to Atlassian's policy |
| gamma.app | Nothing | HTTP 403 |

`support.atlassian.com` and `docs.qodo.ai` were added to the "PolicyPeek" environment on 25
December, but the running session never picked them up. Long pages can be read past the
40,000-character cut-off by fetching again with an offset.

**Start here for Atlassian and Loom** (search results, not evidence):

- https://support.atlassian.com/security-and-access-policies/docs/understand-data-contribution/
- https://support.atlassian.com/security-and-access-policies/docs/data-contribution-settings-availability/

Search results say Atlassian began training on customer data on 17 August 2026, with defaults that
depend on the plan, and that Loom is not included yet. They disagree about the defaults.

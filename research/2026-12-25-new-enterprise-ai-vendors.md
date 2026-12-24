# New enterprise AI vendors: research, started 24 December 2026

**Status: incomplete. No verdicts, no SQL package, nothing to apply.** The vendor
policy pages could not be read in the first session (see "Policy pages"). Only the
registry identifiers below are verified.

`perplexity.ai` is already in `frontend/data/tools.json`, so `hebbia.ai` takes its place.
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
| hebbia.ai | – | – | – | – |

### Do not add: name collisions

- PyPI `gamma`: unrelated science package. npm `gamma-api`: publisher is not Gamma.
- PyPI `glean`: OpenStack config tool.
- PyPI `qodo`: unrelated point-of-sale project.
- npm `atlassian-mcp`: one individual's project, not Atlassian's.
- PyPI `linear-api`, `atlassian-python-api`, `jira`: clients for the vendors' APIs; vendor
  ownership not confirmed. `linear-api` reads `LINEAR_API_KEY`.

Not found on the registry: npm `hebbia`, `@hebbia/sdk`, `@gamma-app/sdk`,
`@retellai/mcp-server`, `@datadog/mcp-server`. No wheel found on PyPI: `hebbia`, `loom`.

## Policy pages

20 vendor hosts were added to the "PolicyPeek" environment on 24 December, but the
running session could only resolve `www.datadoghq.com`. A new session should reach them.

**Datadog, partly read.** The pages load only in part (about 40,000 characters each), so
this is not enough for a verdict. The read text did not say whether customer data trains
AI models. The nearest passages:

- MSA (last updated 27 July 2023, https://www.datadoghq.com/legal/msa/): "Customer agrees
  that Datadog may use aggregated or anonymized Customer Data and Usage Data for any
  business purpose" (sentence continues).
- Service terms (25 April 2025, https://www.datadoghq.com/legal/service-terms/): "Datadog
  will have the right to use Generative AI Service output for quality control and service
  improvements."

These quotes still need a second word-for-word check.

**The other 14: not read.** These URLs came from search results. They are places to
start, not evidence:

| Domain | Read first |
|---|---|
| linear.app | https://linear.app/legal/ai-addendum , https://linear.app/dpa |
| atlassian.com | https://www.atlassian.com/trust/ai , https://www.atlassian.com/trust/ai/data-contribution/faqs |
| vercel.com | https://vercel.com/legal/terms , https://vercel.com/changelog/updates-to-terms-of-service-march-2026 |
| databricks.com | https://docs.databricks.com/aws/en/databricks-ai/databricks-ai-trust |
| snowflake.com | https://www.snowflake.com/en/legal/compliance/snowflake-ai-trust-and-safety/ |
| posthog.com | https://posthog.com/terms , https://posthog.com/blog/training-ai-models |
| sentry.io | https://docs.sentry.io/security-legal-pii/security/ai-ml-policy/ , https://sentry.io/terms/ |
| loom.com | https://www.loom.com/privacy |
| gamma.app | https://gamma.app/terms (returned HTTP 403 to automated reads on 23 December) |
| vapi.ai | https://vapi.ai/terms-of-service , https://docs.vapi.ai/security-and-privacy/zero-data-retention |
| retellai.com | https://www.retellai.com/legal/terms-of-service |
| glean.com | https://www.glean.com/privacy , https://www.glean.com/website-terms |
| qodo.ai | https://www.qodo.ai/privacy-policy/ , https://www.qodo.ai/business-terms-of-service/ |
| hebbia.ai | https://www.hebbia.com/privacy , https://www.hebbia.com/security |

## Points to settle when the pages are read

- **vercel.com** is already in `KNOWN_SHARED_DOMAINS` (`backend/src/sharedDomains.ts`), so
  its verdict is `shared_domain_unverified`. v0 has its own card at `v0.app`.
- **atlassian.com / loom.com**: earlier notes (`research/tool_sources.json`) say Loom is
  covered by Atlassian's policy. Check whether that makes either one a shared domain.
- **posthog.com**: search results suggest the training default differs between US and EU
  Cloud. If the terms confirm it, one card has to pick a baseline.

# Wave 10 vendors: DevSecOps, compliance and observability tools

**Status, 30 December 2026: 14 of 20 vendors have a new held card.** Six were skipped.

The package and the points to decide are in `data-updates/2026-12-30-wave10-devsecops-observability/`.

## Act on this first: PromptLayer incident

PromptLayer's own notice (22 December 2026, read live) says that on 18–19 December an attacker stole customers' API keys for other AI providers.
It tells customers to revoke every key they ever stored there, directly with each provider. The company is closing, and its
dashboard and API are permanently offline. [Notice](https://www.promptlayer.com/)

## Skipped domains

None was skipped for already being in `tools.json`.

| Domain | Reason |
|---|---|
| drata.com | Blocks automated reads: security check, HTTP 403 |
| sprinto.com | Blocks automated reads: home page returns HTTP 403 |
| lakera.ai | Its privacy and security pages lead to checkpoint.com, which returns HTTP 403. The docs overview loaded but has no data-use terms |
| galileo.ai | Now Splunk Agent Observability, according to its docs. It leads to splunk.com, which returns HTTP 403 |
| humanloop.com | Shut down. The team joined Anthropic and the platform is being withdrawn |
| promptlayer.com | Shut down after the incident above |

**Next step:** open Drata's and Sprinto's policies by hand. Lakera and Galileo now sit under Check Point and Splunk, so a company-wide
policy may make them `shared_domain_unverified`.

## Policy pages

Read live in a browser and searched in full for training wording. Search results were used only to find pages, never as evidence.

| Domain | Read | Not read |
|---|---|---|
| snyk.io | Terms, privacy policy, DPA, security addendum, data handling and generative AI docs | – |
| wiz.io | Google Cloud Acquisitions Privacy Notice, trust center, AI product page | Wiz's own legal site (would not load) |
| vanta.com | Terms, terms FAQ, privacy policy, DPA, AI commitments | – |
| secureframe.com | Terms, privacy policy, DPA, two AI help articles | – |
| patronus.ai | Privacy policy, terms of use | DPA (none found) |
| launchdarkly.com | Subscription and product terms, privacy policy, DPA, AgentControl privacy, EU docs | – |
| circleci.com | AI terms, AI commitment page, terms of use, privacy policy, security page | DPA |
| gitlab.com | GitLab Duo data usage docs, subscription agreement, AI terms, privacy statement | DPA text (the page loaded without it) |
| newrelic.com | Service-specific terms, paid terms, privacy notice, DPA, AI docs, ethical AI page, AI privacy blog post | – |
| grafana.com | AI supplemental terms, MSA, terms, privacy policy, Assistant privacy docs | DPA (PDF) |
| pagerduty.com | Generative AI guidelines, terms, product terms, privacy policy, DPA | AI disclosure on its assurance site |
| honeycomb.io | AI policies, AI terms, terms, privacy policy | DPA |
| linearb.io | AI security FAQ (PDF), services agreement, privacy policy, DPA, security page | – |
| coder.com | Privacy policy, terms, Coder Agents, AI gateway, telemetry and data retention docs | – |

New Relic: search results showed older wording that let it use data to improve its generative AI. The current terms (17 September 2026) don't have
it, so the card doesn't use it.

## Registry identifiers

For `packages/core/src/registry/catalog-fingerprints.json`, which must cover exactly the domains in
`tools.json`. Add these only once a card is published.

Checked on 30 December 2026 from npm and PyPI metadata: each package exists, and its author, maintainers, scope or repository
point to the vendor. Nothing was installed or run. **Environment variables and API hosts were not checked.** A dash means nothing was
confirmed, not that nothing exists.

| Domain | npm | PyPI |
|---|---|---|
| snyk.io | `snyk` | – |
| wiz.io | – | – |
| vanta.com | `@vantasdk/vanta-mcp-server` | – |
| secureframe.com | – | – |
| patronus.ai | `patronus-api` | `patronus`, `patronus-api` |
| launchdarkly.com | `@launchdarkly/node-server-sdk`, `@launchdarkly/server-sdk-ai`, `launchdarkly-js-client-sdk` | `launchdarkly-server-sdk`, `launchdarkly-server-sdk-ai` |
| circleci.com | `@circleci/mcp-server-circleci` | – |
| gitlab.com | `@gitlab/ui`, `@gitlab/duo-cli` | – |
| newrelic.com | `newrelic`, `@newrelic/browser-agent` | `newrelic` |
| grafana.com | `@grafana/data`, `@grafana/faro-web-sdk` | – |
| pagerduty.com | `@pagerduty/pdjs` | `pagerduty`, `pdpyras` |
| honeycomb.io | `@honeycombio/opentelemetry-node`, `@honeycombio/opentelemetry-web`, `libhoney` | `honeycomb-opentelemetry`, `libhoney` |
| linearb.io | – | – |
| coder.com | – | – |

### Not the vendor's: don't add these

| Package | Registry |
|---|---|
| `coder` | npm and PyPI |
| `circleci` | PyPI |
| `@gitbeaker/rest` | npm |
| `python-gitlab`, `grafana-client`, `grafanalib` | PyPI |

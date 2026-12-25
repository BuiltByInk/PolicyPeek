# Wave 7 vendors: workplace, sales and design tools

**Status, 25 December 2026: 9 of 16 vendors have a new held card.** Four were already in wave 6: Portkey and E2B were
read again with no change, and Atlassian and Loom were skipped. Salesforce, ServiceNow and Adobe could not be read.

The package and the points to decide are in `data-updates/2026-12-25-new-wave7-vendors/`.

## Policy pages

Read live in a browser. "Refused" means HTTP 403 to automated readers.

| Domain | Read | Not read |
|---|---|---|
| continue.dev | Home page, privacy notice, terms | – |
| docusign.com | AI attachment (current and 2024), AI data controls FAQ, privacy notice | Master Services Agreement |
| dropbox.com | Privacy policy and terms (current and 2027), privacy FAQ, AI principles, business agreement, Dash whitepaper (PDF) | Trust center |
| box.com | Box AI FAQ, Box Agent model controls | Terms, privacy policy, AI trust page (refused) |
| gong.io | Trust page, privacy policy, terms | DPA, trust center |
| clay.com | Terms, DPA, AI guide, CLI security | Privacy policy (`privacy.clay.com`, blocked by the environment) |
| coda.io | Security page, blog; Superhuman's terms, privacy policy and business agreement, where Coda's legal links lead | Help center (refused) |
| webflow.com | AI terms, AI approach, product terms, terms, privacy policy, DPA | – |
| typeform.com | Service terms, AI terms, privacy policy, DPA, launch post | Help center, including the AI FAQ (refused) |
| portkey.ai | Privacy policy, terms, DPA, two security docs | – |
| e2b.dev | Terms, privacy policy, security, enterprise | Trust center |
| salesforce.com | – | Privacy and AI pages (refused); help pages load empty |
| servicenow.com | – | Privacy, terms, trust, community (refused) |
| adobe.com | – | Privacy, terms, Firefly, machine learning FAQ (refused) |

**Next step:** someone needs to open the Salesforce, ServiceNow and Adobe pages by hand. Start with Salesforce's "Manage
Salesforce Access to Customer Data", ServiceNow's KB1648406 and Adobe's "Privacy Choices".

## Registry identifiers

For `packages/core/src/registry/catalog-fingerprints.json`, which must cover exactly the domains in
`tools.json`. Add these only once a card is published.

Checked on 25 December 2026. Each package exists on npm or PyPI, and its author, maintainers or
repository point to the vendor. Variables and hosts were found by searching the published package files.
A dash means nothing was confirmed, not that nothing exists.

| Domain | npm | PyPI | Env vars | API hosts |
|---|---|---|---|---|
| docusign.com | `docusign-esign`, `@docusign/iam-sdk` (beta) | `docusign-esign` | `DOCUSIGN_IAM_CLIENT_ACCESS_TOKEN` | `api.docusign.com`, `account.docusign.com`, `www.docusign.net` |
| dropbox.com | `dropbox` | `dropbox` | `DROPBOX_ACCESS_TOKEN` | hosts under `dropboxapi.com` |
| box.com | `box-node-sdk`, `box-typescript-sdk-gen`, `box-ui-elements` | `boxsdk`, `box-sdk-gen` | – | `api.box.com`, `upload.box.com`, `account.box.com` |
| gong.io | – | – | – | – |
| clay.com | – | – | – | – |
| coda.io | `@codahq/packs-sdk` | – | `CODA_PACKS_API_KEY` | `coda.io` (path `/apis/v1`) |
| webflow.com | `webflow-api`, `webflow-mcp-server`, `@webflow/webflow-cli` | `webflow` | `WEBFLOW_API_TOKEN`, `WEBFLOW_SITE_API_TOKEN`, `WEBFLOW_WORKSPACE_API_TOKEN`, `WEBFLOW_TOKEN` | `api.webflow.com`, `api.eu.webflow.com`, `api-cdn.webflow.com` |
| typeform.com | `@typeform/embed`, `@typeform/embed-react`, `@typeform/api-client` | `typeform` | `TYPEFORM_TOKEN` | `api.typeform.com` |
| salesforce.com | `@salesforce/core`, `@salesforce/cli`, `@salesforce/mcp`, `@salesforce/agents` | `agentforce-sdk`, `salesforce-cdp-connector` | `SF_ACCESS_TOKEN`, `SF_ORG_INSTANCE_URL`, `SF_TARGET_ORG` | `login.salesforce.com`, `test.salesforce.com` |
| servicenow.com | `@servicenow/sdk` | `pysnc` | – | per-customer, under `service-now.com` |
| adobe.com | `@adobe/firefly-apis`, `@adobe/firefly-services-common-apis`, `@adobe/aio-cli` | – | – | `firefly-api.adobe.io` |

Continue, Portkey and E2B are in `research/2026-12-25-new-wave6-vendors.md`.

Most of these packages are general product SDKs, not AI features. Decide whether finding `dropbox` or `docusign-esign`
in a project should count as using the vendor's AI.

### Do not add

- npm `gong`, `clay-cli`, PyPI `clay`: unrelated projects.
- npm `coda-js`, PyPI `codaio`, `simple-salesforce`, `servicenow`: community clients.
- PyPI `mcp-server-box`: no author or repository listed, so ownership is not confirmed.

Not found on npm: `@gongio/sdk`, `@clay/cli`, `@claydotcom/cli`, `@webflow/mcp-server`. Not found on PyPI: `gong`,
`docusign-iam-sdk`, `webflow-api`, `firefly-services`.

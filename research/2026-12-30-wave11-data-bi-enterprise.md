# Wave 11 vendors: data, BI and enterprise infrastructure

**Status, 30 December 2026: 15 of 20 vendors have a new held card.** Five were skipped.

The package and the points to decide are in `data-updates/2026-12-30-wave11-data-bi-enterprise/`.

## Skipped domains

None was skipped for already being in `tools.json`.

| Domain | Reason |
|---|---|
| servicenow.com | Blocks automated reads: HTTP 403 on the home page, privacy statement and terms |
| domo.com | Blocks automated reads: HTTP 405 and an empty page on all seven pages tried, including the home page |
| hashicorp.com | Blocks automated reads: browser security check, HTTP 429 |
| fivetran.com | Not a confirmed block. Its legal pages opened without their text, and its docs are on a host this environment doesn't allow |
| confluent.io | Not a block. Its privacy notice doesn't mention training. Its AI Assistant docs and contract PDFs are on hosts this environment doesn't allow |

**Next step:** open the first three by hand. For the other two, allow `docs.confluent.io`, `assets.confluent.io` and `fivetran.com`, then read:

- `https://docs.confluent.io/cloud/current/release-notes/cflt-assistant.html`. Search results suggest it rules out training. An `unrated` card
  would probably have been wrong, so none was written.
- Fivetran's AI support assistant FAQ and its DPA, which now also covers dbt.

**Ownership:** Confluent's privacy notice calls it "an IBM company", and dbt Labs has merged with Fivetran. If either moves to a
company-wide policy, its card may become `shared_domain_unverified`.

## Policy pages

Read live and searched in full for training wording. Search results were used only to find pages, never as evidence.

| Domain | Read | Not read |
|---|---|---|
| okta.com | Privacy policy, MSA, service-specific terms, DPA, seven AI model cards | Three Auth0 model cards |
| crowdstrike.com | Terms, privacy notice, DPA page, Charlotte AI page, three blog posts | DPA text (separate host) |
| palantir.com | AIP security docs, website terms | Privacy statement (PDF), DPA |
| alteryx.com | AI FAQ, privacy policy, trust page, AI principles | DPA and AI terms (separate host or missing) |
| tableau.com | AI trust and Tableau Agent help pages | Salesforce's policies (HTTP 403), Tableau Public data policy |
| qlik.com | AI trust page, AI platform FAQ, privacy notice, legal agreements page | DPA and customer agreement (separate host) |
| thoughtspot.com | AI principles, agentic analytics trust page, privacy statement, legal page | Spotter docs, DPA (separate hosts) |
| hex.tech | Terms of service, service agreement, AI data privacy, data usage FAQ, privacy policy, DPA | – |
| getdbt.com | AI FAQ, AI principles, terms of use, hosting regions | DPA (on Fivetran's site, opened without its text) |
| airbyte.com | Privacy policy, terms and agent terms, both with their DPA | Docs |
| elastic.co | Trust FAQ, privacy statement, AI privacy datasheet, cloud agreement, customer agreements page | DPA text |
| mongodb.com | Cloud terms, January 2026 subscription agreement, DPA, privacy hub and policy, two docs pages on model training | – |
| planetscale.com | AI use, Insights Agent and security docs, privacy policy, site terms | DPA text |
| cockroachlabs.com | Cloud terms, DPA, privacy policy, Aegis blog post, trust center | – |
| temporal.io | Terms, October 2024 DPA, security page, both privacy notices, AI pages | Docs |

### Left as unclear

- **Hex, EU hosting:** its pricing page lists an EU option, but the page text doesn't make clear which plan each option belongs to.
- **Qlik, EU hosting:** one page says data stays in the chosen region. Another says some AI features may send it elsewhere.
- **MongoDB, sales contracts:** the January 2026 subscription agreement rules out training without consent. The card uses the current docs instead, because
  that page is a dated version and the undated address returned HTTP 404.
- **Elastic, zero retention:** Elastic tries to use AI providers that keep nothing, but says some models don't offer that.

## Registry identifiers

For `packages/core/src/registry/catalog-fingerprints.json`, which must cover exactly the domains in
`tools.json`. Add these only once a card is published.

Checked on 30 December 2026 from npm and PyPI metadata: each package exists, and its author, maintainers, scope or repository
point to the vendor. Nothing was installed or run. **Environment variables and API hosts were not checked.** A dash means nothing was
confirmed, not that nothing exists.

| Domain | npm | PyPI |
|---|---|---|
| okta.com | `@okta/okta-sdk-nodejs`, `@okta/okta-auth-js` | `okta` |
| crowdstrike.com | `crowdstrike-falcon`, `@crowdstrike/foundry-js` | `crowdstrike-falconpy` |
| palantir.com | `@osdk/client`, `@osdk/foundry` | `foundry-platform-sdk` |
| alteryx.com | – | `ayx-python-sdk` |
| tableau.com | `@tableau/embedding-api`, `@tableau/mcp-server` | `tableauserverclient`, `tableauhyperapi` |
| qlik.com | `@qlik/api`, `@qlik/embed-web-components` | – |
| thoughtspot.com | `@thoughtspot/visual-embed-sdk`, `@thoughtspot/rest-api-sdk` | `thoughtspot-rest-api-sdk`, `thoughtspot_tml` |
| hex.tech | – | – |
| getdbt.com | – | `dbt-core`, `dbt-mcp` |
| airbyte.com | – | `airbyte`, `airbyte-cdk`, `airbyte-api` |
| elastic.co | `@elastic/elasticsearch` | `elasticsearch`, `elastic-apm` |
| mongodb.com | `mongodb`, `mongodb-mcp-server` | `pymongo`, `motor` |
| planetscale.com | `@planetscale/database` | – |
| cockroachlabs.com | – | `sqlalchemy-cockroachdb`, `django-cockroachdb` |
| temporal.io | `@temporalio/client`, `@temporalio/worker` | `temporalio` |

`mongodb`, `pymongo`, `elasticsearch` and similar are database drivers. Finding one in a project doesn't mean it uses the vendor's AI features.

### Not the vendor's: don't add these

| Package | Registry |
|---|---|
| `foundry-js` | npm |
| `qlik-sdk` (author not confirmed as Qlik) | PyPI |

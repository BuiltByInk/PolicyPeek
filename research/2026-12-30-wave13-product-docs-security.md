# Wave 13 vendors: product, docs and security tools

**Status, 30 December 2026: 16 of 20 vendors have a new held card.** Four don't.

The package and the points to decide are in `data-updates/2026-12-30-wave13-product-docs-security/`.

## Skipped domains

| Domain | Reason |
|---|---|
| gitbook.com | Already in `tools.json` |
| zendesk.com | Already in `tools.json`. So are its first three substitutes: helpscout.com, braze.com and calendly.com |
| kustomer.com | Fourth substitute for Zendesk. Blocks automated reads: security checkpoint, HTTP 429 |
| contentful.com | Blocks automated reads: security checkpoint, HTTP 429 |
| hotjar.com | Merged into Contentsquare. The site redirects there, new accounts are closed, and its terms and DPA links lead to Contentsquare's |

**Next step:** open Contentful's and Kustomer's policies by hand.

## Policy pages

Read live in a browser and searched in full for training wording. Search results were used only to find pages, never as evidence.

| Domain | Read | Not read |
|---|---|---|
| dovetail.com | AI features terms, MSA, DPA page, security, retention and AI docs | – |
| productboard.com | AI terms, MSA, privacy policy, Productboard Pulse help | DPA text (its link leads to a DocuSign form) |
| fullstory.com | Terms, DPA, StoryAI and data residency help | – |
| contentsquare.com | MSA, services privacy policy, DPA, AI page, Sense guide | – |
| optimizely.com | AI product page, AI ethics policy, EU data page, DPA page, privacy page, agent platform docs | Service description (sign-in), DPA text (PDF on another host) |
| statsig.com | Terms, enterprise terms, DPA, privacy policy, AI governance docs | – |
| sonarsource.com | Free and Team terms, primary agreement, AI terms, DPA, AI provider letter, region docs | – |
| veracode.com | Privacy statement, DPA page, Veracode Fix page, docs and blog posts | DPA text, customer contract (none found) |
| 1password.com | Privacy policy, terms, DPA (PDF), region help, AI blog post | – |
| tailscale.com | Terms, DPA, EU data page | – |
| postman.com | AI terms, terms, product terms, privacy policy, security page | DPA text (no link found) |
| readme.com | AI page, MSA, terms, privacy policy, AI docs | DPA (its page returns 404) |
| algolia.com | Product terms, terms, DPA, model training docs, model training blog post | – |
| sanity.io | AI terms, terms, DPA, security page, Content Agent docs | – |
| twilio.com | AI terms, terms, DPA, privacy notice, fraud feature docs | – |
| sendgrid.com | Redirects to twilio.com. Same pages as Twilio | – |

## Registry identifiers

For `packages/core/src/registry/catalog-fingerprints.json`, which must cover exactly the domains in
`tools.json`. Add these only once a card is published.

Checked on 30 December 2026 from npm and PyPI metadata: each package exists, and its author, maintainers, scope or repository
point to the vendor. Nothing was installed or run. **Environment variables and API hosts were not checked.** A dash means nothing was
confirmed, not that nothing exists.

| Domain | npm | PyPI |
|---|---|---|
| dovetail.com | – | – |
| productboard.com | – | – |
| fullstory.com | `@fullstory/browser`, `@fullstory/snippet` | – |
| contentsquare.com | `@contentsquare/tag-sdk`, `@contentsquare/react-native-bridge`, `@hotjar/browser` | – |
| optimizely.com | `@optimizely/optimizely-sdk`, `@optimizely/react-sdk` | `optimizely-sdk` |
| statsig.com | `@statsig/js-client`, `statsig-node`, `statsig-js` | `statsig`, `statsig-python-core` |
| sonarsource.com | `sonarqube-scanner`, `@sonar/scan`, `eslint-plugin-sonarjs` | `pysonar` |
| veracode.com | – | `veracode-api-signing`, `veracode-api-py` |
| 1password.com | `@1password/sdk`, `@1password/connect` | `onepassword-sdk`, `onepasswordconnectsdk` |
| tailscale.com | `@tailscale/connect` | – |
| postman.com | `newman`, `postman-collection`, `@postman/postman-mcp-server` | – |
| readme.com | `rdme`, `api`, `@readme/api-explorer`, `readmeio` | `readme-metrics` |
| algolia.com | `algoliasearch`, `@algolia/client-search`, `instantsearch.js` | `algoliasearch` |
| sanity.io | `sanity`, `@sanity/client` | – |
| twilio.com | `twilio`, `twilio-video`, `@twilio/conversations` | `twilio` |
| sendgrid.com | `@sendgrid/mail`, `@sendgrid/client` | `sendgrid` |

### Not the vendor's: don't add these

| Package | Registry |
|---|---|
| `tailscale` | PyPI |
| `python-sonarqube-api` | PyPI |
| `dovetail-mcp` | npm (owner not shown) |

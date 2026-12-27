# Wave 9b HR, legal, finance and sales vendors, 27 December 2026

Research behind `data-updates/2026-12-27-wave9b-hr-legal-finance-ai/`. Every quote on a card was read live on the vendor's own
site on 27 December 2026 (UTC). Exact quotes and times are in that folder's `evidence/`.

## Names for the fingerprint registry

For `packages/core/src/registry/catalog-fingerprints.json`, when the cards go live.

**How far these were checked:** each name comes from search results showing the vendor's own developer site, GitHub
organisation or registry page. None was looked up directly on npm or PyPI, because this session wasn't permitted to query them.
Confirm the publisher on the registry before adding a package. "None confirmed" means no vendor page seen names one, not that
there is none.

| Vendor | npm | PyPI | Env vars | API and MCP hosts |
|---|---|---|---|---|
| Rippling | None confirmed | None confirmed | None confirmed | `rest.ripplingapis.com`, `api.rippling.com` (older, OAuth) |
| Deel | None confirmed | None confirmed | None confirmed | `api.letsdeel.com` (REST, and MCP at `/mcp`), `api-staging.letsdeel.com` (sandbox) |
| Workday | `@workday/canvas-kit-react` (interface parts only) | None confirmed | None confirmed | None confirmed |
| BambooHR | None confirmed | None confirmed (official SDK is on GitHub: `BambooHR/bhr-api-python`) | None confirmed | `{company}.bamboohr.com/api/`, `api.bamboohr.com` (older) |
| Greenhouse | None confirmed | None confirmed | None confirmed | `harvest.greenhouse.io`, `auth.greenhouse.io` |
| Ashby | None confirmed | None confirmed | None confirmed | `api.ashbyhq.com` |
| Brex | None confirmed | None confirmed | None confirmed | `api.brex.com` (REST, and MCP at `/mcp`) |
| Ramp | None confirmed | None confirmed | None confirmed | `api.ramp.com`, `demo-api.ramp.com` (sandbox), `mcp.ramp.com` |
| Xero | `xero-node`, `@xeroapi/xero-mcp-server` | `xero-python` | `XERO_CLIENT_ID`, `XERO_CLIENT_SECRET`, `XERO_CLIENT_BEARER_TOKEN` | None confirmed |
| Intuit | `intuit-oauth` | `intuit-oauth` | None confirmed | `sandbox-quickbooks.api.intuit.com` (sandbox) |
| Ironclad | None confirmed | None confirmed | None confirmed | `ironcladapp.com/public/api/v1`, `demo.ironcladapp.com` (demo) |
| PandaDoc | `pandadoc-node-client` | `pandadoc-python-client` | None confirmed | `api.pandadoc.com` |
| Outreach | None confirmed | None confirmed | None confirmed | `api.outreach.io` |
| Salesloft | None confirmed | None confirmed | None confirmed | `api.salesloft.com`, `mcp.salesloft.com` |
| ZoomInfo | None confirmed | None confirmed | None confirmed | `mcp.zoominfo.com` |
| Freshworks | None confirmed | None confirmed | None confirmed | `mcp.freshworks.dev` (for app developers) |
| Zoho | `@zohocrm/nodejs-sdk-8.0`, `@zohocrm/nodejs-sdk-2.0` | None confirmed | None confirmed | None confirmed |
| Aircall | None confirmed | None confirmed | None confirmed | `api.aircall.io` |

- **Archived but still worth detecting:** `zcrmsdk` (npm), Zoho's first Node SDK.
- **Weak signal:** `@workday/canvas-kit-react` is a design kit. It doesn't show that an app sends data to Workday.
- **Match on the path for Ironclad.** Its API is on the same host as its website.

## Do not add

These turned up in the same searches but aren't the vendor's own.

| Name | Where | Whose it is |
|---|---|---|
| `john-zhang-dev/xero-mcp` | GitHub | Community project. It uses the same `XERO_CLIENT_ID` name as the official one |
| `NightSquawk/quickbooks-mcp-server`, `rupesh2k/quickbooks-online-mcp-server` | GitHub | Forks of Intuit's `intuit/quickbooks-online-mcp-server` |
| `BusyBee3333/bamboohr-mcp-2026-complete` | GitHub | Community project |
| Freshservice MCP servers by `mchluba`, `ellswoau` and `forterro` | GitHub | Community projects |

## Findings that affect other work

- **The live Freshdesk card cites old terms.** It gives an effective date of 6 March 2026. The page now says 14 December 2026.
  The opt-out is still there, by email to the same address.
- **Outreach has moved to `outreach.ai`** and `outreach.io` redirects there. Its help centre is still on `support.outreach.io`.
- **Greenhouse's main site is `greenhouse.com`.** Its help centre is still on `support.greenhouse.io`.
- **Intuit's policy also covers Mailchimp**, which has its own card. A change to it can affect both.
- **Xero's new terms** apply to existing customers from 28 December 2026. Watch that page.

## Pages not read

| Vendor | Page | Why |
|---|---|---|
| Gusto | Privacy notice, MCP terms, help centre, AI page | Bot check on every page. No card |
| Clio | Terms, privacy policy, product pages, help centre | Bot check on every page. No card |
| Rippling | Customer terms (`app.rippling.com/tos`) | The page came back blank |
| Salesloft | Master agreement and AI addendum | The agreement page showed no text, and no addendum page was found |
| Zoho | WorkDrive Zia privacy principles | The page came back blank |
| Brex | Privacy Center | Only a page shell loaded. The privacy policy on `brex.com` was read |
| Deel | Two answers on its AI pages | They didn't open. The AI terms are used instead |

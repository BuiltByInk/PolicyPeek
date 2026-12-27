# Wave 8b workplace SaaS vendors, 27 December 2026

Research behind `data-updates/2026-12-27-wave8b-workplace-saas/`. Every quote on a card was read live on the vendor's own
site on 27 December 2026 (UTC). Exact quotes and times are in that folder's `evidence/`.

## Names for the fingerprint registry

For `packages/core/src/registry/catalog-fingerprints.json`, when the cards go live. Packages were checked on npm and PyPI on
27 December 2026: the publisher or repository belongs to the vendor. Variables and hosts marked "docs" come from search
results showing the vendor's own developer pages, not from a live read. The rest are in the published package files.

| Vendor | npm | PyPI | Env vars | API and MCP hosts |
|---|---|---|---|---|
| Fathom | `fathom-typescript` | `fathom-python` | `FATHOM_API_KEY_AUTH`, `FATHOM_BEARER_AUTH` | `api.fathom.ai` |
| Krisp | None found | None found | None found | `mcp.krisp.ai` (docs) |
| Notta | None found | None found | None found | None found |
| Superhuman | None found | None found | None found | None found |
| Front | `@frontapp/plugin-sdk`, `@frontapp/ui-kit` | None found | None found | `api2.frontapp.com` (docs) |
| Help Scout | `@helpscout/javascript-sdk` | None found | None found | `api.helpscout.net` (docs) |
| Make | `@makehq/sdk`, `@makehq/cli`, `@makehq/mcp-server` | None found | `MAKE_API_KEY`, `MAKE_ZONE`, `MAKE_TEAM` | `eu1.make.com`, `eu2.make.com`, `us1.make.com`, `us2.make.com` |
| Reclaim.ai | None found | None found | None found | None found |
| Motion | None found | None found | None found | `api.usemotion.com` (docs) |
| Obsidian | `obsidian` | None found | None found | None: plugins run in the app |
| Craft | `@craftdocs/craft-extension-api` | None found | None found | None found |
| Pipedrive | `pipedrive`, `@pipedrive/app-extensions-sdk` | None found | None found | `api.pipedrive.com`, `oauth.pipedrive.com` |
| Calendly | None found | None found | None found | `api.calendly.com`, `mcp.calendly.com` (docs) |
| Lucid | `lucid-package`, `lucid-extension-sdk` | None found | None found | `api.lucid.co`, `mcp.lucid.app` (docs) |
| Smartsheet | `smartsheet` | `smartsheet-python-sdk` | `SMARTSHEET_ACCESS_TOKEN`, `SMARTSHEET_API_HOST` | `api.smartsheet.com`, `api.smartsheet.eu`, `api.smartsheetgov.com` |
| Braze | `@braze/web-sdk`, `@braze/react-native-sdk` | None found | None found | `rest.iad-01.braze.com` to `rest.iad-08.braze.com`, `rest.us-10.braze.com`, `rest.fra-01.braze.eu`, `rest.fra-02.braze.eu`, `rest.au-01.braze.com`, `rest.id-01.braze.com`, `rest.jp-01.braze.com`, `rest.kr-01.braze.com` (docs) |
| Klaviyo | `klaviyo-api` | `klaviyo-api` | None found | `a.klaviyo.com` |
| Segment | `@segment/analytics-node`, `@segment/analytics-next`, `@segment/public-api-sdk-typescript` | `segment-analytics-python` | None found | `api.segment.io`, `events.eu1.segmentapis.com`, `api.segmentapis.com`, `eu1.api.segmentapis.com` |
| Amplitude | `@amplitude/analytics-node`, `@amplitude/analytics-browser`, `@amplitude/ai` | `amplitude-analytics`, `amplitude-ai`, `amplitude-experiment` | `AMPLITUDE_API_KEY`, `AMPLITUDE_AI_API_KEY`, `AMPLITUDE_SECRET_KEY` | `api2.amplitude.com`, `api.eu.amplitude.com` |
| Mixpanel | `mixpanel`, `mixpanel-browser`, `mixpanel-react-native` | `mixpanel`, `mixpanel-utils`, `mixpanel-headless` | `MP_USERNAME`, `MP_SECRET`, `MP_PROJECT_ID`, `MP_OAUTH_TOKEN` | `api.mixpanel.com` |

- **Older packages still worth detecting:** `analytics-node` (npm) and `analytics-python` (PyPI) for Segment, `@amplitude/node`
  (npm) for Amplitude, and `klaviyo` (PyPI) for Klaviyo.
- **Deprecated on npm:** `@smartsheet/smar-mcp` (`SMARTSHEET_API_KEY`) and `@amplitude/wizard`.
- **Weak signals:** the `MP_` names are generic. Match them only alongside a Mixpanel package.
- **Fathom's packages** list Speakeasy, a code generator, as author. The npm maintainer address is on `fathom.video`.
- "None found" means none turned up in the names tried. It doesn't prove there is none.

## Do not add

These names look official but belong to someone else.

| Name | Registry | Whose it is |
|---|---|---|
| `fathom` | PyPI | A database inspection library |
| `superhuman` | npm | An individual, unrelated |
| `front-sdk` | npm | Balena, and deprecated |
| `frontapp` | PyPI | An individual |
| `helpscout` | npm, PyPI | Segment, and LasLabs |
| `obsidian` | PyPI | An unrelated web crawler |
| `obsidian-typings` | npm | Community project |
| `pipedrive` | PyPI | An individual. The npm package of the same name is official |
| `calendly` | PyPI | An individual |
| `react-calendly` | npm | An individual |
| `lucid` | PyPI | A TensorFlow research library |
| `braze-api` | npm | A community project |
| `braze-client` | PyPI | An individual |
| `reclaim-sdk` | PyPI | Says it is unofficial |

## Findings that affect other work

- **`motion.com` is Motion Industries**, an industrial parts distributor. The calendar app is on `usemotion.com`.
- **`fathom.video` redirects to `fathom.ai`.** A lookup for either should reach the same card.
- **Superhuman's policy** covers Grammarly, Docs (Coda), Go, Mail and GPTZero. A change to it can affect three cards.
- **Notta has a second product, SpeakON**, with its own privacy page. It appeared in search results only and wasn't read.
- **Smartsheet's Trust Center wording is narrower than older search results showed.** Watch that page.

## Pages not read

| Vendor | Page | Why |
|---|---|---|
| Make | Terms and privacy notice, live | Only stored copies were read. They don't mention training outside Google's rules, and no quote relies on them |
| Smartsheet | AI whitepaper (PDF), pages 6 to 13 | Pages 1 to 5 were read and don't contradict the card |
| Braze | Predictive Churn page | The page couldn't be opened in this session |
| Krisp | Pricing page answer on training | It was collapsed. The home page statement is used instead |
| Reclaim | Clockwise FAQ | The page returns 404 |
| Motion Industries | `motion.com`, live | Only a stored copy of its privacy page was read |

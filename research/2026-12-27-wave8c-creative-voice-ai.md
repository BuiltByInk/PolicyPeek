# Wave 8c vendors: creative, voice and writing AI

**Status, 27 December 2026: 16 of 20 vendors have a new held card.** Character.AI, Clipdrop, PlayHT and Tome could not be read.

The package and the points to decide are in `data-updates/2026-12-27-wave8c-creative-voice-ai/`.

## Policy pages

Read live in a browser. Search results were used only to find pages, never as evidence.

| Domain | Read | Not read, or read in part |
|---|---|---|
| murf.ai | Terms, privacy policy, ethics page, API Enterprise page | Product-specific terms |
| speechify.com | Privacy policy, Studio privacy policy, terms (first third and the user content section, then searched for "train") | Rest of the terms, API terms |
| d-id.com | AI avatars page, privacy policy | Studio privacy notice, Studio licence, biometric policy |
| kapwing.com | Security and privacy FAQ, privacy policy | Terms, list of data processors |
| opus.pro | AI training help page, terms and privacy policy (first half, then searched for "train") | Trust portal |
| submagic.co | Privacy notice, terms | – |
| hedra.com | Privacy policy, terms, API terms | Biometric policy |
| minimax.io | API privacy policy, MiniMax Audio privacy policy | MiniMax Agent policy (blocked by the browser) |
| hailuoai.video | Terms, privacy policy | – |
| civitai.com | Terms (first half and the content licence), privacy policy | Rest of the terms |
| magnific.ai, freepik.com | Magnific home page and privacy policy, where both addresses lead | Terms of use |
| gamma.app | AI training help page, terms (first third) | DPA, privacy policy |
| beautiful.ai | AI help page, security page | Terms, privacy policy |
| quillbot.com | Data use help page, November 2025 policy update | Learneo's full policy as it applies to QuillBot |
| languagetool.org | Terms, privacy policy (first half) | – |
| character.ai | – | Everything (blocked by the browser) |
| clipdrop.co | – | Privacy policy and terms (Google Docs that ask for a sign-in) |
| play.ht | – | Everything (site did not load) |
| tome.app | – | Everything ("deployment not found") |

**Next step:** someone needs to open Character.AI's privacy policy and Clipdrop's two documents by hand.

## Registry identifiers

For `packages/core/src/registry/catalog-fingerprints.json`, which must cover exactly the domains in
`tools.json`. Add these only once a card is published.

Checked on 27 December 2026. Each package exists on npm or PyPI, and its author, maintainers or
repository point to the vendor. Variables and hosts were found by searching the published package files, or, where marked
(docs), in the vendor's own live API documentation. A dash means nothing was confirmed, not that nothing exists.

| Domain | npm | PyPI | Env vars | API hosts |
|---|---|---|---|---|
| murf.ai | `n8n-nodes-murf` | `murf` | `MURF_API_KEY`, `MURFDUB_API_KEY` | `api.murf.ai`, `global.api.murf.ai`, and regional hosts under `api.murf.ai` |
| speechify.com | `@speechify/api` (deprecated), `@speechify/api-sdk` | `speechify-api` | `SPEECHIFY_API_KEY` | `api.speechify.ai` |
| d-id.com | `@d-id/client-sdk`, `@d-id/agent-client`, `@d-id/node-sdk` (deprecated) | – | `DID_API_KEY` | `api.d-id.com`, `notifications.d-id.com` |
| kapwing.com | `@kapwing/plugin-helpers` | – | – | – |
| opus.pro | `@opusclip/mcp` | – | – | `mcp.opus.pro`, `api.opus.pro` (docs) |
| submagic.co | – | – | – | `api.submagic.co` (docs) |
| hedra.com | `@hedra/sdk`, `@hedra/cli`, `hedra-node` (older) | `hedra-sdk` | `HEDRA_API_KEY` | `api.hedra.com` |
| minimax.io | `mmx-cli`, `minimax-mcp-js`, `@minimax-ai/ai-sdk-provider`, `vercel-minimax-ai-provider` (deprecated) | `minimax-mcp` | `MINIMAX_API_KEY`, `MINIMAX_API_HOST`, `MINIMAX_BASE_URL` | `api.minimax.io`, `api.minimaxi.com` (China) |
| hailuoai.video | – | – | – | – |
| civitai.com | `@civitai/sdk`, `@civitai/cli`, `@civitai/orchestration-client`, `civitai`, `@civitai/client` (deprecated) | `civitai-py` | `CIVITAI_API_TOKEN`, `CIVITAI_TOKEN` | `civitai.com`, `orchestration.civitai.com` |
| magnific.ai, freepik.com | – | – | – | `api.magnific.com` (docs) |
| gamma.app | – | – | `GAMMA_API_KEY` (docs) | `public-api.gamma.app`, `mcp.gamma.app` (docs) |
| beautiful.ai | – | – | – | – |
| quillbot.com | – | – | – | – |
| languagetool.org | – | – | – | `api.languagetoolplus.com` (docs) |
| play.ht (no card) | `playht` | `pyht` | `PLAY_HT_USER_ID`, `PLAY_HT_API_KEY` | `api.play.ht` |

- **Deprecated packages** still matter for scanning, because existing projects may use them. npm says `@speechify/api` is no longer
  maintained, `@civitai/client` moved to `@civitai/orchestration-client`, and `vercel-minimax-ai-provider` moved to
  `@minimax-ai/ai-sdk-provider`.
- **`CIVITAI_TOKEN`** comes from an example in the `@civitai/sdk` files. The package code doesn't read it.
- **`api.languagetoolplus.com`** is not under `languagetool.org`, and `api.speechify.ai` is not under `speechify.com`.

### Do not add

- PyPI `hedra`, `minimax`, `speechify`, `clipdrop`, `civitai`, npm `hedra`, `speechify`, `magnific`, `gamma-cli`: other people's projects.
- npm `magnific-popup`: a lightbox plugin.
- PyPI `language-tool-python`, `pylanguagetool`, npm `languagetool-api`: community clients. They still send text to
  LanguageTool unless pointed at a local server.
- PyPI `quillbot`: no author or repository listed, so ownership is not confirmed.

Not found on npm: `submagic`, `kapwing`, `opusclip`, `freepik`, `clipdrop`, `quillbot`, `beautiful-ai`, `@gamma-app/sdk`. Not
found on PyPI: `d-id`, `kapwing`, `opusclip`, `submagic`, `magnific`, `freepik`, `gamma-app`, `playht`, `languagetool`.

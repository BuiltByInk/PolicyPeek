# Wave-1 SaaS Catalog Pre-Flight Reachability & Readability Audit (2026-12-23)

Read-only HTTP pre-flight audit of the **42** Wave-1 tools in `research/tool_sources.json` (39 new vs `origin/main` + `box`, `postman`, `rippling`) against PolicyPeek's extraction gate (`200 OK`, non-SPA readable text >= `1,000` chars `THIN_CONTENT_CHARS`, same-host or canonical redirect, AI/training keyword presence, unique apex-domain registration, and shared-domain check against `backend/src/sharedDomains.ts`).

## Summary

| Bucket | Count | Tools | Action |
|---|---:|---|---|
| **Ready (Clean Batch)** | **37** | `airtable`, `apollo`, `asana`, `atlassian`, `augmentcode`, `calendly`, `clay`, `clickup`, `cohere`, `consensus`, `datadog`, `docusign`, `dropbox`, `dust`, `framer`, `glean`, `gong`, `grain`, `groq`, `harvey`, `helpscout`, `huggingface`, `linear`, `make`, `openrouter`, `pipedrive`, `raycast`, `read-ai`, `retool`, `rippling`, `sentry`, `spellbook`, `supabase`, `together-ai`, `typeform`, `webflow`, `writer` | Ready for clean `POST /v1/check` batch submission via `scripts/batch-submit.mjs` once core release + catalog-growth sync lands. |
| **Held (Cross-Domain Parent Policy)** | **2** | `coda` (policy on `superhuman.com`, collides with `superhuman`), `loom` (policy on `atlassian.com`, collides with `atlassian`) | Held in `scripts/batch-submit.mjs` alongside `devin` pending `crossDomainSources.ts` decision. |
| **Held (Shared Domain)** | **1** | `salesforce` (`salesforce.com` is in `KNOWN_SHARED_DOMAINS` in `backend/src/sharedDomains.ts`; would publish `salesforce.com` as `shared_domain_unverified`, not an Einstein-specific badge) | Held in `scripts/batch-submit.mjs` alongside `adobe-firefly`. |
| **Parked (Anti-Bot 403)** | **1** | `box` (`https://www.box.com/legal/privacy` and `/en-gb/legal/privacypolicy` both return HTTP `403`) | Held in `scripts/batch-submit.mjs` alongside `adobe-firefly`; exclude from first clean batch. |
| **Parked (JS SPA Shell)** | **1** | `postman` (`https://www.postman.com/legal/privacy-policy/` → `https://privacy.postman.com/policies/` returns `14-143` chars) | Held in `scripts/batch-submit.mjs` alongside `character-ai`; exclude from first clean batch. |

## Fixes Applied During Audit (`research/tool_sources.json` & `scripts/batch-submit.mjs`)

1. **`spellbook`:** Updated `privacy_policy` from `https://www.spellbook.legal/privacy-policy` to canonical redirect target `https://spellbook.com/legal/privacy-policy` (`200 OK`, `21,436` chars, matches ToS & security host).
2. **`rippling`:** Rescued from JS SPA shell `https://app.rippling.com/legal/privacy` (`96` chars) to static `https://www.rippling.com/trust/privacy` (`200 OK`, `5,162` chars, redirected cleanly from `https://www.rippling.com/privacy`; no `DOMAIN_OVERRIDES` entry needed).
3. **`make`:** Added `make: "make.com"` to `DOMAIN_OVERRIDES` in `scripts/batch-submit.mjs` so `https://help.make.com/maia-by-make-system-card` registers under `make.com` rather than `help.make.com` (`retool: "retool.com"` already handles `docs.retool.com`).
4. **`salesforce`, `coda`, `loom`, `box`, & `postman`:** Added explicit `HELD` entries in `scripts/batch-submit.mjs` (plus `coda: "coda.io"` / `loom: "loom.com"` in `DOMAIN_OVERRIDES` and pre-flight notes in `research/tool_sources.json`) so batch runs skip them automatically unless explicitly forced with `--only`.

# Wave-1 SaaS Catalog Pre-Flight Reachability & Readability Audit (2026-12-23)

Read-only HTTP pre-flight audit of the **42** Wave-1 tools in `research/tool_sources.json` (39 new vs `origin/main` + `box`, `postman`, `rippling`) against PolicyPeek's extraction gate (`200 OK`, non-SPA readable text >= `1,000` chars `THIN_CONTENT_CHARS`, same-host or canonical redirect, AI/training keyword presence) and `scripts/batch-submit.mjs` domain-matching rules.

## Summary

| Bucket | Count | Tools | Action |
|---|---:|---|---|
| **Ready (Clean Batch)** | **38** | `airtable`, `apollo`, `asana`, `atlassian`, `augmentcode`, `calendly`, `clay`, `clickup`, `cohere`, `consensus`, `datadog`, `docusign`, `dropbox`, `dust`, `framer`, `glean`, `gong`, `grain`, `groq`, `harvey`, `helpscout`, `huggingface`, `linear`, `make`, `openrouter`, `pipedrive`, `raycast`, `read-ai`, `retool`, `rippling`, `salesforce`, `sentry`, `spellbook`, `supabase`, `together-ai`, `typeform`, `webflow`, `writer` | Queued in `scripts/batch-submit.mjs` `PLAN` (with `DOMAIN_OVERRIDES` for `retool` → `retool.com` and `make` → `make.com`). Ready for clean `POST /v1/check` batch submission once core release + catalog-growth sync lands. |
| **Held (Cross-Domain Parent Policy)** | **2** | `coda` (`coda.io` → `superhuman.com/legal/privacy-policy`), `loom` (`loom.com` → `atlassian.com/legal/privacy-policy`) | Added to `scripts/batch-submit.mjs` `HELD` + `DOMAIN_OVERRIDES` (`coda.io`, `loom.com`) to prevent domain collisions with `superhuman` / `atlassian` and `source_url_domain_mismatch` until curated `crossDomainSources.ts` entries are decided. |
| **Parked (Anti-Bot 403)** | **1** | `box` (`https://www.box.com/legal/privacy` and `/en-gb/legal/privacypolicy` both return HTTP `403`) | Added to `HELD` alongside Adobe Firefly; excluded from first clean batch. |
| **Parked (JS SPA Shell)** | **1** | `postman` (`https://www.postman.com/legal/privacy-policy/` → `https://privacy.postman.com/policies/` returns `14-143` chars) | Added to `HELD` alongside Character.AI; excluded from first clean batch. |

## Fixes Applied During Audit (`research/tool_sources.json` & `scripts/batch-submit.mjs`)

1. **`spellbook`:** Updated `privacy_policy` from `https://www.spellbook.legal/privacy-policy` to canonical redirect target `https://spellbook.com/legal/privacy-policy` (`200 OK`, `21,436` chars, matches ToS & security host).
2. **`rippling`:** Rescued from JS SPA shell `https://app.rippling.com/legal/privacy` (`96` chars) to static `https://www.rippling.com/trust/privacy` (`200 OK`, `5,162` chars, redirected cleanly from `https://www.rippling.com/privacy`; no `DOMAIN_OVERRIDES` entry needed).
3. **`retool` & `make`:** Added `DOMAIN_OVERRIDES` (`retool.com` for `docs.retool.com`, `make.com` for `help.make.com`) so subdomain policies register under their root product domains and pass `hostOk`.
4. **`coda`, `loom`, `box`, `postman`:** Added to `HELD` in `scripts/batch-submit.mjs` so dry-run and `--go` batches skip them cleanly by default.

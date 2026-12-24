# PolicyPeek Privacy-as-Code & AI Privacy Oracle — Master Blueprint (12-Hour Opus 5.6 Swarm)

**Status:** Phase 0 Foundation committed on `feat/privacy-as-code-foundation` (2026-12-24).
**North Star:** Transform PolicyPeek from a lookup website + popup extension into the **default machine-readable AI Privacy Oracle & Privacy-as-Code ecosystem** for AI coding agents, developers, and CI/CD pipelines — backed by deterministic rules, verbatim vendor evidence, and offline-verifiable **Ed25519 AI-PBOM v1** attestations.

---

## 1. Sacred Invariants (Non-Negotiable Across Every Agent)

Every Claude Code worktree agent MUST follow `.agent/rules/policypeek-core.md` and `CLAUDE.md`:

1. **Facts vs. Verdicts:** Never alter `backend/src/rules.ts` (`computeVerdict`) or bypass `backend/src/autoPublish.ts`. All LLM steps produce structured facts only; all verdicts, tier evaluations (`packages/core/src/evaluate.ts`), and policy gates are 100% deterministic.
2. **Zero Fabricated Legal Claims:** Every non-`'unclear'` value in `tool_tier_facts` MUST include a verbatim vendor quote, an `https://` source URL, and a `YYYY-MM-DD` `last_verified_at` date in its `evidence` JSON. Unknown or unverified tier facts MUST stay absent or explicitly `'unclear'`. Never guess, extrapolate, or claim "legal advice".
3. **Zero Secret Exfiltration:** The CLI scanner and local MCP `scan_local_repo` tool may inspect `.env.example`, `.env.template`, `wrangler.toml`, or `.env` **KEY NAMES ONLY** — NEVER read, log, store, hash, or transmit secret values, and NEVER upload source code to PolicyPeek.
4. **Zero Browsing Telemetry:** Extension v2 MUST NEVER phone home on page navigation or request `<all_urls>`. Passive domain matching runs 100% locally against a static catalog snapshot.
5. **No Live Cloudflare / D1 Mutations:** Never run `wrangler deploy`, `wrangler pages deploy`, `wrangler secret`, `wrangler d1 execute --remote`, `npm publish`, or `git push --force`. All tests run locally against SQLite / mocked Workers / fixture repos.
6. **Pre-deploy Cleanliness:** Never commit `.env`, `.dev.vars`, `.pem`, `.key`, literal PEM private key headers (`-----BEGIN ... PRIVATE KEY-----`), or `sk-ant-...` strings (even in tests — generate ephemeral Ed25519 JWKs via `generateEd25519KeyPair()`).

---

## 2. System Architecture & Data Flow

```mermaid
flowchart TB
  subgraph D1["Cloudflare D1 (Authoritative)"]
    T["tools (baseline verdict)"]
    PF["tool_policy_facts"]
    TF["tool_tier_facts (NEW)"]
    CL["compliance_changelog"]
  end

  subgraph WDB["policypeek-watcher D1 (Read-only)"]
    WA["approved published wording diffs"]
  end

  subgraph Core["@policypeek/core (Zero-Dep Web Standards)"]
    EV["evaluateContext() + evaluatePolicyRules()"]
    PB["AI-PBOM v1 + Canonical SHA-256"]
    CR["Web Crypto Ed25519 Sign / JWKS Verify"]
    RG["87-Tool Fingerprint Registry"]
  end

  subgraph Backend["policypeek-backend (api.getpolicypeek.com)"]
    V2["/v2/lookup, /v2/audit, /v2/registry, /v2/changes"]
    SIGN["POST /v2/attestations/sign (Pro + Ed25519)"]
    JWKS["GET /.well-known/policypeek-jwks.json"]
  end

  subgraph Agents["Agent & Developer Surfaces"]
    RMCP["Remote MCP Worker (mcp.getpolicypeek.com)"]
    LMCP["Local stdio MCP (npx @policypeek/mcp)"]
    CLI["CLI (npx policypeek scan|init|lookup|verify|report)"]
    ACT["GitHub Action (BuiltByInk/PolicyPeek/action@main)"]
  end

  subgraph WebExt["Web & Browser"]
    DEV["/developers + /.well-known/mcp.json + agent.json + llms.txt"]
    STK["/stack (AI-PBOM / package.json import + Ed25519 verifier)"]
    EXT["Extension v2 (local catalog match + opt-out + tier toggle)"]
  end

  D1 --> Backend
  WDB -.->|"read-only SELECT approved"| Backend
  Core --> Backend
  Core --> RMCP
  Core --> LMCP
  Core --> CLI
  Core --> ACT
  Core --> STK
  Backend --> RMCP
  Backend --> LMCP
  Backend --> CLI
  Backend --> ACT
  JWKS --> CLI
  JWKS --> STK
```

---

## 3. Parallel Execution Waves & Zero-Conflict Ownership Map

All 6 Phase-1 worktrees branch directly from `feat/privacy-as-code-foundation`. No two tracks edit the same files.

```mermaid
flowchart LR
  P0["Phase 0: Foundation (DONE)\npackages/core + tool_tier_facts SQL"]
  P0 --> A["Track A: Backend API v2\nbackend/src/v2/*"]
  P0 --> B["Track B: Data & 87-Tool Registry\ndata-updates/ + registry JSON"]
  P0 --> C["Track C: Remote + Local MCP\npackages/mcp + workers/mcp-server"]
  P0 --> D["Track D: Privacy-as-Code CLI\npackages/cli"]
  P0 --> E["Track E: GitHub Action & Release\naction/ + .github/workflows/"]
  P0 --> F["Track F: Dev Hub, /stack & Ext v2\nfrontend/ + extension/"]
  A & B & C & D & E & F --> P2["Phase 2: Integrator & Security Audit\nMerge -> Wire -> predeploy-check.mjs"]
```

| Track | Branch / Worktree | Exclusive File Ownership | Strictly Do NOT Touch |
|---|---|---|---|
| **Phase 0 (Done)** | `feat/privacy-as-code-foundation` | `backend/migrations/2026-12-24-add-tool-tier-facts.sql`, `backend/rollbacks/2026-12-24-add-tool-tier-facts.rollback.sql`, `backend/schema.sql`, `packages/core/src/{types,evaluate,pbom,crypto,registry,index}.ts`, `packages/core/test/core.test.ts`, `docs/PRIVACY_AS_CODE_BLUEPRINT.md` | — |
| **Track A** | `feat/pac-track-a-backend` | `backend/src/v2/**`, `backend/src/index.ts` (minimal `/v2/*` & JWKS route wiring), `backend/wrangler.toml` (comments/binding docs only) | `backend/src/rules.ts`, `backend/src/autoPublish.ts`, `packages/core/**`, `frontend/**`, `extension/**`, `data-updates/**` |
| **Track B** | `feat/pac-track-b-data-registry` | `packages/core/src/registry/catalog-fingerprints.json`, `packages/core/src/registry/index.ts`, `packages/core/test/registry.test.ts`, `data-updates/2026-12-24-tier-facts/**`, `scripts/generate-registry-snapshot.mjs` | `packages/core/src/{types,evaluate,pbom,crypto}.ts`, `backend/src/**`, `frontend/**`, `extension/**` |
| **Track C** | `feat/pac-track-c-mcp` | `packages/mcp/**`, `workers/mcp-server/**` | `backend/**`, `frontend/**`, `extension/**`, `packages/core/**`, `packages/cli/**` |
| **Track D** | `feat/pac-track-d-cli` | `packages/cli/**` | `backend/**`, `frontend/**`, `extension/**`, `packages/core/**`, `packages/mcp/**`, `action/**` |
| **Track E** | `feat/pac-track-e-action` | `action/**`, `.github/workflows/publish-packages.yml`, `.github/workflows/pac-ci.yml` | `backend/**`, `frontend/**`, `extension/**`, `packages/**` |
| **Track F** | `feat/pac-track-f-frontend-ext` | `frontend/src/pages/developers.astro`, `frontend/src/pages/stack.astro`, `frontend/src/pages/llms.txt.ts`, `frontend/src/pages/llms-full.txt.ts`, `frontend/public/.well-known/mcp.json`, `frontend/public/.well-known/agent.json`, `frontend/public/openapi.json`, `frontend/tests/**`, `extension/**` | `backend/**`, `packages/**`, `workers/**`, `action/**`, `frontend/data/tools.json` |
| **Phase 2** | `feat/privacy-as-code-release` | Merges A–F (`B -> A -> C -> D -> E -> F`), wires Track B's 87-tool registry export into `packages/core/src/index.ts` + CLI/MCP/Backend/Extension, runs full verification + security audit | Never mutates live Cloudflare / D1 |

---

## 4. How to Launch the 6 Parallel Claude Code Worktrees

From the root of `BuiltByInk/PolicyPeek` (on `feat/privacy-as-code-foundation`):

```bash
mkdir -p ../policypeek-worktrees
git worktree add ../policypeek-worktrees/track-a-backend      -b feat/pac-track-a-backend      feat/privacy-as-code-foundation
git worktree add ../policypeek-worktrees/track-b-data         -b feat/pac-track-b-data-registry feat/privacy-as-code-foundation
git worktree add ../policypeek-worktrees/track-c-mcp          -b feat/pac-track-c-mcp          feat/privacy-as-code-foundation
git worktree add ../policypeek-worktrees/track-d-cli          -b feat/pac-track-d-cli          feat/privacy-as-code-foundation
git worktree add ../policypeek-worktrees/track-e-action       -b feat/pac-track-e-action       feat/privacy-as-code-foundation
git worktree add ../policypeek-worktrees/track-f-frontend-ext -b feat/pac-track-f-frontend-ext feat/privacy-as-code-foundation
```

Run one Claude Code (Opus 5.6) session per worktree using the self-contained prompts in Section 5 below. Estimated wall-clock time across 6 parallel sessions: **2–4 hours**; leave **2–3 hours** for Phase 2 integration, live local e2e testing across all packages, and Security Audit polish.

---

## 5. Self-Contained Opus 5.6 Agent Prompts

### Track A Prompt — Backend API v2, Tier Evaluator, JWKS & Ed25519 Signing (`backend/`)

> Copy-paste into Claude Code in `../policypeek-worktrees/track-a-backend`:

```text
You are Track A (Backend API v2 & Cryptographic Attestation) in the PolicyPeek Privacy-as-Code 12-hour sprint.
Read `CLAUDE.md`, `.agent/rules/policypeek-core.md`, `docs/PRIVACY_AS_CODE_BLUEPRINT.md`, `packages/core/src/types.ts`, `packages/core/src/evaluate.ts`, `packages/core/src/crypto.ts`, and `backend/src/index.ts` first.

STRICT BOUNDARIES:
- Only create/modify files in `backend/src/v2/**`, `backend/src/index.ts` (minimal route wiring), and optional commented binding docs in `backend/wrangler.toml`.
- NEVER edit `backend/src/rules.ts`, `backend/src/autoPublish.ts`, `packages/core/**`, `frontend/**`, `extension/**`, or `data-updates/**`.
- NEVER run `wrangler deploy`, `wrangler secret`, or `wrangler d1 execute --remote`.
- NEVER put literal PEM private keys or `sk-ant-...` strings anywhere (even in tests).

DELIVERABLES:
1. `backend/src/v2/tierFactsDb.ts`:
   - Read-only D1 helpers loading `tools` + `LEFT JOIN tool_policy_facts` + `tool_tier_facts` rows into `ToolRecordV2` (gracefully tolerating missing `tool_tier_facts` table or empty rows so older local DBs never crash).
   - Supports single domain lookup (reusing `suffixCandidates` from `backend/src/lookup.ts`) and batched lookup (max 100 unique domains per request, parameterized SQL chunks).
2. `backend/src/v2/lookupV2.ts` — `GET /v2/lookup?domain=<host>&context=<consumer_free|paid_personal|business_team|api_sdk>`:
   - Validates domain and context (defaults to `consumer_free`).
   - Returns `LookupV2Response` (`{ tool, evaluation }`) using deterministic `evaluateContext()` logic matching `packages/core/src/evaluate.ts`.
   - Public, keyless, CORS-enabled (`withCors`), `Cache-Control: public, max-age=300`.
3. `backend/src/v2/auditV2.ts` — `POST /v2/audit`:
   - Body cap 32,768 bytes, max 100 domains, validates `context`, `preset`, and optional `rules`.
   - Evaluates all known + unknown domains deterministically via `evaluatePolicyRules()` logic and returns `AuditV2Response` with `catalog_snapshot_date`.
   - Public, keyless, CORS-enabled.
4. `backend/src/v2/registryV2.ts` — `GET /v2/registry`:
   - Serves the versioned `RegistryDocument` JSON (importing from `packages/core/src/registry.ts` or bundled mirror kept strictly in sync with `RegistryDocument` type), with `Cache-Control: public, max-age=3600` and `ETag`.
5. `backend/src/v2/changesV2.ts` — `GET /v2/changes?limit=<1..100>&domain=<optional>&since=<optional ISO>`:
   - Serves ONLY approved/published changes: reads `compliance_changelog JOIN tools` (excluding `not_ai_tool` noise unless requested) and, when optional `env.WATCHER_DB` is bound, runs a read-only `SELECT` against approved/published policy-watcher diff records (gracefully degrading if `WATCHER_DB` is absent or table missing). NEVER leaks pending/unreviewed diffs.
6. `backend/src/v2/jwks.ts` & `backend/src/v2/attestation.ts`:
   - `GET /.well-known/policypeek-jwks.json`: returns `JwksDocument` derived from `env.PBOM_SIGNING_PUBLIC_JWKS` (JSON array of `PublicEd25519Jwk`, plus optional rotation keys). Returns `{ keys: [] }` cleanly if unconfigured.
   - `POST /v2/attestations/sign`: **Pro API key required** (`resolveTier(request, env) === "paid"`, else `401/403` JSON error). Validates `AiPbomPayload` schema + size cap (128 KB), signs via Web Crypto Ed25519 using `env.PBOM_SIGNING_PRIVATE_JWK` + `env.PBOM_SIGNING_KID`, returns `SignAttestationResponse` (`{ document }`). Fails closed with `503 signing_not_configured` if secret is absent.
7. Wire routes + `OPTIONS` CORS preflight cleanly in `backend/src/index.ts`, adding optional `WATCHER_DB?: D1Database`, `PBOM_SIGNING_PRIVATE_JWK?: string`, `PBOM_SIGNING_KID?: string`, `PBOM_SIGNING_PUBLIC_JWKS?: string` to `Env`.
8. Comprehensive Vitest test suite (`backend/src/v2/*.test.ts`) running against real local SQLite (`backend/schema.sql`), testing:
   - `/v2/lookup` across all 4 usage contexts (including missing tier_facts fallback, shared domains, 404, 400).
   - `/v2/audit` batch limits, payload cap, presets, custom allow/deny overrides, unknown domains.
   - `/v2/changes` approved-only filtering + missing `WATCHER_DB` graceful degradation.
   - `/.well-known/policypeek-jwks.json` + `POST /v2/attestations/sign` (free key rejected, paid key signs with ephemeral Ed25519 JWK, offline verification succeeds, tampered payload fails).

VERIFICATION BEFORE FINISHING:
- Run `npm test` and `npx tsc --noEmit --noUnusedLocals --noUnusedParameters -p .` inside `backend/`.
- Confirm `git diff --stat` touches ONLY Track A files and zero tests fail.
```

---

### Track B Prompt — 87-Tool Fingerprint Registry & Verified Top-API `tool_tier_facts` (`data-updates/` + `packages/core/src/registry/`)

> Copy-paste into Claude Code in `../policypeek-worktrees/track-b-data`:

```text
You are Track B (Catalog Fingerprint Registry & Verified Tier Facts) in the PolicyPeek Privacy-as-Code 12-hour sprint.
Read `CLAUDE.md`, `.agent/rules/policypeek-core.md`, `docs/PRIVACY_AS_CODE_BLUEPRINT.md`, `frontend/data/tools.json`, `backend/migrations/2026-12-24-add-tool-tier-facts.sql`, and `data-updates/2026-11-30-structured-facts/` first to follow exact existing data-update package conventions.

STRICT BOUNDARIES:
- Only create/modify:
  - `packages/core/src/registry/catalog-fingerprints.json`
  - `packages/core/src/registry/index.ts`
  - `packages/core/test/registry.test.ts`
  - `data-updates/2026-12-24-tier-facts/` (`apply.sql`, `verify.sql`, `rollback.sql`, `README.md`, `sources.mjs`)
  - `scripts/generate-registry-snapshot.mjs`
- NEVER edit `packages/core/src/{types,evaluate,pbom,crypto}.ts`, `backend/src/**`, `frontend/**`, or `extension/**`.
- NEVER fabricate a legal claim, URL, or quote. Every non-`'unclear'` `tool_tier_facts` value MUST have a real verbatim vendor quote, `https://` URL, and `YYYY-MM-DD` date grounded either in existing repo evidence (`data-updates/`, `frontend/data/tools.json`, `research/`) or directly verified official vendor legal pages. When uncertain, set `'unclear'`.
- NEVER run `wrangler d1 execute --remote`.

DELIVERABLES:
1. **Complete 87-Tool Deterministic Fingerprint Registry (`packages/core/src/registry/catalog-fingerprints.json`):**
   - Read every AI tool in `frontend/data/tools.json` (exclude `not_ai_tool` entries).
   - For EVERY catalog tool, create an accurate `FingerprintEntry` with:
     - `domain`, `name`, `category` (standardized category slugs: `llm-api`, `coding-assistant`, `design-media`, `audio-voice`, `productivity-saas`, `search-research`, `automation-agents`, `developer-platform`, `translation`, `writing-marketing`, `meetings-notes`, `security-data`).
     - Real, verified `npm`, `pypi`, `go`, `cargo`, `rubygems`, `composer` official/popular SDK package names (only include real packages — no hallucinated package names!).
     - Real `env_keys` (e.g., `OPENAI_API_KEY`, `ANTHROPIC_API_KEY`, `GEMINI_API_KEY`, `DEEPSEEK_API_KEY`, `GROQ_API_KEY`, `MISTRAL_API_KEY`, `COHERE_API_KEY`, `REPLICATE_API_TOKEN`, `ELEVENLABS_API_KEY`, `PERPLEXITY_API_KEY`, `SUPABASE_URL`, `VERCEL_TOKEN`, `FIRECRAWL_API_KEY`, etc.).
     - Real `api_hosts` (`api.openai.com`, `api.anthropic.com`, `generativelanguage.googleapis.com`, etc.).
     - Real `mcp_servers` (official and widely used MCP server packages/URLs for tools that have them).
   - `packages/core/src/registry/index.ts` exporting `CATALOG_REGISTRY` (`RegistryDocument`) + validation helper `validateRegistry(doc, catalogDomains)`.
   - `packages/core/test/registry.test.ts` asserting:
     - Every entry's `domain` exists in `frontend/data/tools.json`.
     - Zero duplicate domains, zero conflicting package/env/host ownership across two different domains (or documented explicit precedence).
     - All rated catalog tools are represented.
2. **Guarded `tool_tier_facts` Data Package (`data-updates/2026-12-24-tier-facts/`):**
   - Research and verify official `api_sdk` and `business_team` privacy/training/retention/DPA/EU-residency terms for the **top 15–20 developer AI APIs** in `frontend/data/tools.json` (e.g., `openai.com`, `claude.com`, `deepl.com`, `elevenlabs.io`, `mistral.ai`, `cohere.com`, `perplexity.ai`, `groq.com`, `together.ai`, `replicate.com`, `cursor.com`, `windsurf.com`, `github.com`, `jetbrains.com`, `supabase.com`, `notion.com`, `figma.com`, `zapier.com`, `deepseek.com`, `runwayml.com` — include ONLY those present in `frontend/data/tools.json` whose terms you verify directly from repo evidence or official vendor pages).
   - Build `sources.mjs` as the single declarative source (with mandatory verbatim `quote`, `url[]`, `checked`, `origin` per non-unclear field) + generator producing:
     - `apply.sql`: idempotent `INSERT ... ON CONFLICT(tool_id, tier) DO UPDATE`, wrapped safely using `SELECT id FROM tools WHERE domain = '...'` (never hardcoded integer IDs!).
     - `verify.sql`: read-only integrity checks (`tier_rows`, `unsourced_claims = 0`, `invalid_json = 0`, `broken_urls = 0`).
     - `rollback.sql`: deletes only rows seeded by this package.
     - `README.md`: human review summary table showing every seeded tool, tier, status diff vs consumer baseline, and source URLs.
3. **`scripts/generate-registry-snapshot.mjs`:**
   - Validates `catalog-fingerprints.json` against `frontend/data/tools.json` and emits clean static snapshots (compact domain-list JSON for Extension v2 + full registry JSON for offline CLI/MCP).

VERIFICATION BEFORE FINISHING:
- Run `node --test packages/core/test/core.test.ts packages/core/test/registry.test.ts`.
- Test `apply.sql` + `verify.sql` + idempotency (apply twice!) + `rollback.sql` against a throwaway local SQLite DB initialized from `backend/schema.sql` seeded with all domains from `frontend/data/tools.json`.
- Confirm zero unverified claims and clean `git diff --stat`.
```

---

### Track C Prompt — Remote Streamable HTTP & Local Stdio MCP Servers (`packages/mcp` + `workers/mcp-server`)

> Copy-paste into Claude Code in `../policypeek-worktrees/track-c-mcp`:

```text
You are Track C (PolicyPeek MCP Server Suite — Remote Cloudflare Worker + Local Stdio CLI) in the PolicyPeek Privacy-as-Code 12-hour sprint.
Read `CLAUDE.md`, `.agent/rules/policypeek-core.md`, `docs/PRIVACY_AS_CODE_BLUEPRINT.md`, `packages/core/src/index.ts`, and `workers/policy-watcher/wrangler.jsonc` first.

STRICT BOUNDARIES:
- Only create/modify files under `packages/mcp/**` and `workers/mcp-server/**`.
- NEVER edit `backend/**`, `frontend/**`, `extension/**`, `packages/core/**`, or `packages/cli/**`.
- NEVER run `wrangler deploy` or `wrangler secret`.

DELIVERABLES:
1. **`packages/mcp` (`@policypeek/mcp`):**
   - Uses the official `@modelcontextprotocol/sdk` (Streamable HTTP + Stdio transports) and imports contracts/evaluators from `@policypeek/core` (relative path `../core/src/index.ts` or workspace link, bundled cleanly with `esbuild`/`tsup` for publishable `dist/`).
   - Shared server factory `createPolicyPeekMcpServer(adapter)` implementing the full **Privacy Oracle** surface:
     - **8 Core Tools (+1 local-only tool = 9 total):**
       1. `lookup_tool` — accepts domain, product name, npm/PyPI package name, env var key, or MCP server ID + optional `context` (`consumer_free | paid_personal | business_team | api_sdk`). Returns deterministic verdict, tier evaluation, verbatim evidence quotes, opt-out URL, and source citations.
       2. `audit_stack` — accepts array of domains/packages/MCP servers + `context` + optional `preset` (`strict-gdpr | api-zero-training | startup-default`) + custom rules. Returns full deterministic `PolicyEvaluationResult` + AI-PBOM v1 JSON.
       3. `compare_tools` — compares 2–6 tools side-by-side in a given `context` across training default, opt-out, ZDR, retention, DPA, and EU residency.
       4. `get_opt_out_guide` — returns exact opt-out availability by plan, step-by-step method, and direct vendor opt-out URL.
       5. `search_safe_alternatives` — given a risky domain or category, returns `compliant` (or ZDR-verified) catalog alternatives in the same category with citations.
       6. `get_policy_changes` — queries `/v2/changes` (or static fallback) for recent approved policy wording/verdict changes, filterable by domain or timeframe.
       7. `submit_tool_check` — submits an unrated domain + official policy URL to `POST /v1/check`, respecting PolicyPeek's rate limits and clearly reporting pending/queued status (never fabricating a verdict).
       8. `issue_pbom_attestation` — calls `POST /v2/attestations/sign` with caller's Pro API key (`POLICYPEEK_API_KEY` or request `Authorization: Bearer` / `X-Api-Key`) to return a cryptographically signed Ed25519 AI-PBOM document; gracefully returns an actionable upgrade hint if called without a Pro key.
       9. `scan_local_repo` (**local stdio mode ONLY**, never exposed on remote Worker!) — scans a local directory's manifests (`package.json`, `requirements.txt`, `pyproject.toml`, `go.mod`, `Cargo.toml`), `.env.example`/`.env.template` key names only (NEVER reads secret values!), and MCP configs (`.mcp.json`, `.cursor/mcp.json`, `.vscode/mcp.json`), runs `audit_stack`, and returns structured findings + remediation.
     - **3 MCP Resources:**
       - `policypeek://catalog/summary` (live/cached catalog counts & methodology summary)
       - `policypeek://tool/{domain}` (full JSON facts + citations for a tool)
       - `policypeek://registry/fingerprints` (SDK/env/MCP fingerprint registry)
     - **2 MCP Prompts:**
       - `audit-before-installing` (pre-install privacy gate prompt for coding agents evaluating a new AI SDK or MCP server)
       - `generate-ai-privacy-disclosure` (generates an evidence-cited `AI-PRIVACY.md` subprocessor disclosure for a repo)
   - Local stdio binary (`packages/mcp/src/cli.ts` -> `bin: { "policypeek-mcp": "./dist/cli.js" }`): supports `--api-base`, `--offline` (bundled catalog snapshot fallback), `--read-only`, and `POLICYPEEK_API_KEY`.
2. **`workers/mcp-server` (`policypeek-mcp-server` Cloudflare Worker):**
   - Exposes Streamable HTTP MCP at `POST /mcp`, `GET /mcp`, `DELETE /mcp` (stateless Web Standard transport so it scales effortlessly on Workers!) plus `GET /health` and `GET /.well-known/mcp.json` discovery card.
   - Calls `api.getpolicypeek.com` (configurable via `API_BASE_URL` env var) with edge caching (`caches.default`) on read-only catalog/lookup/registry requests so public agent traffic is fast and cheap.
   - Passes through optional `X-Api-Key` / `Authorization: Bearer` headers for Pro features (`issue_pbom_attestation`, higher rate limits), without storing or logging keys.
   - Strict CORS, security headers, per-request JSON size cap, and clean `wrangler.jsonc` configured for dev + production (`mcp.getpolicypeek.com` route commented for Elliot's deploy sign-off).
3. **Tests & Packaging:**
   - Full Vitest suite covering all 9 MCP tools, 3 resources, 2 prompts, stdio transport, Worker HTTP transport, Pro key gating, offline fallback, and zero-secret enforcement in `scan_local_repo`.
   - Build + `npm pack --dry-run` verification in `packages/mcp`.

VERIFICATION BEFORE FINISHING:
- Run all unit/integration tests and typechecks in both `packages/mcp` and `workers/mcp-server`.
- Confirm zero secret leaks, clean `dist/` bundle, and clean `git diff --stat`.
```

---

### Track D Prompt — Privacy-as-Code CLI (`packages/cli`, `npx policypeek`)

> Copy-paste into Claude Code in `../policypeek-worktrees/track-d-cli`:

```text
You are Track D (Privacy-as-Code CLI — `npx policypeek`) in the PolicyPeek Privacy-as-Code 12-hour sprint.
Read `CLAUDE.md`, `.agent/rules/policypeek-core.md`, `docs/PRIVACY_AS_CODE_BLUEPRINT.md`, and `packages/core/src/index.ts` first.

STRICT BOUNDARIES:
- Only create/modify files under `packages/cli/**`.
- NEVER edit `backend/**`, `frontend/**`, `extension/**`, `packages/core/**`, `packages/mcp/**`, or `action/**`.
- NEVER read, store, print, or transmit `.env` secret values — parse KEY NAMES ONLY before `=`.
- NEVER upload source code to PolicyPeek — only normalized vendor domains are queried (and `--offline` runs 100% locally!).

DELIVERABLES (`packages/cli`, npm package name `policypeek`, bin `policypeek`):
1. **Deep Zero-Secret Deterministic Scanner (`packages/cli/src/scanner/`):**
   - Respects `.gitignore`, `node_modules`, `.git`, `dist`, `build`, `vendor`, plus `policypeek.json` `ignore_paths`.
   - **Manifest parsers:**
     - `package.json` (`dependencies`, `devDependencies`, `peerDependencies`, `optionalDependencies`)
     - `requirements.txt` & `pyproject.toml` (PEP 621 + Poetry + uv dependencies)
     - `go.mod` (`require` blocks)
     - `Cargo.toml` (`[dependencies]` / `[dev-dependencies]`)
     - `Gemfile` & `composer.json`
   - **Env template & config key-name scanner:** `.env.example`, `.env.template`, `.env.sample`, `docker-compose.yml`/`compose.yaml`, `wrangler.toml`/`wrangler.jsonc` — extracts variable NAMES ONLY (explicit unit test proving values like `OPENAI_API_KEY=super-secret-123` NEVER appear anywhere in memory output, JSON, logs, or network calls!).
   - **AI IDE & MCP config scanner:** `.mcp.json`, `mcp.json`, `.cursor/mcp.json`, `.vscode/mcp.json`, `claude_desktop_config.json`, `.windsurf/mcp.json` — detects MCP server packages, `npx` args, and remote MCP URLs.
   - **Static API host scanner:** fast regex scan over `.ts`, `.js`, `.mjs`, `.py`, `.go`, `.rs`, `.rb`, `.php` (capped per-file size e.g. 256 KB) matching known `api_hosts` from the fingerprint registry with exact file path and line numbers.
2. **CLI Commands (`packages/cli/src/commands/`):**
   - `policypeek scan [dir]`
     - Flags: `--config <path>`, `--context <api_sdk|consumer_free|paid_personal|business_team>`, `--preset <strict-gdpr|api-zero-training|startup-default>`, `--format <pretty|json|pbom|sarif|markdown>`, `--out <file>`, `--offline`, `--api-base <url>`, `--api-key <key>` (or `POLICYPEEK_API_KEY`), `--sign` (requests Ed25519 attestation via `/v2/attestations/sign` when Pro key is set), `--no-fail`.
     - Exit codes: `0` = passed, `1` = policy violations failed, `2` = CLI/config/network error.
   - `policypeek init`
     - Interactive wizard (with `--yes` / `--preset` non-interactive flags for CI/tests) that runs an initial scan, lets the user pick a context + preset, writes a documented `policypeek.json`, and optionally generates a `.github/workflows/policypeek.yml` snippet.
   - `policypeek lookup <domain-or-package>`
     - Resolves either a domain (`openai.com`) or SDK package (`@anthropic-ai/sdk`) via API v2 (or `--offline`), printing Consumer vs. API tier breakdown, opt-out URL, DPA/ZDR/EU residency facts, and evidence URLs.
   - `policypeek verify <pbom.json>`
     - Offline/JWKS cryptographic Ed25519 verification using `@policypeek/core::verifyPbomWithJwks`. Supports `--jwks <local-file>` or fetching `/.well-known/policypeek-jwks.json`. Prints kid, issuer, issued_at, SHA-256 digest, and PASS/FAIL exit code.
   - `policypeek report [dir]`
     - Generates a clean, client-ready **`AI-PRIVACY.md`** disclosure document (table of detected AI vendors, effective API/business verdicts, opt-out/DPA links, last-verified dates, PolicyPeek README shields, and "not legal advice" disclaimer) with `--out AI-PRIVACY.md` and `--check` (fails if existing `AI-PRIVACY.md` is stale!).
3. **Output Renderers (`packages/cli/src/formatters/`):**
   - Pretty ANSI terminal reporter (auto-disables color when `NO_COLOR` or non-TTY) with clear badge colors, tier diff callouts, and remediation URLs.
   - **SARIF 2.1.0** generator (valid for GitHub Code Scanning, mapping each violation to its exact manifest/config file path + line number!).
   - **AI-PBOM v1** JSON output (`buildAiPbomV1`).
   - **Markdown / `AI-PRIVACY.md`** renderer.
4. **Bundling & Tests:**
   - Bundle to clean standalone ESM (`dist/cli.js` with `#!/usr/bin/env node` + `dist/index.js` programmatic API) via `esbuild` or `tsup` so Track E's GitHub Action can consume the scanner cleanly too.
   - Comprehensive test suite with realistic multi-language fixture repos (Node + Python + Go + `.mcp.json` + `.env.example`), asserting zero secret leakage, SARIF 2.1.0 schema validity, `--offline` determinism, `verify` Ed25519 pass/tamper fail, `report --check`, and `npm pack --dry-run`.

VERIFICATION BEFORE FINISHING:
- Run `npm run build`, `npm test`, typecheck, and `npm pack --dry-run` inside `packages/cli`.
- Confirm clean `git diff --stat`.
```

---

### Track E Prompt — GitHub Action & Release Packaging (`action/` + `.github/workflows/`)

> Copy-paste into Claude Code in `../policypeek-worktrees/track-e-action`:

```text
You are Track E (GitHub Action & Tag-Gated Release Automation) in the PolicyPeek Privacy-as-Code 12-hour sprint.
Read `CLAUDE.md`, `.agent/rules/policypeek-core.md`, `docs/PRIVACY_AS_CODE_BLUEPRINT.md`, and `packages/core/src/index.ts` first.

STRICT BOUNDARIES:
- Only create/modify files under `action/**`, `.github/workflows/publish-packages.yml`, and `.github/workflows/pac-ci.yml`.
- NEVER edit `backend/**`, `frontend/**`, `extension/**`, or `packages/**`.
- Release workflow MUST NEVER auto-publish on branch push — ONLY trigger on explicit `v*` git tags (or manual `workflow_dispatch` with `dry_run: true` default).

DELIVERABLES:
1. **GitHub Action (`action/action.yml` + `action/src/` + bundled `action/dist/index.js`):**
   - Designed to run directly as `uses: BuiltByInk/PolicyPeek/action@main` (Node 22 runtime: `using: "node22"`, `main: "dist/index.js"`).
   - Inputs:
     - `path` (default `.`), `config` (default `policypeek.json`), `context` (default `api_sdk`), `preset` (default `api-zero-training`), `fail-on-violation` (default `true`), `comment-on-pr` (default `true`), `sarif-file` (default `policypeek.sarif`), `pbom-file` (default `ai-pbom.json`), `offline` (default `false`), `api-base` (default `https://api.getpolicypeek.com`), `api-key` (optional Pro secret), `sign-pbom` (default `false`), `github-token` (default `${{ github.token }}`).
   - Outputs: `passed`, `vendor-count`, `violation-count`, `sarif-path`, `pbom-path`, `new-vendors-json`.
   - **PR Diff Intelligence:**
     - Detects AI vendors across the working tree (implementing lightweight zero-secret manifest/env-key/MCP/host scanning using `@policypeek/core` so `action/` is self-contained and has zero build-time race with Track D; Phase 2 can optionally unify scanner imports).
     - On `pull_request` events, computes which AI vendors were **newly introduced in this PR** vs. base ref (using git base diff or changed files list) and highlights them prominently!
   - **Sticky PR Comment:**
     - Posts or updates a single sticky comment (identified by `<!-- policypeek-privacy-gate -->`) containing:
       - Pass/Fail banner + PolicyPeek summary counts
       - "New AI vendors introduced in this PR" highlight section
       - Clean Markdown table: Vendor, Effective Tier Verdict Badge, Baseline Diff, Opt-Out / DPA Links, Evidence Source, Detected In (`file:line`)
       - Actionable remediation steps + "Not legal advice" disclaimer.
   - **SARIF 2.1.0 & AI-PBOM v1 Outputs:**
     - Writes valid `policypeek.sarif` (ready for `github/codeql-action/upload-sarif@v3`) and `ai-pbom.json` (signed via `/v2/attestations/sign` if `sign-pbom: true` + `api-key` set).
   - **Bundled `action/dist/index.js`:** compiled via `esbuild` with zero runtime `node_modules` needed at Action runtime.
   - **Comprehensive Tests (`action/test/`):** mocked GitHub REST API (create comment, update existing sticky comment, PR diff highlighting), SARIF validity, AI-PBOM generation, fail/pass gate exit behavior, and zero-secret leakage test.
   - **`action/README.md`:** copy-pasteable workflow examples (Quick Start, Strict GDPR + SARIF Code Scanning, Signed AI-PBOM Artifact).
2. **CI Workflow (`.github/workflows/pac-ci.yml`):**
   - Runs on `pull_request` and `push` to `main`: tests `packages/core`, `packages/cli`, `packages/mcp`, `workers/mcp-server`, `action/`, plus `node scripts/predeploy-check.mjs --warn`.
3. **Tag-Gated Release Workflow (`.github/workflows/publish-packages.yml`):**
   - Triggers ONLY on `push: tags: ["v*"]` or `workflow_dispatch` (with `dry_run` boolean defaulting to `true`).
   - Builds, tests, verifies `npm pack`, and publishes `@policypeek/core`, `policypeek`, and `@policypeek/mcp` with `--provenance` when `dry_run == false`.

VERIFICATION BEFORE FINISHING:
- Run `npm run build` and `npm test` inside `action/`, verify `action/dist/index.js` runs standalone, validate YAML syntax of both workflows.
- Confirm clean `git diff --stat`.
```

---

### Track F Prompt — Agent-Native Developer Hub, `/stack` AI-PBOM & Extension v2 (`frontend/` + `extension/`)

> Copy-paste into Claude Code in `../policypeek-worktrees/track-f-frontend-ext`:

```text
You are Track F (Agent-Native Developer Hub, `/stack` AI-PBOM Verifier & Browser Extension v2) in the PolicyPeek Privacy-as-Code 12-hour sprint.
Read `CLAUDE.md`, `.agent/rules/policypeek-core.md`, `docs/PRIVACY_AS_CODE_BLUEPRINT.md`, `frontend/src/pages/developers.astro`, `frontend/src/pages/stack.astro`, `frontend/src/pages/llms.txt.ts`, `frontend/public/openapi.json`, and `extension/` first.

STRICT BOUNDARIES:
- Only create/modify files under `frontend/**` (NEVER hand-edit `frontend/data/tools.json`) and `extension/**`.
- Preserve PolicyPeek's static-first Astro architecture (zero live API calls at build time!), exact badge colors/labels (`frontend/src/verdicts.ts`), and honest "not legal advice" copy.
- Preserve Extension zero-telemetry privacy posture: NEVER request `<all_urls>` and NEVER send browsing history on page load.

DELIVERABLES:
1. **Revamped `/developers` Launchpad (`frontend/src/pages/developers.astro`):**
   - Transform the 19-line stub into a flagship developer & AI-agent landing page featuring:
     - **MCP Server 1-Click Setup Tabs** with copy buttons for: **Claude Code**, **Cursor**, **Windsurf**, **VS Code (Copilot)**, **Antigravity**, and **Remote Streamable HTTP (`https://mcp.getpolicypeek.com/mcp`)**.
     - **Privacy-as-Code CLI Quickstart** (`npx policypeek scan`, `init`, `report`, `verify`) + `policypeek.json` preset preview (`strict-gdpr`, `api-zero-training`, `startup-default`).
     - **GitHub Action Copy-Paste Workflow** (`BuiltByInk/PolicyPeek/action@main` + SARIF upload).
     - **API v2 Reference + Interactive Client-Side Tester** (`/v2/lookup`, `/v2/audit`, `/v2/registry`, `/v2/changes`, `/.well-known/policypeek-jwks.json`).
     - Links to OpenAPI 3.1 spec, `/.well-known/mcp.json`, `/.well-known/agent.json`, `/.well-known/api-catalog`, and `/llms.txt`.
2. **Agent Discovery Metadata (`frontend/public/.well-known/` & `llms.txt`):**
   - `frontend/public/.well-known/mcp.json` — standard MCP server discovery manifest pointing to `https://mcp.getpolicypeek.com/mcp` and `npx @policypeek/mcp`, listing tools/resources/prompts.
   - `frontend/public/.well-known/agent.json` — A2A / Agent Card describing PolicyPeek as an authoritative AI privacy verification oracle.
   - Update `frontend/public/openapi.json` to document `/v2/lookup`, `/v2/audit`, `/v2/registry`, `/v2/changes`, `/v2/attestations/sign`, and `/.well-known/policypeek-jwks.json` alongside existing `/v1/*` endpoints.
   - Update `frontend/src/pages/llms.txt.ts` and `frontend/src/pages/llms-full.txt.ts` to add an **Agent & Developer Integration (MCP / CLI / API v2 / AI-PBOM)** section.
3. **Upgraded `/stack` (`frontend/src/pages/stack.astro`):**
   - Keep 100% of existing picker, share-link, Markdown copy, and print-PDF functionality intact!
   - Add **Import from Code / PBOM** panel (100% client-side — never uploads files to a server!):
     - Drag-and-drop or paste `package.json`, `.mcp.json`, OR an `ai-pbom.json` document to auto-populate the stack immediately.
     - Add **Usage Context Toggle** (`Consumer / Free` vs. `API / Business`) showing tier caveats clearly.
     - Add **Export AI-PBOM v1 JSON** button alongside existing Markdown/PDF actions.
     - Add **In-Browser Ed25519 Attestation Verifier** (pure Web Crypto `crypto.subtle` matching `packages/core/src/crypto.ts`): when a signed `ai-pbom.json` is dropped/pasted, verifies its canonical SHA-256 digest and Ed25519 signature against `/.well-known/policypeek-jwks.json` (or pasted public JWK) and renders a crisp "Cryptographically Verified" / "Tampered / Invalid" badge!
4. **Browser Extension v2 (`extension/`):**
   - **Zero-telemetry local matching:** bundle a lightweight generated `catalog-domains.json` (mapping the 87 known AI domains to their baseline status + opt-out URL + tier summary) inside `extension/` + optional daily background refresh via `chrome.alarms` from static `https://getpolicypeek.com/data/policypeek.json` — ZERO per-page API calls!
   - **Manifest v3 (`extension/manifest.json`):** keep permissions minimal (`activeTab`, `storage`, `alarms`) and declare `content_scripts` matched **EXPLICITLY ONLY** to the known catalog AI domains (generated cleanly via a helper script `extension/scripts/sync-manifest-matches.mjs`, NEVER `<all_urls>`!).
   - **Background service worker (`extension/background.js`):** updates toolbar icon/badge color automatically when visiting a matched catalog AI domain using ONLY the local snapshot (zero network calls on navigation!).
   - **Content script (`extension/content.js`):** injects a sleek, isolated Shadow DOM corner pill on matched AI domains showing the PolicyPeek badge, with 1-click expand for Consumer vs. API split, 1-click opt-out link, and permanent per-domain "Dismiss" button (persisted in `chrome.storage.local`).
   - **Upgraded Popup (`extension/popup.html`, `extension/popup.js`, `extension/popup.css`):** adds Consumer vs. API/Business tier tab, verbatim evidence quote + source link, 1-click opt-out button, "Copy MCP / CLI lookup snippet", and "Open in `/stack`" link. Keep existing "Check this site" (`/v1/check`) flow working seamlessly for uncatalogued domains!
   - Update/add automated tests under `frontend/tests/` and `extension/tests/`.

VERIFICATION BEFORE FINISHING:
- Run `npm run build` and existing tests inside `frontend/`.
- Run extension tests and verify `extension/manifest.json` has ZERO `<all_urls>` or `*://*/*` patterns.
- Confirm clean `git diff --stat` and zero edits to `frontend/data/tools.json`.
```

---

### Phase 2 Prompt — Integrator, Cross-Package Verification & Security Auditor

> Copy-paste into Claude Code AFTER Tracks A–F finish and pass their individual tests:

```text
You are the Phase 2 Integrator & Security Auditor for the PolicyPeek Privacy-as-Code release.
Read `CLAUDE.md`, `.agent/rules/policypeek-core.md`, `SECURITY.md`, and `docs/PRIVACY_AS_CODE_BLUEPRINT.md`.

JOB:
1. Create branch `feat/privacy-as-code-release` from `feat/privacy-as-code-foundation`.
2. Merge the 6 track branches in exact dependency order:
   `feat/pac-track-b-data-registry` -> `feat/pac-track-a-backend` -> `feat/pac-track-c-mcp` -> `feat/pac-track-d-cli` -> `feat/pac-track-e-action` -> `feat/pac-track-f-frontend-ext`.
3. Wire Track B's complete 87-tool `catalog-fingerprints.json` cleanly as the default registry across `packages/core/src/index.ts`, Track A (`/v2/registry`), Track C (MCP), Track D (CLI `--offline`), Track E (Action), and Track F (`/stack` importer + `extension/catalog-domains.json`).
4. Run EVERY test & build gate:
   - `packages/core`: `npm test` + `npm run typecheck`
   - `backend/`: `npm test` + `npx tsc --noEmit --noUnusedLocals --noUnusedParameters -p .`
   - `packages/mcp` & `workers/mcp-server`: `npm run build` + `npm test` + `npm pack --dry-run`
   - `packages/cli`: `npm run build` + `npm test` + `npm pack --dry-run`
   - `action/`: `npm run build` + `npm test`
   - `frontend/`: `npm run build` + tests
   - `extension/`: tests + manifest permission audit
   - Local SQLite test of `backend/migrations/2026-12-24-add-tool-tier-facts.sql` + `data-updates/2026-12-24-tier-facts/{apply,verify,rollback}.sql` + `backend/rollbacks/2026-12-24-add-tool-tier-facts.rollback.sql`.
   - Root pre-deploy gate: `node scripts/predeploy-check.mjs --warn` (must have ZERO failures!).
5. Perform a mandatory **Security & Honesty Audit** (`security/2026-12-24-privacy-as-code-audit.md`):
   - Confirm `backend/src/rules.ts` and `backend/src/autoPublish.ts` have ZERO diff vs `main`.
   - Confirm CLI, Action, and Local MCP NEVER read/log/transmit `.env` secret values.
   - Confirm Extension v2 has ZERO `<all_urls>` / `*://*/*` permissions and ZERO per-navigation network telemetry.
   - Confirm `/v2/attestations/sign` strictly enforces paid API key, size cap, and Ed25519 verification fails on 1-byte tamper.
   - Confirm `/v2/changes` NEVER leaks unapproved/pending policy-watcher diffs.
   - Confirm EVERY non-unclear row in `data-updates/2026-12-24-tier-facts/apply.sql` has a verbatim quote, `https://` URL, and `YYYY-MM-DD` date.
6. Write `DEPLOY_RUNBOOK_2026-12-24_PRIVACY_AS_CODE.md` listing the exact human-approved release steps for Elliot (apply D1 migration -> apply guarded `data-updates/2026-12-24-tier-facts` -> generate & set `PBOM_SIGNING_PRIVATE_JWK` / `PBOM_SIGNING_KID` / `PBOM_SIGNING_PUBLIC_JWKS` secrets -> deploy `policypeek-backend` -> deploy `policypeek-mcp-server` -> `refresh-site.mjs --deploy` -> tag `v0.1.0` for npm publish).
   - STOP before any live Cloudflare, D1, or npm publish command!
```

---

## 6. Post-Sprint Human Release Gate (Elliot Only — Never Run by Agents)

1. Review Phase 2 Security Audit (`security/2026-12-24-privacy-as-code-audit.md`) and `data-updates/2026-12-24-tier-facts/README.md`.
2. Apply `backend/migrations/2026-12-24-add-tool-tier-facts.sql` to production D1 (`PolicyPeek`).
3. Apply `data-updates/2026-12-24-tier-facts/apply.sql` and verify with `verify.sql`.
4. Provision production Ed25519 keypair (`PBOM_SIGNING_PRIVATE_JWK`, `PBOM_SIGNING_KID`, `PBOM_SIGNING_PUBLIC_JWKS`) via `wrangler secret put`.
5. Deploy `policypeek-backend`, deploy `policypeek-mcp-server` (`mcp.getpolicypeek.com`), and run `node scripts/refresh-site.mjs --deploy`.
6. Tag `v0.1.0` to publish `@policypeek/core`, `policypeek`, and `@policypeek/mcp` via `.github/workflows/publish-packages.yml`, and submit Extension v2 to Chrome Web Store / Firefox Add-ons.

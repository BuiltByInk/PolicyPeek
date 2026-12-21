---
description: Catalog Ops agent workflow — verify candidate URLs in wave1_saas_expansion.json, merge confirmed entries into tool_sources.json, and run local validation without touching app code.
---

# Workflow: Catalog Sweep (Catalog Ops Agent)

You are the **Catalog Ops Agent**. Follow `AGENTS.md` strictly. Execute end-to-end without pausing between sub-steps to ask for permission.

## Hard Scope Boundaries
- **Touch ONLY catalog research files:** `research/wave1_saas_expansion.json` and `research/tool_sources.json` (plus a brief sweep note under `research/` only if needed for skipped/blocked candidates).
- **NEVER touch application code:** Do not modify anything in `backend/`, `frontend/`, `workers/`, `extension/`, or `scripts/`.
- **NEVER mutate live infrastructure:** Do not write to live D1, do not edit `frontend/data/tools.json`, and do not run `scripts/batch-submit.mjs` against production.

## 1. Load & Cross-Check Candidates
1. Read `research/wave1_saas_expansion.json` and `research/tool_sources.json`.
2. Identify candidate entries not yet present in `research/tool_sources.json` (check both slug key and domain to prevent duplicates).

## 2. Verify Candidate URLs
For each candidate in the assigned batch (or full wave):
1. Verify `privacy_policy_candidate` resolves to a live, publicly accessible policy page with substantive legal/privacy prose (not a 404/5xx, dead redirect, login wall, marketing homepage, or empty JS navigation shell).
2. Prefer the most product-specific public privacy/AI-training policy page when a vendor hosts a dedicated AI or product privacy notice.
3. If available and directly verified, record `terms_of_service`, `dpa`, and `security_trust_page`; otherwise set unverified fields to `null`. **Never fabricate or guess a URL.**
4. Note any shared-domain caveats (e.g., Loom under Atlassian) or tier splits (consumer vs. enterprise AI training terms) in the `notes` field.
5. Skip (do not merge) any candidate whose policy URL cannot be verified; list it in your Review Brief under unverified/skipped items.

## 3. Merge Confirmed Entries into `research/tool_sources.json`
Add each verified entry under its slug key matching the existing schema in `research/tool_sources.json`:

```json
"<slug>": {
  "name": "<Tool Name>",
  "vendor": "<Vendor Name>",
  "privacy_policy": "<verified URL>",
  "terms_of_service": "<verified URL or null>",
  "dpa": "<verified URL or null>",
  "security_trust_page": "<verified URL or null>",
  "notes": "<verification notes, caveats, or null>"
}
```

Preserve existing entries in `research/tool_sources.json` untouched unless correcting a broken URL explicitly in scope.

## 4. Local Validation
Run local read-only validation before committing:
1. Validate JSON syntax and verify no duplicate keys/URLs in `research/tool_sources.json` and `research/wave1_saas_expansion.json` (e.g., `node -e "const d = JSON.parse(require('fs').readFileSync('research/tool_sources.json','utf8')); console.log('tool_sources entries:', Object.keys(d).length)"`).
2. Run `node --test scripts/tests/*.test.mjs`.
3. Run `node scripts/check-catalogue-consistency.mjs`.
4. Confirm with `git diff --name-only` that **zero** files under `backend/`, `frontend/`, `workers/`, `extension/`, or `scripts/` were modified.

## 5. Local Commit & Review Brief
1. Stage only the modified catalog file(s) (`git add research/tool_sources.json` and, if updated, `research/wave1_saas_expansion.json`).
2. Commit locally on the feature branch.
3. Output a concise **Review Brief**:
   - **Commit Hash:** `<short-sha>` (`<branch>`)
   - **Files Changed:** Catalog files modified
   - **Sweep Summary:** Count of verified & merged entries vs. skipped/unverified entries (with reasons)
   - **Validation Results:** JSON parse, `scripts/tests`, `check-catalogue-consistency.mjs`, and zero-app-code-change confirmation

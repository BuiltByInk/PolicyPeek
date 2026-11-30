# Structured policy facts, Phase 1 (30 Nov 2026)

**What:** I added a new D1 table, `tool_policy_facts`, with a migration and a rollback. Proposed values for 70 tools are in a CSV, with `apply.sql` not run. Tool pages get a "Policy facts" block, and tools.json gains `policy_facts`.

**Why:** Elliot asked for it directly (30 Nov 2026). He reviews the draft PR himself, so this note is a record. It does not ask for sign-off.

**Files:** `backend/migrations/2026-11-30-add-tool-policy-facts{,.rollback}.sql`, `backend/schema.sql`, `scripts/{policy-facts-lib,build-policy-facts,tools-json-rows,generate-tools-json}.mjs`, `data-updates/2026-11-30-structured-facts/`, `frontend/data/{tools,policy-facts-evidence}.json`, `frontend/src/{policyFacts,types}.ts`, `frontend/src/pages/tools/[...card].astro`, and the tests `policy-facts` and `generate-tools-json`.

**Risk:** Public-facing text is new. Every value is tied to a vendor quote that the build checks word for word. Nothing feeds `computeVerdict`. Schema change: the migration only adds a table.

**Undo:** Run the rollback migration and regenerate tools.json, or revert the PR.

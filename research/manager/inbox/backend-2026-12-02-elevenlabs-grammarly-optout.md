# ElevenLabs + Grammarly: opt_out_available NULL → 1 (impactful: catalogue data)

- **What:** `tools.opt_out_available` set to 1 on elevenlabs.io and grammarly.com (D1 SQL + tools.json). Nothing else changes; badges unchanged.
- **Why:** Elliot asked for a re-check of both after the consistency check (#105) flagged verdict vs flag. Both vendors' own pages describe a real opt-out (quotes in the README), so the flag was wrong, not the verdict.
- **Files:** data-updates/2026-12-02-elevenlabs-grammarly-optout/*, backend/rollbacks/data-updates/2026-12-02-elevenlabs-grammarly-optout.rollback.sql, frontend/data/tools.json, scripts/tests/optout-flag-recheck-2026-12-02.test.mjs.
- **Risk:** low. The flag isn't in the dataset or on pages; it only stops a future re-derivation flipping both cards to red.
- **Undo:** the guarded rollback, then revert the PR.
- **Status:** draft PR, Elliot's own request. Not merged, not run, not deployed.

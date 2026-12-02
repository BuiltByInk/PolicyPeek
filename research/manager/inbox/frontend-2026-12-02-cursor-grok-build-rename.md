# Cursor card renamed to "Grok Build desktop app (formerly Cursor)" (impactful: public name and title)

- **What:** display name and `<title>` for the cursor.com card, a `/tools/` search alias ("cursor"), and the name in D1 and the watcher's name snapshot. The URL stays /tools/cursor.com/. Verdict, summary, facts and sources are unchanged.
- **Why:** Elliot asked for it directly (2 Dec 2026). cursor.com's own banner says "Cursor is now Grok Build", and the vendor's announcement calls the editor "the Grok Build desktop app". The privacy policy and data-use pages are unchanged.
- **Files:** data-updates/2026-12-02-cursor-grok-build-rename/*, frontend/data/tools.json, frontend/src/{searchAliases.ts,toolOverrides.ts,pages/tools/index.astro}, the regenerated facts outputs, and the 2026-12-02 dataset snapshot (separate commit).
- **Risk:** the 2026-12-02 dataset snapshot is already live and gets rewritten (name only). That's Elliot's call; see the README.
- **Undo:** the guarded rollbacks named in the README, then revert the PR.
- **Status:** draft PR, Elliot's own request. Not merged, not run, not deployed.

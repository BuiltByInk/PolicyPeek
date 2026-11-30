# Public change history, Phase 2 (30 Nov 2026)

**What:** `/changes/` now shows the old and new wording side by side and the verdict before and after. There is a new Atom feed, and the RSS feed now carries the before/after text. Each tool page gets a "Policy history" section, which stays hidden until there is a published record. Watcher migration 0004 (with rollback) adds nullable columns and a `v_public_change_history` view to `change_log`. There is a read-only export script and an approve helper that only prints SQL.

**Why:** Elliot asked for it directly (30 Nov 2026). He reviews the draft PR himself.

**Risk:** New public-facing text. Nothing is shown unless Elliot has approved it (`approved_at` set by his publish step). The watcher's gate logic and its INSERTs are unchanged. policypeek-db is untouched.

**Undo:** Run `workers/policy-watcher/rollbacks/0004_public_change_history.rollback.sql` on policypeek-watcher and re-export, or revert the PR.

# Frontend: open dataset easier to cite, 1 Dec 2026 (PR only)

Requested by Elliot. Public-facing text on /data/ and llms.txt, so it goes through
the manager; Elliot reviews the PR before merge. No backend, no D1, no deploy.

**What.** /data/ gains a data dictionary (CSV + table with allowed values), dated
snapshots (/data/policypeek-YYYY-MM-DD.json|.csv, committed under
frontend/public/data/ by scripts/snapshot-dataset.mjs; latest URLs unchanged), a
dataset changelog built from git history (scripts/build-dataset-changelog.mjs),
a versioned suggested citation, and headline figures computed from the data.
Dataset JSON-LD gains version/datePublished; llms.txt gains a Data section.

**Version date** = latest last_verified_at / first-published date in the data,
never the build date. The snapshot script refuses to overwrite a published
snapshot whose content changed under the same date.

**Undo.** Revert the PR.

# Watcher: accept text/markdown (impactful: runtime behaviour)

- **What:** `workers/policy-watcher/src/watch.ts` adds `text/markdown` to `ACCEPTED_TYPES`; it maps to content kind `text` (normaliseText, no HTML parsing).
- **Why:** Tabnine's cited source `https://docs.tabnine.com/main/welcome/readme/privacy.md` is served as `text/markdown` and failed run-2026-11-30T14-15-23-973Z as `unsupported_content_type`.
- **Guards unchanged:** https-only, exact host pin + extra_hosts, per-hop robots.txt, 500 KB cap, 10 s timeout, thin-content check. `text/x-markdown` and every other type stay refused. Two new tests (markdown accepted as text; off-host redirect still refused for markdown).
- **Risk:** low. Markdown is plain text; nothing is rendered or executed.
- **Undo:** remove `"text/markdown"` from `ACCEPTED_TYPES` and the `contentKind` branch.
- **Status:** draft PR for Elliot's explicit approval (he asked for this option on 30 Nov 2026). Not deployed.

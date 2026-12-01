# New tools, batch 1 (1 Dec 2026)

Status: **approved list, not researched yet.** No apply.sql, rollback or watcher
targets until each vendor's own pages have been read (one fetch at a time, with
Elliot's approval). Nothing applied to D1.

Approved by Elliot on 1 Dec 2026. CapCut dropped; Perplexity, Claude and Poe were
already in the catalogue, so Elliot chose Synthesia for slot 10.

| # | Tool | Domain (to confirm) | Note |
|---|---|---|---|
| 1 | Canva Magic Studio | canva.com | |
| 2 | Grok | x.ai | own domain separate from x.com; confirm which policy covers Grok |
| 3 | Meta AI | meta.ai / meta.com | may resolve to Company-wide policy under the shared-domain rule |
| 4 | Character.AI | character.ai | |
| 5 | QuillBot | quillbot.com | |
| 6 | Gamma | gamma.app | |
| 7 | Adobe Firefly | adobe.com | may resolve to Company-wide policy under the shared-domain rule |
| 8 | Leonardo.Ai | leonardo.ai | |
| 9 | Descript | descript.com | |
| 10 | Synthesia | synthesia.io | |

Method per tool: vendor's own privacy policy / terms / AI-data page; exact quote;
source URL; plan rated (free/personal unless stated); last checked date; verdict
from the existing rules (`backend/src/rules.ts`). If the text doesn't say, the
card is "Policy unclear". Deliverables per batch: `apply.sql` (policypeek-db
`tools` + `tool_policy_facts`), a rollback in `backend/rollbacks/`,
`verify.sql`, and watcher targets (policypeek-watcher `watch_targets`, same
shape as `data-updates/2026-11-30-watcher-sources/watch-targets.sql`).

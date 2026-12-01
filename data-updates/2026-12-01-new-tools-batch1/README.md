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

## Research, 1 Dec 2026

No SQL yet. All three readable tools come out "Policy unclear", and 7 of the 10 couldn't be read from this session.

| Tool | Would be | Why | Source |
|---|---|---|---|
| Canva Magic Studio | Policy unclear | Personal accounts: use for AI depends on Privacy Settings, default not stated ("Canva won't use your user content to improve AI-powered features unless this is consistent with your Privacy Settings"). Business/Teams/Enterprise and Education content not used. | https://www.canva.com/trust/privacy/ ; https://www.canva.com/policies/ai-product-terms/ |
| Descript | Policy unclear (judgment call) | Lists "research and development purposes including training our artificial intelligence models"; the "Share Data with Descript" opt-out covers using Projects "to improve the Descript Service" but never says training, and the default isn't stated. Same gap as Mailchimp. | https://www.descript.com/privacy (last updated 14 Apr 2025) |
| Synthesia | Policy unclear | Privacy policy (effective 1 Oct 2026) doesn't say whether customer inputs/outputs train models; Avatar biometric data is used to fine-tune the user's own avatar. Terms page wouldn't load. | https://www.synthesia.io/legal/privacy-policy |

Not readable here (site refused the fetch, robots, or JavaScript-only page): Grok (x.ai), Meta AI (meta.ai), Character.AI, QuillBot, Gamma, Adobe Firefly, Leonardo.Ai.

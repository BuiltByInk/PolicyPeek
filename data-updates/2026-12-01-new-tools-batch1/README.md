# New tools, batch 1 (1 Dec 2026)

Status: **part 1 approved by Elliot on 2 Dec 2026, ready to apply (not applied). The other 7 are still in the batch, waiting on policy text or a desktop retry.** No apply.sql, rollback or watcher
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

## Part 1: Canva, Descript, Synthesia as "Policy unclear" (Elliot, 2 Dec 2026)

HELD: nothing applied to any D1. Run order once Elliot says yes:
1. `apply.sql` (policypeek-db) → `verify.sql` (every line prints ok)
2. `watch-targets.sql` (policypeek-watcher only)
3. Regenerate `frontend/data/tools.json`, then `scripts/first-published.mjs`, `scripts/build-dataset-changelog.mjs` and `scripts/snapshot-dataset.mjs` (once PR #91 is merged).

Rollbacks: `backend/rollbacks/data-updates/2026-12-01-new-tools-batch1.rollback.sql` (removes the 3 cards, their facts rows, and the changelog rows their insert wrote) and `workers/policy-watcher/rollbacks/2026-12-01-new-tools-batch1-watch-targets.rollback.sql`.

Each card's note says what the policy leaves out:
- **Canva:** whether personal accounts are opted in or out by default isn't stated.
- **Descript:** the opt-out covers Projects "used to improve the Descript Service", not training, and the default isn't stated.
- **Synthesia:** silent on whether inputs and outputs train its models.

All three cards: `trains_on_user_data` and `opt_out_available` NULL, `manual_override=1`, `auto_published=0`. Tested apply → second apply (no-op) → verify → rollback (foreign keys on), and watcher add → rollback, on local SQLite copies of both schemas.
**Check before approving:** check each quote word for word on the live page.

### 2 Dec 2026 update: facts and the after-apply patch

- **Facts rows** now come straight from the facts builder (`scripts/build-policy-facts.mjs`). For a "Policy unclear" card it forces every fact to unclear, with empty evidence, so the regenerated `tools.json` matches exactly. What each policy leaves out is stated in the card summary, plus a note in `facts.source.mjs`.
- **Held redirects:** `_redirects` still sends `/tools/descript.com/` and `/tools/synthesia.io/` to `/tools/` (old held list). The patch removes those lines and adds a test that a live card is never redirected away.

### Run order (Elliot)
1. policypeek-db: `apply.sql`, then `verify.sql`. Every line should print ok.
2. policypeek-watcher: `watch-targets.sql`.
3. Regenerate `frontend/data/tools.json` from D1. In the same PR: `git apply data-updates/2026-12-01-new-tools-batch1/after-apply-frontend.patch`, then `node scripts/build-policy-facts.mjs --write`, `node scripts/first-published.mjs`, `node scripts/build-dataset-changelog.mjs`, `node scripts/snapshot-dataset.mjs` (after PR #91).
4. One deploy. The patch also adds Canva to the image category and Descript and Synthesia to video, and moves the pinned catalogue counts to 73/72.

**Tested:** full frontend suite 167/167 on a simulated regen with this patch applied. This patch and PR #92's patch apply cleanly together, in either order.

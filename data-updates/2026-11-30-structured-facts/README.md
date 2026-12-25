# 30 November 2026: structured policy facts for all 70 tools (Phase 1)

**Proposed only. Nothing here has been run against D1, local or remote.** Elliot reviews `proposed-policy-facts.csv`, then gives an explicit OK for each remote step below.

## Files

| File | What it is |
|---|---|
| `facts.source.mjs` | Hand-written source: one entry per tool, each value paired with a vendor quote. |
| `d1-evidence.json` | Sentences copied from `pending_checks.raw_fetch` (SELECT only, 30 Nov 2026) for pages the card cites, with the fetch date. All 17 re-checked against D1 the same day. |
| `web-evidence.json` | Vendor sentences read on the live page and recorded in a reviewed data update (URLs, date and origin kept as stored in D1 `tool_policy_facts.evidence`). Added 30 Nov 2026 for Windsurf's re-check (`data-updates/2026-11-30-windsurf-recheck/policy-facts-update.sql`). D1 and web rows only count for URLs the card still cites. |
| `proposed-policy-facts.csv` | **The file to review.** One row per tool: every value, its vendor quote, the quote's URL, the checked date, where the quote came from, and why anything is "unclear". |
| `apply.sql` | Generated upserts into `tool_policy_facts`, keyed on `tools.domain`. Safe to run twice. |
| `verify.sql` | Read-only checks after applying. |

Rebuild after any edit: `node scripts/build-policy-facts.mjs --write` (refuses to build if a quote isn't found word for word). Re-check the D1 sentences: `node scripts/build-policy-facts.mjs --verify-d1` (SELECT only).

## Rules used

- **Every quote is checked by the build script.** It must be in one of these places: a quoted span of the card's approved summary (date = card `last_checked_at`), a `/questions/` quote in `frontend/src/qa.ts` (date = that snapshot's fetch date), or a D1 `raw_fetch` sentence from a URL the card cites (date = fetch date). The card's `data_retention` text is **not** accepted as evidence, because most of it is paraphrase.
- **`trains_by_default` reflects the published badge.** `compliant_with_caveats` and `not_compliant` map to yes, `compliant` to no, and everything else to unclear. Where a stored quote backs it, the quote is attached. DeepSeek is the only rated card with no stored sentence that states it directly (its quote is about the opt-out). Its row is marked so in `unclear_reasons`.
- **`opt_out_available_on = none`** comes only from the card's reviewed `opt_out_available = false` (origin `catalog-fact`). There are 12 such tools.
- **`not_applicable`** applies when the tool does not train by default. This value is not in your list. I added it so the field doesn't say "none" for tools that don't train at all.
- **A hedged ZDR statement is marked unclear.** Examples are HubSpot's "wherever possible", Kagi's "whenever possible" and Writesonic's "where commercially available".
- **Retention is only filled in when a stored quote states a period.** "As long as necessary" counts as unclear. Days are only filled in when the period is stated in days.
- **Unrated, shared-domain (Amazon Q, Gemini, Copilot, v0) and not_ai_tool cards are unclear throughout.** A product-specific page on a shared domain doesn't settle the question (Amazon Q precedent).

## Totals

`trains_by_default`: 41 yes, 18 no, 11 unclear. `opt_out_available_on`: 5 free, 12 none, 18 not_applicable, 35 unclear. ZDR: 6 yes, 64 unclear. Business plan differs: 13 yes, 1 no, 56 unclear. Retention period stated: 5 (Bolt, Claude, Fireflies, Kagi, Notion).

## Deploy order (each remote step needs Elliot's explicit OK)

1. Snapshot: `wrangler d1 export policypeek-db --remote --table tools` (read-only).
2. `backend/migrations/2026-11-30-add-tool-policy-facts.sql` on policypeek-db.
3. `apply.sql`, then `verify.sql` (expected counts are in its header).
4. `node scripts/refresh-site.mjs`. tools.json then comes from D1 with `policy_facts`. If step 2 is skipped, the regenerate writes `policy_facts: null` and the facts block disappears.
5. Rollback: `rollback.sql`, then regenerate. It removes only the 14 rows that live D1 lacked on 25 December 2026. Don't drop or empty the table: it holds live facts.

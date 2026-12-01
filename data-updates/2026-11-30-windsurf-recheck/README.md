# 30 Nov 2026: Windsurf re-check, compliant_with_caveats → not_compliant (rated on the Free plan)

**HELD. This is a change in verdict direction, so it needs Elliot's explicit yes.** Draft PR only. Nothing here has been merged, deployed or run against any D1 (local or remote).

## Finding

The card was right that Windsurf trains by default. It was wrong to say "you can opt out" without qualification: the vendor's opt-out is for **paid plans only**. The card's 15 Oct summary used "…" between its two quotes, and that cut out the sentence limiting the opt-out to paid plans. Following the precedent of rating the Free plan (DeepL, VEED, Miro, Figma), the Free plan trains by default with no opt-out. So `rules.ts` gives **not_compliant** ("Trains on your data, no opt-out").

## 1. Is Windsurf still a separate product? Which policy governs it?

- Not separate any more: it was renamed. Cognition's post "Windsurf is now Devin Desktop" (devin.ai/blog/windsurf-is-now-devin-desktop, 2 June 2026) says "Your plan, pricing, extensions, and other features remain the same".
- docs.devin.ai/desktop/devin-desktop-faq: "Devin Desktop is the new name for Windsurf." and "Only the name and branding are changing." Legacy Windsurf plans and legacy Enterprise logins still run through windsurf.com.
- The governing terms are Cognition's **Platform Terms of Service** (cognition.com/legal/platform-terms-of-service, last updated November 16, 2026). Section 14 names the product: "For users who have formerly enrolled for use of Devin Desktop (fka Windsurf) under Exafunction, Inc.," So the Cognition-wide terms are the governing policy for Windsurf users. docs.devin.ai/admin/security is Cognition's own security page for the same product family.

**Shared-domain rule: does not apply.**
- `computeVerdict` only takes the `shared_domain_unverified` branch for domains on the hand-curated `KNOWN_SHARED_DOMAINS` list in `sharedDomains.ts`. Neither cognition.com nor devin.ai is on it.
- The rule exists for policies on a large company's apex domain that also serves *unrelated* products (Google, Microsoft, Amazon). Cognition's products are one product family (Devin Desktop, Devin Cloud, Devin CLI). The governing terms name this product explicitly, and the training clause applies to it directly.
- Adding cognition.com to the list would be a methodology change, for Elliot only. Not proposed.
- Still open: the card's identity domain. windsurf.com redirects and the product is now "Devin Desktop". `DECISIONS_NEEDED.md` item 13 (Devin/Cognition domain identity) is still open. This PR keeps the name "Windsurf" and the domain windsurf.com, and the summary says it is now Devin Desktop.

## 2. Per plan (all checked 30 Nov 2026)

| Plan | Trains by default? | Opt-out? | Vendor wording |
|---|---|---|---|
| Free | Yes | **No** (none offered) | Platform Terms 3.3.1: "Cognition may use Customer Data for model training purposes and to improve and enhance the Services." The opt-out sentence covers paid tiers only: "If you subscribe to a paid Service Tier, you may opt out of this use (“Opt-Out”)." Security page: "If you’re on a paid plan, you can opt out at any time by turning on Disable training under Data controls & privacy in Settings > General". |
| Paid individual (Pro, Max) | Yes | Yes, in Settings > General > Data controls & privacy | Same two sentences. Security page: "After you opt out, your data will not be used for training and Zero Data Retention will be enabled with our model providers." |
| Teams | Yes | Yes, admin only | Platform Terms: "For the Teams Service Tier, only an administrator may exercise the Opt-Out." Security page: "On the Teams plan, only an administrator can exercise the opt-out." |
| Enterprise | No (consent first) | n/a | Security page: "If you are an Enterprise customer, we will never train on your data without your express prior written consent." |

URLs: https://cognition.com/legal/platform-terms-of-service · https://docs.devin.ai/admin/security. The Privacy Policy (https://cognition.com/legal/privacy-policy, last updated October 26, 2026) lists "using User Content to train, fine tune and improve the models that power our Services" and offers no training opt-out.

Plan names (Free, Pro, Max, Teams, Enterprise) come from Windsurf's own plans page: docs.windsurf.com/plugins/accounts/usage.

**Quote check (30 Nov 2026):** the security-page opt-out sentence was corrected to Elliot's live read (fetched 30 Nov, 16:27 UK). The page has a typographic apostrophe in "you’re" and a space before its final full stop, so our quote ends before that space and the full stop sits outside the quotation marks. An earlier fetch the same day returned "on the Data Controls settings page", so the page may have been edited on 30 Nov. Either way, the opt-out is still paid-plans-only. Our fetch tool returns a rendered view, not raw bytes, so it can confirm words and punctuation but not which apostrophe or quote-mark character a page uses. The apostrophe follows Elliot's live read. The curly quotes around “Opt-Out” follow the Platform Terms as fetched. No other quote contains an apostrophe or quote mark.

## 3. rules.ts

Facts for the Free plan: `trains_on_user_data = true` and `opt_out_available = false`, with no shared domain. `computeVerdict` returns **`not_compliant`**. Before: `compliant_with_caveats`.

## Files

| File | Target | What |
|---|---|---|
| `card-update.sql` | policypeek-db | One guarded UPDATE of windsurf.com: verdict, summary, `opt_out_available = 0`, 3 source URLs, `last_checked_at` 2026-11-30T16:00Z, `manual_override = 1`. GUARD on the exact 15 Oct row (status, facts, URLs, date, summary); a second run stops at the guard. The changelog row comes from the trigger. **Supersedes PR #83's `card-source-urls.sql`: don't run both.** |
| `policy-facts-update.sql` | policypeek-db | The windsurf.com `tool_policy_facts` row: `opt_out_available_on` unclear → `paid`, opt-out method, source docs.devin.ai, verified 2026-11-30, evidence quotes. Guarded on the row structured-facts/apply.sql writes. Running it twice does nothing the second time. |
| `summary-update.sql` | policypeek-db | Follow-up after PR #84 went live: one guarded UPDATE of the windsurf.com summary only. The card-update.sql summary quoted "Devin Desktop (fka Windsurf)" (4 words), and quote-parts.test.mjs needs quoted phrases of 5+ words, so the fact is now stated unquoted ("refer to it as Devin Desktop, formerly Windsurf"). GUARD on the exact card-update.sql summary; a second run stops at the guard. Check with `summary-verify.sql` (read-only). |
| `verify.sql` | policypeek-db | Read-only. Checks the card, the scope (only one row has the new date), the changelog row, and the facts row. |
| `watch-target-add.sql` | watcher D1 | Adds the Platform Terms as a watched URL, pinned to cognition.com. Run after PR #83's watch-targets.sql. |
| `guide-after-refresh.patch` | frontend | Updates the coding-assistants guide (intro, table row, Changes line) and its meta description. Apply **only after** D1 and `scripts/refresh-site.mjs`; `guide-verdicts.test.mjs` fails if the guide and tools.json disagree. |

Validated on a scratch SQLite built from `backend/schema.sql`, seeded from main's tools.json and structured-facts/apply.sql. Every verify line printed ok, the tools count stayed 70, and statuses moved from 28 to 27 caveats and 13 to 14 not_compliant. With the patch applied to a simulated tools.json, `guide-verdicts` and `guides` tests pass 7/7. Nothing was run against any real D1.

## 4. Public change history: recommend NOT logging it as a vendor policy change

- The vendor wording has not changed since our 15 Oct check. A third-party archive (ConductAtlas) shows the paid-plan opt-out sentence on windsurf.com/security from July 2026, after a 6 July 2026 change from opt-in to on-by-default. That was before this card existed.
- What changed since 15 Oct is the URL (windsurf.com → docs.devin.ai and cognition.com) and the product name. Neither is a change in what users are told.
- The public history comes from watcher `change_log` rows, and no watcher snapshot exists for this.
- This is a PolicyPeek correction. It is recorded by the `compliance_changelog` trigger and by the guide's Changes line in the patch.

If Elliot wants an entry anyway (each excerpt is under 300 characters):
- Old (as the card quoted it, 15 Oct): "By default, we may use your data for model training purposes to improve and enhance the Services." … "After you opt out, your data will not be used for training"
- New (docs.devin.ai, 30 Nov): "By default, we may use your data for model training purposes to improve and enhance the Services. If you’re on a paid plan, you can opt out at any time by turning on Disable training under Data controls & privacy in Settings > General"
- `verdict_before = trains_opt_out`, `verdict_after = trains_no_opt_out`, direction changed.

## Needs Elliot's approval

1. The verdict change compliant_with_caveats → not_compliant, rated on the Free plan, and the new summary wording.
2. Running `card-update.sql`, `policy-facts-update.sql` and `verify.sql` on policypeek-db, then `refresh-site`, then applying the guide patch and deploying.
3. Running `watch-target-add.sql` on the watcher D1, after PR #83.
4. Whether to log a public change-history entry. Recommendation: no.
5. Separately, still open: whether the card should be renamed or moved to Devin Desktop or devin.ai (DECISIONS_NEEDED item 13).

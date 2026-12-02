# 2 Dec 2026: ElevenLabs + Grammarly, opt-out flag

**Elliot's request, 2 Dec 2026, after the catalogue consistency check (#105). Draft PR only.** Nothing here has been
merged, deployed, or run against `policypeek-db` (local or remote).

## The problem

Both cards say "Trains by default, you can opt out" (`compliant_with_caveats`) and quote a real opt-out, but
`tools.opt_out_available` is NULL. `computeVerdict()` in `backend/src/rules.ts` only gives `compliant_with_caveats`
when `opt_out_available` is true, so NULL rates "Trains on your data, no opt-out" (`not_compliant`). The consistency
check flags this as `verdict_disagrees_with_training`. Any re-derivation from D1 would flip both badges to red, so the
real question is which side is wrong.

## What the vendors' own pages say (re-read 2 Dec 2026)

### ElevenLabs: https://elevenlabs.io/privacy-policy ("Updated 24 November 2026")

- Training, section 3: "We use your personal information to research, build, train and improve our AI models."
  Legal basis: "Legitimate interests - namely to develop and improve our Services."
- Opt-out, section 8(a): "You can opt out of our use of your personal information at any time" … "by navigating to
  the 'Data use' menu in the 'Terms and Privacy' section of your ElevenLabs account." Also: "The opt-out only applies
  to and affects use of your personal information for training after you opt-out."
- Plans: **not stated.** The policy doesn't say whether the opt-out differs by plan (free, paid, enterprise). Users who
  come through a business customer are covered by that customer's contract ("the business customer's contract with us,
  not this Policy, governs how we use the information").
- The policy was updated after the card's 15 Oct check; both sentences the card quotes are still there word for word.
- Section 3 points to a page on "our training practices, and controls we offer you". I didn't read it (vendor link
  target not checked); the policy alone states the opt-out.

### Grammarly: https://support.grammarly.com/hc/en-us/articles/25555503115277-Product-Improvement-and-Training-Control (no date shown)

- Default: "Product Improvement and Training is on for individual users by default."
- Free and Premium: on the privacy settings page (account.grammarly.com/security/privacy), "Click the "Product
  Improvement and Training" toggle to change its setting."
- Pro (single user): "Go to your account's data settings at account.grammarly.com/admin/data_settings." Same toggle.
- Teams: "Only admins can change the Product Improvement and Training setting for multi-user accounts." "For
  multi-user team accounts purchased directly through our website, Product Improvement and Training will initially be on."
- Off by default: "For all Enterprise-tier accounts, Grammarly Pro and Grammarly Business purchased through our Sales
  team," and all Grammarly for Education accounts.
- Effect: "With product improvement and training turned off, we will not process user content for the above purposes."
- **Privacy policy moved:** https://www.grammarly.com/privacy-policy now 302-redirects to
  https://superhuman.com/legal/privacy-policy. I couldn't read it (the fetch was waiting on a permission prompt). The
  card's source is the help article above, which states the opt-out on its own. Worth a look before Grammarly's next re-check.

## Decision

**The flag is wrong, not the verdict.** Both vendors describe a real, user-usable opt-out, so
`opt_out_available = 1` on both. With that, `computeVerdict()` gives `compliant_with_caveats`, the current verdict.

| Card | Change | Badge | `opt_out_available_on` |
|---|---|---|---|
| ElevenLabs | `opt_out_available` NULL → 1 | **No change** (teal, opt-out exists) | stays **`unclear`**: the policy doesn't say which plans |
| Grammarly | `opt_out_available` NULL → 1 | **No change** | stays **`free`** (all plans incl. free): Free, Premium and single-user Pro can turn it off; teams via admin; Sales/Enterprise/Education are off by default |

Nothing else changes: verdict, summary, sources, opt-out method and URL, `last_checked_at` and `last_verified_at` all
stay the same. Pages show no visible change: no frontend code reads the top-level flag.

**Dates not bumped, on purpose.** `last_verified_at` is in the open dataset, and today's version (2026-12-02) is already
published and immutable. Bumping it to 2 Dec would change published data without a new version date. The flag itself
isn't in the dataset, so the snapshot stays correct. Elliot's call whether to record this as a re-check date on
the next dated version.

## Consistency check

22 findings in 21 tools before this change, **20 findings in 20 tools after it**. Removed: ElevenLabs and Grammarly
`verdict_disagrees_with_training`. Left on purpose: ElevenLabs `opt_out_listed_but_availability_unclear`, because the
vendor doesn't say which plans have the opt-out.

## Files

| File | Target |
|---|---|
| `update.sql` | policypeek-db. Guarded on both cards exactly as in tools.json; one column + updated_at. |
| `verify.sql` | policypeek-db. 4 read-only checks, all `ok`. |
| `backend/rollbacks/data-updates/2026-12-02-elevenlabs-grammarly-optout.rollback.sql` | policypeek-db. Back to NULL, guarded on the cards' dates. |
| `frontend/data/tools.json` | The two flags, as the generator will emit them after `update.sql`. Nothing else (checked by script). |
| `scripts/tests/optout-flag-recheck-2026-12-02.test.mjs` | Pins the flags, verdicts, plan values, unchanged dates, and the one remaining finding. |

## Order to run (after Elliot's yes)

1. policypeek-db: `update.sql`, then `verify.sql`.
2. Regenerate `tools.json` from D1. It should match this PR's file exactly.
3. One deploy.

**Tested on scratch SQLite** (backend `schema.sql` + migrations, both cards plus an untouched control row):
apply → verify (4 × ok) → second run stops at the guard with nothing changed → control row untouched → rollback
restores exactly → rollback again is a no-op → re-apply works. No `compliance_changelog` row is written.

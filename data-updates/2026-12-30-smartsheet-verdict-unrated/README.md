# Smartsheet: compliant to unrated, 30 December 2026

**HELD. One verdict change.** Elliot approved preparing it on 30 December 2026. Nothing here has been run on any D1, and the
live site is unchanged. **Run it after batch 4** (`2026-12-30-deepening-batch4-saas-and-rechecks`). It stops if batch 4 hasn't run.

## Why

The verdict rested on this quote, read on 27 December 2026 from `smartsheet.com/enterprise-grade-security`:
"Does Smartsheet use customer data to train AI models? […] No, we do not."

That address now redirects to `smartsheet.com/trust/security`, which has no such question or answer. All pages were read live
on 30 December 2026 (UTC). None says whether Smartsheet trains its own AI on customer content:

- **Trust Center:** "Your data is not used to train third-party foundational models."
- **Privacy FAQs:** "We do not own your AI Data and do not use it to train public models."
- **User agreement, 11.13:** Smartsheet may use "System Data" for "developing, improving, training, operating, and commercializing
  Smartsheet's Services". If that data came from customer content, it must first be "aggregated, de-identified, or anonymized".

**The case against this change:** the privacy FAQs also say "System Data does not include or reveal Customer Content", and the AI page
says your data "never mixes with other customers' data". Neither says Smartsheet doesn't train its own AI. The new card quotes
the FAQ line, so readers see both sides.

`computeVerdict()` in `backend/src/rules.ts` gives the new verdict from the new facts. The rules are not changed.

## What changes

| Where | Change |
|---|---|
| Card | `compliant` to `unrated`, training and opt-out unknown, new summary, sources and check date |
| Policy facts | Training and opt-out to unknown, old quote removed, new source and date |
| Business plan row | Training and opt-out to unknown, old quote removed, new source and date |

The business plan row keeps its DPA, retention and EU facts. No other tool changes.

New card text:

> Policy unclear: Smartsheet rules out training other companies' AI and public models, but no page read says whether it trains its own.
> Its Trust Center says: "Your data is not used to train third-party foundational models." Its user agreement lets it use "System Data" for
> "developing, improving, training, operating, and commercializing Smartsheet's Services". Its privacy FAQs say "System Data does not
> include or reveal Customer Content". You can choose to store data in the US, EU or Australia.

## Files

| File | What |
|---|---|
| `before.json` | The card, facts and business plan row as they are after batch 4. Rollback restores this. |
| `sources.mjs` | The new card text and the statements it relies on. |
| `evidence/` | The quoted passages, and the full text of the page the old address now leads to. |
| `generate.mjs` | Writes the SQL. Refuses a quote that isn't in `evidence/`, or an old quote that is still on the old page. `--check` confirms the SQL is current. |
| `apply.sql` | Guarded. Stops and writes nothing if anything changed since the review. A second run stops too. |
| `verify.sql` | Read-only. Four results, all must say `ok`. |
| `rollback.sql` | Puts all three back, or none if any was edited since. Safe to run twice. |

Test: `node --test scripts/tests/smartsheet-verdict-unrated-2026-12-30.test.mjs`

## To release (Elliot)

1. Run batch 4's `apply.sql` and `verify.sql`. Batch 4's `verify.sql` fails once Smartsheet's verdict changes, so check it first.
2. Run this package's `apply.sql`, then `verify.sql`, as in section 12 of `DEPLOY_RUNBOOK_2026-12-24_PRIVACY_AS_CODE.md`.
3. Ask an agent to refresh the catalogue files from D1. Merge that when CI is green, then deploy the site.
4. Ask an agent for a package for the nightly watcher's own database. It still lists Smartsheet as `compliant` and watches the old address.

To undo both packages, run this `rollback.sql` first, then batch 4's.

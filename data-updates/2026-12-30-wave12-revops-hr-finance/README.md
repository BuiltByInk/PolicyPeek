# Wave 12: revenue, HR and finance cards, 30 December 2026

**HELD.** 3 new cards from a brief of 20 vendors. Nothing has been run on any D1, and the live site is unchanged.

**Incomplete:** 10 vendors were not read at all, because the network settings of the session that built this didn't allow their sites.

| Vendor | Verdict | Why |
|---|---|---|
| Highspot (highspot.com) | `compliant` | Its product pages say it never uses customer data to train AI models. See point 1. |
| Pendo (pendo.io) | `compliant` | Doesn't train on customer data, except models built for that customer alone. See point 2. |
| Qualified (qualified.com) | `unrated` | Its no-training promise doesn't cover the visitor data it collects for customers. See point 3. |

**No new card:**

- **Already in `tools.json`:** Greenhouse, BambooHR, Deel, Freshworks.
- **Clari:** `clari.com` now redirects to `salesloft.com`, which already has a card. See point 4.
- **6sense, Gusto:** their sites showed automated readers a security check. The checks were not bypassed.
- **Not read:** Seismic, Gainsight, Lattice, Culture Amp, Lever, Stripe, BILL, Coupa, Navan, Workiva.

Details are in `research/2026-12-30-wave12-revops-hr-finance.md`.

`computeVerdict()` in `backend/src/rules.ts` gives every verdict. None is typed in, and the rules are not changed.

## Decide before approving

1. **Highspot is the weakest green.** Two product pages rule out training on customer data. Two others rule out only "third-party" or
   "public" models, which leaves room for Highspot's own. No contract or DPA was found on its site to settle it. The card says so.
   A stricter reading would give `unrated`.
2. **Pendo does train models on customer data, one customer at a time.** They are never shared and are deleted with the account.
   This follows Snyk in wave 10. Its blog also says aggregated and anonymized data may be used to improve the platform, without
   saying whether that includes training.
3. **Qualified could be green.** Its privacy policy rules out training "generalized" AI models, but says data collected from its customers'
   website visitors falls under the customer's policy instead. The terms and DPA don't mention AI training. A help article on
   `university.qualified.com` may settle it, but that site wasn't allowed.
4. **Clari lookups.** Its legal pages are now Salesloft's. To make lookups on `clari.com` find the Salesloft card, add a redirect or alias.
   That is a separate change.
5. **Pendo's DPA.** The tier fact links to Pendo's contract page, which lists the current DPA. The current version is a PDF on
   `go.pendo.io`, which wasn't allowed, so its text was not read. An older version on `www.pendo.io` was.

## How the evidence was collected

- Every quoted page was opened live in a browser on 30 December 2026 and its text saved. On three pages the passage sits inside a tab or
  FAQ answer, which was clicked open first; their evidence files say so.
- The evidence files were cut from that saved text by a script, and every quote was matched against it exactly.
- The evidence files hold only the passages used, not whole pages. The test proves the SQL matches the evidence files, but can't
  prove they match the live pages. Spot-check Highspot and Pendo before approving.
- Search was used only to find pages, never as evidence.

## Files

| File | What |
|---|---|
| `sources.mjs` | Facts, exact quotes and URLs. The source for the SQL. |
| `evidence/` | One file per quoted page: URL, time read, the page's own date and the passages used. |
| `generate.mjs` | Gets the verdicts and writes the three SQL files. `--check` confirms they are current. |
| `apply.sql` | Adds the 3 cards, their policy facts and 3 tier rows. Stops, writing nothing, if a domain already exists. |
| `verify.sql` | Read-only. 5 results, all must say `ok`. |
| `rollback.sql` | Removes the cards. Keeps any that were edited since. Safe to run twice. |

Qualified is `unrated`, so it states no structured policy facts. Its tier row holds only its DPA and retention setting.
Only Pendo has an EU fact. Highspot advertises region-based data residency but doesn't name the EU on the pages read.

Test, on local SQLite only: `node --test scripts/tests/new-wave12-revops-hr-finance-2026-12-30.test.mjs`

## To release (Elliot)

1. Check both fact-table migrations are applied: `2026-11-30-add-tool-policy-facts.sql` and `2026-12-24-add-tool-tier-facts.sql`.
2. Run `apply.sql`, then `verify.sql`.
3. `node scripts/refresh-site.mjs`, without the deploy option. Expect 3 new tools.
4. In the same PR as the refresh, add the new domains to the structured facts source and to
   `packages/core/src/registry/catalog-fingerprints.json`, and update tests that pin the catalogue size.
5. Build, run the front-end tests, and deploy.
6. The policy watcher won't check these vendors until they are added to its own database.

This package is not in the deploy runbook.

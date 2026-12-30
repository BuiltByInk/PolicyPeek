# Wave 12 vendors: revenue, HR and finance tools

**Status, 30 December 2026: 3 of 20 vendors have a new held card.** Four already had one, three were skipped after a check, and ten
are still to be read.

The package and the points to decide are in `data-updates/2026-12-30-wave12-revops-hr-finance/`.

## Skipped domains

| Domain | Reason |
|---|---|
| greenhouse.io | Already in `tools.json` |
| bamboohr.com | Already in `tools.json` |
| deel.com | Already in `tools.json` |
| freshworks.com | Already in `tools.json` |
| clari.com | Redirects to salesloft.com, already in `tools.json`. The two now share one privacy policy, contract and DPA |
| 6sense.com | Blocks automated reads: security check, HTTP 403 |
| gusto.com | Blocks automated reads: security check, HTTP 403. Wave 9b found the same |

## Still to read

The session's network settings refused these sites, so nothing is known about whether they block automated reads. The addresses were
found by search. **Nothing from the search results was used as evidence, and no verdict is implied.**

| Domain | Start with |
|---|---|
| seismic.com | `www.seismic.com/legal/aiaddendum/`, `/legal/dpa/`, `/legal/terms-agreements/software-terms/special-software/` |
| gainsight.com | `www.gainsight.com/security/ai/`; AI feature tables on `support.gainsight.com` |
| lattice.com | `lattice.com/trust/faqs`, `legal.lattice.com`; AI FAQs on `help.lattice.com` |
| cultureamp.com | `www.cultureamp.com/company/legal/ai-addendum`, `/company/legal/our-approach-to-ai`, `/company/legal/data-processing-addendum` |
| lever.co | `www.lever.co/agreements/dpa/`; `www.employinc.com/ai-terms-of-service` (Lever belongs to Employ, so check for a shared policy) |
| stripe.com | `stripe.com/legal/privacy-center`, `/privacy`, `/legal/ssa-service-terms`, `/legal/dpa` |
| bill.com | `www.bill.com/legal/spend-expense-terms-of-service`, `/privacy`, `/privacy/data-processing-addendum` |
| coupa.com | `www.coupa.com/legal/` and the subscription agreement and EU privacy PDFs it links to |
| navan.com | `navan.com/terms/edge-services-agreement`, `/terms/navan-cognition`, `/security` |
| workiva.com | `www.workiva.com/security`; "Workiva's approach to AI" on `support.workiva.com` |

**Next step:** add these hosts to the PolicyPeek environment's allowed list in its settings, then run the ten as a follow-up package.
Two requests to add them from the session were rejected by the environment service without a reason.

## Policy pages

Read live in a browser and searched in full for training wording.

| Domain | Read | Not read |
|---|---|---|
| highspot.com | Security, trust, enterprise, financial services and coaching pages, privacy policy, website terms | Customer contract, DPA (none found on its site) |
| pendo.io | Contract page and its FAQ answers, AI approval blog post, privacy policy, older DPA (24 February 2025), older services agreement (August 2022) | Current terms and DPA (PDFs on go.pendo.io), AI help article (support.pendo.io) |
| qualified.com | Privacy policy, terms, DPA, trust page, subprocessors | Main services agreement (would not load), PII help article (university.qualified.com) |

The older Pendo agreement lets it use customer data to improve the services, with end-user data only in aggregated and anonymized form.
The card relies on the current contract page and the June 2026 blog post instead.

## Salesloft card: still accurate

While checking Clari, the Salesloft card's main quote ("We use private AI models that ensure your data is never used to train models for
other customers.") was found live on 30 December 2026 on `www.salesloft.com/platform-overview`. It is now inside an FAQ answer, so a
reader that doesn't open the FAQ may report it missing.

## Registry identifiers

For `packages/core/src/registry/catalog-fingerprints.json`. Add these only once a card is published. Checked from npm metadata on
30 December 2026. PyPI, environment variables and API hosts were not checked.

| Domain | npm |
|---|---|
| highspot.com | – |
| pendo.io | `@pendo/agent` |
| qualified.com | – |

**Not the vendor's:** `pendo` on npm belongs to Help Scout. Don't add it.

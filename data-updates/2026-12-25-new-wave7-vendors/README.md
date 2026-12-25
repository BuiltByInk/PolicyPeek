# Wave 7 vendor cards, 25 December 2026

**HELD.** 9 new cards from a brief of 16 vendors. Nothing has been run on any D1, and the live site is unchanged.

| Vendor | Verdict | Why |
|---|---|---|
| Continue (continue.dev) | `unrated` | The service has closed. Its remaining terms don't mention training on user data. |
| Docusign (docusign.com) | `compliant_with_caveats` | Plans bought online since 8 July 2026 train by default. Administrators can turn it off. |
| Dropbox (dropbox.com) | `not_compliant` | Some models may be trained on your documents. No opt-out from that is described. |
| Box (box.com) | `compliant` | Doesn't train on customer data, and nor do its AI providers. |
| Gong (gong.io) | `unrated` | Rules out training generative AI only. |
| Clay (clay.com) | `compliant` | No training without express approval, except for your own workspace. |
| Coda (coda.io) | `compliant_with_caveats` | Superhuman's policy: trains, with a control in account settings. |
| Webflow (webflow.com) | `compliant` | No training on AI inputs or outputs without consent. |
| Typeform (typeform.com) | `unrated` | Its AI was trained on anonymized responses. No policy read says if that continues. |

**No card:** Salesforce, ServiceNow and Adobe. Their sites refused automated readers (HTTP 403), and Salesforce's help
pages loaded empty. Search results describe their policies, but nothing could be quoted from a live page.
Salesforce and Adobe are already in `backend/src/sharedDomains.ts`, so a live check gives `shared_domain_unverified`.

**Already in wave 6:**

- **Portkey and E2B** were read again, including Portkey's documentation. Still nothing on training, so both stay `unrated`.
- **Atlassian and Loom** were skipped.

No card here is marked as a shared domain.

## Decide before approving

1. **Dropbox.** Its privacy FAQ says models that find keywords and topics "may be trained on your documents and
   metadata". Dropbox separately promises not to build generative AI models from customer content without consent. The
   rules don't separate the two, so it comes out red.
   - *Opt-outs:* Dash has one, but only for data about how you use Dash. Anyone can also email an objection to
     `privacy@dropbox.com`. As with Tavily, that isn't counted. Counting either would give `compliant_with_caveats`.
   - *Coming change:* new terms and a new privacy policy take effect on 1 January 2027. Both were read and neither
     mentions training, but the FAQ could change with them. Check it again before you run this.
2. **Docusign.** The rating follows new online plans. Data is anonymized and aggregated first. Customers who bought
   eSignature online before 8 July 2026, or alone under a Master Services Agreement, have not agreed to training. Rating
   those would give `compliant`.
3. **Coda.** The training control is described in Superhuman's policy, which covers Grammarly and Coda together. Coda's own
   help pages returned HTTP 403, so where the control is, and that it is on by default in Coda, is not confirmed.
   The policy doesn't limit the control to a plan, so it is recorded as available on `free`. Check a free account.
4. **Continue.** Cursor acquired it, and its home page says user data has been deleted. A card may still help
   people who have the open-source extension. If you don't want one, ask an agent to take it out.
5. **Gong.** Its privacy policy uses personal data to improve services through "Artificial Intelligence and Machine
   Learning capabilities". Its customer terms limit customer data to providing the service, and don't mention training. Counting
   the generative AI promise alone, as for Browserbase and Airtable, would give `compliant`.
6. **Webflow.** The promise covers AI inputs and outputs. Webflow Optimize, an add-on, may use visitor data to improve
   itself, and Webflow calls it a machine learning tool. The card says so.
7. **Box.** The evidence is two help pages. Its terms, privacy policy and AI trust page returned HTTP 403.

## Files

| File | What |
|---|---|
| `sources.mjs` | Facts, exact quotes and URLs. The source for the SQL. Add vendors here. |
| `evidence/` | The lines of each live page that hold a quote. A test checks every quote against them, word for word. |
| `generate.mjs` | Gets the verdicts and writes the three SQL files. `--check` confirms they are current. |
| `apply.sql` | Adds the cards, their policy facts and tier facts. Stops, writing nothing, if a domain already exists. |
| `verify.sql` | Read-only. 11 results, all must say `ok`. |
| `rollback.sql` | Removes the cards. Keeps any that were edited since. Safe to run twice. |

Unclear cards state no structured policy facts, as in `scripts/build-policy-facts.mjs`.
Tested on local SQLite only: `scripts/tests/new-wave7-vendors-2026-12-25.test.mjs`.

## To release (Elliot)

This is step 3j of `DEPLOY_RUNBOOK_2026-12-24_PRIVACY_AS_CODE.md`.

1. Apply `backend/migrations/2026-12-24-add-tool-tier-facts.sql` if it is not applied yet.
2. Run `apply.sql`, then `verify.sql`.
3. `node scripts/refresh-site.mjs`, without the deploy option. Expect 9 new tools.
4. In the same PR as the refresh, add the new domains to the structured facts source and to
   `packages/core/src/registry/catalog-fingerprints.json`, and update tests that pin the catalogue size.
   Names are in `research/2026-12-25-new-wave7-vendors.md`.
5. Build, run the front-end tests, and deploy.

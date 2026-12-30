# SaaS and developer tools, batch 4, and two verdict rechecks, 30 December 2026

30 tools, checked for a DPA, zero data retention (ZDR), retention and EU data residency. The changes are in
`data-updates/2026-12-30-deepening-batch4-saas-and-rechecks/`, held for Elliot. No verdict changes there.

## The two rechecks

| Tool | Verdict now | Recommendation |
|---|---|---|
| Tabnine | compliant | **Keep.** Recheck soon, because Tricentis now owns it |
| Smartsheet | compliant | **Change to unrated.** Elliot agreed on 30 December 2026. Held in `data-updates/2026-12-30-smartsheet-verdict-unrated/` |

### Tabnine: keep "compliant"

- The quote behind the verdict is still live on Tabnine's own documentation site, `docs.tabnine.com`: "Tabnine does not train on your
  code." The same page says "Tabnine has a *no-train-no-retain* policy."
- `tabnine.com` now redirects to a Tricentis products page. Tricentis announced on 30 July 2026 that it had bought Tabnine.
- The Tricentis products page doesn't mention Tabnine, and nothing read today contradicts the quote.

What could change this:

- The documentation page shows "Last updated 1 year ago", so it's older than the sale.
- Tabnine's privacy policy is now a PDF on a Tricentis host. That PDF, Tabnine's trust centre, and Tricentis's AI terms and DPA could not be opened here.
  Someone should read them before relying on this verdict for long.

Tabnine isn't in this package. Batch 1 already writes its business row, and two packages can't guard the same row.
Its security page says its main data centres are in the US (Virginia and Iowa). That wasn't added.

### Smartsheet: propose "unrated"

The verdict rests on this quote, captured on 27 December 2026 from `smartsheet.com/enterprise-grade-security`:
"Does Smartsheet use customer data to train AI models? […] No, we do not."

- **That quote is gone.** The address now redirects to `smartsheet.com/trust/security`, which has no such question or answer.
- **Every training promise found today is narrower.** They rule out other companies' models or public ones, not Smartsheet's own:

| Page | What it says |
|---|---|
| Trust centre | "Your data is not used to train third-party foundational models." |
| Responsible AI | "Customer data is never used to train third-party foundation models." |
| AI page | "Your data never trains third-party foundation models, never mixes with other customers' data, and never leaves your control." |
| Privacy FAQs | "We do not own your AI Data and do not use it to train public models." |
| AI white paper, November 2026 | "We never allow a third party to train its foundation models on your data." |

- **The User Agreement leaves room for its own training.** Section 2.1 lets Smartsheet process customer content to "optimize the
  Services". Section 11.13 lets it use "System Data" for "developing, improving, training, operating, and commercializing" once it's
  combined or stripped of identifying details. System Data can be created by processing customer content.

**The case for keeping "compliant":** "never mixes with other customers' data" and "never leaves your control" suggest no shared
training. The privacy FAQs also say "System Data does not include or reveal Customer Content". None of these says directly that
Smartsheet doesn't train its own AI on customer content.

A second live read the same evening found the same thing. The Services Privacy Notice, which the FAQs point to, doesn't mention
training AI models either way.

"Not compliant" isn't supported either: no page read says Smartsheet trains its own models on customer content. "Unrated" is the
verdict for a policy that doesn't make it clear.

The change has its own package. The business row's training "no" uses the same missing quote, so it changes to
unknown there too. Run batch 4 first: its guard stops if Smartsheet's verdict has changed.

## Method

- Vendor pages only, read live on 30 December 2026 (UTC) in the pre-installed Chromium. PDFs were read as text.
  Web search was used to find page addresses, never as a source.
- A fact is filled only if the page says it. Everything else stays `unclear` or empty.
- Each quote is stored in the package's `evidence/` folder, and the generator checks it word for word.
- Sites that refused the browser were left alone.
- All 30 domains are in the catalogue under the names given.

## Rules used for the unclear cases

Same as batches 1 to 3:

- ZDR that covers only the AI providers doesn't count. ZDR that needs approval, or only some non-Enterprise plans have, goes in the note.
- EU is "yes" only if you can choose a specific EU region, or it's the default. "Europe" isn't always the EU.
- Retention that differs by plan or product goes in the note. The days column stays empty.
- A new row on a tool that isn't company-wide must give the same verdict as its card.

## Tool by tool

| Tool | Added | Still unknown, and why |
|---|---|---|
| Ahrefs | Free, personal and business: DPA. Business: trains on your content | EU, ZDR and retention: no clear statement found |
| Apollo | Free: DPA. Free and business: retention note | EU and ZDR: no clear statement found |
| Braintrust | Business: EU, retention note | ZDR: offered only when it runs in your own cloud account |
| Clay | Business: retention note | EU: data is "primarily processed in the United States", which doesn't rule out other places |
| Coda | Business: DPA, retention note | EU and ZDR: no clear statement found. Free and personal DPA: not clear it applies |
| Docusign | Business: trains with an opt-out, DPA | EU, ZDR and retention: no clear statement found |
| E2B | API: EU | DPA link: it's only sent on request |
| Exa | API: trains, DPA, EU, retention note | ZDR: only on Growth and Enterprise. DPA link: it's in the trust centre |
| Firecrawl | API: retention note | The DPA "yes" on file covers the higher plans only, not Free or Hobby |
| Helicone | Nothing | Retention and EU were already on file. No DPA page found |
| Help Scout | Nothing | Not read: site blocked in this environment |
| Klaviyo | Nothing | Not read: site blocked in this environment |
| LlamaIndex | Free, personal, business and API: DPA, EU, retention note. Business: doesn't train | ZDR: files are deleted within 48 hours, which isn't zero |
| Mailchimp | Free, personal and business: DPA | EU: it says its own servers are in the US. Training: unknown, like the card |
| Mixpanel | Free and business: DPA, EU, retention note. Free: doesn't train | ZDR: no clear statement found |
| Modal | API: retention note | EU: storage and logs are in the US |
| Pipedrive | Nothing | DPA, retention and EU were already on file. ZDR: not stated on the pages read |
| Qdrant | Nothing | Not read: site blocked in this environment |
| Reclaim | Free and business: retention note | ZDR: no clear statement found. Free DPA: not clear it applies |
| Rippling | Nothing | Its DPA, AI and privacy pages loaded empty |
| Segment | Nothing | Not read: site blocked in this environment |
| Semrush | Free, personal and business: DPA, retention note | EU and ZDR: no clear statement found |
| Smartsheet | Business: DPA, retention note | See the recheck above |
| Snowflake | Business: retention note | DPA: its main website refused the browser. Its documentation was read |
| Superhuman | Business: DPA | Company-wide mark, so the row is hidden. Training is left unknown |
| Tabnine | Nothing | See the recheck above |
| Typeform | Free, personal and business: DPA. Free: retention note. Business: EU on Enterprise | Training: unknown, like the card |
| Weights & Biases | Free and personal: no EU. Business: EU on Dedicated Cloud. All: retention note | ZDR: no clear statement found |
| Weaviate | Nothing | Not read: site blocked in this environment |
| Workday | Business: DPA | EU, ZDR and retention: no clear statement found |

## Things to know

- **Docusign's AI training depends on what you bought.** Its table says yes for IAM. For eSignature alone it says no under a
  Master Services Agreement, but yes for web customers who bought on or after 8 July 2026. It says data is made anonymous first.
- **Modal's zero-retention "yes" is too broad.** It covers Servers, Endpoints and Model APIs. Function inputs and outputs are kept
  for up to 7 days. The value was already on file, so this package adds a note and leaves it alone.

## Pages that could not be read

| Vendor | Page | Why |
|---|---|---|
| Help Scout, Klaviyo, Qdrant, Segment, Weaviate | Whole site | Hosts not on this environment's allowed list, and adding them was refused |
| Rippling | DPA, AI and privacy pages | Loaded empty: they need a script host that is blocked |
| Tabnine | Privacy PDF, trust centre | On hosts outside the allowed list |
| Tabnine | tabnine.com/dpa | 502 error |
| Tricentis | AI terms, DPA | Connection failed, probably a redirect to a blocked host |
| Snowflake | Main website | 403, refuses automated readers |
| Coda | help.coda.io | 403, refuses automated readers |
| Typeform | help.typeform.com | 403, refuses automated readers |
| Pipedrive | Pricing page | 403, refuses automated readers |
| Pipedrive | support.pipedrive.com | Could not be reached |

To finish the five unread tools, their hosts need adding to the environment's allowed list first.

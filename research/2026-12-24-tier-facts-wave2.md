# Tier facts wave 2: research summary, 24 December 2026

**Outcome: partial.** 2 rows for 1 tool out of 25 requested. 21 tools were not
researched, because their sites could not be reached or were not tried. Nothing is
claimed about them. Package: `data-updates/2026-12-24-tier-facts-wave2/` (held).

## What blocked the rest

The session's network policy refused the vendor hosts (`getaddrinfo ENOTFOUND`).
Elliot approved a new cloud environment, "PolicyPeek", that allows 20 vendor hosts, but
WebFetch in this session still refused every one of them tried after the change. A new
session started on that environment should be able to read them.

No quote was taken from search results, secondary sites, memory or older quotes in
this repo.

## GitHub Copilot (github.com)

Read on 24 December 2026 through WebFetch, in pieces of up to 125 characters. The
pieces for the seeded rows are in `evidence/github-copilot.txt`. No full page capture
exists.

| Tier | Result | Source |
|---|---|---|
| `consumer_free` | Included: trains, opt-out available | https://github.com/features/copilot |
| `paid_personal` | Included: trains, opt-out available. The heading names Pro and Pro+, not Max | https://github.com/features/copilot |
| `business_team` | Left out, see below | https://github.com/customer-terms/github-generative-ai-services-terms?locale=en-US |
| `api_sdk` | Left out: no page read states API terms | – |

### Why `business_team` is left out

The Generative AI Services Terms (version March 2026) say, under "Use of Data for
Model Training": "GitHub will not use Inputs or Outputs to train generative AI
models," unless the customer has given documented instructions.

The same terms limit who they cover: "If you do not purchase GitHub under a volume
licensing agreement, this document does not apply to you." Purchases through Microsoft
are excluded too. The Copilot FAQ describes Business and Enterprise data use separately
but has no sentence on whether that data trains models. Recording "no" for the whole
tier would go further than the pages do.

A DPA is available: "The GitHub DPA applies to the processing of data for GitHub
Enterprise Cloud, GitHub Enterprise (Unified), GitHub Teams, and GitHub Copilot."
(https://github.com/customer-terms). A row with only the DPA would leave training
`unclear`, which the evaluator turns into `unrated`, so it was not seeded.

**For Elliot:** if terms for volume-licence customers are enough for `business_team`,
this row can be added as "no".

Not read: `docs.github.com` (privacy statement, terms of service) and `github.blog`.
Neither resolved.

## Shared domains, skipped

`google.com` (Gemini), `microsoft.com` (Microsoft Copilot) and `amazon.com` (Amazon Q
Developer) have `shared_domain: true` in `frontend/data/tools.json`.
`evaluateContext()` returns `shared_domain_unverified` for these before it looks at
tier facts, so a row would have no effect.

## Not researched

| Tool | Host to read | Allowed in the "PolicyPeek" environment |
|---|---|---|
| figma.com | help.figma.com | yes |
| elevenlabs.io | elevenlabs.io | yes |
| deepseek.com | cdn.deepseek.com | yes |
| cohere.com | cohere.com | yes |
| supabase.com | supabase.com | yes |
| replit.com | replit.com | yes |
| bolt.new | stackblitz.com | yes |
| lovable.dev | lovable.dev | yes |
| runway.com | runway.com | yes |
| canva.com | www.canva.com | yes |
| hubspot.com | knowledge.hubspot.com | yes |
| intercom.com | www.intercom.com | yes |
| zendesk.com | support.zendesk.com | yes |
| zoom.com | www.zoom.com | yes |
| otter.ai | otter.ai | yes |
| fireflies.ai | fireflies.ai | yes |
| granola.ai | docs.granola.ai | yes |
| n8n.io | n8n.io | yes |
| miro.com | help.miro.com | yes |
| midjourney.com | docs.midjourney.com | no, limit of 20 hosts per request |
| suno.com | suno.com | no, limit of 20 hosts per request |

## To finish the wave

1. Start a session on the "PolicyPeek" environment and read the hosts above.
2. Save each page's text in the package's `evidence/` folder, add rows to `sources.mjs`
   and run `generate.mjs`. The test in `scripts/tests/` picks up new rows by itself.

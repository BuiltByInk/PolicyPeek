# Tier facts wave 2: research summary, 24 December 2026

**Outcome:** 38 rows for 18 of the 25 requested tools. Package:
`data-updates/2026-12-24-tier-facts-wave2/` (held). Its README lists every row, quote,
caveat and omission; this note covers how the research was done and what is left.

## How the pages were read

A first session could only read GitHub, because its network blocked the other vendor
hosts. A second session, on the "PolicyPeek" environment, read the rest the same day.

- All pages were fetched live with WebFetch on 24 December 2026.
- Each quoted paragraph was copied from the raw page text and matched word for word.
  Model-written summaries of long pages were not used as evidence.
- Pages cut off at about 40,000 characters were read to the end where an exception
  later in the page could have changed a row (Suno, Zoom, Fireflies, ElevenLabs,
  Supabase, Cohere and StackBlitz terms).
- No quote came from search results, secondary sites, memory or older quotes in this repo.

## Where the plan changes the answer

| Tool | Tier | Published verdict | Tier verdict |
|---|---|---|---|
| Supabase | `paid_personal`, `business_team` | `not_compliant` | `compliant` |
| Bolt.new | `business_team` | `compliant_with_caveats` | `compliant` |
| Lovable | `business_team` | `compliant_with_caveats` | `compliant` |
| Replit | `business_team` | `unrated` | `compliant_with_caveats` |
| Cohere | `api_sdk` | `compliant` | `compliant_with_caveats` |

## Published verdicts to recheck

These are outside this package, which does not change `tools`.

- **Supabase (`not_compliant`)**: the terms say Supabase will not use Customer Data, AI
  input or AI output to train any model without written consent
  (https://supabase.com/terms, section 8b).
- **Cohere (`compliant`)**: the published quote covers private and third-party cloud
  deployments only. On Cohere's own platform, the SaaS Agreement allows training unless
  the customer opts out (https://cohere.com/saas-agreement, section 2a).
- **Bolt.new (`compliant_with_caveats`)**: since the 2 December 2026 policy, accounts in
  the EEA, UK and Switzerland are excluded from training
  (https://stackblitz.com/privacy-policy, section 5C).

## Tools with no rows

| Tool | Why | What would unblock it |
|---|---|---|
| midjourney.com | docs.midjourney.com returns HTTP 403 to automated reads | Someone reads the pages in a browser |
| miro.com | help.miro.com returns HTTP 403 | Allow `miro.com` (legal pages), or read in a browser |
| canva.com | Trust, terms and AI pages return HTTP 403. The privacy policy loads but states no default | Someone reads the pages in a browser |
| otter.ai | The opt-out for non-Enterprise plans is on a host that is not allowed | Allow `help.otter.ai` |
| google.com, microsoft.com, amazon.com | Shared domains: `evaluateContext()` ignores tier facts for them | Nothing, skipped by design |

Two more hosts could fill gaps for tools that already have rows: `docs.replit.com`
(where the Replit opt-out is) and `docs.dev.runwayml.com` (Runway API terms).

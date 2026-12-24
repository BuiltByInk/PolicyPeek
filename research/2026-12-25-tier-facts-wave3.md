# Tier facts wave 3: status, 25 December 2026

**Status: not complete. No rows, no SQL package and no test exist yet.** The live
vendor pages could not be read, and rows are only seeded from pages read live.

## Scope

`frontend/data/tools.json` has 87 tools: 36 have tier facts from waves 1 and 2, 3 are
shared domains (amazon.com, google.com, microsoft.com), and 48 remain:

abacus.ai, ahrefs.com, apollo.io, base44.com, buffer.com, canva.com, copy.ai,
descript.com, duckduckgo.com, dust.tt, frase.io, freshdesk.com, hancocyber.com,
harvey.ai, heygen.com, ideogram.ai, invideo.io, jasper.ai, kagi.com, kling.ai,
lumalabs.ai, mailchimp.com, meshy.ai, midjourney.com, miro.com, moises.ai, monday.com,
otter.ai, photoroom.com, pictory.ai, pika.art, poe.com, raycast.com, read.ai,
remove.bg, retool.com, rev.com, semrush.com, spellbook.com, stability.ai, synthesia.io,
tealhq.com, tldv.io, veed.io, venice.ai, wordtune.com, writesonic.com, you.com

`hancocyber.com` is `not_ai_tool`; `evaluateContext()` ignores tier facts for it.

## What blocked the reads

- The vendor hosts were added to the "PolicyPeek" cloud environment during the session.
  WebFetch still could not resolve the ones tried (`ENOTFOUND`), because the running
  machine kept its start-up network rules. A session started afterwards should not have
  this problem.
- HTTP 403 to WebFetch: `docs.midjourney.com`, `help.miro.com` and
  `www.canva.com/policies/ai-product-terms/`. These need a person with a browser.

## otter.ai: read, no row

Read on 24 December 2026 (UTC): privacy policy, terms, privacy-security, enterprise,
pricing and business pages.

- Training is stated without a plan split. The enterprise page offers "AI model training
  opt-out" through the account manager.
- The self-serve opt-out behind the published `compliant_with_caveats` verdict is on
  `help.otter.ai`, which was not reachable. A row without it would evaluate to
  `not_compliant` on missing evidence.

## Published verdicts

No contradiction with a live page has been established. Except for Otter's training
statement, no published verdict was checked.

Worth checking first, from the quotes stored in `tools.json` (not from live pages):

- **harvey.ai** (`not_compliant`): the quote is about publicly available information,
  not customer data.
- **retool.com** (`compliant`): the quote covers only Google Workspace data.
- **spellbook.com** (`compliant`): the quote covers only email data.
- **rev.com** (`compliant`): the quote covers Rev's service providers, not Rev itself.

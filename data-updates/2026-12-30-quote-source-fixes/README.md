# Better quotes and sources for n8n, Raycast, Kagi and Retool, 30 December 2026

**Held. Not applied to any database, and the live site is unchanged.** All four cards stay `compliant`. **No verdicts change.**

The old quotes are all still on the vendors' pages, so nothing was misquoted. They were weak support for "Doesn't train on your data".

| Tool | Why the old quote was weak | New quote | Now cites |
|---|---|---|---|
| n8n | It sits in the paragraph about signing up for a paid plan | "We do not use personal data processed in connection with the Website or Services [...] to train n8n or third party machine learning (ML) models." | Same privacy policy (21 December 2026) |
| Raycast | Covers outside AI providers only, "where available" | "Raycast does not use Inputs to train, tune or customise its models." The provider quote stays as well | Terms (21 December 2026), privacy policy |
| Kagi | "Whenever possible" | "your data is never used to train AI models (not by us or by the LLM providers)" | Assistant page, AI provider list, privacy policy |
| Retool | Covers Google Workspace data only | "Neither Retool nor the providers of the third-party models will use agent inputs or outputs to train or fine-tune models." Plus a matching line for its AI app builder | Agents FAQ, app security page, customer terms, privacy policy |

## Limits the new cards state

- **Kagi:** its provider list marks one model, Qwen3.8 Flash, "Not verified" for training. That sits badly with "never", so the card says so.
- **Retool:** Enterprise customers who bring their own AI key depend on their agreement with that provider.
- **Raycast:** chats through your own AI account follow that provider's terms.

## Novita AI stays `compliant`

Decided by Elliot, 30 December 2026. Novita doesn't train by default on models it hosts, but models it passes to another company follow that
company's terms. DeepInfra has the same kind of exception and is also `compliant`. This package doesn't touch either card.
`verify.sql` checks that both are still `compliant`.

## Raycast and Retool may have no policy facts in live D1

`DECISIONS_NEEDED.md` (25 December) lists both among the cards whose facts exist only in this repo. `apply.sql` works either way: if the
row is there it is updated, and if not, only the card changes. It doesn't add the missing rows. That is still the open item there.

## Files

- `before.json`: the four cards and their facts as in the catalogue snapshot. Rollback restores this.
- `sources.mjs`: what changes, with the quote behind each fact.
- `evidence/`: the quoted passages, with address, read time and page date.
- `generate.mjs`: writes the SQL. Stops if a quote isn't in `evidence/` word for word, or if a verdict would change.
- `apply.sql`: checks all four cards first. If any has changed since the review it stops and writes nothing. A second run stops too.
- `verify.sql`: read-only. 5 results, all must say `ok`.
- `rollback.sql`: puts everything back. Safe to run twice. Leaves any card edited since.

Test: `node --test scripts/tests/quote-source-fixes-2026-12-30.test.mjs`

## To release (Elliot)

1. Run `apply.sql`, then `verify.sql`, as in section 12 of `DEPLOY_RUNBOOK_2026-12-24_PRIVACY_AS_CODE.md`. Any order with the other held
   packages of 29 and 30 December.
2. Ask an agent to refresh the catalogue snapshot, and to update the guides that still show the old quotes: the AI coding tools, UK no-training,
   DeepSeek, Kimi, Mailchimp, Poe, Venice AI and Zapier guides.
3. Merge that when CI is green, then deploy the site.

# Consistency warnings and "Policy unclear" re-check, 30 December 2026

**Approved by Elliot on 30 December 2026, not applied yet.** Nothing here has been run on any D1, and the live site is unchanged.
It updates 7 cards. **One verdict changes: Cursor, from "Policy unclear" to `compliant`.** That reverses the 13 December
decision. The reasons are in the next section.

Every quote comes from the vendor's own live page, read on 30 December 2026 (UTC). Results for all 27 tools checked,
including the 20 left alone, are in `research/2026-12-30-consistency-and-unrated-audit.md`.

## Cursor: approved

Elliot approved this change on 30 December 2026, because the terms are an explicit opt-in promise.

Cursor's terms (updated 3 September 2026, https://cursor.com/terms-of-service, section 1.3) say:

> ANYSPHERE WILL NOT USE CONTENT TO TRAIN, OR ALLOW ANY THIRD PARTY TO TRAIN, ANY AI MODELS, UNLESS YOU’VE EXPLICITLY AGREED TO THE USE OF CONTENT FOR TRAINING.

Its privacy policy (updated 6 November 2026, https://cursor.com/privacy) says:

> We do not use Inputs or Suggestions to train our models, or permit third parties to use them for training, unless: (1) they are flagged for security review […], (2) you explicitly report them to us […], or (3) you’ve explicitly agreed to their use for such training purposes.

**For the change:** this is an opt-in rule covering all users on these terms, and opt-in is what `compliant` means. On
13 December the card was set to unclear using the help page and the data use page. Neither states a default for individuals.
The terms and privacy policy do.

**Against it:**

- No page we read says whether Privacy Mode starts on or off for an individual account.
- The data use page says that if you "choose to turn off" Privacy Mode, Cursor may train on your code.
- A governance page mentions "personal accounts (which might not have Privacy Mode enabled)".
- If Privacy Mode starts off for some people, the pages don't show what counts as their explicit agreement.

The new card text tells people to check the setting. To drop the change and leave Cursor unclear, remove `cursor.com` from `CHANGES` in
`sources.mjs`. `LINKED_TIER` and the Cursor checks in `generate.mjs` and the test have to go too, so ask an agent to do it.

## What changes

| Tool | Verdict | Opt-out available on | Card text |
|---|---|---|---|
| Cursor | unrated → **compliant** | unclear → not applicable | New |
| ElevenLabs | unchanged | unclear → free | Quote updated: the policy now says "build, train, test and improve" |
| Freshdesk | unchanged | unclear → business | New: the terms changed on 14 December |
| HeyGen | unchanged | unclear → paid | New: the terms changed on 22 December |
| HubSpot | unchanged | unclear → free | Same, one source added |
| Intercom | unchanged | unclear → business | Same |
| PostHog | unchanged | unclear → free | Same |

All seven get today's check date and today's quotes. The consistency check goes from 12 warnings to 6.

## Other judgement calls

Elliot decided on 30 December 2026 to keep HeyGen's verdict with the clearer wording, and to leave Asana unchanged.

- **HeyGen is a real mismatch, not stale wording.** Its terms give an opt-out for paid plans only. On the Free Plan they
  let HeyGen train on eligible content and pass it to third parties to train their models, and name no opt-out. Its privacy
  policy, updated the same day, offers an opt-out by email with no plan named. The verdict stays as it is because the two pages
  disagree, and the card now opens "Rated on paid plans" and says so. If you rate free accounts on the terms alone, HeyGen would be
  `not_compliant`. Asking HeyGen would settle it.
- **Freshdesk and Intercom are "business"** because neither has a free plan and both sell to companies. This matches the
  Freshworks card, which uses the same terms. The site will say the opt-out is "limited to business plans".
- **Freshdesk's old text about a licence ending after 180 days** is gone from the terms, so it is gone from the card.
- **Six warnings stay**: Asana, DeepSeek, Otter, Recraft, Slack and Zendesk. Their pages don't tie the opt-out to a plan, or
  couldn't be read. Asana may be a bigger problem than its warning suggests: see the research note.

## Order with the 29 December package

Apply `data-updates/2026-12-29-deepening-batch1-dev/` **before** this one. It checks that Cursor is still unrated, so it
will stop if this one has already run. It also adds a Cursor paid plan row with training "unclear". This package changes that
row to match the new card, and does nothing if the row isn't there. Run that package's `verify.sql` before applying this
one: afterwards its card check will say `FAIL`, because Cursor's verdict has moved. To undo both, roll this one back first.

## Files

| File | What |
|---|---|
| `before.json` | The seven cards and their facts as in the catalogue snapshot. Rollback restores this. |
| `sources.mjs` | The new facts and the quote behind each one. |
| `evidence/` | The quoted passages for all the tools, with URL and read time. |
| `generate.mjs` | Writes the SQL. Verdicts come from `computeVerdict()`. Refuses a quote that isn't in `evidence/` word for word. `--check` confirms the SQL is current. |
| `apply.sql` | Guarded. Stops and writes nothing if any card or its facts changed. A second run stops too. |
| `verify.sql` | Read-only. Four results, all must say `ok`. |
| `rollback.sql` | Puts everything back. Safe to run twice. Leaves any card edited since. |

Test: `node --test scripts/tests/consistency-and-unrated-audit-2026-12-30.test.mjs`

## To release (Elliot)

1. Run `apply.sql`, then `verify.sql`, as in section 12 of `DEPLOY_RUNBOOK_2026-12-24_PRIVACY_AS_CODE.md`.
2. Ask an agent to refresh the catalogue snapshot, and in the same change:
   - **Cursor:** replace the hand-written "We can't tell" answer, description and FAQ in `frontend/src/toolOverrides.ts`. They would
     contradict the new badge. Update the coding guides, tests and samples that call Cursor unclear.
   - **HeyGen:** update its guide, which describes the opt-out without the paid-plan limit.
3. Merge that when CI is green, then deploy the site.

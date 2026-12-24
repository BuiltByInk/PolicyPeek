# 24 Dec 2026: opt-out plan for two tools

**Held. Not run on any D1.** For Elliot to approve and run by hand. It changes `opt_out_available_on` from `unclear` to
`free` for two tools, and adds the vendor quote, link and date. No verdict changes.

Reasons for all 21 findings: `research/2026-12-24-catalogue-consistency-triage.md`.

| Tool | Why `free` | What the approved card says about the plan |
|---|---|---|
| figma.com | The vendor says Starter admins can switch training off | Starter is the free plan |
| meshy.ai | The vendor offers the opt-out to "non-Enterprise Customers" | That covers Free and Pro |

For both, the link between the plan and "free" is from our approved card, not from the quote.
Quotes and dates come from evidence stored in the repo. The vendor pages were not read again.

Taken out after review:

- **jetbrains.com:** the stored quote is about analytics, not training.
- **openai.com:** the stored quote says Free chats may be used for training. No stored quote says the opt-out covers Free.

## 1. Check first (read-only)

The repo disagrees about the live database: `DECISIONS_NEEDED.md` row 1 says the ten-tool update of 22 December is
live, but that package says it was never run.

```bash
cd backend
npx wrangler d1 execute policypeek-db --remote --command "SELECT t.domain, f.opt_out_available_on, json_extract(f.evidence, '$.opt_out_available_on.origin') AS origin FROM tool_policy_facts f JOIN tools t ON t.id = f.tool_id WHERE t.domain IN ('openai.com','figma.com','jetbrains.com','meshy.ai','granola.ai','claude.com','kimi.com','mistral.ai','kling.ai','photoroom.com') ORDER BY t.domain"
```

- **All ten `unclear`:** go on to step 2. Don't run the 22 December package as well.
- **All ten `free`:** the 22 December package is live. Don't run this one. Decide whether to keep the eight values this
  review found too weak: openai.com, jetbrains.com, granola.ai, claude.com, kimi.com, mistral.ai, kling.ai and photoroom.com.
- **Anything else:** stop and ask.

## 2. Apply (production)

Back up first, as in step 1 of `DEPLOY_RUNBOOK_2026-12-24_PRIVACY_AS_CODE.md`. Then, from `backend/`:

```bash
npx wrangler d1 execute policypeek-db --remote --file ../data-updates/2026-12-24-consistency-cleanup/apply.sql
npx wrangler d1 execute policypeek-db --remote --file ../data-updates/2026-12-24-consistency-cleanup/verify.sql
```

`malformed JSON` means the guard stopped it because a row has changed. Nothing was written. Every `verify.sql` result must
be `ok`. If Wrangler prints only a summary, run the check in step 1 again: figma.com and meshy.ai must show `free`.

**Way back:** the same command with `rollback.sql`. It only touches values this package wrote.

## 3. Bring the repo in line

In a follow-up pull request, add the two values to `data-updates/2026-11-30-structured-facts/facts.source.mjs` as
`a: ["free", ...]`, then run `node scripts/build-policy-facts.mjs --write`. Never edit
`tools.json` by hand. The consistency check should then report 19 findings instead of 21.

Test: `node --test scripts/tests/consistency-cleanup-2026-12-24.test.mjs`

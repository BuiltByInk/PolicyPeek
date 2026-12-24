# Catalogue consistency: the 21 findings

24 December 2026. Source: `node scripts/check-catalogue-consistency.mjs` (21 findings, 21 of 87 tools).

**Result:** two can be fixed from evidence we already hold. The other 19 should stay `unclear` for now. No verdict is wrong.

All 21 come from one check, `opt_out_listed_but_availability_unclear`: the card explains how to opt out, but not which
plans can. The checks that compare verdicts with training facts found nothing.

**Test used:** `opt_out_available_on` is the lowest plan the vendor *says* the opt-out covers. "It doesn't mention a paid
plan" is not enough. This used stored evidence only; no vendor page was read again.

| Group | Tools | Action |
|---|---|---|
| A. Evidence is enough | 2 | Change to `free` (held package) |
| B. One sentence missing | 3 | Find one vendor sentence, then fix |
| C. Plan is only implied | 5 | Keep `unclear` |
| D. Vendor doesn't say | 11 | Keep `unclear` |

## A. Fix now: `unclear` to `free` (2)

Package: `data-updates/2026-12-24-consistency-cleanup/`.

| Tool | Stored vendor wording | Link to a free plan |
|---|---|---|
| figma.com | "Admins of a Starter team can toggle off content training at any time in the team's settings." | Card: "free Starter plan" |
| meshy.ai | "... from non-Enterprise Customers to train ... You may opt out of such use by contacting support@meshy.ai." | Card: Free and Pro are non-Enterprise |

## B. One sentence missing (3)

| Tool | What we have | What is missing |
|---|---|---|
| granola.ai | "By default on Basic and Business plans ..." and "You can opt out at any time." | A vendor sentence saying Basic is free |
| openai.com | "When you use our services for individuals (Free, Plus, Pro), we may use your content to train our models." and "To opt out, turn off Improve the model for everyone ..." | A vendor sentence saying the opt-out covers Free. The first quote is about training, the second names no plan |
| hubspot.com | Our card says "Same terms on the free CRM" | The vendor's own words for that |

## C. Plan is only implied (5)

| Tool | Why it isn't enough |
|---|---|
| claude.com | The policy separates consumer from business accounts. The quote names no plan |
| kimi.com | The quote separates personal from enterprise workspaces. It doesn't say free |
| mistral.ai | It names Vibe, Teams and Enterprise, not a free plan |
| kling.ai | "The Services we provide to you could be free or paid services" doesn't say who can opt out |
| photoroom.com | The free account sentence is about the licence, not the opt-out |

`free` may well be right for all five. A page that names the plan next to the opt-out would settle each one.

## D. Vendor doesn't say (11)

| Tool | What the cited pages say |
|---|---|
| asana.com | Change it in the Admin Console. No plan named |
| deepseek.com | "Improve the model for everyone" can be turned off. No plan named |
| elevenlabs.io | The privacy policy doesn't say which plans have the setting |
| freshdesk.com | Customers can opt out. It doesn't say which plans include Freddy or the opt-out |
| heygen.com | Opt out by contacting them. No plan named |
| intercom.com | Customers can opt out; trial accounts are excluded. Doesn't say if a free plan exists |
| jetbrains.com | The stored opt-out quote for the Non-commercial licence is about analytics, not training |
| otter.ai | The policy names no plan. The help page refused our request (403) |
| recraft.ai | Opt out in profile settings. Doesn't say if the Free Tier has that setting |
| slack.com | A workspace owner can email. Free and paid are not separated |
| zendesk.com | "Customer may opt out". No plan named |

Reasons in B to D come from the 22 and 23 December reviews in `data-updates/`, checked against the stored quotes.

## Conflict with the 22 December package

`data-updates/2026-12-22-optout-availability-triage/` marks ten tools `free`: group A, all of group C, granola.ai, openai.com and jetbrains.com.
This review keeps only group A. **Run one package or the other, never both.** `DECISIONS_NEEDED.md` says the older one is
already live, while its own README says it isn't. The new package's README starts with a read-only check that settles it.

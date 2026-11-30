# 30 Nov 2026: fix source pages that failed watcher run `run-2026-11-30T14-15-23-973Z`

**Held for Elliot's approval.** Draft PR only. Nothing here has been merged, deployed, or run against `policypeek-db` or the watcher D1 (local or remote).

## Files

| File | Runs against | What it does |
|---|---|---|
| `watch-targets.sql` | watcher D1 only | Sets 12 un-fixable targets to `active = 0` (manual check only). Adds 2 Windsurf targets on their new hosts and retires the 2 redirecting windsurf.com URLs. Every statement is keyed on exact `(tool_slug, policy_url)`. |
| `verify.sql` | watcher D1 only | Five checks with expected counts. |
| `card-source-urls.sql` | `policypeek-db` | Windsurf `source_urls` only. **Held twice**: run only after the Windsurf verdict re-check below and Elliot's yes. No other card needs a source URL change. |

Code change in this PR: the watcher now accepts `text/markdown` (treated as plain text). See "Tabnine" below and `research/manager/inbox/backend-2026-11-30-watcher-accept-markdown.md`.

Validated only on a scratch SQLite: the watcher migrations 0001–0003, seeded with `scripts/seed-watch-targets.ts` from `main`'s `frontend/data/tools.json` (70 tools, 100 targets). Both SQL files ran twice cleanly, and every `verify.sql` check matched (88 of 102 targets active afterwards). The card SQL ran on a scratch `backend/schema.sql` copy and changed only the Windsurf row.

## Rules applied

A replacement URL had to be on the vendor's own domain, fetchable without JavaScript, allowed by robots.txt, and carry the card's cited AI-training wording. No sourcing guard was relaxed. Each new target's `pinned_host` is the URL's own host, `extra_hosts` stays NULL, and https-only, robots, size and timeout limits are unchanged. Copies on third-party hosts (intercom.help, notion.site, conductatlas.com) were rejected.

**Limit of this check:** this sandbox has no direct internet access, so nothing was fetched with the watcher's user agent or from Cloudflare egress. The 403s could not be retried here. Pages were checked with web search and a generic web fetch. The first watcher dev run after approval is the real test for the two new Windsurf targets (robots group for our UA, 200 status, no further redirect).

## Results

| Tool | Old URL | New URL or "manual" | Reason |
|---|---|---|---|
| Freshdesk Freddy | https://www.freshworks.com/terms/supplemental-terms/ | manual | 403. The only other copies are dated archive versions on the same blocked host. The Freddy AI FAQ (freddyaisupport.freshworks.com) words the opt-out differently, and the card says the Supplemental Terms take precedence. No PDF found. |
| Meshy | https://www.meshy.ai/terms-of-use | manual | 403. The only alternatives are localised copies on the same host, and the `/cs/` copy shows "Last Updated: March 7, 2026", not the card's 19 Sep 2026. The Notion copy is on a shared host. |
| Midjourney | https://docs.midjourney.com/hc/en-us/articles/48067080311309-Public-Summary-of-Training-Content | manual | 403 on the help-centre host. No copy found on www.midjourney.com. |
| Midjourney | https://docs.midjourney.com/hc/en-us/articles/42829949256205-AB2013-Documentation | manual | Same as above. |
| Miro | https://help.miro.com/hc/en-us/articles/22874000865554-Miro-AI-quality-improvements | manual | 403. The short `/hc/articles/<id>` form is the same host. Miro's own blog post on this is Japanese-only and worded differently. The AI Terms and Privacy Policy on miro.com are still watched. |
| Miro | https://help.miro.com/hc/en-us/articles/11277533556626-Miro-AI-Admin-security | manual | Same as above. |
| Otter.ai | https://help.otter.ai/hc/en-us/articles/25352082563863-Provide-feedback-to-Otter | manual | 403. No other official page carries the opt-out steps. otter.ai/privacy-policy is still watched. |
| Perplexity AI | https://www.perplexity.ai/help-center/en/articles/11564572-data-collection-at-perplexity | manual | 403. The same article on intercom.help is a third-party host (rejected). The `perplexity.ai` apex copy is untested and probably redirects to the blocked www host. |
| Perplexity AI | https://www.perplexity.ai/help-center/en/articles/10352990-account-settings | manual | Same as above. |
| Replit AI | https://replit.com/privacy-policy | manual | 403. No other official copy. The card is `unrated` and quotes ad-sharing wording, not AI-training wording. Last checked 3 Sep 2026, so a manual re-read is due anyway. |
| Kling AI | https://kling.ai/docs/privacy-policy | manual | Rendered by JavaScript. The only static `.md` copy on kling.ai is the separate "Privacy Policy of API Service". The card's training wording comes from the User Policy, which is still watched. |
| Tabnine | https://docs.tabnine.com/main/welcome/readme/privacy.md | unchanged (code fix) | Served as `text/markdown`. The watcher now accepts it, with a test. See the recommendation below. |
| Poe | https://poe.com/pages/privacy | manual | robots.txt disallows our UA, and we respect that. The Privacy Center (`/pages/privacy-center`) was also refused by robots to a generic fetcher. Poe now has no watched source. |
| Windsurf | https://windsurf.com/security | https://docs.devin.ai/admin/security | 302 to this page. The cited wording is still present (see below). |
| Windsurf | https://windsurf.com/privacy-policy | https://cognition.com/legal/privacy-policy | 302 to this page. Last updated 26 Oct 2026. |

Cards left with **no** watched source after this: Midjourney, Perplexity, Replit and Poe. Add them to the manual re-check list.

## Tabnine: recommendation

**Accept `text/markdown` (done in this PR) and keep the URL.**

- The `.md` URL is the exact document the card cites, and web fetch confirms both quotes are in it verbatim. No card change is needed.
- Markdown diffs cleanly. GitBook HTML adds navigation and UI chrome that normalising only partly removes, which would create false "changed" alerts.
- It doesn't weaken any guard. It is the same plain-text path as `text/plain`, under the same https, host pin, robots, 500 KB and 10 s limits. `text/x-markdown` and every other type stay refused.
- The alternative, swapping to the HTML page `https://docs.tabnine.com/main/welcome/readme/privacy`, would also change the public card source. I couldn't confirm here whether GitBook serves the body as static HTML to a bot without an Accept header.

## Windsurf: wording check and verdict flag (verdict NOT changed)

At https://docs.devin.ai/admin/security (checked 30 Nov 2026):

- Still present verbatim: "By default, we may use your data for model training purposes to improve and enhance the Services."
- Still present: "After you opt out, your data will not be used for training and Zero Data Retention will be enabled with our model providers."
- Still present: "If you are an Enterprise customer, we will never train on your data without your express prior written consent."
- **New condition:** "If you're on a paid plan, you can opt out at any time on the Data Controls settings page." Teams: "only an administrator can exercise the opt-out."
- The page does not mention Windsurf.

At https://cognition.com/legal/privacy-policy (last updated 26 Oct 2026): it covers "using User Content to train, fine tune and improve the models that power our Services". It offers no training opt-out (only sale/sharing/advertising choices) and does not mention Windsurf.

**The card's verdict may need re-checking**, for two reasons:

1. The opt-out is now stated for paid plans only. A free-plan user appears to have no opt-out, which under `rules.ts` would be `not_compliant` for that tier. The card is `compliant_with_caveats`.
2. Both pages are Cognition-wide (Devin docs and the parent company's privacy policy) and don't name Windsurf. Decide whether Windsurf is still a separate product, and whether the shared-domain rule applies.

Alternative wiring, not recommended: keep the old windsurf.com URLs and set `extra_hosts` to `["docs.devin.ai"]` and `["cognition.com"]` respectively. This is commented out in `watch-targets.sql`.

## Apply order (after approval)

1. Merge and deploy the code change (Elliot only).
2. Watcher D1: `watch-targets.sql`, then `verify.sql`.
3. Re-check the Windsurf verdict. Only then run `card-source-urls.sql` against `policypeek-db`, and re-run the seed so the new Windsurf rows get their `card_status`.

The seed script doesn't touch `active`, so re-seeding won't reactivate the manual rows.

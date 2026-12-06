# 1 Dec 2026: Granola re-check and watcher redirect hosts

**Held for Elliot's approval.** Draft PR only. Nothing here has been merged, deployed, or run against `policypeek-db` or the watcher D1 (local or remote). The only remote access was read-only `SELECT`s on the watcher D1 (`watch_targets`, `results`, `runs`, `elliot_queue`) to read the 30 Nov run results.

## Files

| File | Runs against | What it does |
|---|---|---|
| `watch-targets.sql` | watcher D1 only | Granola: 3 new targets on `docs.granola.ai`, old `www.granola.ai/privacy` row gets `extra_hosts = ["docs.granola.ai"]` and is retired. Zoom: both rows get `extra_hosts = ["zoom.us"]`. Cursor and Gemini: **no change** (see below). |
| `verify.sql` | watcher D1 only | Seven checks with expected counts. |
| `card-source-urls.sql` | `policypeek-db` | Granola `source_urls` only. **Held**: needs Elliot's yes. Verdict and summary unchanged. |
| `workers/policy-watcher/test/extraHostsUpdate.test.ts` | local | Fails if this update allows a host outside the vendor's own domain, or ever allows grok.com / www.google.com. |

## What the watcher saw (watcher D1 `results`, read-only)

| Target | 14:15 | 15:38 | 19:45 |
|---|---|---|---|
| `https://www.granola.ai/privacy` | redirect → docs.granola.ai | redirect → docs.granola.ai | redirect → docs.granola.ai |
| Zoom terms + privacy statement (www.zoom.com) | redirect → zoom.us | redirect → zoom.us | redirect → zoom.us |
| `https://cursor.com/help/security-and-privacy/privacy` | 200 cursor.com | 200 cursor.com | **redirect → docs.grok.com** |
| `https://support.google.com/gemini/answer/13594961` | redirect → www.google.com | redirect → www.google.com | 200 support.google.com |

## Granola verdict: unchanged (`compliant_with_caveats`)

Read 1 Dec 2026 on Granola's own pages:

- Privacy policy, https://docs.granola.ai/help-center/policies/privacy-policy (effective 8 Sep 2026): "We only use de-identified data to train AI models, which you can opt-out of" … "within your Granola account settings"; "Enterprise users have model training turned off by default, but may opt-in through the Services."; "We do not allow third parties such as OpenAI or Anthropic to use your Personal Data to train AI models."; Contact: "privacy@granola.so".
- Model training, https://docs.granola.ai/help-center/consent-security-privacy/model-training: "By default, we may use anonymized data to improve our services, but this data is never sent to third parties." and "all users (on any plan) can opt out of model training in their settings."
- Data FAQs, https://docs.granola.ai/help-center/consent-security-privacy/security-privacy-data-faqs: "By default on Basic and Business plans, anonymized data may be used for Granola's own model improvements." "On the Business plan, each user opts out individually." "We can't guarantee that anonymized data wasn't used before you changed the setting."
- Security page, https://www.granola.ai/security: "We do not allow third parties (like OpenAI or Anthropic) to use your data to train their AI models."

Answers: (1) Yes, Granola trains its own models on de-identified/anonymised meeting data. (2) On by default for Basic/Free and Business; off by default for Enterprise. Opt-out on every plan (Settings → Preferences → Data & sharing → "Use my data to improve models for everyone"); Business users opt out one by one, Enterprise admins org-wide. (3) No: OpenAI/Anthropic are contractually barred from training on it.

That is "trains by default + real opt-out" = `compliant_with_caveats` under `rules.ts`. Summary quote still matches the policy. Only the sources move (www.granola.ai/privacy is now a 302). Suggested `policy_facts` follow-ups (not in this PR, they need the verbatim-quote build): `opt_out_available_on` unclear → all plans; `business_plan_differs` unclear → yes (Enterprise off by default); `opt_out_url` → the model-training page.

Caveat: quotes came via WebFetch/WebSearch summaries, not raw HTML. The first watcher run on the new targets stores the raw text.

## PR #78 seed address

Granola's own privacy policy gives **privacy@granola.so**, not privacy@granola.ai. In `2026-11-29-clarify-seed.sql`, set `role_address = 'privacy@granola.so'`, `address_source_url = 'https://docs.granola.ai/help-center/policies/privacy-policy'`, and a non-empty `address_domain_exception` (granola.so ≠ granola.ai, so `vetAddress` returns `address_domain_mismatch` without it). Not changed here; that PR is separate.

## Not changed, needs a decision

- **Cursor → docs.grok.com.** grok.com is xAI's domain, not Cursor's (Anysphere). Fails the vendor-domain rule. It was 200 on cursor.com in the two earlier runs, so this looks like an intermittent or bad redirect. Recommend: leave as is, re-read the page manually, watch the next run.
- **Gemini → www.google.com.** Google's own domain, but intermittent (fine at 19:45). Most likely a bot/consent interstitial; allowing it would snapshot that page and create false changes. The card is `shared_domain_unverified`, so no verdict depends on it. Recommend: leave as is.

Both alternatives are commented out in `watch-targets.sql`.

## Validation

Scratch SQLite (node:sqlite): watcher migrations 0001–0004, seeded with `scripts/seed-watch-targets.ts` from `main`'s `frontend/data/tools.json` (70 tools, 101 targets). `watch-targets.sql` ran twice cleanly; all 7 `verify.sql` checks matched (104 targets, 103 active). `card-source-urls.sql` ran twice on a scratch `backend/schema.sql` and changed only the Granola row. `workers`: `npm test` 75/75 pass, `npm run typecheck` clean.

## Apply order (after approval)

1. Watcher D1 (`policypeek-watcher`): `watch-targets.sql`, then `verify.sql` (all `n = expected`).
2. After Elliot's yes: snapshot the Granola row, then `card-source-urls.sql` on `policypeek-db`, then re-run the seed so the new rows get `card_status`.
3. No code deploy is needed; the test file is local-only.

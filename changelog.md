# Changelog

Running log of what shipped, by session/date, most recent first. Written by
the Docs Agent per `CLAUDE.md`'s Growth Loop ("Docs Agent triggers when any
agent finishes a milestone"). This is a summary of what changed and why —
for the full reasoning behind any entry, follow the pointer into
`DECISIONS_NEEDED.md` or the relevant source file's comments.

This file did not exist before 2026-08-18; it's created here for the first
time and back-filled from `DECISIONS_NEEDED.md`'s history so it starts as a
real record, not an empty log.

---

## 2026-12-30: 283-tool catalogue, waves 10 to 13 (built and tested locally, not deployed)

- **Catalogue:** 48 new vendors from live D1. Cursor moved from "Policy unclear" to "Doesn't train on your data". Structured facts,
  evidence, categories, fingerprints, dataset snapshot and dataset changelog are rebuilt to match.
- **Policy facts restored:** apollo, asana, read.ai, recraft, spellbook, teal and wordtune, with the values in
  `data-updates/2026-12-30-backfill-8-wave1-policy-facts`. Raycast and Retool were missing too, and are rebuilt from their reviewed quotes.
- **Dates that differ from live D1:** rev.com (repo 23 December, live 27 December) and posthog.com (repo 25 December, live 30 December).
  The repo uses the oldest quote behind the facts.
- **`build-policy-facts.mjs`:** when a quote is stored more than once, the most recently read copy is used.
- **Guides:** the coding, JetBrains, HeyGen and creative tools guides follow the 30 December cards. HeyGen is now rated on paid plans.
- **`/pricing/` sample alert:** the "after" quote and opt-out link now come from GitHub's current Copilot settings page.
- **Not in this data:** `2026-12-30-remaining-freshness-refresh` (24 cards, including Stability AI). Stability AI is still "Policy unclear".
- **Not regenerated:** the bundled CLI, MCP and extension catalogue. Do it before the next release.

## 2026-12-30: Opt-out link in alert emails (built and tested locally, not deployed)

- **Alert emails:** when the new verdict is "Trains by default, you can opt out", the email has a "How to opt out" link if we hold
  one for the consumer terms. If the lookup fails, the alert still goes out. Slack, Teams, Discord and webhooks are unchanged.
- **Long summaries and change notes** in those emails end on a whole word with an ellipsis. They used to stop mid-word.
- **`/pricing/`:** the sample email matches the new format.
- **`/privacy/`:** the line about badge emails to companies names privacy@, security@, hello@ and partnerships@ addresses.

## 2026-12-30: Conversion polish (built and tested locally, not deployed)

- **Homepage:** a three-step path under the hero: free lookup, free repo check on `/stack/`, then Starter ($29) or Pro ($89)
  monitoring. Shorter copy further down. The title, description, H1 and search bar are unchanged, and a test checks that.
- **`/pricing/`:** "See what you get", with two tabs. The sample alert uses GitHub Copilot's real April 2026 change, in the exact
  format the backend sends (tested against its code). The second tab has a board summary and an AI-PBOM excerpt.
- **Not in real alerts:** the before and after quotes and the opt-out link. The page says so.
- **Checkout errors:** the old "Live Stripe Checkout is not yet enabled" text is gone. Any error now says nothing was charged and
  offers a retry and `hello@getpolicypeek.com`. Every 409 goes to the billing portal. `/watchlist/` no longer says "no billing
  profile" when the portal simply failed.
- **Badges:** the embed code on tool pages uses the live badge, `https://api.getpolicypeek.com/v2/badge/<domain>.svg`. The static
  `/badges/<domain>.svg` files stay up for existing embeds and are labelled as a static preview.

## 2026-12-30: v0.2.0 and MCP Registry listing prepared (built and tested locally, not published or deployed)

- **npm:** `@policypeek/core`, `policypeek` and `@policypeek/mcp` go from 0.1.0 to 0.2.0, each with a `CHANGELOG.md` that ships in
  the package. They cover the 26 December fixes and the larger catalogue. A test checks that every stated version agrees. The
  Action bundle was rebuilt, so its SARIF files say 0.2.0 on merge.
- **MCP Registry:** `packages/mcp/server.json` lists the npm package and the hosted server. The test uses the registry's limits
  written out by hand, not its schema file, so run `mcp-publisher validate` before publishing (runbook step 9e).
- **`/developers/`:** Claude Code, Cursor, Windsurf and VS Code each show the hosted setup next to the local one.

## 2026-12-29: Wave 9 catalogue, 199 to 235 tools (built and tested locally, not deployed)

- **Catalogue:** 36 new vendors from the two wave 9 packages, pulled from live D1. The ten cards whose policy facts differ from live D1
  keep the repo's version. Structured facts, categories, dataset snapshot, dataset changelog and the bundled CLI, MCP, extension
  and Action data are rebuilt to match.
- **Registry:** 36 new vendors in `catalog-fingerprints.json`. Every package name was looked up on npm or PyPI on 29 December.
  Libraries that work without the vendor's service (`crewai`, `mem0ai`, `@mastra/core`, `dify-client` and similar) are left out, as in wave 8.
- **Aliases:** `graphite.dev` and `lambda.ai` show Graphite's and Lambda's cards. Both redirected to the new domain on 29 December.
- **Guides:** the coding tools guide now covers 22 tools (Greptile and Graphite added), and the zero data retention guide 21
  (Baseten, DeepInfra, LM Studio and Novita AI added).
- **Watcher (held):** `data-updates/2026-12-29-watcher-sync-wave8-wave9` adds a page for each of the 91 vendors of waves 8 and 9.

## 2026-12-27: Wave 8 catalogue, 144 to 199 tools (built and tested locally, not deployed)

- **Catalogue:** 55 new vendors and nine verdict changes from the 27 December packages, pulled from live D1. Structured facts,
  categories, dataset snapshot, dataset changelog and the bundled CLI, MCP, extension and Action data are rebuilt to match.
- **Registry:** 55 new vendors in `catalog-fingerprints.json`. Libraries that people can run against their own server (LiteLLM,
  Qdrant, Milvus, Weaviate and similar) are left out on purpose, because finding one doesn't show that the vendor is used.
- **Aliases:** `railway.app` and `neon.tech` show Railway's and Neon's cards. `*.up.railway.app` shows nothing, because those are
  apps run by Railway's customers.
- **Guides:** six guides corrected for the new verdicts of Replit, Supabase, InVideo, Synthesia and GitHub Copilot Business.
- **Pricing:** someone who already subscribes and clicks a plan now goes to the Stripe billing portal. If the portal can't be
  opened, the page says nothing was charged. It used to say that live checkout wasn't enabled.
- **Policy facts rollback:** it now removes 9 rows, not 14, because five of those cards have their own rows in live D1.
- **Tool pages:** a short reply such as "No, we do not." is no longer shown as a clause of its own.

## 2026-12-26: Remaining P1s from the live QA (built and tested locally, not deployed)

- **Company-wide cards** (Amazon, Atlassian, Google, Microsoft, Vercel) show "Trains on user data: Varies by product". It was
  "Yes", under "Not verified for this product". The catalog value is unchanged, and the test now enforces the new wording.
- **Redirects:** removed `/tools/gemini.com` (the Gemini crypto exchange, not Google) and `/tools/chatgpt.ai`. Both now return 404.
- **Editor extension:** "Coming soon" on `/developers/` and the homepage card until the stores list it
  (`EDITOR_EXTENSION_RELEASED` in `frontend/src/devtools.ts`). The homepage intro no longer offers rules in your editor.
- **Scanner:** Dockerfile `RUN` lines that install with pip, uv, npm, pnpm or yarn now count (`packages/cli/src/scanner/install.ts`).
  Only package names are read, never versions, URLs, option values or comments. Not covered: heredocs and `sh -c "..."`. The
  Action bundle was rebuilt. `/stack/` and the editor extension use the same parser.
- **MCP:** all six read tools about one vendor take it as `tool` or `domain`: `lookup_tool`, `compare_plans`, `get_opt_out_guide`,
  `find_compliant_alternatives`, `search_safe_alternatives` and `get_policy_changes`. The last one used to ignore `domain` and
  return every vendor's changes. Two different vendors are refused.

## 2026-12-26: Pre-launch security fixes (built and tested locally, not deployed)

- **Tool names:** only a key we added by hand can set a new tool's public name. Pro customers' own keys no longer can.
- **Pro checks:** a Pro account can request 100 new checks a day, over all its keys (Elliot, 26 Dec 2026). It had no limit. The pricing
  and privacy pages say so. Keys added by hand still have none.
- **Stripe events:** an event is recorded as handled only after it has been applied, so Stripe's retry works after a failure.
  Late events can't bring a canceled subscription back or change a newer one. A returning customer who checks out under a new
  Stripe customer is activated, unless a subscription is still in use. That case is logged for a manual refund or merge.
- **Request size:** the sign-in, checkout, watchlist and Stripe webhook routes stop reading at a fixed size.
- **Blocked addresses (`ssrf.ts`, needs Elliot's sign-off):** adds `168.63.129.16`, `192.88.99.0/24` and every IPv6 address outside
  the public range `2000::/3`, plus the IPv6 documentation ranges.
- **CLI:** `policypeek diff` no longer treats a folder that only contains a repository's files as a repository.

## 2026-12-26: Post-launch QA fixes (built and tested locally, not deployed)

- **Product domains in the other tools:** site search, `policypeek lookup` and the MCP server's lookups now use the same aliases as
  the API and extension (`packages/core/src/aliases.ts`; a test keeps the lists equal). MCP audits and signing still use exact
  names. Site search also accepts subdomains such as `gemini.google.com`.
- **Company-wide cards** (Amazon, Atlassian, Google, Microsoft, Vercel) no longer show PolicyPeek's own sentence as the vendor's
  words.
- **CLI:** `lookup otter` finds otter.ai. The unknown-vendor advice no longer says `lookup` submits a policy. A failed `verify`
  suggests `--jwks`, not the `--offline` flag it doesn't have.
- **Headers:** dropped `interest-cohort` from Permissions-Policy. Chrome logged a warning about it on every page.

## 2026-12-26: Product domains resolve to their catalog entry (built and tested locally; not deployed)

- **Extension:** `chatgpt.com`, `claude.ai`, `anthropic.com`, `perplexity.com`, `notion.so` and `duck.ai` now show the verdict
  and plan switcher of the catalog entry that covers them, on the device (`extension/aliases.js`). Page matches: 144, was 138.
  A team policy for `openai.com` also covers `chatgpt.com`. The hide button names the tool, not the domain.
- **API:** `/v1/lookup` and `/v2/lookup` resolve the same aliases. `matched_domain` shows the entry used. Audits, badges and
  attestations are unchanged.
- **Shared domains:** `gemini.google.com`, `aistudio.google.com` and `copilot.microsoft.com` already found their parent entry.
  They still get no label on the page.

## 2026-12-25: Launch catalogue brought into the repo (runbook step 3k; built and tested locally, not deployed)

- **Catalogue:** `tools.json` now matches the live pull: 144 entries, 143 of them AI tools (was 87 and 86). The 57 new vendors
  come from packages 3g to 3j. Policy facts, evidence and the CSV were rebuilt from `facts.source.mjs`.
- **Scanner:** 57 new entries in `catalog-fingerprints.json` (143 in total). Open-source libraries that run without the
  vendor's service are left out on purpose.
- **Plan facts:** waves 1 to 3 and the new vendors' plan facts are in the bundled snapshot (187 facts). Waves 2 and 3 are
  marked approved. The Action bundle and the extension's list and page matches (138, was 81) were rebuilt.
- **Site:** `/tools/vercel.com` no longer redirects. New "AI developer platforms" category. The coding-tools guide covers 20
  tools (was 15), and the plan comparison has checked verdicts for Copilot Pro and Replit's business plan.
- **Shared-domain cards** (Atlassian, Vercel) never show the plan table, even when plan facts exist.
- **Quoted clauses** on tool pages leave out fragments under five words.

## 2026-12-25: Starter limit, pricing wording and recheck rate (built and tested locally; not deployed)

- **Starter:** monitors up to 25 tools, was 15. Price unchanged.
- **Pricing page:** no longer promises priority rechecks, archived snapshots, "all-clear" attestations or audit-ready
  evidence packs. It now describes the monthly summary and CSV export as they work today. `/watchlist/` and `/stack/`
  match. Tests guard the wording.
- **Monthly email and Slack message:** now the "Monthly Verdict-Change Summary", not "ALL CLEAR" or "Compliance
  Attestation". The email shows when each tool was last checked and marks any not checked since the month began.
- **Duplicate alerts fixed:** the trigger and the publish or demote code each log a verdict change, which sent every alert
  twice and doubled the monthly count. Matching neighbouring rows now count once. No migration; history is unchanged.
- **Verdict wording:** customer emails, Slack messages and the watchlist page use the badge wording, not status codes.
  The CSV has a new `verdict` column beside `compliance_status`. Internal changelog notes no longer go to customers.
- **Rechecks:** up to 5 catalog tools a day, was 3, so about 150 tools fit in 30 days. In the worst case a run exceeds the
  Workers Free limit of 50 outbound calls, so this relies on the Workers Paid plan.

## 2026-12-24: VS Code, Cursor and Windsurf extension (built and tested locally; not published)

- **New package:** `packages/vscode-extension`. Underlines AI SDKs, key names and MCP servers, with hover cards, quick
  fixes, a status bar summary, a workspace audit and `AI-PRIVACY.md`.
- **Same answers as the CLI:** it reuses the CLI's parsers, policy check and bundled catalog, and the same default
  policy (`startup-default`) when there is no `policypeek.json`.
- **Private by default:** no telemetry and no network. The optional daily catalog update downloads one public file. Tests run
  the built bundle, record every file it opens, and fail if one is a real `.env`.
- **CI:** `pac-ci.yml` tests it and builds the `.vsix`. Nothing publishes it.

## 2026-12-24: Pro API keys and Trust Report (built and tested locally; nothing deployed)

- **API keys:** Pro customers can create, list and revoke keys (`/v1/account/api-keys`, `backend/src/apiKeys.ts`). A key is
  shown once and stored as a SHA-256 hash. Limit: five active keys each.
- **Access follows the subscription:** checked on every request, so revoking or cancelling takes effect at once. Customer
  keys are stored as `free`, so an older or rolled-back backend never treats them as paid.
- **Migration:** `2026-12-24-link-api-keys-to-users.sql`, with a rollback. Apply it before deploying the backend.
- **`/watchlist/`:** new "API & MCP Keys" section for Pro, with CLI and MCP snippets. Table cells there are now styled.
- **`/stack/`:** new Trust Report view to print or share, with signature status, DPA, retention and EU residency. A signed
  report's link carries the document in the `#fragment`, and the reader's browser checks the signature again.
- **Unchanged:** `rules.ts`, `autoPublish.ts`, `frontend/data/tools.json`.

## 2026-12-24: Rate limits in the Workers, consistency review and launch kit (nothing deployed, submitted or run on D1)

- **Rate limits:** `/v2/lookup`, `/v2/audit`, `/v2/attestations/sign` and `/mcp` answer `429` with `Retry-After` over a
  per-IP limit (`backend/src/clientRateLimit.ts`, `workers/mcp-server`). Without the binding they do nothing.
- **MCP users are counted separately:** the MCP server now calls the backend through a Service Binding and passes on the
  caller's IP. The backend believes it only with `INTERNAL_MCP_SECRET` (`backend/src/internalClient.ts`, runbook step 5).
- **Fixed:** the MCP server's API client asked for `redirect: "error"`, which Cloudflare's runtime refuses. Every tool call
  would have failed once deployed. Found by running both Workers in local workerd.
- **Runbook step 5** now matches Workers Paid with a Free zone.
- **Consistency:** all 21 findings reviewed in `research/2026-12-24-catalogue-consistency-triage.md`. A held package fixes
  two (Figma, Meshy) and replaces the 22 December one. OpenAI and JetBrains came out: no stored quote shows their opt-out
  from training on a free plan.
- **Licence and privacy:** MIT `LICENSE` at the root, and Chrome's "Limited Use" sentence on `/privacy/`.
- **Launch kit:** `docs/launch-kit/` has the MCP registry manifest, listing copy and store privacy answers.
  `packages/mcp` gains the `mcpName` the registry needs.
- **Fixed:** the MCP manifest said a Pro key was needed only for signing. The remote server also needs it for `submit_tool_check`.

## 2026-12-24: Policy diff time-machine and watcher test fixes (not deployed)

- **`/changes/` and receipts:** a word-level redline shows the exact words removed and added. `frontend/src/wordDiff.ts`
  returns plain-text segments and `RedlineDiff.astro` renders them escaped. Receipts gain a per-tool timeline.
- **AI Privacy Drift Pulse:** counts verdicts that tightened or loosened, wording-only changes, and recently updated
  tools, from published changes only. The direction rule is in `DECISIONS_NEEDED.md`.
- **JSON feeds:** `/changes/index.json` and `/changes/by-tool/<domain>.json` (one per catalog tool, empty until it has a
  published change), linked from tool pages, `/developers/` and `llms.txt`.
- **Stricter publish check:** a row whose verdicts differ but isn't flagged as a verdict change is no longer shown.
- **Watcher tests:** two stale assertions fixed (a fixed rollback count, and the Gemini endpoint missing from the allowed
  model hosts). `src/model.test.ts` now runs too. No watcher runtime code changed.
- **CI:** `ci.yml` now runs the `workers/` type check and tests on every push and pull request.
- **Unchanged:** `rules.ts`, `autoPublish.ts`, `frontend/data/tools.json`. `policy-changes.json` is still empty, so the
  live page would show zeros.

## 2026-12-24: Privacy-as-Code, Phase 2 (Elliot's rulings, audit and runbook; nothing deployed or published)

- **Tier facts approved:** the bundled CLI, MCP, Action, extension and website data now include the 24 rows.
- **Remote MCP server:** `submit_tool_check` needs an active Pro key, confirmed by the API (`X-Require-Pro`).
- **Registry:** the Phase 0 starter list is gone. `packages/core` defaults to the checked 86-vendor registry.
- **Audit fixes:** only one spelling of a signature verifies (16 did); every v2 SQL statement is static.
- **New:** `scripts/pbom-signing-keys.mjs` makes the signing key without showing or saving it.
- **Docs:** `security/2026-12-24-privacy-as-code-audit.md` and `DEPLOY_RUNBOOK_2026-12-24_PRIVACY_AS_CODE.md`.

## 2026-12-24: Privacy-as-Code, Tracks A to F (built and tested locally; nothing deployed or published)

- **API v2** (`backend/src/v2/`): `/v2/lookup`, `/v2/audit`, `/v2/registry`, `/v2/changes`, the public key set, and
  signing for Pro keys. Signing recomputes vendor facts from the catalog and refuses a mismatch (409).
- **Registry and tier facts:** `packages/core/src/registry/` maps packages, key names, hosts and MCP servers to 86 vendors.
  `data-updates/2026-12-24-tier-facts/` holds 24 rows for 18 tools. Held at first; approved in Phase 2 above.
- **CLI** (`packages/cli`): `scan`, `init`, `lookup`, `report`, `verify`. Never opens `.env`; sends vendor domains only.
- **MCP** (`packages/mcp`, `workers/mcp-server`): nine tools. The repo scanner exists only in the local server.
- **GitHub Action** (`action/`), `pac-ci.yml`, and `publish-packages.yml` (`v*` tags, or by hand as a dry run by default).
- **Website:** new `/developers/`, MCP manifest, agent card, OpenAPI v2 and config schema. `/stack/` gains import, plan
  toggle, AI-PBOM export and a signature check, all in the browser. `/developers/` and `llms.txt` say "Not released yet".
- **Extension 0.2.0:** matches a bundled list on the device and shows a pill on 83 named domains. No request on page load.
  The privacy notice is updated to match.
- **Unchanged:** `rules.ts`, `autoPublish.ts`, `frontend/data/tools.json`.

## 2026-12-15: Two-tier cards and tool pages, behind a flag (Elliot's request; off, not deployed)

- **What:** a tool with every applicable tier approved shows one badge per tier ("Personal", "Business and API", or one
  "Every plan") on `/tools/`, and one verdict block per tier plus an Evidence table on its page. Other tools are unchanged.
- **Styles:** reuses `Badge.astro`, the `.verdict`, `.why` and `.slab` blocks and `table.verdict-summary`. No new colours,
  badge styles or font sizes.
- **Flag:** `TWO_TIER_UI` at build time. Unset = off, and every page's markup is the same as before. `on` reads
  `frontend/data/tiers.json` (empty for now). `preview` uses unapproved sample tiers and refuses to build into `frontend/dist`.
- **Data:** `scripts/generate-tiers-json.mjs` (read-only SELECT on `v_card_ui`) writes `tiers.generated.json`. Needs the
  two-tier D1 migration, which has not been run.
- **Safety:** the link says "Verified snapshot" only when the view says so. If a headline badge changes after its tiers
  were approved, that tool falls back to today's layout with a build warning.
- **Flag off is byte-identical to `main`** apart from the build time in the two sitemap files. The tier CSS lives in
  `src/two-tier.css` and is loaded only when the flag is on; tier styles must not go in a page's `<style>` block.
- **Plan names:** groups are joined with "; " because a name can contain commas (v0: "Hobby, trial Pro; paid Pro"). The
  exporter refuses rows from a D1 view that still joins with commas.
- **Not changed:** category, comparison, home and guide pages still show the headline badge only.

## 2026-12-15: Cursor card is now "Policy unclear" (Elliot's decision 13 Dec; not deployed, D1 update held)

- **Why:** Cursor's current pages (docs.grok.com Grok Build privacy page, last updated 9 Dec 2026, and cursor.com/data-use,
  last updated 3 Sep 2026; re-read 13 and 15 Dec) say:
  - Privacy Mode stops training.
  - Cursor may train with Privacy Mode off.
  - Privacy Mode is on by default for teams and Enterprise.

  Neither page says how Privacy Mode starts for individual Free/Pro users, so "Trains by default, you can opt out" can't be
  sourced. The badge is now `unrated` and `trains_on_user_data` is null. `opt_out_available` stays true (Privacy Mode).
- **D1:** guarded `apply.sql`, `verify.sql` and `rollback.sql` in `data-updates/2026-12-13-cursor-policy-unclear/`. Held, not run.
  - It covers the tools row and the `tool_policy_facts` row. The changelog trigger writes the status row.
  - It supersedes `rename.sql` and `sources.sql` for the tools row.
  - Optional `windsurf-summary.sql` holds the pending PR #109 Windsurf summary line.
- **Card:**
  - The summary now names Grok Build Settings and the two current pages, and adds a dated "re-read 13 December 2026" line.
  - The facts row is all-unclear, per the existing rule for unrated cards. The facts verify counts are now 42/18/13.
  - `tools.generated.json` mirrors D1 after the update, including the Windsurf line.
- **Page:**
  - `toolOverrides.ts` has Cursor's answer line ("We can't tell. ..."), a meta description verdict and the opt-out FAQ.
  - The generic unrated text would have said the opt-out is unclear. An unrated card with `opt_out_available: true` now
    shows "Opt-out available? Yes" (`[...card].astro`, `toolSummary.ts`). Only Cursor is affected.
  - `toolSeo.ts`: for a card with a steward `seoName`, the site suffix is dropped before the bracket is cut. The title is
    "Does Grok Build (Cursor) train on your data? Unclear", not "Does Grok Build train…", which is the terminal tool's name.
- **Guides:**
  - `which-ai-coding-tools-train-on-your-code`: answer counts are now five opt-out and two unclear; the table row, a new
    Cursor section, "What changed", "How to opt out" and the FAQ are updated. `modified` is 2026-12-15.
  - Cursor is removed from the "train by default, opt out" lists in `ai-tools-that-dont-train-on-your-data-uk` and
    `does-chatgpt-train-on-your-data`.
- **Dataset:**
  - Version 2026-12-15, with a new snapshot. The 13 Dec snapshot is live and untouched.
  - `dataset-changelog.json` was regenerated.

## 2026-12-13: Tool page descriptions follow-up on the CTR pass (PR #108, not deployed)

- Rebased onto `main` after #109 and #110. Only `frontend/src/pages/tools/[...card].astro` conflicted (imports). The page
  keeps #110's answer-first body, #109's "Compare <tool>" section, and #108's toolSeo title/description and Similar tools.
- New `descVerdict` override (`src/toolOverrides.ts`): a steward-approved verdict sentence for the meta description only.
  The generated opt-out sentence, source and "Checked d Mon yyyy." date are still appended, so the date can't go stale.
  Used for four cards whose page answer is narrower than the badge:
  - Slack: recommendation models only.
  - VEED: the Free plan.
  - Windsurf: the Free plan, with a paid-plan opt-out.
  - Perplexity: keeps "past training data cannot be deleted".
- New test `tests/tool-seo-desc-verdict.test.mjs`. `aeo-tool-pages.test.mjs` now accepts "Yes, " (plan-limited) as well
  as "Yes. " for no-opt-out cards, as the build-time check already did.

## 2026-12-13: Gemini opt-out drift, 10 Dec re-check was wrong (PR #109, not deployed, D1 fix held)

- The 10 Dec automatic re-check (pending_checks #227) set Gemini's D1 `opt_out_available` 1 -> 0 and `last_checked_at` to
  2026-12-10. The live Gemini Apps Privacy Hub (last updated 2 Dec 2026, read 13 Dec) still has the opt-out: "If History
  is off and you don't submit feedback, Google also does not use your future chats to train generative AI models." The
  re-check's own extracted clauses contain the same opt-out, so the extraction was wrong.
- Guarded D1 fix restoring `opt_out_available = 1` (apply, verify, rollback): `data-updates/2026-12-13-gemini-opt-out-restore/`.
  Held, not run.
- Repo: `opt_out_available` stays true. `last_checked_at` synced to 2026-12-10T04:01:05.726Z (the re-check did run), in
  tools.json and the tools.generated.json mirror. `last_verified_at` follows it. Dated fetch row in web-evidence.json.
  The unpublished 2026-12-13 dataset snapshot (this branch only, never on main) was regenerated; only the Gemini row
  changed. The badge stays "Company-wide policy".
- D1 vs repo: Gemini was the only drift across all 73 cards (SELECT-only read, 13 Dec).

## 2026-12-13: Cursor card sources; Windsurf wording in the coding guides (PR #109, not deployed)

- **Cursor sources (badge unchanged).** The card's first source, cursor.com/help/security-and-privacy/privacy, 302s to
  docs.grok.com/build/agents-window/help/security-and-privacy/privacy. The card now cites that page and cursor.com/data-use.
  Both were read live on 13 Dec, recorded as dated `web-evidence.json` rows (origin web-fetch-2026-12-13) and regenerated
  with `scripts/build-policy-facts.mjs --write`.
  - Changed: every Cursor quote now points at the page it is on; `opt_out_method` now names Grok Build Settings;
    `last_verified_at` is 2026-12-13.
  - Unchanged: verdict, trains-by-default and opt-out availability.
  - The dataset moves to version 2026-12-13 (new snapshot written by `scripts/snapshot-dataset.mjs`).
  - Guarded D1 SQL, verify and rollback are in `data-updates/2026-12-13-cursor-sources/`. Held, not run.
  - Needs Elliot: on today's wording the evidence supports "Policy unclear", unless a current page confirms Privacy Mode
    is off by default for individuals. The README has the detail.
- **Windsurf wording in the coding guides.** "Disable training" is now "turn off Allow training", to match the card
  (`which-ai-coding-tools-train-on-your-code`, four places). The older `do-ai-coding-assistants-train-on-your-code` guide
  quoted the vendor's old sentence, so it now quotes the live one (12 Dec). The guide's `modified` date is 2026-12-13.
  The D1 card summary is not changed; the proposed text is in the PR for Elliot to approve.

## 2026-12-10: Comparison pages, /compare/ (9 pairs; PR #109, not deployed)

Elliot's request. Nine "Tool A vs. Tool B: Which Trains on Your Data?" pages, all built from existing data
(windsurf-vs-cursor was taken out on 12 Dec while the Cursor card is reviewed):

- `frontend/data/comparisons.json`: editorial text only (slug, the two domains, published date, a 2-3
  sentence intro, optional shorter display name). No verdicts, dates or quotes.
- `frontend/src/comparisons.ts`: every fact comes from the open-dataset rows (`datasetRows()`, the same rows
  as `/data/policypeek.json`), tools.json (name, last-checked date, stored wording) and
  `policy-facts-evidence.json` (word-for-word quotes with their URLs; preferred over summary pieces). "More
  private by default" is a fixed ranking of the two badges: doesn't train > opt-out > no opt-out; unclear
  and company-wide can't be placed, so only "doesn't train" beats them. Company-wide cards never show a
  quote (their summary is our placeholder). The build fails if a pair's domain isn't a rated dataset tool or
  a verdict summary falls outside 40-60 words.
- Pages: `/compare/` index, `/compare/<slug>/` (H1, verdict summary with both check dates, side-by-side
  table, verbatim blockquotes, bottom line for UK/EU teams, visible FAQ + FAQPage/Article/Breadcrumb
  JSON-LD), and a hand-built `/compare/<slug>.md` twin.
- Tool pages get a "Compare <tool>" section for every comparison featuring them. `llms.txt` has a
  `## Comparisons` section (badges and check dates per line); `llms-full.txt` includes each comparison.
  Sitemap `<lastmod>` = later of the published date and both tools' last-checked dates. Footer and
  `/guides/` link to `/compare/`.
- `names` / `tableNames` in comparisons.json let a pair shorten a catalog name in prose and set the table
  heading. No current pair uses them (the windsurf-vs-cursor page, which did, was removed 12 Dec).
- Windsurf card wording (12 Dec 2026, not a badge change): Cognition renamed the opt-out setting. Re-read
  docs.devin.ai/admin/security on 12 Dec: "If you're on a paid plan, you can opt out at any time by turning
  off Allow training under Data controls & privacy in Settings > General." `opt_out_method` is now
  "Settings > General > Data controls & privacy > turn off Allow training (paid plans only; Teams: admin
  only)" (was "... > Disable training ..."). Done through the checked source (web-evidence.json row
  web-fetch-2026-12-12; facts.source.mjs) and `scripts/build-policy-facts.mjs --write`. Changed: the
  Windsurf `opt_out_method` and its evidence entry, plus one line each in proposed-policy-facts.csv and
  apply.sql. All five Windsurf quotes were re-read on the live pages the same day (Cognition Platform
  Terms 3.3.1, last updated 16 Nov 2026, and docs.devin.ai/admin/security), so `last_verified_at` is now
  2026-12-12; those rows sit ahead of the 30 Nov rows (kept for history). Because a fact changed, the open
  dataset moves to version 2026-12-12: new snapshot `public/data/policypeek-2026-12-12.json` / `.csv`
  written by `scripts/snapshot-dataset.mjs` (older snapshots untouched). Its only row change is Windsurf's
  `opt_out_method` and date (plus Cursor's catalog name, already allowed as a name-only difference).
  `data/dataset-changelog.json` is built from D1 history, so it gets this entry once D1 has the change.
  Badge, trains-by-default and opt-out availability unchanged. Not changed: the card summary
  (it comes from D1) and the two coding guides still say "Disable training"; those need a D1 card update
  and a guide edit. D1 not touched; apply.sql not run.
- Fireflies evidence (not a card change): the `trains_by_default` quote was the Zero Data Retention
  clause, which on a comparison page read as if Fireflies trains. Re-read fireflies.ai/privacy-policy on
  10 Dec 2026 and switched the quote to the policy's direct sentence, "We do not use personal information
  for AI model training and we contractually prohibit our vendors from using this information for their
  own model training." Done through the checked source (new web-evidence.json row, origin
  web-fetch-2026-12-10; facts.source.mjs), regenerated with `scripts/build-policy-facts.mjs --write`. Only
  the Fireflies evidence entry, proposed-policy-facts.csv and apply.sql (one line each) changed; tools.json,
  the badge and every fact value are unchanged. D1 not touched; apply.sql not run.
- Tests: `frontend/tests/comparisons.test.mjs` (11 tests: quotes verbatim against the data, no blockquote
  opening mid-sentence ("..." + lower case, or a list marker like "(3)"), dates, FAQ
  visible, links, llms, sitemap). No broken internal links in a full crawl of the build.

## 2026-12-10: SEO/AEO upgrades: live counts, llms.txt v3, coding-guide merge, site JSON-LD, answer-first tool pages (not deployed)

- **One source of truth for counts.** `integrations/catalog-counts-core.mjs` now also gives per-badge lists (`{{LIST_<status>}}`), Markdown tables (`{{TABLE_<status>}}`), newest check dates (`{{LATEST_CHECKED}}`, `{{LATEST_CHECKED_<status>}}`) and a train-by-default total. The no-opt-out guide (said 12, catalogue has 14: VEED and Windsurf were missing), the free-checker guide ("covers 73 tools" vs 72 AI tools) and the how-to-check guide now fill these at build time. Guides with `dataStatus` in `src/guides.ts` move their `modified` date and sitemap `<lastmod>` forward with the data. Homepage and /tools/ use the rated AI-tool count with the non-AI site stated separately. The Vite token plugin now JS-escapes values (tables are multi-line) and renders `{{TABLE_*}}` as HTML on the guide page.
- **llms.txt.** `Current counts:` uses one parseable line ("72 AI tools rated (43 train by default: 29 with opt-out, 14 with no opt-out; 18 don't train; 8 policy unclear; 3 company-wide policy). 1 additional checked site (hancocyber.com) is excluded … (73 entries total)."). `Last updated` is the dataset version (newest data date), not the build date. `## Data` repeats the same split.
- **www to apex: already live.** The Cloudflare zone already 301s www to the apex on every path, with "preserve query string" on (rule "Redirect from WWW to root", 24 Oct 2026; checked by Elliot with curl on 10 Dec 2026). No code change and no manual step. Notes and a verification list: `research/seo/www-apex-redirect-2026-12-10.md`.
- **Coding guides merged.** `/guides/do-ai-coding-assistants-train-on-your-code/` removed; its unique Cursor privacy-policy quote, Tabnine "no-train-no-retain" line and four FAQs (Tabnine, Base44, Lovable, Bolt.new UK) moved into `/guides/which-ai-coding-tools-train-on-your-code/`. 301s for the HTML and `.md` URLs in `public/_redirects`.
- **JSON-LD.** `src/siteEntity.ts`: Organization + WebSite (with `@id`, `alternateName` "PolicyPeek: AI Privacy Policy Checker", disambiguating description; `sameAs` empty until Elliot confirms official profiles) emitted by `Layout.astro` on every page. Homepage keeps a WebPage linked by `@id`. Dataset JSON-LD now references the same organisation. Tool FAQ question renamed "How do I opt out of <Tool> AI training?"; /questions/ FAQ uses "Does <Tool> train on your data?". Tools with a /questions/ page still carry no FAQPage of their own (that page carries it; deliberate, avoids two FAQPages for one query).
- **Tool page template.** H1 question → 40-60 word BLUF (verdict, plan difference, opt-out route, `Last checked: <date>`, source; built only from the catalogue row and `policy_facts`; VEED's steward-approved answer alone is 56 words so its BLUF is 63; the test allows VEED by slug and no other tool) → `table.verdict-summary` (Verdict, Trains by default?, Opt-out available?, Source policy, Last checked) → verbatim clause in a `<blockquote>` with the policy link → "Cite this verdict" button copying `PolicyPeek, <Tool> card, checked <date>, https://getpolicypeek.com/tools/<slug>/`. The FAQPage answer for the H1 question is the BLUF word for word.
- Tests: new `tests/seo-aeo-2026-12-10.test.mjs`; existing tests updated where the intended wording changed ("Last checked:" instead of "As of", llms.txt counts line, coding-guide FAQ list and dates, retired-guide redirect).

## 2026-12-06 — Tool page titles, meta descriptions and "Similar tools" generated from card data (PR, not deployed)

Search Console (28 days): 1,908 impressions, 12 clicks, avg position 17.4, ~90% on /tools/<domain>/. Elliot's request.

- `frontend/src/toolSeo.ts`: every tool page title is now "Does {Tool} train on your data? {Short verdict} · PolicyPeek".
  Short verdict is read off `compliance_status` only (caveats → "Yes, opt out", not_compliant → "Yes, no opt-out",
  compliant → "No", unrated/company-wide → "Unclear"). " · PolicyPeek" is dropped before the question is shortened
  when 60 characters won't fit.
- Meta description: verdict sentence (same fixed wording as the answer line, "may" kept), the card's
  `policy_facts.opt_out_method` if under 12 words, "Checked {d Mon yyyy}." 120–155 characters; "Source: {host}." is
  added only to reach 120. No opt-out method → that sentence is left out, never guessed. Tools with a steward
  `answer` override (Claude, Slack) don't get "by default" in the description.
- `toolOverrides.ts`: the hand-written seoTitle/metaDescription entries (heygen, perplexity, deepseek, notion, openai,
  intercom) are retired; `seoName` replaces cursor.com's title override ("Grok Build (Cursor)").
- "Related tools" block replaced by "Similar tools": 3–4 links to other live tools in the same category (fewer for
  automation and voice, which are smaller), anchor "Does {Tool} train on your data?". Category hub and "Browse all
  tools" links kept.
- `Layout.astro`: one `docTitle` for <title>, og:title and twitter:title; new `titleSuffix` prop. JSON-LD WebPage
  name now equals the rendered <title>.
- `integrations/tool-seo-check.mjs`: after build, warns (never fails) if a tool title/description lacks a verdict or
  checked date, is out of length range, or if og/twitter/JSON-LD/Markdown-twin copies differ.
- No change to URLs, canonicals, robots.txt, sitemap structure, /.well-known/, D1 data, verdicts or badges.

## 2026-12-02 — Catalogue consistency checks (report only); private challenge log (not applied, not deployed); Cursor card renamed "Grok Build desktop app (formerly Cursor)" (PR, not deployed)

Catalogue consistency checks (PR, report only):

- `scripts/check-catalogue-consistency.mjs` (+ `scripts/lib/catalogue-consistency.mjs`): finds contradictions
  in tools.json (opt-out listed but availability unclear; training flag vs facts or verdict; definite verdict
  without a source). Read-only. Also in `predeploy-check.mjs`; `--warn` reports instead of failing, and CI
  uses it for now. Script tests now run in the pre-deploy check too.

Private challenge log (PR, not applied, not deployed):

- New `challenge_log` table (migration file only, not applied) in policypeek-db for questions Elliot puts
  to vendors and their outcomes (confirmed / corrected / disputed / no_reply). Elliot-only entry: admin
  JSON endpoints, an admin HTML form (Basic auth with the admin token, no JavaScript, same-origin posts)
  and an all-or-nothing CSV import. Role addresses only. Never in public files or the dataset.
- Optional tool-page line behind `SHOW_VENDOR_FEEDBACK` (off), fed only by
  `scripts/vendor-feedback-from-csv.mjs` (domain → latest confirmed/corrected date).

Cursor card renamed "Grok Build desktop app (formerly Cursor)" (PR, not deployed):

- Elliot's request. cursor.com's own banner says "Cursor is now Grok Build". No new domain; the privacy policy
  (updated 11 Oct 2026) and data-use page (3 Sep 2026) are unchanged, so the verdict isn't touched.
- Name, `<title>` override and a `/tools/` search alias ("cursor", new `frontend/src/searchAliases.ts`). The URL stays
  /tools/cursor.com/. Guarded D1 and watcher SQL + rollbacks, not run. Watcher: help page (redirects off cursor.com)
  retired, /data-use kept, cursor.com/privacy added. Published 2 Dec dataset snapshot left as published (immutable);
  the open-dataset test allows a name-only difference until the next dated snapshot.
  See `data-updates/2026-12-02-cursor-grok-build-rename/README.md`.

ElevenLabs + Grammarly opt-out flag (PR, not applied, not deployed):

- Consistency check findings: both cards rated "Trains by default, you can opt out" with `opt_out_available`
  NULL, which the rules read as "no opt-out". Vendor pages re-read 2 Dec 2026: both describe a real opt-out, so
  the flag was wrong, not the verdict. `opt_out_available` NULL → 1 on both; badges unchanged. Plans: Grammarly
  stays `free` (vendor states it), ElevenLabs stays `unclear` (vendor doesn't). Guarded D1 SQL + rollback, not run.
  Findings 22 → 20. See `data-updates/2026-12-02-elevenlabs-grammarly-optout/README.md`.

## 2026-12-02 — Policy watcher failure email (PR, not deployed)

- Elliot's request: after each nightly cron run, one short plain-text email when
  the run throws, any target ends `failed`, or zero targets were checked; also
  one at the start of a cron run when no successful run finished in the last
  26 hours. No email when the run succeeded. Email only, never Telegram.
- New `workers/policy-watcher/src/alert.ts`; `index.ts` records a host's
  last-attempt error (each unchecked target -> `failed`, `worker_error: ...`)
  so the run still finishes and the email names it. Manual `/admin/run` runs
  don't email on completion.
- Binding `ALERT_EMAIL` (send_email, production only); destination is the
  `ALERT_EMAIL_TO` secret, not in code or config. Migration `0006_run_alerts.sql`
  (runs.source/errors/alert_sent_at) + rollback. Not applied, not deployed.

## 2026-12-02 — Policy watcher keeps full policy history (PR, not deployed)

- Removed the watcher's keep-last-10 snapshot pruning: no snapshot R2 object or
  `snapshots` row is deleted any more, so every policy version is kept.
- On every new snapshot (cleaned text changed, first snapshot, re-baseline) the
  raw fetched page (HTML/text/PDF bytes, unmodified) is saved to R2 next to the
  cleaned text, keyed by target id + ISO timestamp + raw sha256, and linked via
  the new nullable `snapshots.raw_r2_key` (migration 0005, rollback in
  `workers/policy-watcher/rollbacks/`). Not applied anywhere yet.
- Change detection unchanged (reorder-only and link-only edits still ignored).
  No public pages or frontend changes. Elliot's direct instruction, 2026-12-02.

## 2026-12-01 — Open dataset: easier to cite (PR, not deployed)

- /data/: data dictionary (table + /data/policypeek-data-dictionary.csv), dated
  snapshots /data/policypeek-YYYY-MM-DD.json|.csv (latest URLs unchanged), dataset
  changelog from git history, versioned suggested citation, headline figures
  computed from the data with denominators.
- Version = latest verified/first-published date in the data. Snapshots are
  committed by `scripts/snapshot-dataset.mjs`; changelog by
  `scripts/build-dataset-changelog.mjs`. Rerun both after any tools.json change.
- Dataset JSON-LD: version, datePublished, named distributions; llms.txt: Data section.
## 2026-11-30 — Policy watcher: noise fix and 5 MB cap (PR, not deployed)

- Normaliser v2: main content first; nav/header/footer, ARIA chrome roles and cookie/consent banners removed depth-aware; human-readable dates, relative times and tracking params neutralised; site-chrome lines dropped; reorder-only changes ignored. Old snapshots re-baselined once (no change rows).
- Raw fetch cap 500 KB → 5 MB (DeepL, Anthropic, docs.devin.ai were cut), normalised text capped at 500 KB; anything over a cap fails and is never diffed.
- Rollback .sql files moved to `backend/rollbacks/` and `workers/policy-watcher/rollbacks/`; a test keeps them out of `migrations/`.
- `workers_dev: true` for the watcher's production block; cron still commented out.

## 2026-11-30 — Structured policy facts per tool (Phase 1, draft PR, not applied)

- New D1 table `tool_policy_facts` (backend/migrations/2026-11-30-add-tool-policy-facts.sql,
  rollback alongside): trains_by_default, opt-out method/URL/plans, retention
  period/days, zero data retention, business-plan difference, source_url,
  last_verified_at, plus per-field evidence JSON. Display/data only; never read
  by rules.ts.
- Proposed values for all 70 tools in data-updates/2026-11-30-structured-facts/
  (CSV for review, apply.sql NOT run). scripts/build-policy-facts.mjs refuses to
  build unless every quote is found word for word in stored vendor text.
- Tool pages get a "Policy facts" block (value, vendor wording, source link,
  checked date). tools.json gains `policy_facts`; evidence lives in
  frontend/data/policy-facts-evidence.json. New guard: frontend/tests/policy-facts.test.mjs.
- See DECISIONS_NEEDED.md row 19 (including the argv-size watch item).

## 2026-11-29 — Rechecks keep steward-approved text (Elliot's ruling)

- `tryAutoPublishAtomic` (backend/src/admin.ts), existing-row UPDATE: on
  human-approved rows (`auto_published = 0`) a recheck no longer touches
  `summary` or `data_retention`; on auto-published rows existing text is kept
  and only a NULL is filled; `auto_published` is never changed by a recheck.
  Shared-domain rows keep an approved summary instead of the generic line.
  Facts, sources and `last_checked_at` still refresh. Closes the drift root
  cause in `data-updates/2026-11-29-d1-drift/README.md`.
- Trade-off: a recheck with an unchanged verdict no longer refreshes existing
  wording; wording changes go through a steward update.
- Tests: `backend/src/admin.keepApprovedText.test.ts` (real schema in
  node:sqlite). Not deployed: live rechecks use the old code until a deploy.
## 2026-11-29 — tools.json generator keeps opt_out_available; D1 drift report

- `scripts/generate-tools-json.mjs` now SELECTs `opt_out_available`, so a
  regenerate no longer drops Midjourney's committed `false`. Row mapping moved
  to `scripts/tools-json-rows.mjs`, tested in
  `frontend/tests/generate-tools-json.test.mjs`. The next refresh will add the
  field to every row (null where D1 has NULL). tools.json not regenerated here.
- Read-only D1 vs tools.json drift check for eight rows:
  `data-updates/2026-11-29-d1-drift/README.md`. No D1 writes. Root cause noted
  (the auto-publish UPDATE in `backend/src/admin.ts` overwrites
  steward-approved text and sets `auto_published = 1`) for the Backend Agent.
## 2026-11-29 — Answer-first titles and meta for six pages (Elliot's instruction)

- UK guide `ai-tools-that-dont-train-on-your-data-uk`: new `seoTitle` and
  meta description (`frontend/src/guides.ts`); `applyCounts` now also runs on
  `seoTitle`; `modified` set to 2026-11-29 for sitemap lastmod. Markdown
  "Last checked" line unchanged.
- Tool pages for HeyGen, Perplexity AI, Intercom Fin, DeepSeek and Notion AI:
  optional `seoTitle` / `metaDescription` on `ToolOverride`
  (`frontend/src/toolOverrides.ts`), used by `cardTitle()` and the tool page's
  `pageDescription` when present. Wording backed by each tool's stored quotes;
  no verdict, badge, H1, summary or answer-line changes.
- Tests: tool-title assertions now allow a short answer after the "?"; new
  test pins the five overrides. Not merged or deployed.

## 2026-11-08: public site is the free checker only (not deployed)

- Homepage, nav, footer, guides, tool pages, llms.txt and the public discovery files no longer name InkLLM or link a starter pack, checklist, Gumroad download or waitlist.
- `/policy-pack/` is not built. The page source is kept at `frontend/src/unpublished/policy-pack.astro` and is not a route.
- Content-Security-Policy no longer allows Gumroad or a payment exception. Ratings and the catalog are unchanged.
- Not deployed. Needs a reviewer before anything reaches getpolicypeek.com.

## 2026-10-15: production deploy (main @ a67e51b, PRs #1 submit flow and #2 frontend audit fix)

- Predeploy check: all PASS. Step 1a read-only: `tools` CHECK includes `not_ai_tool`, `last_checked_at` exists, 33 tools. Migrations NOT re-run. Step 2 skipped.
- Backend: `wrangler deploy` -> version `21237bba-281d-4805-bfde-3dce47920090` (previous `83dd0ed6-ee0a-49eb-ba6d-0f768636efef`). Crons */15, 0 4, 30 3. Checks: health ok, lookup ok, admin 401, check `[]` 400 invalid_json.
- Site: `refresh-site.mjs` (diff = last_checked_at dates only, 33 tools), build verified, Pages deploy `050102b4` to policypeek-frontend (previous production `eda138ea`). Apex and www both 200.
- Not done (Elliot): new badge wording (still a draft, not in `verdicts.ts`), step 4/4b/4c admin actions, extension, dashboard items in step 7, history scrub (step 9), 3b log/IP-purge follow-up checks.

## 2026-10-09, later (Elliot's rulings on the submit-flow questions, same branch, not deployed)

Elliot answered the five questions from the pass below (`DECISIONS_NEEDED.md`,
row 16, now resolved). Nothing deployed, nothing touched production.

- **Duplicate submissions reuse the queued row** (`check.ts`). A new tool with a
  row still waiting (extracted, or pending with no error) gets `202` with that
  row's id and `status: "already_queued"`: no fetch, no LLM call, no second row,
  and the visitor's daily check is given back. The site form and the extension
  popup say it's already waiting for review.
- **Subdomain site, policy on the parent site** (`app.acme.com` with
  `acme.com/privacy`): accepted (`parentDomainSourceHost` in `check.ts`, bounded
  by the registrable domain via `tldts`), and always held for review on first
  submission, later resubmissions and the daily recheck. Never auto-published.
- **Re-approving approved or rejected rows**: unchanged on purpose; comment
  above `handleApprove` in `admin.ts` says why.
- **Thin pages** (under 1,000 characters of readable text, `THIN_CONTENT_CHARS`
  in `htmlClean.ts`): accepted, held for review with the reason, and every row in
  `GET /v1/admin/pending` carries `thin_content`. Empty pages are still refused.
  Test fixtures that used a few words of policy text were padded past the line.
- **npm audit**: not touched here, now its own open row (17).
- **Results:** backend 211/211 tests, `tsc` clean (also with the pre-deploy
  gate's unused-code flags); frontend build 37 pages, browser form test 17/17.
  The extension change is syntax-checked only (no test harness for the popup).

---

## 2026-10-09 (submit-flow reliability pass, branch `claude/submit-flow`, not deployed)

Elliot asked for the "submit a new site" flow to be made reliable: trace it,
cover it with tests, fix bugs, no new features. Nothing was deployed and nothing
touched production. Open questions are in `DECISIONS_NEEDED.md` (row 16).

- **New end-to-end backend test** (`backend/src/submitFlow.e2e.test.ts`): the
  real worker entry point, `handleCheck`, background extraction, admin
  pending/approve and lookup, on the real `schema.sql` in an in-memory SQLite
  (Node's built-in `node:sqlite`, skipped on Node < 22.5). Only outbound fetch
  and the LLM call are faked; the real SSRF wrapper runs. Covers valid new
  domains (auto-publish and queue-then-approve), subdomain and www. policy
  links, invalid input, SSRF (private DNS answer, metadata redirect, odd port,
  DNS service down), fetch failures, empty pages, duplicates, the daily limit,
  and an extraction failure after the 202.
- **Fix: a policy page with no readable text is refused** (`check.ts`). A
  JavaScript-only page used to get a 202: the submitter was told it was being
  checked, their daily check was used, an LLM call ran on an empty string and a
  row sat in the queue that could only be rejected. Now 502 `fetch_failed`,
  reason `no_readable_text`, and the daily check is given back.
- **Fix: the Wayback availability lookup times out after 10s**
  (`waybackFallback.ts`). It was the one outbound call in the submit path with
  no timeout, so a slow archive.org could outlast the site form's own timeout.
- **Fixes in the site form** (`SubmitTool.astro`): (1) the form no longer
  refuses policy links itself; its copy of the rule didn't know the curated
  cross-domain source (bolt.new -> stackblitz.com) and refused links the API
  accepts. The API's mismatch answer now names both hosts. (2) A DNS safety-check
  failure on our side now says "try again", not "we can't open that link".
  (3) The empty-page refusal has its own message. (4) Client timeout 60s -> 90s,
  and on timeout the visitor is told the check may still finish and not to
  resubmit, instead of "try again" (which would hit the daily limit).
- **New headless-browser test for the form** (`frontend/tests/submit-form.test.mjs`,
  `npm test` in `frontend/`): builds the site against a fake API and checks the
  message for every API answer above. It uses a global Playwright via
  `NODE_PATH` and skips itself without one, so no dependency was added. Four of
  its 15 cases fail on the old form and pass on the new one.
- **Results:** backend 204/204 tests, `tsc` clean; frontend build 37 pages,
  browser test 15/15. `scripts/predeploy-check.mjs` passes everything except
  `npm audit (frontend)`: 4 advisories in indirect dependencies that are new
  since 2026-09-19 (lockfile unchanged). Left for Elliot, since the fix is a
  dependency upgrade (row 16, item 5).

---

## 2026-09-19 (local security audit and hardening pass — not deployed)

Elliot asked for a full review and security audit while away from his
machine, local-only. Full write-up: `security/review-2026-09-19-local-audit.md`.
Nothing was run against production and nothing was deployed.

- **Extraction output is validated** (`extraction.ts` `sanitizeFacts`): facts
  must be real booleans else `null`; free text is control-char-stripped and
  length-capped. The model's JSON is untrusted, since the page it reads is
  attacker-influenceable.
- **`POST /v1/check` input limits** (`check.ts`): 16 KB body cap counted in bytes (413), fields
  type-checked, `name` capped at 100 chars, `source_url` capped and its
  fragment dropped.
- **IPv6 clients rate-limited by /64** (`auth.ts` `normalizeIpForRateLimit`),
  so one machine can't mint a fresh daily slot per address.
- **SSRF wrapper** (`ssrf.ts`): also blocks CGNAT, benchmarking, multicast and
  reserved IPv4, non-80/443 ports, and credentials in the URL.
- **Extension** no longer sends the query string, fragment or credentials of
  the current tab's URL as `source_url`. New `extension/icons/not_ai_tool-*.png`
  (stopgap art, closes the known icon gap).
- **Frontend deps**: `npm audit fix` took 6 advisories to 0 (astro 7.1.6 ->
  7.3.3). Build verified, 37 pages, hancocyber still noindex and out of the
  sitemap.
- **Elliot's rulings on the audit decisions, built the same day** (details in
  `DECISIONS_NEEDED.md`): (1) a redirect off the submitted domain never
  auto-publishes and queues for review with the reason; (2) global ceiling of
  200 free-tier checks/day, 429 `daily_capacity_reached`, with its own message
  on the site and in the extension; (3) only paid-key callers can set a tool's
  name. Rate limits on `/v1/lookup`, `/v1/check` and `/v1/admin/*` are
  Cloudflare-dashboard rules, recorded but not applied.
- **Stuck-pending alerting** (`alert.ts`, `cron.ts`, `wrangler.toml`): Workers
  Logs turned on, and the 15-minute cron now sends a Telegram message for each
  row that just crossed 30 minutes stuck, with its failure reason. Stateless (no
  migration). Does nothing until `ALERT_BOT_TOKEN` and `ALERT_CHAT_ID` secrets
  are set; steps in `DECISIONS_NEEDED.md`.
- **Cleanup pass, no behavior change**: the five identical `pending_checks`
  error-recording queries in `check.ts` are one `recordExtractionError()`;
  `admin.ts`'s two publish paths (human approve and auto-publish) now share
  `buildPublishFields()` instead of duplicating the verdict/summary/source/fact
  derivation (checked by running the old and new code side by side over 216
  fact/shared/archive/existing-row combinations and comparing every SQL
  statement and bind, identical); unused `request` params dropped from
  `handleApprove`/`handleReject`; `CLAUDE.md` updated for the sixth verdict
  (`not_ai_tool`) and the removed `requireApiKey` gate. `tsc` clean with
  `--noUnusedLocals --noUnusedParameters`.
- **Submission feedback (Elliot's option A)**: after a new submission is
  accepted, the site form (`SubmitTool.astro`) and the extension popup poll the
  existing public `/v1/lookup` every 3 seconds (about a minute on the site,
  30 seconds in the popup) and show the verdict as soon as it publishes. A hit
  only counts if `matched_domain` equals what was submitted, since lookup also
  matches parent domains. If nothing publishes, both say plainly that clear
  results appear within a minute, anything else is checked by a person first
  with no set time, and the site list updates on the next site refresh. The
  extension also clears its cached "not in catalog" entry on submit, and no
  longer says "this goes to review" (often wrong since auto-publish). No
  backend change, no migration. Checked in a real headless browser against
  mocked API responses (published on the 3rd poll, never published, parent
  domain match ignored, recheck, unknown status string; popup submits without
  the query string). No public queue and no timer, by decision.
- **Old client IPs are now deleted daily** (Elliot's OK): new cron `30 3 * * *`
  runs `purgeOldAnonymousChecks` (`rateLimit.ts`), which deletes
  `anonymous_check_log` rows from before today's UTC day. Only today's rows are
  needed for the one-check-a-day cap. Also `[observability.logs]
  invocation_logs = false` in `wrangler.toml`, so Workers Logs keeps only the
  Worker's own log lines, not per-request metadata. Not deployed; the first run
  after deploy clears the backlog.
- **Drafts, not published**: `research/privacy_policy_draft_2026-09-19.md` (site
  and extension privacy policy, written from what the code does) and
  `research/extension_store_listing_2026-09-19.md` (listing copy, permission
  justifications, data-disclosure wording, asset checklist). The old drafted
  disclosure sentence "No other data is collected" is not accurate for the
  "Check this site" path and is replaced there.
- **Extension status**: no evidence it is in any store. Nothing in the repo
  records a submission; a web search and Mozilla's public add-on search found no
  PolicyPeek listing (Firefox has an unrelated "Peek-a-Policy"). Chrome's
  Developer Dashboard can't be checked from here. The manifest still uses the
  grey "loading" ring as the extension icon, which needs a real store icon.
- **`not_ai_tool` matching tightened** (`rules.ts`, Elliot's OK): generic-content
  categories now match whole words (with optional plural/verb endings) instead of
  substrings, and the bare word "order" is replaced by specific phrases ("your
  order", "place an order", ...). Found by testing: "in order to" (in nearly every
  legal text) plus any cookie line was enough to turn a thin AI-tool policy into
  `not_ai_tool`, and "cart" fired inside "cartography". `AI_VOCAB` stays
  substring-based on purpose (stems like "train", "generat"; over-matching there
  is the safe direction). The hancocyber.com case is unchanged. 5 new regression
  tests. **Still open:** everyday SaaS boilerplate such as "payment" plus a cookie
  line can still reach two categories on a thin AI policy; see DECISIONS_NEEDED.
- **Marketing agent added** (`.claude/agents/marketing.md`, org chart in
  `CLAUDE.md`): research and drafting only, never posts or contacts anyone.
  First output: `research/marketing_strategy_2026-09-19.md` (draft; third-party
  claims cited or marked unverified).
- **Fixes from the independent security review** (Elliot: "fix security issues"; details and the two deliberate non-changes in `research/manager/decision_log.md` M11): the shared-domain override now matches subdomains (www.adobe.com, gemini.google.com); public suffixes and hosting apexes (co.uk, github.io, vercel.app ...) can't be registered and lookup no longer falls back to them (new dependency `tldts`); a resubmission from a different source host queues instead of overwriting a published entry; IPv4-mapped IPv6 and junk IPs handled, `X-Forwarded-For` only trusted on localhost; the daily slot is released against the right day and on unexpected errors; body limited by bytes; invisible/bidi characters stripped; alert noise reduced; explicit cron dispatch; stricter redirect rule (https downgrade counts as leaving the site); more SSRF ranges and hostname edge cases. Backend tests 152, all passing. An independent re-review of these fixes is running.
- **Agents' permissions widened** at Elliot's request, with a manager sign-off rule for anything impactful (`CLAUDE.md`, `.claude/agents/*.md`, `research/manager/`). Manager report: `research/manager/next_steps_2026-09-19.md`.
- **Client IPs in git**: two database dumps that contained client IPs are untracked and gitignored (commit `422aca7`). A history rewrite that removes them is prepared and verified in a scratch copy; the force-push needs Elliot's explicit go-ahead.
- **`not_ai_tool` boilerplate rule** (`rules.ts`, Elliot: "go with recs"): common SaaS boilerplate can't suffice alone; at least one distinctive category (comments, embedded media, booking) is required. **Minimal CI** added (`.github/workflows/ci.yml`, runs `scripts/predeploy-check.mjs`, no secrets, no deploy).
- **Re-review fixes**: a brand-new domain whose policy page is on a different host (for example a tenant subdomain of substack.com submitted as substack.com) now queues instead of auto-publishing; the same-source-host check fails closed and ignores `www.`; over-long hostnames rejected; more invisible characters stripped. Re-review report: `security/review-2026-09-19-rereview.md` (no HIGH findings).
- **Elliot's answers on A, B and C** (`decision_log.md` M15): a favourable first result for a brand-new domain now always queues for a person (copy on the site, extension, `/about` and store draft updated to match); new admin endpoint `POST /v1/admin/tools/:id/demote` takes a published tool back to Unrated with a reason and an audit row; `.claude/settings.json` adds deny rules that close the `npx wrangler ...` gaps in the existing user-level guardrails; `scripts/scrub-history.sh` prepares the IP history scrub (Elliot runs the final push).
- **Rechecks and "last checked"** (Elliot's request; `decision_log.md` M16): new migration `2026-09-19-add-last-checked.sql`; every publish stamps `last_checked_at`, an unconfirmed recheck records why in `last_check_note` and leaves the date alone; the monthly all-at-once recheck is replaced by a daily job rechecking the 5 most overdue tools; a Monday alert lists tools not re-confirmed for 60 days; the date shows on tool pages, in `GET /v1/lookup` and in the extension popup. Migration and code verified on a local database; nothing deployed.
- **Weekly routines** specified in `research/manager/routines.md` (fact-check sample, manager check-in); scheduling waits on connecting GitHub.
- Backend tests 73 -> 180, all passing; `tsc --noEmit` clean.
- **Stale items noted**: the "/about claims 100% human review" entry is already
  fixed in `about.astro` (it now says clean results publish automatically); the
  "domain/policy-link validator too strict on subdomains" entry looks fixed
  in the current frontend and backend (both allow subdomains) but can't be
  confirmed against the live deploy from here.

---

## 2026-09-18 (Option A tool page, self-hosted Barlow Condensed, shorter company-wide badge — built and verified in a real browser; not deployed)

Elliot's three UI decisions from the audit, all implemented on top of the SEO
pass (SEO head output unchanged: 37 pages diffed, 0 differences; 33 tool pages
still have one valid JSON-LD block, description and og:image; hancocyber.com
still noindex). Details, measurements and screenshots:
`research/ui_audit_2026-09-18.md` section 7. Pre-change copy:
`backups/frontend-src-pre-option-a-2026-09-18/`.

- **Tool page (Option A):** the verdict is now the biggest type on the page,
  with a "Why" row for the one-line reason (always shown for amber/red). Unrated
  is a hatched block with a solid sticker reading "UNRATED / We don't know."
  (text, not pattern or colour, carries the meaning). Caveats keeps its own teal
  with a double rule; not-an-AI-tool stays neutral gray with the earlier wording.
- **Fonts:** Barlow Condensed 700 and 800 self-hosted from `/fonts/` (SIL OFL
  licence alongside), `font-display: swap`, metric-matched fallback, both files
  preloaded, no third-party request. Adds about 45 KB on a first page view,
  cached after (`public/_headers`, one-year immutable, Cloudflare Pages syntax).
  Tool pages themselves got about 2 KB lighter.
- **Badge label:** "Company-wide policy — not product-verified" is now
  "Company-wide policy" (`verdicts.ts` is the single copy; `Badge.astro` reads it;
  `about.astro` updated). Per-tool summaries in `tools.json` untouched.
- Checked at 375/768/1280, light and dark, all six verdicts plus a long-value
  stress case: no overflow, no AA contrast failures (lowest 4.76:1). Print and
  reduced-motion handled. Not verified: `_headers` on real Cloudflare Pages,
  Safari/Firefox/real devices/screen readers.
- **Extension copy** (done by the main session, outside `frontend/`):
  `extension/badgeCopy.js` and the example in `extension/SCOPE.md` now say
  "Company-wide policy" too, so the toolbar/popup matches the site.

---

## 2026-09-18 (SEO pass + batch-submit script — built and checked locally; not deployed)

**SEO** (`frontend/`), done on top of the UI audit's final `Layout.astro` /
`[domain].astro`:
- Tool-page meta descriptions are now a template ("Does X train on your data?
  <verdict>: <plain meaning> Sourced from its own privacy policy.", tail
  dropped past 160 chars) instead of the raw policy quote in `summary`, which
  was cut off in results and sometimes unrelated to the question. All 33 are
  unique, 119-156 chars. The summary itself still shows on the page.
- `not_ai_tool` pages (hancocyber.com) are `noindex, follow` and excluded from
  the sitemap (`astro.config.mjs` filters them using `tools.json`, so the two
  can't drift). New `noindex` / `ogImage` / `jsonLd` props on `Layout.astro`.
- Social card: `og-image.png` (1200x630, rendered from
  `research/seo/og-image.html`), `og:image` + `twitter:image`, card type
  `summary_large_image`, `og:site_name`.
- Icons: `favicon.ico` and `apple-touch-icon.png` generated from the UI
  audit's final `favicon.svg` (`research/seo/render-icons.mjs`).
- Structured data: `BreadcrumbList` on tool pages, `WebSite` on the home page.
  Built from `tools.json` (LLM-extracted, untrusted), so every `<` is
  written as the six-character JSON escape (backslash, u, 0, 0, 3, c) inside the
  `<script>` block, and the two Unicode line separators likewise; tested with a
  `</script>` payload.
- `404.astro` added (noindex). Believed, not confirmed live, that Cloudflare
  Pages otherwise serves the home page with a 200 for unknown URLs.
- **Deliberately skipped**: sitemap `lastmod`. `tools.json` has no accurate
  per-page content date (D1's `updated_at` changes on any row write), and a
  wrong `lastmod` trains search engines to ignore it.
- Known minor: titles for long tool names reach 75 chars (results truncate
  near 60).

**Batch submission** (`scripts/batch-submit.mjs`, dry run only so far): submits
the 26 researched-but-never-submitted tools through `POST /v1/check` with a
paid-tier key (exempt from the free daily cap) in paced batches, logging to
`research/batch_submissions.jsonl`. 22 eligible; 4 held with reasons: Adobe
Firefly (shared adobe.com domain), Devin (policy on cognition.com needs a
`crossDomainSources.ts` entry + deploy; same policy covers Windsurf), Suno
(suno.ai vs suno.com identity), Character.ai (client-rendered legal pages).

## 2026-09-18 (UI audit + fixes — built and verified in a real browser; not deployed)

Elliot asked for the UI to be checked for bugs and quirks and for research on
distinctive verdict/label design. Real Chromium screenshots at 375/768/1280,
light and dark, all six verdict types; the live API was mocked, never called.
Full report, research sources and screenshots: `research/ui_audit_2026-09-18.md`
and `research/ui_audit_assets/`. Pre-change copy of `frontend/src` is in
`backups/frontend-src-pre-ui-audit-2026-09-18/`.

**Fixed (files: `layouts/Layout.astro`, `pages/index.astro`, `pages/about.astro`,
`pages/tools/index.astro`, `pages/tools/[domain].astro`,
`components/{Badge,SubmitTool}.astro`, new `src/verdicts.ts`, new
`public/favicon.svg`):**
- The site-wide CSS was scoped to `Layout.astro` only, so page headings never
  got the condensed-head styling and page links had no custom focus ring;
  `main` had 0 vertical padding (specificity clash). Both fixed.
- Zoom AI Companion (unrated, empty summary) showed a badge with no reason on its
  page, and an empty meta description. Amber/red now always show a reason.
- /tools/ is now a fixed-column register (name / verdict / reason) with search,
  verdict filter, sort and a "not found, check it" state; red/amber reasons are no
  longer clipped. Home hero is now a tool lookup plus a verdict register.
- SubmitTool accepts pasted full URLs, gives per-field plain messages, uses
  `resets_at` on the daily limit, handles non-JSON errors and times out cleanly.
- Copy: about page said "Compliant = ... or lets you opt out" (wrong, that is
  caveats) and omitted two verdicts; home said "a human reviews it" (no longer
  true). hancocyber.com now reads "Not applicable" and gets its own title.
- Untrusted text: no XSS gap found (checked with a hostile-fixture build); added a
  scheme check so only http(s) source URLs become links.
- Accessibility: skip link, nav labels/current page, 44 px targets, themed links,
  placeholder contrast in dark mode (3.9:1 to 6.8:1+), print stylesheet.

**Proposed, not built (decisions for Elliot):** verdict-as-biggest-type tool page
("Option A", mock in `research/ui_mocks/tool_page_options.html`), self-hosted
Barlow Condensed so the headline face is the same on every device, and shortening
the "Company-wide policy — not product-verified" badge label. Note: the static
site does not show a newly auto-published tool until it is rebuilt.

---

## 2026-09-18 (new `not_ai_tool` verdict category — designed, approved, implemented; not yet deployed)

Triggered by the `hancocyber.com` case (`pending_checks` id 10): a generic
WordPress privacy-policy template got extracted cleanly but has nothing to
say about AI/data-training practices, and `unrated` had no way to
distinguish "not an AI product at all" from "real AI tool, genuinely
unclear policy." Full design proposal, false-positive risk, and Elliot's
two requested changes (tighten to 2+ distinct generic-content categories;
flag a future `ai_product_evidence` extraction-field follow-up rather than
treat keyword-matching as permanent) are in `DECISIONS_NEEDED.md`.

**Implemented**: `not_ai_tool` added to `ComplianceStatus` end to end —
`rules.ts` (`detectNotAiTool()` + `computeVerdict()`), `types.ts`,
`Layout.astro` (new neutral gray tokens), `Badge.astro`, `badgeCopy.js`
(extension, kept in sync by hand), `[domain].astro`. 10 new/updated backend
tests, full suite (73 tests) passing; frontend build verified clean.

**Known gap carried over from the caveat precedent**: extension toolbar
icon assets for this state don't exist yet, same as `compliant_with_caveats`
before it.

**Not deployed**: needs `wrangler deploy` (backend) and `wrangler pages
deploy` (frontend), both Elliot's call per the charter. Once live, hanco
(id 10) gets approved as the first real test case — no other published
tool is re-verdicted under this logic without its own separate pass.

## 2026-09-18 (`ADMIN_TOKEN` 401s on live Worker — found, fixed, verified)

**What broke**: admin actions (`/v1/admin/pending/:id/approve`, `/reject`)
were 401ing against the live Worker despite `ADMIN_TOKEN` showing up in
`wrangler secret list` — the secret was set, but the *value* Elliot was
sending in `X-Admin-Token` didn't match it. Root cause: the token he was
using was 62 hex characters, not the 64 `openssl rand -hex 32` actually
produces — dropped 2 characters somewhere in copy/paste between generating
it and setting it with `wrangler secret put`.

**This is the blocker referenced in yesterday's entry** ("the actual
current blocker for the 3 remaining pre-ruling tools — Ideogram/JetBrains/
Luma AI — is the admin token").

**Fixed**: Elliot regenerated a fresh token, explicitly checked `${#TOKEN}`
== 64 before piping it into `wrangler secret put ADMIN_TOKEN` (via `printf`,
not `echo`, to avoid a trailing-newline mismatch — the same failure mode,
different symptom, as this same bug could also produce). Verified live:
`GET /v1/admin/pending` with the new token returns `200`.

**Queue cleared same session, once auth was confirmed working**:
- Approved id 4 (ideogram.ai) → published as `tool_id 2`, `not_compliant`
  (trains on user data by default, no opt-out).
- Approved id 5 (jetbrains.com) → published as `tool_id 1`, `not_compliant`
  (same shape; policy does mention GDPR but no opt-out changes the verdict).
- Approved id 6 (lumalabs.ai) → published as `tool_id 4`, `not_compliant`
  (same shape).
- Rejected ids 7, 8, 9 — all dead rows from the `ANTHROPIC_API_KEY` outage
  (openai.com id 7 never re-extracted; hancocyber.com ids 8/9 superseded by
  the successful id 10 extraction). Elliot's call, not auto-decided.
- **Left id 10 (hancocyber.com) untouched, not approved or rejected** —
  `trains_on_user_data` came back `null` and the source text read as
  generic WordPress boilerplate rather than an actual privacy policy.
  Elliot: the site owner submitted it with him to test, and he's raising
  the extraction issue with them directly rather than publishing or
  rejecting it here.

**Cleanup, same session**: deleted the leftover misspelled
`Anthrophic_api_key` secret from the day-before outage via `wrangler
secret delete`. Live Worker secrets now just `ADMIN_TOKEN` and
`ANTHROPIC_API_KEY`.

**Process note for next time a secret needs setting**: don't paste raw
token values into chat/logs to debug a mismatch — length and generation
method (`echo` vs `printf`) are enough to diagnose without ever exposing
the value itself. This pass had the value pasted once mid-debugging; it
was treated as burned and rotated immediately, but the safer path is to
never paste it in the first place.

## 2026-09-18 (production outage: ANTHROPIC_API_KEY never set — found, fixed, verified)

**What broke**: the real deployed Worker never had an `ANTHROPIC_API_KEY`
secret set on it at all, going all the way back to the Phase 3 launch.
Every extraction against the live production API failed at
`check.ts`'s `if (!env.ANTHROPIC_API_KEY)` guard, which records the
error but leaves the row stuck in `pending_checks.status = 'pending'`
forever — `cron.ts`'s `checkStuckPending` detects this every 15 minutes
but only `console.warn`s, which is not persisted or surfaced anywhere
(no `[observability]` config, no Logpush, no alerting integration of
any kind — see `DECISIONS_NEEDED.md`'s open item on that).

**How long**: 2026-09-17 (launch) through 2026-09-18 07:47 UTC — roughly
16.5 hours, though real traffic in that window was minimal (the daily
per-IP free-tier cap limited it to exactly 2 real submission attempts
the whole time).

**What it affected**: both real submissions that hit the live API in
that window failed silently — Elliot's own `openai.com` recheck from
launch day (`pending_checks` id 7, **still unresolved, not touched this
pass**) and a new-tool submission for `hancocyber.com` (id 8, then a
resubmission attempt id 9) that surfaced the whole issue when its
status was checked.

**Root cause had two parts, found in sequence**: first, no
`ANTHROPIC_API_KEY` secret existed at all. After Elliot set one, a
second, different error appeared (`anthropic_api_400: This API key is
not scoped to a workspace...`) — the first key provided was an
org-level key needing a workspace ID, not a workspace-scoped key. Elliot
swapped in a workspace-scoped key.

**Now fixed and verified**: Elliot manually resubmitted `hancocyber.com`
through the live site (hitting a real, separate, minor bug along the
way — he'd typed `https://hancocyber.com` into the domain field, which
only accepts a bare domain per `isValidDomain`'s regex; not a validator
bug, just needed the `https://` dropped). That resubmission
(`pending_checks` id 10) completed extraction cleanly —
`status = 'extracted'`, no error. Correctly did **not** auto-publish,
since `trains_on_user_data` came back `null` (the page reads as generic
WordPress boilerplate, not an AI tool's actual policy) — sitting in the
review queue exactly as the three-tier system is supposed to handle an
ambiguous case, not a bug.

**Still open**: the `openai.com` recheck (id 7) has not been resubmitted
— holding per instruction to focus on `hancocyber.com` only for now.
The real-alerting decision for `checkStuckPending` is logged in
`DECISIONS_NEEDED.md`, not implemented.

## 2026-09-17 ("Reviewed by a human" fixed — real fix, not cosmetic)

Fixed the data-accuracy bug found during the UI polish pass: the tool
detail page's "Reviewed by a human" field now reads `tools.auto_published`
(inverted), not `tools.verified`.

Turned out smaller than expected — `auto_published` already existed as a
column and `admin.ts`'s write paths were already setting it correctly on
both the human-approval and auto-publish paths, so **no migration and no
backend code change were needed**. The actual gap was just that the field
was never exposed past the backend: added it to the `Tool` type, the
`generate-tools-json.mjs` SELECT/output, regenerated `tools.json` (diffed
first — confirmed the only change is the new field appearing per row,
nothing else moved), and switched `[domain].astro`'s display field.

Checked `verified`'s other uses before touching anything, per instruction:
it's load-bearing elsewhere (the monthly recheck cron's "which rows are
published" query, and the public `/v1/lookup` API response) — left
completely alone, only the frontend display changed.

Backfill: not needed. Cross-checked all 32 currently-published tools'
`auto_published` values against this project's own documented history
(which mechanism published each one, and when) — every single row already
matches. No guessing, no "unreviewed" fallback needed. One nuance flagged
rather than smoothed over: Sourcegraph Cody shows `auto_published: true`
(it went through the Tier-A pipeline) even though Elliot had separately
reviewed the underlying research by hand first — the field answers a
narrower, different question ("did this reach `tools` via the automatic
path") than "did a human look at any part of this," which is an inherent
limit of a single boolean, not a bug.

Security review: `security/review-2026-09-17-auto-published-field.md`, 0
findings — no write path, endpoint, or auth code touched, this was a
read-path display fix only. Verdicts untouched throughout, as instructed.
Full cross-check table in `DECISIONS_NEEDED.md`.

## 2026-09-17 (UI polish pass — audit and fix)

Audited spacing/alignment, typography, color-token usage, responsive
behavior, and hover/focus/active states across every page and
component. **Caveat on the responsive check specifically**: no
browser/screenshot tool is available in this environment (no
chromium-cli, no connected browser-automation MCP) — that check was
done by reasoning through the actual CSS (breakpoints, grid
`minmax`/`auto-fit`/`auto-fill` values against real viewport widths),
not by looking at a rendered screenshot. Flagging that distinction
rather than claiming visual confirmation that didn't happen; found no
likely breakage this way, but it's a lower-confidence result than the
others below.

Found and fixed:
- **No link on the entire site had a `:focus-visible` style** — only
  `SubmitTool.astro`'s inputs/button did (an existing `--id`-colored
  outline convention). Added a global `a:focus-visible` rule in
  `Layout.astro` extending that same convention to every link — nav,
  the homepage CTA, tool cards, source links, the "back" link.
- **Tool cards had a `:hover` background swap but no keyboard-focus
  equivalent** — added `:focus-visible` alongside `:hover` with a
  matching background, plus a negative outline-offset so the ring sits
  inside the card instead of getting clipped by the 1px grid gap.
- **The homepage's primary CTA button (`.cta`) had zero hover/focus
  feedback** — the single most prominent interactive element on the
  site. Added an invert-on-hover/focus treatment using the two colors
  already on the element (no new color introduced).
- **`SubmitTool.astro`'s submit button had the identical color
  treatment as `.cta` but no hover state either** — added the same
  invert treatment for consistency between the two (they're already
  visually the same button style, just duplicated in two files).

Found, not fixed (logged to `DECISIONS_NEEDED.md` instead — a data/copy
decision, not a style one): `[domain].astro`'s "Reviewed by a human"
field is driven by `tools.verified`, which `admin.ts` sets to `1` on
**both** the human-approval path and the fully-automatic Tier-A
auto-publish path — so it can show "Yes" for a tool no human actually
reviewed. Same underlying inaccuracy as the already-open `/about`/
homepage copy item, but a literal per-tool fact field, not just prose.

Not changed (no concrete inconsistency found, or a judgment call
outside this pass's scope): heading-size variance between the
homepage's hero `h1` (a responsive `clamp()`) and other pages' plain
unstyled `h1` reads as intentional hero-vs-inner-page treatment, not an
oversight — noted, not touched. `:active` states are absent
site-wide, but there's no existing convention to extend (unlike
`:focus-visible`), so adding one would be a new interaction pattern,
not a fix to an inconsistency — left alone.

35-page build clean; `focus-visible`/hover rules spot-checked directly
in the built HTML output.

## 2026-09-17 (compliant_with_caveats icon set — stopgap)

Generated `extension/icons/compliant_with_caveats-{16,32,48,128}.png`,
the last missing verdict-state icon set. No SVG rasterizer available
anywhere in this environment or the project's toolchain, so these were
hand-encoded directly with a one-off Python script (stdlib only —
`zlib`/`struct`, not committed) rather than add a new dependency.
Design: a solid teal disc with two thin concentric ring lines around it
(`--caveat-fg` `#12586f`, matching how the other icons already use
their light-theme `-fg` value as solid fill), porting Badge.astro's
double-border treatment into the same flat single-hue silhouette style
as every other icon in the set. Visually inspected all 4 sizes before
committing. **Stopgap, not final branding** — Elliot may replace with
real design work later; `badgeCopy.js`'s `iconPathsFor` just resolves a
state name to a file path, so that's a drop-in swap whenever it
happens. Full reasoning in `DECISIONS_NEEDED.md`.

## 2026-09-17 (extension data-collection disclosure fixed)

`extension/manifest.json`'s Firefox disclosure changed from `required:
["none"]` to `required: ["browsingActivity"]`, per Elliot's call — the
extension does send the active tab's domain to `api.getpolicypeek.com`
on every lookup, and the full tab URL on submission. Category name
confirmed against Mozilla's current docs. Schema doesn't support an
accompanying description field (checked directly), so the plain-
language explanation Elliot drafted is logged in `DECISIONS_NEEDED.md`
for the actual AMO submission form instead. Chrome has no manifest
equivalent at all — that disclosure lives in the Developer Dashboard's
"Privacy practices" tab; a matching one-sentence store-listing draft is
also logged there, not committed (it's listing copy, not code). Icon-
assets blocker for `compliant_with_caveats` is untouched, still open.
Code change only — no submission, no deploy.

## 2026-09-17 (post-launch queue, batch 1)

- **Tool-card sizing fixed** (`frontend/src/pages/tools/index.astro`):
  summary length varies ~64-310 chars across 31/32 tools with no
  clamping, and the one tool with no summary (Zoom AI Companion) skipped
  the `.reason` paragraph entirely — main driver of visibly inconsistent
  card heights across grid rows. Fixed by always rendering the paragraph
  (fallback text for the no-summary case) and clamping it to a fixed
  3-line slot. Grid columns/mobile reflow untouched.
- **Tool submission added to the landing page**
  (`frontend/src/pages/index.astro`): `<SubmitTool />` was only ever used
  on `/tools`, buried behind a nav click. Added as a new section after
  "How a rating gets made," reusing the component bare exactly as it's
  already used elsewhere — no new styling introduced.
- **Landing page copy reviewed, not rewritten** (proposals held pending
  Elliot's sign-off): flagged that "a human reviews it before it's
  published" is the same known-stale claim already open in
  `DECISIONS_NEEDED.md` since Phase 2.5i; also flagged the H1's dangling
  "it" pronoun, the lede's self-referential "this tool" ambiguity, and
  the terse "No Opt-Out" stat label.
- **Extension: fixed two real bugs found during store-submission
  research** — `config.js`/`manifest.json` still pointed at
  `http://localhost:8787` (now `https://api.getpolicypeek.com`, matching
  the Phase 3 launch), and `badgeCopy.js` had no entry at all for
  `compliant_with_caveats` (the actual current status of 2 published
  tools, Bolt.new and HeyGen) — added the missing badge-copy entry and a
  ported `.badge.caveat`/`.badge.double` CSS treatment. Toolbar icon
  assets for this state still don't exist — logged in
  `DECISIONS_NEEDED.md`, needs real icon art, not fixable here.
- **Extension store-submission checklist produced** (sent separately,
  not committed to the repo) — covers Chrome Web Store ($5 one-time fee,
  2FA requirement, listing assets, permissions justification) and
  Firefox AMO (mandatory data-collection manifest disclosure since Nov
  2025 — already present and syntactically correct, but its accuracy is
  now an open question, see `DECISIONS_NEEDED.md`). No submission
  attempted — research and fixes only, per instruction.
- **Several "next up" queue items turned out already done or
  mis-stated** — see the DECISIONS_NEEDED.md-adjacent Telegram report
  for the full correction: the `opt_out_available` schema gap and the
  `tools.json` D1-sync were both completed the same day as launch, and
  the actual current blocker for the 3 remaining pre-ruling tools
  (Ideogram/JetBrains/Luma AI) is the admin token, not the Phase 2.5f
  temp API key.

## 2026-09-17 (Phase 3 launch complete)

`getpolicypeek.com` (Cloudflare Pages) and `api.getpolicypeek.com`
(Worker custom domain) both live and verified in production:

- Frontend deployed via `wrangler pages deploy`, custom domain added in
  the dashboard, working.
- Backend deployed via `wrangler deploy`, resolved to the
  `api.getpolicypeek.com` custom domain correctly on first deploy (the
  route config from the same-day Phase 3 prep entry below).
- Submission pipeline confirmed end-to-end on the live site: an OpenAI
  recheck succeeded, badge rendered. Independently spot-checked from
  this session too — `getpolicypeek.com` renders the real site (32
  tools), `api.getpolicypeek.com/v1/lookup?domain=openai.com` returns a
  correct live `compliant_with_caveats` result for ChatGPT.
- Rate limiting confirmed correct in production: same-IP requests (two
  devices, same WiFi) correctly shared one daily free-tier slot — the
  Phase 2.5b calendar-day bucketing fix holding up under real traffic.

## 2026-09-17 (Phase 3 prep — domain wiring, config only, no deploy)

Target shape decided by Elliot: `getpolicypeek.com` (frontend, Cloudflare
Pages) + `api.getpolicypeek.com` (backend Worker).

- **`backend/wrangler.toml`**: added a Worker Custom Domain route for
  `api.getpolicypeek.com` (`[[routes]]` with `custom_domain = true`, not
  a zone-based `{ pattern, zone_name }` route — the right shape since
  this Worker doesn't own the rest of the zone's DNS records). Verified
  against current Cloudflare docs rather than assumed. Inert until the
  next `wrangler deploy`, not run this pass.
- **`frontend/wrangler.toml`** (new file): added the Pages-project
  counterpart — `pages_build_output_dir = "./dist"`. Named the project
  `policypeek-frontend` for symmetry with `policypeek-backend` (a naming
  choice, not a constraint — trivially renamable later). Per current
  Cloudflare Pages docs, a Pages custom domain is **dashboard-only**,
  not configurable via `wrangler.toml` at all, and can't be set before
  the Pages project exists (i.e. before a first deploy/connection) — so
  `getpolicypeek.com` itself isn't wired here, just documented in a
  comment for whoever deploys.
- **`PUBLIC_API_BASE_URL` — blocked, not wired.** `SubmitTool.astro` is
  the only place in the repo that reads it, and there was no existing
  `.env.production` or Pages-dashboard env var to follow (neither
  existed before this pass). The natural fix — a committed
  `frontend/.env.production` with `PUBLIC_API_BASE_URL=https://api.
  getpolicypeek.com` (not a secret; Astro/Vite's `PUBLIC_` prefix means
  it's meant to land in the client bundle) — is blocked by this
  environment's own permission settings, which refuse writing any
  `.env*`-shaped file regardless of content, the same category of block
  as the admin-token read earlier today. Elliot needs to add that one
  line to `frontend/.env.production` himself (or set it as a Pages
  project env var once the project exists) — nothing else in this repo
  needs to change once that file exists.
- Backend tests (67/67) and frontend build (35 pages) both re-confirmed
  clean with both `wrangler.toml` changes in place; both files also
  validated as syntactically correct TOML directly (not by invoking
  `wrangler`, since even a dry-run touches the `deploy` subcommand this
  pass was told to avoid).

---

## 2026-09-13 (Phase 2.5j)

- **JetBrains AI Assistant / Ideogram / Luma AI opt-out correction —
  computed, blocked on a real-D1 write.** Elliot ruled that none of the
  three tools' quoted opt-out clauses actually govern AI training.
  `computeVerdict()` applied by hand with `opt_out_available: false`
  (needs no D1 access, all three already have `trains_on_user_data:
  true`): all three resolve to `not_compliant`. Persisting the correction
  itself needs a `wrangler d1 execute --remote` write against real D1's
  `pending_checks` rows (#4/#5/#6) — exact `UPDATE` command logged in
  `DECISIONS_NEEDED.md` for Elliot to run himself; does not auto-publish,
  still needs the normal admin-approval step after.
- **Adobe Firefly — new evidence, not resolved.** Strategy (a) (try a
  Firefly/Adobe-specific URL): `helpx.adobe.com` pages 403'd,
  `business.adobe.com`'s existing candidate still times out, but
  `adobe.com/privacy/policy.html` — the exact URL previously diagnosed as
  hanging indefinitely — loaded via a different fetch path and contains
  on-point opt-in/off-by-default language. Not treated as fixed: different
  fetch infra than the backend's actual pipeline, and it's Adobe's
  umbrella privacy policy, not Firefly-specific (a `shared_domain_
  unverified` candidate). Strategy (b) (archive.today) attempted
  separately — the archive.ph domain is unreachable via available tooling
  entirely, unrelated to Adobe's own blocking.
- **Legacy 9-tool backlog closed as "not migrating"**, per Elliot's
  ruling — re-submit fresh via `POST /v1/check` if any get prioritized
  later, rather than reviving 3-4-week-old `extracted_facts`.
- **Two stale `DECISIONS_NEEDED.md` entries annotated** as
  resolved/superseded (the Ideogram/Luma/JetBrains "awaiting Elliot's
  call" entry, now ruled on above; the "9 tools await approval" entry from
  2026-09-01, all 9 resolved by 09-03/09-06).
- **`.claude/agents/`**: added `manager.md` to orchestrate `backend`/
  `frontend`/`security`/`research`/`docs` through a queued backlog run.
  Tightened the other five to minimum-necessary tools (backend →
  Read/Edit/Bash, frontend → Read/Edit, docs → Read/Edit scoped by
  instruction to `CLAUDE.md`/`changelog.md`/`DECISIONS_NEEDED.md`,
  security's `Bash` restricted to the concurrency harness only, research
  keeps its full set since it still authors new `research/*.md` docs).
  Flagged rather than assumed: no `.claude/settings.json` or hooks exist
  in this repo, so deny-list/tool-scope enforcement here is still
  instruction-only, same as `CLAUDE.md`'s existing org-chart model.

## 2026-09-13 (Phase 2.5i)

- **Full read-only state audit** run against the repo (decisions backlog,
  tool-verdict drift, schema gap, temp API key status, rate-limit
  bucketing, deploy readiness, general repo health) — see
  `security/review-2026-09-13-phase2.5i.md` and the corresponding
  `DECISIONS_NEEDED.md` entries for detail.
- **Fixed a live `tools.json` drift**: Bolt.new and HeyGen were approved
  `compliant` → `compliant_with_caveats` in real D1 back in Phase 2.5h,
  but `tools.json` (what the site actually serves) was never regenerated
  after that approval — hand-patched both rows to match.
- **Added the `opt_out_available` column** to `tools` in `backend/
  schema.sql`; wired it through `admin.ts`'s real write paths and
  `autoPublish.ts` so the fact is persisted at publish time instead of
  only living in-memory / in the `pending_checks` JSON blob. Migration +
  backfill SQL written and verified against local D1 fixtures — the real-
  D1 migration itself is still pending Elliot (`wrangler d1 execute
  --remote`, exact command in `DECISIONS_NEEDED.md`).
- **Investigated Copilot's two open data issues** (missing D1 row,
  fact-provenance mismatch) — both turned out already resolved as side
  effects of earlier work; no code fix needed, docs corrected instead.
- **Drafted accurate `/about` + homepage copy** — both currently claim
  100% human review, no longer true since three-tier auto-publish
  shipped. Not shipped; sitting in `DECISIONS_NEEDED.md` awaiting Elliot's
  sign-off.
- **Adobe Firefly**: 3 next strategies surfaced, none picked. **Legacy
  backlog count corrected**: the true count is 9 tools, not the
  documented 17 or an earlier audit's 12 (3 of those 12 turned out to be
  post-Phase-2 rows already published elsewhere).
- **Placeholder production domain swapped**: `policypeek.example` →
  `getpolicypeek.com` in `astro.config.mjs`/`robots.txt` (domain confirmed
  by Elliot), verified in the actual built `sitemap-index.xml`.
- **Scoped security review** of everything touched this pass: 0 High/
  Medium/Low, 7 Informational findings.

## 2026-09-07 (Phase 2.5g – 2.5h)

- **Phase 2.5g: `tools.json` regenerated from real D1.** New script,
  `scripts/generate-tools-json.mjs` (reads every `tools` row via
  `wrangler d1 execute --remote`, converts D1's storage shapes, writes a
  reviewable `tools.generated.json` rather than overwriting the real file
  directly). Found **15** drifted tools, not the 6 originally scoped: 6
  verdict-relevant (ChatGPT, ElevenLabs, Grammarly, Perplexity AI,
  Midjourney, Sourcegraph Cody) and 9 more found only by diffing the full
  fact set (`summary`/`data_retention`/`gdpr_mentioned`, which the prior
  consistency audit never compared) — Claude, Copy.ai, Cursor, GitHub
  Copilot, Gemini, Microsoft Copilot, Replit AI, Stability AI, Zoom AI
  Companion. Elliot approved syncing all 15 in one pass. Verified via
  direct D1 re-query (not just trusted from the diff) and an `astro
  build` + spot-checked HTML output.
- **Phase 2.5h: rechecked the 3 "straightforward" pre-ruling tools before
  approving**, per instruction not to assume. Bolt.new and HeyGen held
  up — explicit, on-point opt-out language confirmed directly against
  their live pages — approved `compliant` → `compliant_with_caveats` via
  the real admin endpoint against real D1. **JetBrains AI Assistant did
  not hold up**: its cited "Section 5, Transparency" opt-out mechanism
  doesn't actually exist on the page — same shape of problem as Ideogram
  and Luma AI. Moved to open rather than approved.

## 2026-09-06 (Phase 2.5f)

- **Cloudflare account's `workers.dev` subdomain confirmed**
  (`elliotink.workers.dev` — already existed, nothing new registered).
  Unblocks `wrangler dev --remote` against real D1 without a deploy.
  Explicit boundary, logged in `CLAUDE.md`: does **not** authorize
  `wrangler deploy`/`wrangler publish`, which stay on the deny list.
- **Sourcegraph Cody published `compliant`** (`trains_on_user_data:
  false`, fresh source URL `cody-notice`) — closes the 2026-09-01/09-03
  fact-discrepancy flag. `tools.json` sync for this one landed the
  following day (Phase 2.5g).
- **5 pre-ruling tools individually rechecked** (Bolt.new, HeyGen,
  Ideogram, JetBrains AI Assistant, Luma AI) — all correctly queued, none
  auto-published, since each one's recomputed verdict
  (`compliant_with_caveats`) differs from its existing `compliant` status
  and `evaluateAutoPublish` queues any recheck that flips a verdict, no
  exception for "just a rules-version correction." Flagged that Ideogram's
  and Luma AI's `opt_out_available: true` facts don't actually look
  training-specific on inspection — a heads-up for whoever approves these,
  not a re-judgment (this held up: both were later corrected to `false` in
  Phase 2.5j above).

---

## 2026-09-06 (Phase 2.5c)

- **Low finding fixed: duplicate compliance_changelog rows on concurrent
  duplicate submissions of the same domain when the verdict doesn't
  change.** Root cause confirmed: the DB trigger
  (`trg_tools_changelog_on_update`) already correctly no-ops on a same-
  value write (`WHERE OLD.compliance_status IS NOT NEW.compliance_status`),
  but both `admin.ts::approvePendingCheck` (human `/approve` path) and
  `admin.ts::tryAutoPublishAtomic` (auto-publish path) fired their own
  explicit `compliance_changelog` INSERT unconditionally after every
  successful write — and Fix #2's compare-and-swap `WHERE id = ? AND
  compliance_status = ?` still matches every racer when the verdict being
  swapped is unchanged, so N concurrent duplicate rechecks each
  legitimately succeed and each logged an identical no-op row. Fix:
  application-level guard on both explicit INSERTs — only log when
  `old_status !== new_status` (or the row is genuinely new) — mirroring the
  trigger's own condition. No trigger change needed. Two new regression
  tests added (`admin.changelogDedup.test.ts`).
- **Harness re-run**: 5 concurrent rechecks of `kagi.com` (same verdict
  each time) now produce zero additional changelog rows (was 5); Fix #1
  (rate-limit, 1/10 accepted) and Fix #2 (new-domain race, exactly 1 tools
  row, no corruption) both re-confirmed unaffected. 65 backend tests pass.
- Applied to local dev D1 only — this is a code-only fix (no schema/trigger
  change), so it ships automatically whenever the backend is deployed;
  nothing further is needed on real D1 for this one.

## 2026-09-06 (Phase 2.5b)

- **Both High concurrency findings fixed and re-validated.** Rate-limit:
  `anonymous_check_log` switched from an `AUTOINCREMENT id` + rolling-24h
  window to a `(client_ip, day_bucket)` PRIMARY KEY, with the check-and-
  record logic replaced by a single atomic `INSERT OR IGNORE`
  (`tryReserveDailySlot`/`releaseDailySlot` in `rateLimit.ts`). **Deliberate
  behavior change:** the cap is now per UTC calendar day, not a rolling 24h
  window — accepted tradeoff, not a side effect (D1/SQLite has no easy
  atomic way to do a rolling-window cap the same way). Verdict-publish:
  `runExtraction` now takes a fresh read of a domain's live status right
  before deciding (not the stale submission-time snapshot), and the actual
  publish write is a compare-and-swap (`admin.ts::tryAutoPublishAtomic`) —
  `INSERT ... ON CONFLICT DO NOTHING` for a new domain, `UPDATE ... WHERE
  id = ? AND compliance_status = ?` for an existing one, checking
  `meta.changes` either way. A lost race now routes to human review
  (`auto_publish_raced` note) instead of risking a silent unreviewed
  verdict flip. Full detail and re-run evidence in `DECISIONS_NEEDED.md`.
- **Harness re-run clean on both fixes**: 10 concurrent same-IP checks now
  correctly cap at 1/10 (was 10/10 through); 5 concurrent first-ever checks
  of a fresh domain produced zero unreviewed flips (losers correctly
  queued for review, not silently published or dropped); general
  N=5/20/50 stress and SSRF (75/75 blocked) both unaffected. 63 backend
  tests pass (`rateLimit.test.ts` rewritten, `check.rateLimit.test.ts`
  updated + one new regression test).
- **Signed off: ready for Phase 3 from a concurrency-safety standpoint.**
  The Low finding (redundant changelog rows on a same-verdict concurrent
  recheck) stays open, cosmetic, out of this fix's scope.
- **Flagged, not done**: the real Cloudflare D1 database still has the old
  `anonymous_check_log` schema — needs the same table recreated (not the
  whole database) before Phase 3 deploy, or the new code's `INSERT OR
  IGNORE` will fail against the missing `day_bucket` column on first use.

## 2026-09-06 (Phase 2.5)

- **Concurrency validation harness built and run** ahead of Phase 3, per
  Elliot's kickoff — see `security/review-2026-09-06-concurrency.md` for
  full findings/evidence, `security/loadtest/` for the reusable harness.
  Found 2 real High-severity concurrency bugs (rate-limit cap bypass;
  verdict-flip safety gate bypass on concurrent first-time domain
  submissions), 1 Low (redundant changelog rows), confirmed SSRF handling
  clean under real concurrent load (75/75 correctly blocked, N=5/20/50).
  Neither High finding fixed yet — both logged in `DECISIONS_NEEDED.md`
  with proposed fixes, pending Elliot's sign-off since both touch
  security/verdict-integrity design decisions, not just bugs. ~112 real
  Haiku calls incurred during testing, ~$0.56 estimated. Local dev D1 reset
  to clean empty schema afterward; real Cloudflare D1 untouched.

## 2026-09-06

- **Real Cloudflare D1 database is live.** Elliot ran `wrangler login` and
  created the database himself; `wrangler.toml`'s `database_id` updated
  from the placeholder to the real uuid, `schema.sql` applied and verified
  directly against the remote database (correct CHECK constraint, both
  triggers present), and all 31 known-good tools migrated over with
  verdicts spot-checked post-import. `wrangler deploy`/`secret`/publish
  remain untouched, still parked for Phase 3.
- **Security review re-pass done**, see `security/review-2026-09-06.md` —
  no new findings; only `check.ts` changed since the last review (already
  reviewed clean when it shipped). One informational carry-forward: Phase
  2's batch was sequential, not concurrent, so SSRF/rate-limit code hasn't
  been proven under real concurrent load yet.
- Phase 2 is now fully closed out: real database live, known-good data
  migrated, security re-passed. Remaining open items are Sourcegraph
  Cody's held decision and the pre-existing legacy pending-review backlog,
  both already logged in `DECISIONS_NEEDED.md`.

## 2026-09-03

- **Elliot reviewed and approved 8 of the 9 tools queued from Phase 2's bulk
  run**, via the real admin endpoint: Copy.ai, GitHub Copilot, Jasper,
  Otter.ai, Replit AI, Runway, Stability AI, Zoom AI Companion. Verdicts
  matched expectations and existing `tools.json` data for all 8. Sourcegraph
  Cody deliberately left queued — see `DECISIONS_NEEDED.md`'s 2026-09-03
  entry, a genuine old-vs-fresh fact disagreement, not a routine approval.
  Local D1 now has 31 of 32 `tools.json` tools.

## 2026-09-01

- **Local dev D1 migrated to the current schema** (adds
  `compliant_with_caveats` to the `tools.compliance_status` CHECK
  constraint, matching `schema.sql`) — preserved all existing rows/ids
  across `tools`, `compliance_changelog`, `pending_checks`, `api_keys`.
  See `DECISIONS_NEEDED.md` for the FK/trigger mechanics.
- **`check.ts`: fixed a silent-failure gap** — the auto-publish step
  (after extraction succeeds) now has its own error handling instead of
  failing as an invisible unhandled `ctx.waitUntil` rejection. Failures
  there now show up in `GET /v1/admin/pending` via `extraction_error`
  instead of disappearing. All 59 backend tests still pass.
- **ChatGPT and ElevenLabs re-verified**: both now correctly
  auto-publish as `compliant_with_caveats` (confirmed via direct D1
  query, `auto_published = 1` on both). Cost: ~$0.0106 for the two
  re-runs (estimate). Running Phase 2 total so far: ~$0.035.
- **Phase 2 batch 2 of 4** (Gemini, GitHub Copilot, Grammarly, Jasper,
  Microsoft Copilot) — no schema errors, confirms the fix holds under
  real traffic including a second `compliant_with_caveats` case
  (Grammarly). Gemini and Microsoft Copilot both correctly landed on
  `shared_domain_unverified` regardless of their extracted facts (the
  override doing its job). GitHub Copilot and Jasper both correctly
  queued for null critical facts. Cost: ~$0.026 for 5 tools. Running
  total: ~$0.061. Note: Grammarly's fresh `compliant_with_caveats`
  result differs from the old hand-curated `tools.json` entry, which
  says plain `compliant` — consistent with the already-known history
  that pre-2026-08-18 entries silently folded this case into `compliant`
  before the bucket existed; not a new bug, logged for awareness when
  D1-vs-tools.json reconciliation happens.
- **Phase 2 batch 3 of 4** (Midjourney, Notion AI, Otter.ai, Perplexity
  AI, Replit AI) — no schema errors. Midjourney and Perplexity AI
  auto-published `compliant_with_caveats` (3rd/4th real-pipeline instance
  of that bucket, same historical note as Grammarly for Perplexity, whose
  old `tools.json` entry says plain `compliant`). Notion AI auto-published
  `compliant` (`trains_on_user_data: false`), matches its existing
  `tools.json` entry. Otter.ai and Replit AI correctly queued for null
  critical facts — Otter.ai's result matches Phase 1's earlier
  direct-script verification of the same page. Cost: ~$0.026 for 5 tools.
  Running total: ~$0.088.
- **Phase 2 batch 4 of 4 (final)** (Runway, Sourcegraph Cody, Stability AI,
  Zoom AI Companion) — no schema errors. All 4 correctly queued for null
  `trains_on_user_data`. Sourcegraph Cody's fresh `null` disagrees with
  `tools.json`'s existing entry (`trains_on_user_data: true`) — a genuine
  fact discrepancy, not just a bucket-folding one; logged in
  `DECISIONS_NEEDED.md` rather than resolved here since it correctly
  queued for human review either way. Zoom's fetched page produced zero
  usable `relevant_clauses` (thin/marketing-only content) — a weak-source
  candidate worth a better URL in a future research pass, not urgent.
  Cost: ~$0.020 for 4 tools. **Phase 2 bulk run total: ~$0.108 across all
  19 tools** (estimates throughout — see the note on why this HTTP path
  can't expose real token usage).
- **Phase 2 bulk run complete**: local D1 now has 23 of 32 `tools.json`
  domains (up from 13 at Phase 2's start) — 10 auto-published this phase
  (Claude, Cursor, ChatGPT, ElevenLabs, Gemini, Grammarly, Microsoft
  Copilot, Midjourney, Notion AI, Perplexity AI), 9 correctly queued for
  Elliot's manual review (Copy.ai, GitHub Copilot, Jasper, Otter.ai,
  Replit AI, Runway, Sourcegraph Cody, Stability AI, Zoom AI Companion) —
  none force-approved, per the human-review-gate rule. The temporary
  local-only `paid`-tier API key used for batch volume has been revoked
  (`api_keys.id = 1`, `revoked = 1`) now that the run is done. Microsoft
  Copilot's D1 `summary` also synced to the specific-reason text (matches
  the website fix from earlier today) now that its row finally exists.
- **Phase 2 bulk pipeline run, batch 1 of ~4, STOPPED after batch 1** —
  found a schema bug (local D1 predates the `compliant_with_caveats`
  CHECK constraint, silently failing any auto-publish that lands on that
  verdict), see `DECISIONS_NEEDED.md`. Cost so far (estimates — this HTTP
  path doesn't expose actual token usage, see the note in
  `DECISIONS_NEEDED.md`): ChatGPT ~$0.0053, Claude ~$0.0023, Copy.ai
  ~$0.0053, Cursor ~$0.0053, ElevenLabs ~$0.0053 — **running total ~$0.024
  for 5 tools**, all Haiku extraction calls (real spend, regardless of
  which then got published vs. stuck). 2 of 5 auto-published (Claude,
  Cursor — both `compliant`), 1 correctly queued for a null fact
  (Copy.ai), 2 silently stuck on the schema bug (ChatGPT, ElevenLabs —
  both would-be `compliant_with_caveats`). Spot-checked Claude and
  Cursor's facts against what's publicly known about each product's
  training policy — both plausible, no red flags.
- **Local dev D1: synced v0's `summary` to match the website's new text**
  (direct two-row-scoped `wrangler d1 execute --local` write, confirmed via
  both a direct query and a live `/v1/lookup` call). Copilot's D1 row
  doesn't exist locally at all, so it couldn't be synced the same way —
  see `DECISIONS_NEEDED.md`.
- **New `ARCHITECTURE_NOTES.md`**: traced every read/write path for
  `frontend/data/tools.json` vs. D1's `tools` table, diffed their content
  for every tool present in both, and laid out the tools.json-vs-D1
  source-of-truth options with a recommendation (D1 as source, `tools.json`
  generated from it) — write-up only, nothing implemented, Elliot's call
  before Phase 2.
- **Behavior change: Microsoft Copilot and v0 now show a specific reason
  for their unverified badge**, instead of the generic "policy text is
  shared across multiple company products" sentence every other
  `shared_domain` tool still shows. No verdict-bucket change —
  `compliance_status` stays `shared_domain_unverified` on both, badge
  stays outlined/amber, `trains_on_user_data`/`data_retention`/
  `gdpr_mentioned` untouched. Fixed by making `frontend/src/pages/tools/
  [domain].astro` and `tools/index.astro` prefer each tool's own
  `summary` field over the hardcoded sentence (falls back to it only if a
  tool has no summary, so every other shared-domain tool renders
  unchanged — verified in the built output). Copilot's `source_urls` also
  updated to the FAQ page that's the actual best current source (was
  pointing at a URL whose content has since drifted — see
  `DECISIONS_NEEDED.md`). Not a breaking change to `/v1/lookup`/
  `/v1/check`: those read D1, not `frontend/data/tools.json`, so this is
  a static-site-only change with zero API surface impact.
- **Live Haiku extraction proven against 3 real policy pages** (not cached
  fixtures) — DeepL (clear GDPR language), Otter.ai (US-only, vague
  retention), Microsoft Copilot (shared-domain edge case). Ran the actual
  production functions (`ssrf.ts::safeFetchText` → `htmlClean.ts` →
  `extraction.ts::extractFacts` against real `claude-haiku-4-5-20251001` →
  `rules.ts::computeVerdict`) directly rather than through `POST /v1/check`,
  to avoid the anonymous daily rate cap (keyed by IP, and local `wrangler
  dev` doesn't set `CF-Connecting-IP`, so all local calls would share one
  bucket) — same code path, same model call, just not the HTTP/DB layer.
  Results:
  - **DeepL**: `trains_on_user_data: true`, `opt_out_available: null`,
    `data_retention` correctly captured the free/Pro split → verdict
    `not_compliant`. Matches the existing published badge and a human read
    of the page.
  - **Otter.ai**: `trains_on_user_data: true`, `data_retention: null`
    (genuinely not stated on the fetched page), `gdpr_mentioned: false` →
    verdict `not_compliant`. Matches the existing published badge.
  - **Microsoft Copilot**: `shared_domain` override correctly forces
    `shared_domain_unverified` regardless of facts — but the facts
    themselves came back **`trains_on_user_data: false`, `opt_out_available:
    true`**, the opposite of what's currently stored in `tools.json`
    (`trains_on_user_data: true`). Investigated, not silently adjusted —
    see `DECISIONS_NEEDED.md`'s 2026-09-01 entry: likely cause is that the
    catalog's stored source URL describes a different Copilot surface
    (consumer chat, 18-month retention) than the `/for-individuals/privacy`
    page actually fetched here (Microsoft 365 app integration, which
    explicitly says it does *not* train foundation models) — a real
    source-URL-specificity problem this `shared_domain` company exposes,
    that the shared-domain override happens to paper over in the public
    badge but shouldn't paper over silently in the underlying data.
  - Confirmed across all three: the raw Haiku JSON never contained
    verdict-like language (no `compliant`/`verdict`/rating field) — only
    the four fact fields plus direct-quote `relevant_clauses`, exactly per
    `extraction.ts`'s schema. Pipeline separation between LLM-facts and
    deterministic-verdict is holding.
  - Did **not** bulk-process the rest of the 21/33-tool catalog and did
    **not** touch `tools.json` — per Phase 1 scope, this was a
    3-tool manual-verification pass only.

- **Firefox extension: fixed a real manifest defect blocking clean installs.**
  `extension/manifest.json` was missing `browser_specific_settings.gecko.id`
  and `data_collection_permissions` — both required by Firefox for MV3
  add-ons (`web-ext lint` flagged this as an `ADDON_ID_REQUIRED` error, not
  a warning). Added `policypeek@builtbyink.com` as the stable id and
  `data_collection_permissions: { required: ["none"] }` (accurate — the
  extension collects nothing). Verified: `web-ext lint` now reports 0
  errors/warnings, and `web-ext run` installs the extension cleanly as a
  temporary add-on in real Firefox 140.13.0esr with no install-time errors.
- Verified backend reachability/CORS independently of the extension:
  `GET /v1/lookup?domain=example.com` against local `wrangler dev` returns
  the expected `404 not_found` with `Access-Control-Allow-Origin: *` and
  the other `cors.ts` headers present — rules out the backend or CORS
  config as the cause of the reported "stuck on Checking…" symptom.
- **Manual click-through verification completed by Elliot, bug confirmed
  fixed**: deepl.com resolved to `not_compliant` (red) instead of hanging;
  kagi.com and you.com resolved to `compliant` (green). Two things that
  looked like new bugs along the way turned out to be correct behavior —
  openai.com/grammarly.com showing "not in catalog" (local dev D1 only has
  13 of 33 published tools seeded) and a "used today's free check" message
  (the real daily rate cap firing) — see `DECISIONS_NEEDED.md` for detail.
  Firefox badge bug is closed; done-criteria (one red + one green case,
  both resolving) met.

---

## 2026-08-18

- **New verdict bucket: `compliant_with_caveats`.** Elliot's ruling: "trains
  on user data by default, but an opt-out exists" is its own bucket, not
  folded into plain `compliant` — GDPR wants opt-in, not opt-out-if-you-
  find-it. Five-bucket verdict system now canonically documented in
  `CLAUDE.md`, implemented in `backend/src/rules.ts::computeVerdict` (doc
  comment), and enforced by `backend/schema.sql`'s `compliance_status`
  CHECK constraint. New teal, double-bordered badge in
  `frontend/src/components/Badge.astro`; methodology explained in
  `frontend/src/pages/about.astro`. Closes a gap that had existed silently
  since milestone 6 (see `DECISIONS_NEEDED.md`).
- **Catalog grew to 31 tools.** Amazon Q Developer (`amazon.com`) and DeepL
  (`deepl.com`) published after Elliot's live review of
  `research/deep_dive_amazonq_speechify_deepl.md`, run through the real
  `POST /v1/admin/pending/:id/approve` endpoint, not a direct DB write.
  Amazon Q Developer kept `shared_domain_unverified` despite a good
  product-specific source (consistent with the existing Gemini/Copilot
  precedent — a dedicated source page doesn't resolve an apex-domain
  identity question). DeepL rated on the free tier, `not_compliant`, with
  an explicit tier-caveat summary sentence noting Pro/API differs.
  Speechify stays queued (id 17), genuinely unresolved: broad-but-not-
  explicit training language, no opt-out found.
- **New cross-domain source allowlist** (`backend/src/crossDomainSources.ts`)
  — a narrow, hand-curated exception to the anti-spoofing domain-lock check
  for products whose real policy legitimately lives on a different,
  verified-owner domain (e.g. Bolt.new's policy is published under
  StackBlitz, its parent company). Bolt.new's own registration corrected
  from `domain: "stackblitz.com"` (wrong — visitors on bolt.new never
  matched) to `domain: "bolt.new"`, sourced from stackblitz.com via the new
  mechanism.
- **Security review pass** (`security/review-2026-08-18.md`): 1 High, 0
  Medium, 2 Low, 6 informational-clean. High finding — `ssrf.ts` didn't
  resolve hostnames via DNS before connecting, so a wildcard-DNS hostname
  (e.g. `*.nip.io`) could sail past the literal-string blocklist and
  resolve straight to the cloud metadata address at `fetch()`-time — fixed
  same day: `ssrf.ts` now does a DNS-over-HTTPS pre-check (Cloudflare's
  resolver) before every connection attempt, initial URL and every redirect
  hop, rejecting on any private/link-local/loopback/metadata answer.
  Documented residual risk: Workers' `fetch()` has no IP-pinning hook, so
  classic low-TTL DNS-rebinding TOCTOU isn't fully closable in this
  runtime — logged as an accepted gap, not silently left open. Also added:
  a lookalike-suffix regression test for the cross-domain allowlist and 8
  new `ssrf.test.ts` cases for the DoH pre-check itself. Full suite: 59/59
  passing.
- **Windsurf's Wayback fallback confirmed live**: a real archive.org
  snapshot was found and correctly queued for human review via
  `sourced_from_archive` (`pending_checks` id 23), not auto-published.
  **Adobe Firefly's diagnosis revised**: no longer believed to be a
  transient IP-based rate-limit (last session's read) — an interleaved
  control test shows archive.org itself specifically throttles/blocks
  `adobe.com` requests while the same outbound IP succeeds against
  Windsurf's URL. Recommendation changed from "retry later" to "needs a
  different strategy, or stays absent from the catalog."
- **Third research batch**: 17 new tools sourced (`research/tool_sources.json`,
  `research/tool_list.md`, summary in `research/third_batch_summary.md`).
  Not yet run through the pipeline. Headline flag: Devin (Cognition) is a
  sharper version of the Bolt.new "disjoint domain" case — one shared
  privacy policy on `cognition.com` explicitly covers both Devin
  (`devin.ai`) and Windsurf (`windsurf.com`), two differently-branded
  products, not yet added to `crossDomainSources.ts`.
- **Docs sync**: `CLAUDE.md` now documents the five verdict buckets
  canonically (previously undocumented there); `DECISIONS_NEEDED.md`
  consolidated (resolved items marked, Adobe Firefly diagnosis corrected,
  third-batch note added); this file created.

## 2026-08-17 (night)

- **Second research batch run through the real pipeline.** 23 sourced-but-
  unpublished tools (21 new + Windsurf + Adobe Firefly) processed via
  `wrangler dev --local` against a fresh local D1 — real fetches, real
  Haiku calls, real verdicts, not simulated.
- **10 tools auto-published**, catalog grew from 19 to 29: Bolt.new,
  Fireflies.ai, Granola, HeyGen, Ideogram, JetBrains AI Assistant, Kagi,
  Luma AI, v0, You.com.
- **11 queued for human review**, each with a stated reason (9 with a
  genuinely null critical fact; Suno hit a new JSON-parse extraction bug,
  not fixed same night; Character.AI's SPA-extraction crash was fixed —
  `extraction.ts` now fails fast with `empty_extracted_text` instead of
  sending garbage to the API — but the tool itself still needs a non-SPA
  source).
- **Domain-identity fixes**: Granola corrected from `docs.granola.ai` to
  `granola.ai` (apex, not the docs subdomain). Bolt.new's disjoint-domain
  issue identified as a new class of gap, left unresolved this session
  (later addressed 2026-08-18 via `crossDomainSources.ts`).
- **Website self-submission shipped**: `SubmitTool.astro` on `/tools`
  posts directly to `POST /v1/check`; required adding CORS support
  (`backend/src/cors.ts`) since the static site and the Worker are
  different origins. Tested end-to-end with a real headless-browser
  submission. Still needs `PUBLIC_API_BASE_URL` wired to a real deploy
  target before it's live — currently shows "Submissions aren't connected
  yet."
- **Three-tier auto-publish went live**: `backend/src/autoPublish.ts`
  (`evaluateAutoPublish`) runs at the end of every extraction. Tier A
  (clean facts, deterministic verdict, no recheck status-flip)
  auto-publishes; Tier B (a null critical fact, or a recheck that would
  flip an existing badge) queues with a stated `queue_reason`; Tier C is
  the monthly cron recheck (`0 3 1 * *` in `wrangler.toml`), never
  auto-overwrites a live badge on a changed verdict. Multi-product apex
  domains (`google.com`, `microsoft.com`, etc.) now auto-flag
  `shared_domain` at submission via a curated list (`sharedDomains.ts`)
  instead of requiring a human to set it by hand.
- **Visual direction shipped**: the "Compliance Label" nutrition-facts/
  energy-rating look (`Layout.astro`, `Badge.astro`) — black keylines,
  condensed headline type, tabular monospace data, bordered disclosure-tag
  badges.
- **Windsurf and Adobe Firefly confirmed structurally blocked** (not a
  transient issue): Windsurf's terms permanently redirect to `devin.ai`
  (confirming the Cognition acquisition), which itself 429s to automated
  traffic broadly; Adobe's policy pages hang indefinitely for non-browser
  clients, consistent with Akamai-style bot detection. Decision: both stay
  absent from the catalog until a fallback source exists; Wayback Machine
  fallback proposed (later built same night, proven live 2026-08-18).

## 2026-08-15

- **ICP and monetization model decided** by Elliot, logged into `CLAUDE.md`'s
  "Business Model & ICP" section: individual/casual checker, not org/vendor
  due-diligence. Free tier stays unlimited on lookups; `POST /v1/check`
  (the catalog growth loop) is explicitly not gated behind premium.
  Premium is depth (sourced clause detail, change monitoring, exportable
  reports), not access.
- **Extraction bug fixed**: raw HTML was being truncated before cleaning,
  so JS-rendered sites' actual policy prose never reached Haiku
  (`backend/src/htmlClean.ts` fix). 18 of 19 affected tools re-run with
  real facts; full table in `research/seed_review_summary.md`.
- **`extraction.ts` JSON parsing hardened**: Haiku sometimes wraps its JSON
  in a markdown fence, or appends trailing text after the closing brace —
  both now handled rather than throwing on `JSON.parse`.
- **21-tool seed batch sourced and run** through the real submission
  pipeline once a working `ANTHROPIC_API_KEY` was in place. `shared_domain`
  applied by hand to the Gemini and Microsoft Copilot pending rows (later
  automated via the curated-list mechanism, 2026-08-17).
- **Anonymous `/v1/check` support + IP-based daily rate cap**
  (`backend/src/rateLimit.ts`, `anonymous_check_log` table): 1 check per
  rolling 24h window per `client_ip` (from Cloudflare's `CF-Connecting-IP`,
  not a spoofable header). Registered `paid`-tier keys exempt.
- **Known open item from this session, resolved 2026-08-18**: `rules.ts`'s
  "trains by default + opt-out available" case had been silently folded
  into `compliant` at milestone 6 — flagged as an undocumented
  interpretation rather than left unexamined; became the
  `compliant_with_caveats` bucket once Elliot ruled on it.

## 2026-08-05 / 2026-08-06

- Project rebuilt from scratch this session — the previous local build was
  never pushed to git and was lost. `CLAUDE.md` created for the first time
  (none existed before).

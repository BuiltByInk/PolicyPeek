# PolicyPeek browser extension

Shows what an AI tool's published policy says about training on your data, with the source
and the opt-out link. Version 0.3.0. Manifest V3, no build step, no dependencies.

`SCOPE.md` is the original design document, kept for its reasoning. This file describes what
the code does now.

## What it does

- **Label and toolbar icon** on the catalog's own sites, worked out on the device.
- **Plan switcher** in the popup: Free, Paid, Business, API (Consumer Free, Paid Personal,
  Business & Team and API in full). Each plan
  shows its verdict, whether it trains by default, the opt-out, the DPA, a quote and the source.
  A plan nobody checked says "Not checked separately".
- **Team policy**: paste your company's `policypeek.json` and the popup warns on sites that break it.
- **Check this site** for a site that isn't in the catalog.

## Where facts come from

| Site | Source | Request |
|---|---|---|
| In the bundled list | `catalog-domains.json`, on the device | None. The list has no DPA facts, so a button offers them and says it sends that tool's domain |
| Not in the list | `/v1/lookup?domain=`, then `/v2/lookup` for a tool v1 found | The site's domain, when the popup opens |

`/v2/lookup` counts domains it doesn't know, so it is never asked about a site that `/v1/lookup`
hasn't matched: the extension's lookups aren't counted. One v2 answer covers every plan, so the
plan you look at is never sent. If v2 is missing, fails or takes over 8 seconds, the v1 answer is
shown. It only has the consumer verdict, so the other plans say "Not checked separately". Answers
are reused for five minutes.

## Product domains

`aliases.js` maps a product's site to its catalog entry when that is under another domain:
`chatgpt.com` to `openai.com`, and `claude.ai` and `anthropic.com` to `claude.com`, for example.
The label and popup then work there like on the catalog domain. An entry for the site itself
always wins. A team policy that names the catalog domain covers its aliases too.
`backend/src/domainAliases.ts` is the same map for the lookup API, and a test keeps them equal.

Subdomains need no alias: `gemini.google.com` already finds `google.com`. Those shared domains
get no label on the page, only the popup.

## Team policy

Open the popup, then **Settings and team policy**, paste the file and save.

```json
{
  "version": "1",
  "context": "business_team",
  "rules": {
    "allow_domains": ["notion.com"],
    "deny_domains": ["example.com"]
  }
}
```

It is the same file the PolicyPeek CLI reads
([schema](https://getpolicypeek.com/policypeek.schema.json)). A misspelled key is refused.

1. A site in `deny_domains`, or a subdomain of one, is always blocked.
2. Otherwise a site in `allow_domains`, or a subdomain of one, always passes.
3. Otherwise the verdict for the `context` plan decides, using `fail_on_status` and
   `fail_on_unverified_tier`, or the `preset`. As in the CLI, no preset means `startup-default`,
   which blocks tools that train with no opt-out, and no `context` means `api_sdk`. If the plan
   wasn't checked separately, the consumer verdict is used and the banner says so.

A site that breaks the policy shows "Blocked by your team's PolicyPeek policy" in the popup and
`!` on the toolbar icon.

Limits:

- **It warns. It doesn't stop a page from loading**, and anyone can remove the policy.
- On the sites named in `manifest.json` the `!` appears when the page loads. Anywhere else it
  appears once the popup is opened, because the extension can't see other sites.
- Rules on DPA, zero data retention, EU residency, retention days and unknown vendors aren't
  checked here. The popup lists any your file uses.
- Verdict rules skip `google.com`, `microsoft.com` and `amazon.com`, which host many unrelated
  products. `deny_domains` still works on them.

## Privacy

- No telemetry, analytics or accounts. Loading a page sends nothing.
- The team policy is stored in `chrome.storage.local` and never sent.
- Permissions: `activeTab`, `storage`, `alarms`, and `https://api.getpolicypeek.com/*`. The label
  runs only on sites named one by one in `manifest.json`, never `<all_urls>`.
- Once a day it downloads one public file, the same for everyone. You can turn that off.
- "Check this site" sends the domain and the page address, without its query string.
- API text is only ever written as text, and links must be `https`.

## Design

The popup and the label on pages use the website's look (`frontend/src/styles/global.css`): same
colours, verdict shapes and type. Geist is bundled in `fonts/` (SIL OFL 1.1), so nothing is
downloaded. The colours are copied by hand, and `tests/design.test.mjs` fails if they differ from
the site or fall below WCAG AA contrast.

## Development

Load this folder with **Load unpacked** at `chrome://extensions`.

```bash
node --test extension/tests/*.test.mjs
```

After the catalog or `aliases.js` changes (the first command is for the catalog only):

```bash
node scripts/generate-registry-snapshot.mjs
```

```bash
node extension/scripts/sync-manifest-matches.mjs
```

Leave `tests/`, `scripts/`, `README.md` and `SCOPE.md` out of a store upload.

# Extension 0.3.0: store privacy answers

Written from the code in `extension/`. Check it again if that code changes.

## Before you submit

1. **Limited Use statement:** Chrome requires one on the extension's website. It is on `/privacy/`, and goes live with the
   site deploy (runbook step 8).
2. **Privacy policy URL:** `https://getpolicypeek.com/privacy/`. Deploy the site first (runbook step 8), because the live
   page may still describe an older version.
3. Leave `tests/`, `scripts/` and `SCOPE.md` out of the upload.

## What leaves the browser

| When | What is sent | Where |
|---|---|---|
| A page loads | Nothing | |
| Once a day (can be turned off) | A request for one public file, the same for everyone. No cookies or referrer | getpolicypeek.com |
| Someone opens the popup on a site outside the list | That site's domain | api.getpolicypeek.com |
| Someone presses "Get DPA and latest facts" on a tool in the list | That tool's domain. The button names it | api.getpolicypeek.com |
| Someone presses "Check this site" | The domain and the page address, without the query string or fragment | api.getpolicypeek.com |

As with any web request, the server sees the sender's IP address. For "Check this site" we store it (for IPv6, only the
network part) with the date, to allow one free check a day. It is deleted early the next day (UTC).

Lookups from the extension aren't counted or stored. Our v2 API counts domains it doesn't know, so the extension asks it
only about tools the v1 API has already found in the catalog (`extension/lookup.js`).

A team policy pasted into the popup stays on the device. Neither the policy nor the plan someone looks at is ever sent.

## Chrome Web Store

**Single purpose**

> Shows what an AI tool's published policy says about training on your data, with the source and the opt-out link.

**Permission justifications**

| Permission | Text |
|---|---|
| `activeTab` | When the user opens the popup, reads the address of the current tab so the extension can show the verdict for that site. |
| `storage` | Keeps the daily list update, recent results, the update setting, the sites where the user has hidden the label, and a team policy if the user pastes one. All on the device. |
| `alarms` | Runs the once-a-day update of the public list. The user can turn it off. |
| Host: `api.getpolicypeek.com` | Looks up a site that isn't in the bundled list when the user opens the popup. Gets the latest facts on a listed tool, or submits a check, only when the user presses the button for it. |
| Content script on 138 named sites | Shows a small label with the verdict on AI tools in our catalog. The match is made on the device. It doesn't read the page and sends nothing. |

**Remote code:** No. All code is in the package. The daily download is data (JSON) and is never run as code.

**Data collected.** Labels in the form may differ slightly:

| Type | Answer | Why |
|---|---|---|
| Web history | **Yes** | A site's domain or page address is sent when the user asks about it |
| Location | **Yes**, if the form counts IP addresses as location | "Check this site" stores the IP address for up to about a day |
| Personally identifiable, health, financial, authentication, personal communications | No | Not collected |
| User activity | No | No clicks, typing or scrolling are recorded |
| Website content | No | The extension doesn't read or send page content. For a submitted check, our server fetches the public page itself |

**Certifications.** All three are true: data is not sold, it is not used for anything unrelated to the single purpose,
and it is not used for creditworthiness or lending.

**Text for the listing**

> The label on listed AI tools is worked out on your device. We never see which sites you visit. A site's domain is sent
> to PolicyPeek only if you open the popup on a site outside the list, or press "Get DPA and latest facts" on a listed
> tool. If you press "Check this site", the page address is sent too, without its query string. A team policy you paste
> in stays on your device.

## Firefox Add-ons

The manifest already declares what Firefox needs, so no change is required:

```json
"data_collection_permissions": { "required": ["browsingActivity"] }
```

`browsingActivity` covers the domains and page addresses above. `none` would be wrong, because they are sent.

**Privacy policy field**

> PolicyPeek matches the sites you visit against a list stored on your device. It sends nothing when a page loads.
>
> If you open the popup on a site that isn't in the list, the site's domain is sent to api.getpolicypeek.com to look it
> up. On a tool in the list, its domain is sent only if you press "Get DPA and latest facts". We don't count or store
> these lookups. If you press "Check this site", the page address is also sent, without its query string, and we record your IP
> address (for IPv6, its network part) and the date to allow one free check a day. That record is deleted early the next
> day (UTC).
>
> If you paste in a team policy, it is stored on your device and never sent. The extension uses it to warn you about
> sites your team has ruled out.
>
> Once a day the extension downloads a public list from getpolicypeek.com. You can turn this off in the popup.
>
> We don't sell this data or share it with advertisers. Cloudflare hosts the service. When a tool is checked, the text of
> its public policy page is sent to Anthropic to extract facts. Your IP address is never included.
>
> Full policy: https://getpolicypeek.com/privacy/

**Notes to the reviewer**

> No build step: the uploaded files are the source. There is no remote code. The content script runs only on the 83
> sites listed in the manifest. To test a lookup, open the popup on any site outside that list.

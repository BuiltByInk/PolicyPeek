# Flagship cards: live re-check, 30 December 2026

20 cards re-dated in `data-updates/2026-12-30-flagship-freshness-refresh/` (held), 2 held out and flagged for Elliot, and 5 not verified.
ElevenLabs, HubSpot and HeyGen were left to `2026-12-30-consistency-and-unrated-audit`, which already refreshes them. The package changes no verdicts.

## Method

- Vendor pages only, read live on 30 December 2026 between 10:40 and 10:46 UTC, in the pre-installed headless Chromium with its normal identity.
- For each card, every stored quote was searched for on its cited pages. Then every line about training or opting out was read,
  because a quote can survive while the policy around it changes.
- For the red cards of Runway, Suno, Poe and Ideogram, one more policy page was read to look for a new opt-out. None had one.
  Ahrefs was checked on its terms only.
- Quotes are in the package's `evidence/` folder, with a SHA-256 of each page's full text so a later check can tell if it changed.
- A page that refused the browser was left alone.

## How the 20 were chosen

1. Every named flagship last checked more than 30 days ago that could be read: Claude, GitHub, Notion, Figma, Grammarly, Perplexity,
   Runway and Slack.
2. Then the oldest well-known tools by check date: Copy.ai, Granola, Ideogram, Lovable, Semrush, Zapier, DeepSeek, Poe, Suno, Ahrefs, Mistral and
   JetBrains. "Well-known" was a judgement: the catalogue has no traffic data. Smaller tools of the same age were passed over, such as
   Tabnine, Writesonic, Frase, Photoroom, n8n, Base44, Buffer, Moises, Pictory, Pika, tl;dv, Luma and Bolt.new. They are still stale.

## Skipped: not verified

| Tool | Last checked | What happened |
|---|---|---|
| OpenAI | 28 Oct | Both cited pages returned 403 with a bot check |
| Midjourney | 5 Nov | Both cited pages returned 403 with a bot check |
| Otter | 9 Nov | The privacy policy loads (16 June 2026, quote unchanged). The help page with the opt-out steps returned 403, so the opt-out is not confirmed |
| Zoom | 8 Nov | The page loads by way of `zoom.us`, which this session's network settings block. Not a refusal by Zoom |
| DeepL | 15 Oct | `www.deepl.com` is blocked by this session's network settings. Not a refusal by DeepL |

OpenAI is the one that matters most: someone should open its two pages in a normal browser. For Zoom and DeepL, allowing `zoom.us` and
`www.deepl.com` in the cloud environment would probably be enough.

GitHub's two cited blog posts were also blocked by the network settings. Its own documentation covers the same facts, so the card now cites that.

## Flagged for Elliot

- **Stability AI:** probably `compliant_with_caveats`, not `unrated`. See the package README.
- **remove.bg:** appears to have moved to Canva. See the package README.
- **JetBrains:** its AI terms and its data collection notice pull apart. Verdict kept.

## Smaller things noticed, not changed

- **Zapier:** the terms say the Company plan is opted out automatically as well as Enterprise. The card only says Enterprise.
- **Granola:** Enterprise is opted out by default. The card's "business plan differs" fact is still unclear.
- **Lovable:** Business and Enterprise content is not used for training. The card says so, but "business plan differs" is still unclear.
- **Claude:** even after opting out, conversations flagged for safety review or sent as feedback may be used. The card doesn't say this.
- **Poe:** its privacy center says official bots don't train on chats, and third-party developer bots can. The red verdict rests on the second.
- **Copy.ai:** the privacy notice (November 2023) and terms (October 2023) still don't mention model training. The terms allow use of
  content for "improving their services". Stays unrated.
- **DeepSeek:** its privacy policy (10 February 2026) says outright that it trains on personal data and gives a right to opt out. It isn't cited on the card.

## Site pages to update after the package is applied

| Page in `frontend/src/guides/` | What is out of date |
|---|---|
| `consumer-vs-business-vs-api-ai-plans.md` | Quotes Grammarly's old setting name |
| `does-jetbrains-ai-train-on-your-code.md` | Links the old JetBrains terms address, and has older JetBrains and GitHub Copilot wording |
| `does-lovable-train-on-your-data.md` | Table row with the older JetBrains source |

The plan rows (`tool_tier_facts`) for these tools were not re-read. Any that cite the old Grammarly or JetBrains addresses still work, because both redirect.

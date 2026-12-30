# Consistency warnings and unrated tools: live re-check, 30 December 2026

Vendor pages were read live on 30 December 2026 (UTC) in a browser. The quoted lines are in
`data-updates/2026-12-30-consistency-and-unrated-audit/evidence/`. The changes are in that folder. Elliot approved them on
30 December 2026, including Cursor. They are not applied yet.

Result: 27 tools checked, 7 cards updated, 1 verdict change (Cursor), 6 of 12 warnings cleared.

## The 12 consistency warnings

All 12 are the same warning: the card lists an opt-out, but "opt-out available on" is unclear. That field holds the lowest plan
the vendor says its opt-out covers, so a page that names no plan leaves it unclear.

| Tool | Finding | Result |
|---|---|---|
| HeyGen | **Real mismatch.** Terms (22 Dec 2026) give the opt-out to paid plans only. The privacy policy, same date, names no plan. | Set to paid, text rewritten, verdict kept. Elliot agreed on 30 December. |
| Freshdesk | **Stale wording.** Terms replaced on 14 Dec 2026. The opt-out is still there. No free plan. | Set to business, text rewritten |
| ElevenLabs | **Stale wording.** Quote changed slightly. Terms give the opt-out to free and paid users. | Set to free, text updated |
| HubSpot | Missing fact. Settings page says "All products and plans". | Set to free |
| PostHog | Missing fact. All US Cloud users can opt out, and there is a free plan. | Set to free |
| Intercom | Missing fact. Any customer can opt out. Paid plans only, after a trial. | Set to business |
| Asana | Still unclear, see below. | No change |
| DeepSeek | Opt-out still there, no plan named. | No change |
| Otter | Privacy policy unchanged (16 Jun 2026). Help page refused to load. | No change |
| Recraft | Setting still there, no plan named. | No change |
| Slack | Opt-out by email still there, no plan named. | No change |
| Zendesk | Help pages refused to load, so **not verified today**. | No change |

### Asana needs a closer look

The opt-out on Asana's card covers "LLM analysis". The same page separately describes using metadata for its own machine learning,
and doesn't clearly say the opt-out covers that. If it doesn't, the verdict might be `not_compliant`. Nothing was
changed, and Elliot agreed on 30 December to leave it. Asking Asana would settle it.

## The 15 "Policy unclear" tools

| Tool | What the live pages say | Result |
|---|---|---|
| Cursor | Terms: no training "UNLESS YOU’VE EXPLICITLY AGREED". The privacy policy agrees, with exceptions for security review and feedback. | **`compliant`**, approved by Elliot |
| Canva | Policy (11 Dec 2026) says it may train on content and that you can manage this. It doesn't state the default. | Stay unrated |
| Brex | Rules out training "third-party AI models". Silent on Brex's own. | Stay unrated |
| Ramp | Pages disagree: "AI models never train on or view your data", but also models trained on "aggregated and masked customer data" (2024 post). | Stay unrated |
| Render | Policy and terms (10 Jul 2026) don't mention AI training. | Stay unrated |
| Railway | Policy (20 Apr 2026) doesn't mention AI training. | Stay unrated |
| Neon | Terms (14 Oct 2026) are silent. The Databricks privacy notice trains internal models on personal information, but doesn't apply to customer data. | Stay unrated |
| Clerk | Terms (1 Oct 2026) rule out third-party foundation models only. | Stay unrated |
| Upstash | Policy (Nov 2026) doesn't mention AI training. | Stay unrated |
| Make | One AI tools page says data "is not used to train the AI". Its terms and privacy pages refused to load. | Stay unrated |
| Braze | Provided language models only. Silent on its own predictive features. | Stay unrated |
| Obsidian | Policy (Nov 2023) doesn't mention AI training. | Stay unrated |
| Murf | No training for Enterprise customers. Silent on other plans. | Stay unrated |
| Speechify | Policy (5 Nov 2026) covers its AI providers. A voice typing page says Privacy Mode stops use for its own models, for dictation only. | Stay unrated |
| Glean | Rules out training by model providers, and by one named feature. No general statement on its own models. | Stay unrated |

Worth following up: Speechify's default for Privacy Mode, and Glean's trust centre FAQ.

## Pages that could not be read

- **Refused to load for us (403):** Zendesk, Otter and ElevenLabs help centres; Canva's trust centre, AI terms and help pages;
  Make's terms, privacy and DPA pages. We did not try to get round this.
- **Loaded empty:** Glean's trust centre FAQ and Make's help centre.
- **Not opened:** Asana's help centre, which the session's network settings block.

A tool in these lists could have a clear answer on a page we couldn't open. That is a reason to leave it unrated, not evidence
that the vendor is silent.

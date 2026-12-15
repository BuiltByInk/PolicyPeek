// Optional per-tool wording overrides for /tools/<domain>/ (2026-11-09).
//
// Used ONLY when present; every other tool gets the fixed per-status wording
// from toolAnswer.ts / toolFaq.ts. Kept here rather than in data/tools.json
// because tools.json is regenerated from D1 (scripts/generate-tools-json.mjs)
// and extra fields would be dropped on the next refresh.
//
// RULE: an override may only restate what the tool's stored, verbatim quotes
// (tools.json `summary`) already say, and must be steward-approved. It never
// changes the verdict or badge.
export interface ToolOverride {
  /** Name used in the tool page <title> and meta description instead of the
   *  card name, e.g. the name people search for. Name only: the verdict and the
   *  checked date are always generated from the card (toolSeo.ts), so they can't
   *  drift from the live badge. Replaces seoTitle/metaDescription, 6 Dec 2026. */
  seoName?: string;
  /** Replaces only the verdict sentence of the tool page meta description, for a
   *  card whose page answer is narrower than its badge (a plan or feature limit).
   *  Must start with the same verdict word as the title ("Yes," / "No." /
   *  "Unclear.") and restate only the card's own quotes; steward-approved. The
   *  generated opt-out sentence, source and "Checked d Mon yyyy." date are still
   *  added by toolSeo.ts, so the date can't go stale (13 Dec 2026). */
  descVerdict?: string;
  /** Replaces the fixed answer line under the H1 (and the H1's FAQPage answer). */
  answer?: string;
  /** Replaces the generated FAQ with the same question, or is added if new. */
  faq?: { q: string; a: string }[];
  /** D1 (template v2): numbered "How to opt out" steps, each verbatim from or
   *  checked against `src` (an http(s) URL). EMPTY FOR EVERY TOOL until
   *  Research's R4 opt-out data is steward-approved; while empty nothing is
   *  rendered and the page keeps the quote-based opt-out section. */
  opt_out_steps?: { text: string; src: string }[];
  /** D1: the vendor's own "last updated" date for the policy we quote
   *  (YYYY-MM-DD) and where it is shown. Hidden when absent; never inferred. */
  policy_updated?: { date: string; src: string };
  /** D1: per-plan rows for the "By plan" table, same shape as qa.ts PlanRow
   *  (verbatim quotes only). Tools with a /questions/ page use that page's
   *  rows; others show no table until steward-approved rows are added here. */
  plans?: { plan: string; training: { text: string; src: string } | null; retention: { text: string; src: string } | null }[];
}

export const TOOL_OVERRIDES: Record<string, ToolOverride> = {
  // descVerdict entries, 13 Dec 2026 (Elliot's request on PR #108). Each restates the card summary:
  // Perplexity: "Previously collected training data cannot be deleted or removed."
  // Windsurf: rated on the Free plan; "If you're on a paid plan, you can opt out at any time by turning off Allow training ...".
  "perplexity.ai": {
    descVerdict: "Yes, by default. Perplexity AI's policy says it may train on your data unless you opt out, and past training data cannot be deleted.",
  },
  "windsurf.com": {
    descVerdict: "Yes, on the Free plan, with no opt-out there. Windsurf's terms say it may train on your data; paid plans can turn off Allow training.",
  },
  // Steward-approved wording, 9 Nov 2026. Backed by the privacy-principles
  // quotes in the catalog row (predictive models on by default, owner opt-out
  // via feedback@slack.com, generative training only with opt-in).
  "slack.com": {
    descVerdict: "Yes, for recommendation models only. Slack trains them on your data unless a workspace owner opts out; generative AI needs opt-in.",
    answer: "Yes, by default, for recommendation features only. Slack says it analyses your messages, content and files to train its non-generative recommendation models (like emoji and channel suggestions) unless a workspace owner opts out. It says it doesn't train generative AI or LLMs on your data unless you opt in.",
    faq: [
      { q: "Can I stop Slack AI training on my data?", a: "Yes, but only a workspace owner can. They email feedback@slack.com to opt the workspace out of Slack's global recommendation models. Generative AI training only happens if your organisation opts in." },
    ],
  },
  // Steward note, 9 Nov 2026 factcheck: workspace-level opt-out; up to 30 days.
  // Backed by the help-article quotes in the catalog row (not the privacy-policy
  // public-web-data training sentence).
  "intercom.com": {
    faq: [
      { q: "Can I stop Intercom Fin training on my data?", a: "Yes. An admin can request an opt-out in Settings > Workspace > Security > AI model training and fine-tuning. Intercom says it processes opt-out requests within 30 days. Until then, Fin CX models train by default on de-identified Fin conversation logs (with listed exclusions such as EU/AU regional hosting and trial accounts)." },
    ],
  },
  // Steward card wording, 17 Nov 2026 factcheck: opt-out is the account
  // holder (the business) only, by email to support@freshworks.com, at two
  // levels (Supplemental Terms section 4(d)). The terms govern over the FAQ.
  "freshdesk.com": {
    faq: [
      { q: "Can I stop Freshdesk Freddy training on my data?", a: "Yes, but only the business that holds the Freshworks account can, by emailing support@freshworks.com. Freshworks' Supplemental Terms offer two levels: opt out of Collaborative Models only (the AI Services keep working, possibly with reduced performance), or opt out of all AI Training. Training stops within seven business days of the notice. People who contact a company's Freshdesk helpdesk can't opt out themselves." },
    ],
  },
  // Steward card wording, 10 Nov 2026 factcheck: opt-out is account holder
  // (the business) only, per subdomain, via support. End users who email a
  // company's Zendesk helpdesk cannot opt out themselves. Backed by the
  // Supplemental Terms and AI Data Use quotes in the catalog row.
  "zendesk.com": {
    faq: [
      { q: "Can I stop Zendesk AI training on my data?", a: "Yes, but only the Zendesk account holder (the business) can, per subdomain, by contacting Zendesk customer support. People who email a company's Zendesk helpdesk can't opt out themselves. Training is on Zendesk's own non-generative models by default; Zendesk says third-party generative LLMs don't train on the data." },
    ],
  },
  // Steward-approved Research card wording, 10 Nov 2026: support-only
  // opt-out for Free/Pro; Enterprise is carved out.
  "meshy.ai": {
    faq: [
      { q: "Can I stop Meshy training on my data?", a: "Yes, by emailing support@meshy.ai. Training is on for Free/Pro unless you email support. Enterprise is not trained on under this clause, unless otherwise agreed in the Order. The opt-out is by email, not an in-product setting." },
    ],
  },
  // Steward 10 Nov 2026: clause 4.7.4 is a support-only revocation on a
  // default-on licence; it may not reach usage or aggregated data.
  "kling.ai": {
    faq: [
      { q: "Can I stop Kling AI training on my data?", a: "Yes, by emailing support@kling.ai to revoke the authorization. That is a support-only revocation on a default-on licence. The revocation may not reach usage or aggregated data." },
    ],
  },
  // Steward-approved override wording, 18 Nov 2026 factcheck (PR #61).
  // Scoped to the Free plan; no promise about paid plans beyond VEED's own exclusion.
  // Badge stays the standard "Trains on your data, no opt-out" label (no plan-line
  // field exists on ToolOverride; DeepL's "Rated on DeepL's free tier" comes from
  // its tools.json summary, not an override).
  "veed.io": {
    descVerdict: "Yes, on the Free plan. VEED's terms let it train its AI on content uploaded on Free; only deleting your account or upgrading stops it.",
    answer: "Yes, on the Free plan. VEED's terms let it use content uploaded on a Free subscription to train its AI models. A Free user can only stop this by deleting their account or moving to a paid plan. VEED says this licence doesn't apply to its paid plans (Basic, Pro and Business) or to enterprise customers.",
    faq: [
      { q: "Can I stop VEED training on my data?", a: "Not while you stay on the Free plan. VEED's privacy notice lets Free users formally object, but says that after objecting you can't keep using the Free tier and must either delete your account or upgrade to a paid plan. PolicyPeek doesn't count leaving the plan as an opt-out, so the Free plan is rated 'no opt-out'. VEED also says it may keep information derived from your content after deletion if it has been de-identified, anonymised or aggregated." },
      { q: "If I upload documents, are they used for training?", a: "On the Free plan, yes. VEED's terms let it use content you upload under a Free subscription to train and develop the AI models behind its apps. Its privacy notice says this doesn't include content uploaded through VEED's mobile apps, and its terms say it doesn't apply to paid plans or enterprise customers. We found nothing else in VEED's policies about training on paid-plan uploads." },
    ],
  },
  // Steward notes paragraph, 18 Nov 2026 factcheck (card notes / FAQ).
  // Our own words; not in quotation marks. Badge unchanged.
  // Answer line: steward-approved 20 Nov 2026. The policy uses "may" with an
  // account-settings opt-out and does not state a default, so this one-line
  // alternative only restates the Privacy Policy sentence (kept in its own
  // commit so it can be approved separately).
  "claude.com": {
    answer: "Anthropic's Privacy Policy says it may use your Inputs and Outputs to train and improve Anthropic AI models, unless you opt out through your account settings.",
    faq: [
      { q: "What should I know about Claude's training policy?", a: "For Free, Pro and Max (including Claude Code from those accounts), Anthropic's Privacy Policy says it may use your chats to train its models unless you opt out in your account settings. Anthropic's help pages describe this as a choice you make, but no current policy says which option is selected by default. Feedback you send (thumbs up/down) and chats flagged for safety review can still be used even if you opt out. Incognito chats aren't used. Team, Enterprise and API customers are covered by Anthropic's Commercial Terms, which say Anthropic may not train models on customer content." },
    ],
  },
  // Answer-first <title> and meta (Elliot, 29 Nov 2026) are now generated for
  // every tool from the card (toolSeo.ts, 6 Dec 2026). The hand-written
  // seoTitle/metaDescription entries for heygen, perplexity, deepseek, notion,
  // openai and intercom were retired; their titles come out the same apart
  // from Intercom ("Yes" -> "Yes, opt out", matching its badge).
  // Cursor -> Grok Build rename (Elliot, 2 Dec 2026). cursor.com's own banner
  // says "Cursor is now Grok Build"; the vendor announcement calls the editor
  // "the Grok Build desktop app". Name only, so the title still carries the name
  // people search for; the verdict is generated from the card (toolSeo.ts).
  // 13 Dec 2026 (Elliot): badge -> "Policy unclear". Both live pages say Privacy
  // Mode stops training and that Cursor may train with it off, and that it is on
  // by default for teams and Enterprise; neither says how it starts for individual
  // Free/Pro users. The generic unrated wording ("doesn't clearly say whether it
  // trains", "can't say whether an opt-out exists") would be wrong here, so the
  // answer, description and opt-out FAQ restate only those points.
  "cursor.com": {
    seoName: "Grok Build (Cursor)",
    descVerdict: "Unclear. Cursor may train on your code when Privacy Mode is off, but its pages don't say if it starts on for individual users.",
    answer: "We can't tell. Cursor's own pages say Privacy Mode stops training and that it may train on your code when Privacy Mode is off. Privacy Mode is on by default for teams and Enterprise, but neither page says whether it starts on or off for individual Free and Pro users.",
    faq: [
      { q: "Can I stop Grok Build desktop app (formerly Cursor) training on my data?", a: "Yes. Turn Privacy Mode on: open Grok Build Settings (Cmd+Shift+J / Ctrl+Shift+J), click General in the sidebar, then toggle Privacy Mode on. Cursor's pages say your code is never used for training with Privacy Mode on. Teams and Enterprise have it on by default, and their admins can enforce it. Individual Free and Pro users should check the setting, because neither page says how it starts for them." },
    ],
  },
};

export const overrideFor = (domain: string): ToolOverride | undefined => TOOL_OVERRIDES[domain];

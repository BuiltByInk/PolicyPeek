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
  /** Replaces the generated <title> (before Layout's " · PolicyPeek" suffix).
   *  Answer-first, e.g. "Does X train on your data? Yes". Must match the live
   *  verdict; rendered title <= 60 chars; never "(checked …)" (date lives in
   *  the meta). Added 29 Nov 2026. */
  seoTitle?: string;
  /** Replaces the generated meta description (140-155 chars). Must match the
   *  live verdict and the stored quotes; carries the checked date. */
  metaDescription?: string;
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
  // Steward-approved wording, 9 Nov 2026. Backed by the privacy-principles
  // quotes in the catalog row (predictive models on by default, owner opt-out
  // via feedback@slack.com, generative training only with opt-in).
  "slack.com": {
    answer: "Yes, by default, for recommendation features only. Slack says it analyses your messages, content and files to train its non-generative recommendation models (like emoji and channel suggestions) unless a workspace owner opts out. It says it doesn't train generative AI or LLMs on your data unless you opt in.",
    faq: [
      { q: "Can I stop Slack AI training on my data?", a: "Yes, but only a workspace owner can. They email feedback@slack.com to opt the workspace out of Slack's global recommendation models. Generative AI training only happens if your organisation opts in." },
    ],
  },
  // Steward note, 9 Nov 2026 factcheck: workspace-level opt-out; up to 30 days.
  // Backed by the help-article quotes in the catalog row (not the privacy-policy
  // public-web-data training sentence).
  "intercom.com": {
    seoTitle: "Does Intercom Fin train on your data? Yes",
    metaDescription: "Yes, by default. Fin trains on de-identified Fin conversation logs. Opt out in Workspace > Security; processed within 30 days. Checked 9 November 2026.",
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
  // Answer-first <title> and meta (Elliot, 29 Nov 2026). Backed by each
  // tool's stored quotes in tools.json `summary`; verdicts unchanged.
  "heygen.com": {
    seoTitle: "Does HeyGen train on your data? Yes, opt out",
    metaDescription: "Yes, by default. HeyGen may use your input to train and enhance its models. Opt out by emailing them, not via an account setting. Checked 28 October 2026.",
  },
  "perplexity.ai": {
    seoTitle: "Does Perplexity AI train on your data? Yes",
    metaDescription: "Yes, by default on Free, Pro and Max. Opt out in Account settings > Preferences. Past training data cannot be deleted or removed. Checked 9 November 2026.",
  },
  "deepseek.com": {
    seoTitle: "Does DeepSeek train on your data? Yes, opt out",
    metaDescription: "Yes, by default. DeepSeek uses Inputs and Outputs to improve its services. Opt out by turning off \"Improve the model for everyone\". Checked 24 Oct 2026.",
  },
  "notion.com": {
    seoTitle: "Does Notion AI train on your data? No",
    metaDescription: "No. By default, neither Notion nor its AI providers use your Customer Data to train any models. There is nothing to opt out of. Checked 28 October 2026.",
  },
  // ChatGPT (Elliot, 29 Nov 2026): answer-first title and meta only. Backed by
  // the stored quotes in tools.json `summary`; verdict, badge, H1 and the
  // answer line are unchanged (no `answer`).
  "openai.com": {
    seoTitle: "Does ChatGPT train on your data? Yes, opt out",
    metaDescription: "Yes, by default on Free, Plus and Pro. Opt out in Data controls. Business, Enterprise, Edu and API are not trained on by default. Checked 28 Oct 2026.",
  },
  // Cursor -> Grok Build rename (Elliot, 2 Dec 2026). cursor.com's own banner
  // says "Cursor is now Grok Build"; the vendor announcement calls the editor
  // "the Grok Build desktop app". Title only, so it still carries the name
  // people search for. The generated title would drop "(formerly Cursor)" for
  // length. No verdict wording, so it can't drift from the live badge.
  "cursor.com": {
    seoTitle: "Does Grok Build (Cursor) train on your data?",
  },
};

export const overrideFor = (domain: string): ToolOverride | undefined => TOOL_OVERRIDES[domain];

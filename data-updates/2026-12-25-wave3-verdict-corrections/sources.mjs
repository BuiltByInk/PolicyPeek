/**
 * What this package changes, with the vendor quote behind every fact.
 * The verdict is not written here: generate.mjs gets it from computeVerdict() in
 * backend/src/rules.ts. The state each card must be in first is in before.json.
 */
export const PACKAGE_ID = "wave3-verdict-corrections-2026-12-25";
/** The real read date (UTC). The package is named for 25 December, as requested. */
export const CHECKED = "2026-12-24";
export const LAST_CHECKED_AT = "2026-12-24T23:25:00.000Z";

/** One or more word-for-word quotes, each from a file in evidence/. */
const quote = (...parts) => parts.map(([file, text]) => ({ file, text }));
const NOT_TRAINED = {
  trains_on_user_data: false,
  opt_out_available: false,
  opt_out_method: "Not applicable (does not train by default)",
  opt_out_url: null,
  opt_out_available_on: "not_applicable",
};

const REV_TRAINS = ["rev-terms", "If you subscribe to any of Rev’s speech-to-text services, your Customer Content will be analyzed by our ASR models and other Rev artificial intelligence models and may be used for continuous training of those models."];
const INVIDEO_TRAINS = ["invideo-privacy", "We and our Affiliates may use your User Data (as defined in our Terms of Service) to research, train, fine-tune, evaluate and otherwise develop and improve artificial intelligence and machine-learning models"];
const INVIDEO_EEA = ["invideo-privacy", "If you are in the European Economic Area or the United Kingdom, we use your User Data for these purposes only if you have turned on model training in your privacy settings."];
const INVIDEO_OUT = ["invideo-privacy", "Everywhere else, you can stop these uses at any time by turning off model training in your privacy settings, or by deleting your account."];
const INVIDEO_METHOD = "Turn off model training in privacy settings. Already off by default in the EEA and UK";
const SYNTHESIA_FAQ = ["synthesia-ai-governance", "Synthesia does not use customer data, including inputs or outputs, to pre-train its AI components and any processing of customer data that requires, or results in, the fine-tuning of AI components is based on the written instructions of customers"];
const SYNTHESIA_TERMS = ["synthesia-customer-terms", "not use or process Customer Data for any purpose without Customer’s prior written instructions"];
const DUST = ["dust-security", "Your data is never used to train models."];

export const CORRECTIONS = {
  "rev.com": {
    facts: {
      trains_on_user_data: true,
      opt_out_available: false,
      opt_out_method: "None found",
      opt_out_url: null,
      opt_out_available_on: "none",
      business_plan_differs: "unclear",
      business_plan_note: null,
    },
    evidence: { trains_by_default: quote(REV_TRAINS) },
    sources: ["rev-terms", "rev-privacy"],
    summary: `Rated on the Free plan. Rev's terms (updated 16 December 2026) say: "${REV_TRAINS[1]}" They also say "Customer Content will not be used for any generative AI model training." No opt-out from the speech model training was found in the terms or privacy policy.`,
    tiers: { consumer_free: { trains_by_default: ["yes", quote(REV_TRAINS)] } },
  },
  "harvey.ai": {
    facts: { ...NOT_TRAINED, business_plan_differs: "unclear", business_plan_note: null },
    evidence: { trains_by_default: quote(["harvey-platform-agreement", "Harvey will not train any AI models using Your Content or Customer Data."]) },
    sources: ["harvey-platform-agreement", "harvey-privacy"],
    summary: `Harvey's platform agreement (updated 9 January 2026) says: "Harvey will not train any AI models using Your Content or Customer Data. Subprocessors will not train any AI models using Your Content or Customer Data." Its privacy policy says it trains on publicly available information such as judgments and public filings, and that the policy does not cover customer inputs, outputs or uploads.`,
    tiers: {}, // wave 3 already holds the matching business_team row
  },
  "invideo.io": {
    facts: {
      trains_on_user_data: true,
      opt_out_available: true,
      opt_out_method: INVIDEO_METHOD,
      opt_out_url: "https://invideo.io/privacy-policy/",
      opt_out_available_on: "free",
      business_plan_differs: "yes",
      business_plan_note: "Business and Enterprise plans are not used for training unless the workspace owner consents",
    },
    evidence: {
      trains_by_default: quote(INVIDEO_TRAINS),
      opt_out_method: quote(INVIDEO_EEA, INVIDEO_OUT),
      opt_out_available_on: quote(INVIDEO_OUT, ["invideo-pricing", "your account will be downgraded to the Free plan"]),
      business_plan_differs: quote(["invideo-privacy", "We do not use User Data from Business or Enterprise plans for these purposes unless the workspace owner has consented."]),
    },
    sources: ["invideo-privacy"],
    summary: `InVideo's privacy policy (effective 19 November 2026) says it and its affiliates "may use your User Data" to "research, train, fine-tune, evaluate and otherwise develop and improve artificial intelligence and machine-learning models". Data may also go to third parties for their own models. In the EEA and UK this happens "only if you have turned on model training in your privacy settings". "${INVIDEO_OUT[1]}" The choice does not cover training of its safety and moderation systems, or models already trained.`,
    tiers: {
      consumer_free: {
        trains_by_default: ["yes", quote(INVIDEO_TRAINS)],
        opt_out_available: ["yes", quote(INVIDEO_EEA, INVIDEO_OUT)],
        opt_out_method: [INVIDEO_METHOD, quote(INVIDEO_EEA, INVIDEO_OUT)],
      },
    },
  },
  "synthesia.io": {
    facts: { ...NOT_TRAINED, business_plan_differs: "unclear", business_plan_note: null },
    evidence: { trains_by_default: quote(SYNTHESIA_FAQ, SYNTHESIA_TERMS) },
    sources: ["synthesia-ai-governance", "synthesia-customer-terms", "synthesia-privacy"],
    summary: `Rated on the free Basic plan. Synthesia's AI governance page says: "${SYNTHESIA_FAQ[1]}". Its customer terms (effective 20 July 2026), which also cover free subscriptions, say it will "${SYNTHESIA_TERMS[1]}". Creating your own avatar does fine-tune a model on your recording, with your consent. Information about how you use the service may be used to improve it.`,
    tiers: {
      consumer_free: {
        trains_by_default: ["no", quote(SYNTHESIA_FAQ, SYNTHESIA_TERMS)],
        opt_out_available: ["not_applicable", quote(SYNTHESIA_FAQ, SYNTHESIA_TERMS)],
      },
    },
  },
  "dust.tt": {
    facts: { ...NOT_TRAINED, business_plan_differs: "unclear", business_plan_note: null },
    evidence: { trains_by_default: quote(DUST) },
    sources: ["dust-security", "dust-platform-privacy"],
    summary: `Dust's security page says: "${DUST[1]}" Its platform privacy policy lists "machine learning" as an internal development purpose, but only for identifiers, device data and page interactions, and says it does not cover data Dust processes for its customers. It also says model providers "are prohibited from using any customer and personal data for model training".`,
    tiers: {
      business_team: {
        trains_by_default: ["no", quote(DUST)],
        opt_out_available: ["not_applicable", quote(DUST)],
      },
    },
  },
};

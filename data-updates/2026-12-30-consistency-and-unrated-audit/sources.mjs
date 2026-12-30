/**
 * What this package changes, with the vendor quote behind every fact.
 * No verdict is written here: generate.mjs gets it from computeVerdict() in
 * backend/src/rules.ts. The state each card must be in first is in before.json.
 */
export const PACKAGE_ID = "consistency-and-unrated-audit-2026-12-30";
export const CHECKED = "2026-12-30";
export const LAST_CHECKED_AT = "2026-12-30T10:00:00.000Z";

/** One or more word-for-word quotes, each from a file in evidence/. */
const quote = (...parts) => parts.map(([file, text]) => ({ file, text }));
const TRAINS_WITH_OPT_OUT = { trains_on_user_data: true, opt_out_available: true };

const CURSOR_TERMS = ["cursor-terms", "ANYSPHERE WILL NOT USE CONTENT TO TRAIN, OR ALLOW ANY THIRD PARTY TO TRAIN, ANY AI MODELS, UNLESS YOU’VE EXPLICITLY AGREED TO THE USE OF CONTENT FOR TRAINING."];
const CURSOR_PRIVACY = ["cursor-privacy", "We do not use Inputs or Suggestions to train our models, or permit third parties to use them for training, unless: (1) they are flagged for security review (in which case we may analyze them to improve our ability to detect and enforce our Terms of Service), (2) you explicitly report them to us (for example, as Feedback), or (3) you’ve explicitly agreed to their use for such training purposes."];
const ELEVEN_TRAINS = ["elevenlabs-privacy", "We use your personal information to research, build, train, test and improve our AI models."];
const ELEVEN_OUT = ["elevenlabs-privacy", "you can opt out of our use of your personal information for training at any time by navigating to the 'Data use' menu in the 'Terms and Privacy' section of your ElevenLabs account."];
const FRESH_TRAINS = ["freshworks-supplemental-terms", "Unless the Customer opts out, as further set forth below, Customer expressly consents to its Customer Data being used and processed by or on behalf of Freshworks for purposes of: (i) providing the Services and performing obligations under the Agreement; (ii) de-identification in order to train Custom Models; (iii) de-identification and aggregation in order to train Collaborative Models and/or create Synthetic Data."];
const FRESH_OUT = ["freshworks-supplemental-terms", "may do so by emailing support@freshworks.com and indicating they wish to opt out of all AI Training."];
const HEYGEN_TRAINS = ["heygen-terms", "by uploading or generating Your Content under a Paid Plan, you grant us a license to access, use, host, cache, store, reproduce, transmit, display, publish, distribute, and modify that content to operate, improve, promote and provide the Services and to develop new services and products, including to develop, train, fine-tune, evaluate, test, improve or otherwise modify HeyGen’s artificial intelligence and machine learning models"];
const HEYGEN_OUT = ["heygen-terms", "You may opt out of the use for Training Purposes of Your Content uploaded or generated under a Paid Plan by emailing privacy@heygen.com"];
const HUBSPOT_DEFAULT = ["hubspot-ai-settings", "Toggle the AI Model Training switch on or off. By default, this setting will be toggled on."];
const INTERCOM_OUT = ["intercom-training", "If you want to opt out of AI model training and fine-tuning, you can request an opt-out through Settings > Workspace > Security > AI model training and fine-tuning."];
const POSTHOG_OUT = ["posthog-training-blog", "You can opt out at any time via your org settings in PostHog (admin access required)"];

/** `card` and `facts` hold only the fields that change. Everything else stays as it is. */
export const CHANGES = {
  // The only verdict change.
  "cursor.com": {
    // The verdict was set by hand on 13 December. Leave it pinned.
    pinned: true,
    card: {
      trains_on_user_data: false,
      opt_out_available: false,
      sources: ["cursor-terms", "cursor-privacy", "cursor-data-use", "cursor-help"],
      summary: `Cursor is now the Grok Build desktop app. Its terms (updated 3 September 2026) say: "${CURSOR_TERMS[1]}" Its privacy policy (updated 6 November 2026) says inputs and suggestions are not used for training unless "(1) they are flagged for security review", "(2) you explicitly report them to us", or "(3) you’ve explicitly agreed to their use for such training purposes." Check your own setting: the data use page says that with Privacy Mode turned off, Cursor may use code and prompts to "improve our AI features and train our models." No page we read says whether Privacy Mode starts on for individual accounts. For teams, "Privacy Mode is enabled by default for all team members." To turn it on, open Grok Build Settings (Cmd+Shift+J / Ctrl+Shift+J), click General, then toggle Privacy Mode on.`,
    },
    facts: {
      opt_out_method: "Not applicable (does not train by default)",
      opt_out_url: null,
      opt_out_available_on: "not_applicable",
      source: "cursor-terms",
    },
    evidence: { trains_by_default: quote(CURSOR_TERMS, CURSOR_PRIVACY) },
  },
  "elevenlabs.io": {
    card: {
      ...TRAINS_WITH_OPT_OUT,
      sources: ["elevenlabs-privacy", "elevenlabs-terms"],
      summary: `ElevenLabs' privacy policy (updated 19 December 2026) says: "${ELEVEN_TRAINS[1]}" You can switch this off: "${ELEVEN_OUT[1]}" Its terms give the same opt-out to free and paid users. It covers training after you opt out, not before.`,
    },
    facts: { opt_out_available_on: "free" },
    evidence: {
      trains_by_default: quote(ELEVEN_TRAINS),
      opt_out_method: quote(ELEVEN_OUT),
      opt_out_available_on: quote(
        ["elevenlabs-terms", "if you access or use our Services free of charge (such a user, a “Free User”)"],
        ["elevenlabs-terms", "you may opt out of our use of your Content for training at any time by navigating to the 'Data use' menu in the 'Terms and Privacy' section of your ElevenLabs account."],
      ),
    },
  },
  "freshdesk.com": {
    card: {
      ...TRAINS_WITH_OPT_OUT,
      sources: ["freshworks-supplemental-terms"],
      summary: `Freshworks' Supplemental Terms (effective 14 December 2026) cover Freshdesk and its Freddy AI. They say: "${FRESH_TRAINS[1]}" Customers can opt out of training for shared (Collaborative) models only, or of everything: they "${FRESH_OUT[1]}" Freshworks says training stops within seven business days, and de-identified data left in its models is deleted within 90 days after that. "Synthetic Data will not be deleted", and has its own opt-out by email. Opting out may make the AI features work less well, or not at all. The Freshworks customer has to opt out, not the people who contact its helpdesk. Outside generative AI is ruled out: "Freshworks will not use or permit Customer Data to train third-party hosted generative AI models".`,
    },
    facts: { opt_out_method: "Email support@freshworks.com asking to opt out of all AI Training", opt_out_available_on: "business" },
    evidence: {
      trains_by_default: quote(FRESH_TRAINS),
      opt_out_method: quote(FRESH_OUT),
      opt_out_available_on: quote(
        ["freshworks-supplemental-terms", "Customers who wish to opt out of their Customer Data being used to train both Collaborative Models and Custom Models may do so by emailing support@freshworks.com"],
        ["freshdesk-pricing", "You can then select a plan and pay by credit card to continue using the product. If you choose not to continue, your account will be suspended."],
      ),
    },
  },
  "heygen.com": {
    card: {
      ...TRAINS_WITH_OPT_OUT,
      sources: ["heygen-terms", "heygen-privacy"],
      summary: `Rated on paid plans. HeyGen's terms (updated 22 December 2026) let it use paid-plan content to "develop, train, fine-tune, evaluate, test, improve or otherwise modify HeyGen’s artificial intelligence and machine learning models". You can opt out by email: "${HEYGEN_OUT[1]}". On the Free Plan the terms name no opt-out. They let HeyGen train on eligible free content, pass it to third parties to train their own models, and keep that right even if you later upgrade or close your account. HeyGen's privacy policy, updated the same day, offers a training opt-out by email without naming a plan, so the two pages do not agree about free accounts.`,
    },
    facts: { opt_out_method: "Email privacy@heygen.com (the terms name paid plans only)", opt_out_available_on: "paid", source: "heygen-terms" },
    evidence: { trains_by_default: quote(HEYGEN_TRAINS), opt_out_method: quote(HEYGEN_OUT), opt_out_available_on: quote(HEYGEN_OUT) },
  },
  "hubspot.com": {
    card: { ...TRAINS_WITH_OPT_OUT, sources: ["hubspot-training", "hubspot-ai-settings"] },
    facts: { opt_out_available_on: "free" },
    evidence: {
      trains_by_default: quote(["hubspot-training", "HubSpot may use customer data, as defined in the HubSpot Customer Terms of Service, to train and improve HubSpot’s own AI models."], HUBSPOT_DEFAULT),
      opt_out_method: quote(["hubspot-training", "Super Admins can opt out of AI model training at any time by configuring the AI model training option in your AI settings."]),
      opt_out_available_on: quote(["hubspot-ai-settings", "All products and plans"], HUBSPOT_DEFAULT),
    },
  },
  "intercom.com": {
    card: { ...TRAINS_WITH_OPT_OUT, sources: ["intercom-training"] },
    facts: { opt_out_available_on: "business" },
    evidence: {
      trains_by_default: quote(["intercom-training", "The Fin CX Models are trained using de-identified customer data (as described below) from production Fin conversation logs."]),
      opt_out_method: quote(INTERCOM_OUT),
      opt_out_available_on: quote(
        ["intercom-training", "we offer an opt-out which Customers can request at any time"],
        ["intercom-pricing", "You pay per teammate based on your plan (Essential, Advanced, Expert)"],
      ),
    },
  },
  "posthog.com": {
    card: { ...TRAINS_WITH_OPT_OUT, sources: ["posthog-allow-access", "posthog-faq", "posthog-training-blog"] },
    facts: { opt_out_available_on: "free" },
    evidence: {
      trains_by_default: quote(["posthog-allow-access", "Internal AI training is on by default for new organizations on US Cloud and off by default on EU Cloud."]),
      opt_out_method: quote(POSTHOG_OUT),
      opt_out_available_on: quote(["posthog-training-blog", "All other users on our US cloud instance are opted in by default"], POSTHOG_OUT, ["posthog-pricing", "The free plan includes one project"]),
    },
  },
};

/**
 * The held 29 December package adds this plan row with training "unclear", which would
 * contradict the new Cursor verdict. If the row is there, only its training answer changes.
 */
export const LINKED_TIER = { domain: "cursor.com", tier: "paid_personal", quotes: quote(CURSOR_TERMS, CURSOR_PRIVACY) };

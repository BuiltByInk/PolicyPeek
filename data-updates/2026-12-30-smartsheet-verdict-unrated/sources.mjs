/**
 * The new Smartsheet card. The verdict is not written here: generate.mjs gets it from computeVerdict()
 * in backend/src/rules.ts. The state everything must be in first is in before.json.
 */
export const DOMAIN = "smartsheet.com";
export const TIER = "business_team";
/** The day every page in evidence/ was read (UTC). */
export const CHECKED = "2026-12-30";
export const LAST_CHECKED_AT = "2026-12-30T20:58:00.000Z";

/** null: no page read says whether Smartsheet trains its own AI on customer content. */
export const TRAINS_ON_USER_DATA = null;

/** The card's sources, main one first. Each is a file in evidence/. */
export const SOURCES = ["user-agreement", "trust-center", "privacy-faqs"];

/** Everything in double quotes must be on one of those pages word for word. */
export const SUMMARY = `Policy unclear: Smartsheet rules out training other companies' AI and public models, but no page read says whether it trains its own. Its Trust Center says: "Your data is not used to train third-party foundational models." Its user agreement lets it use "System Data" for "developing, improving, training, operating, and commercializing Smartsheet's Services". Its privacy FAQs say "System Data does not include or reveal Customer Content". You can choose to store data in the US, EU or Australia.`;

/** Statements the review relied on. The generator checks each is in evidence/. */
export const RELIED_ON = [
  ["trust-center", "Your data is not used to train third-party foundational models."],
  ["trust-center", "Smartsheet Regions lets you choose — US, EU, or Australia"],
  ["trust-center", "international privacy standards including GDPR and CCPA"],
  ["privacy-faqs", "We do not own your AI Data and do not use it to train public models."],
  ["privacy-faqs", "System Data does not include or reveal Customer Content, including any Personal Data therein."],
  ["ai-page", "Your data never trains third-party foundation models, never mixes with other customers' data, and never leaves your control."],
  ["user-agreement", "Smartsheet may use System Data or Account Information for any lawful business purpose, including but not limited to developing, improving, training, operating, and commercializing Smartsheet's Services offered to other customers."],
  ["user-agreement", "Before any System Data generated or created from the processing of Customer Content is used for any purpose, Smartsheet will ensure such System Data has been aggregated, de-identified, or anonymized"],
];
/** The quotes behind the old verdict. The generator checks they are NOT on the page the old address leads to. */
export const GONE = ["Does Smartsheet use customer data to train AI models?", "No, we do not."];

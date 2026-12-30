/**
 * What this package changes. Every quote is in evidence/ word for word: generate.mjs refuses it otherwise.
 * No verdict is written here. generate.mjs gets it from computeVerdict() in backend/src/rules.ts, and stops
 * if any verdict other than those in VERDICT_CHANGES would change. The state each card must be in first is in before.json.
 */
export const PACKAGE_ID = "remaining-freshness-refresh-2026-12-30";
export const CHECKED = "2026-12-30";
export const LAST_CHECKED_AT = "2026-12-30T15:00:00.000Z";

/** The only verdict change proposed. To drop it, remove stability.ai here, in CHANGES and in before.json, then run generate.mjs. */
export const VERDICT_CHANGES = { "stability.ai": "compliant_with_caveats" };

const quote = (...parts) => parts.map(([file, text]) => ({ file, text }));

const STAB_TRAINS = "To conduct research and development, including to train, fine-tune, and evaluate machine learning models. When we use your Inputs and Outputs to train our models, you can opt-out of our use of this personal data for these training purposes.";
const STAB_OUT = "If we use your information for training our models, you can opt-out from your Account Settings.";
const STAB_TOGGLE = "Training: Improve the Model for Everyone";
const FRASE = "Frase does not use Customer Data to develop or train generalized artificial intelligence or machine learning models (\"AI/ML Models\") in a manner that would learn from your Customer Data and apply those learnings broadly across other customers.";
const WRITESONIC = "Writesonic does not use Customer Data to train or fine-tune any general-purpose, foundation, or large-language model offered by Writesonic or by any Model Provider, except where Customer has expressly opted into a separate training, feedback, or improvement program.";
const TLDV = "Tldx Solutions GmbH does not use Customer Content, including meeting recordings, transcripts, notes, files, or other data processed through the Services, to train, fine-tune, or improve foundation models, large language models, or other generative AI models for the benefit of tldx Solutions GmbH or any third party.";
const BOLT_OUT = "you may opt out of the model-development and dataset-licensing uses of Bolt Model Development Content described above at any time, free of charge and regardless of your plan, through your account settings or by contacting privacy@stackblitz.com.";
const BOLT_KEEP = "We will delete or anonymize such data within a reasonable period following account closure, subject to backup retention, legal obligations, and security requirements.";
const KLING_F = "create, test, improve, train, or otherwise develop the artificial intelligence or machine learning models, systems, architecture, weights or related technology used by Kling AI in connection with the Services";
const YOU_KEEP = "In practice, we retain (i) account and profile information for as long as your account remains active, (ii) User Content and usage information for the period necessary to deliver and secure the Services, (iii) information subject to a valid deletion request only until we have processed that request, and (iv) information we are required or permitted by law to keep, for the period of that requirement.";

/**
 * `sources`: the evidence files behind the card, in the order the card cites them.
 * `card`, `facts`, `evidence`: only what changes. Every other stored quote is looked up again in `sources`
 * and re-dated, so a quote the vendor has removed stops the build.
 * `replace`: pairs of [old text, new text] in the card text.
 * `retentionBasis`: the lines behind a stored retention note that is written in our words.
 * `ourWords`: the card text is ours, not the vendor's, and `basis` holds the lines that were re-read.
 */
export const CHANGES = {
  // --- Proposed verdict change ---
  "stability.ai": {
    sources: ["stability-privacy", "stability-terms", "stability-privacy-center"],
    card: {
      name: "Stability AI",
      trains_on_user_data: true,
      opt_out_available: true,
      summary: `Rated on Stability AI's company privacy policy (effective 30 September 2026), which covers its apps "such as Brand Studio or Stable Audio" and its API. It lists this use of your data: "${STAB_TRAINS}" To opt out: "${STAB_OUT}" The setting is called "${STAB_TOGGLE}", and each product has its own. For Stable Audio, uploads aren't used for training, but "the generated audio resulting from your interactions (not your uploaded audio) may be used to improve and train the model." DreamStudio's web addresses now redirect to Brand Studio. The old DreamStudio policy is still online and doesn't mention training.`,
      data_retention: "Stability retains your personal data for as long as reasonably necessary for the purposes outlined in this Privacy Policy, including for as long as your account is active and the data is needed to provide our Services to you.",
    },
    facts: {
      trains_by_default: "yes",
      opt_out_method: "Account settings: turn off \"Training: Improve the Model for Everyone\" in each product",
      source: "stability-privacy",
      opt_out: "stability-privacy-center",
    },
    evidence: {
      trains_by_default: quote(["stability-privacy", STAB_TRAINS]),
      opt_out_method: quote(["stability-privacy", STAB_OUT], ["stability-privacy-center", "Under that heading, view the “Training: Improve the Model for Everyone” and toggle to “Off.”"]),
    },
  },

  // --- The vendor's page changed, or our quote dropped part of the sentence ---
  "bolt.new": {
    sources: ["bolt-privacy"],
    card: {
      summary: `Bolt.new links to StackBlitz's policy, which covers "the Bolt application (www.Bolt.new)": "Unless you opt out and subject to the regional and consent rules below, we may use Bolt Model Development Content ... to train, fine-tune, evaluate, benchmark, and improve artificial-intelligence models developed by or for StackBlitz." Unless you opt out, it may also license de-identified datasets made from that content to third parties, such as AI developers. To opt out of both: "${BOLT_OUT}" The optional Bolt Forge mode works differently: it asks for your consent to this use as a condition of using it. EEA, UK and Swiss accounts: "We do not use Bolt Model Development Content ... for AI model development".`,
      data_retention: BOLT_KEEP,
    },
    facts: {
      opt_out_method: "Account settings, or email privacy@stackblitz.com",
      opt_out_available_on: "free",
      retention_period: "Deleted or anonymised within a reasonable period after account closure, subject to backups, legal and security needs",
      retention_days: null,
      opt_out: "bolt-privacy",
    },
    evidence: {
      opt_out_method: quote(["bolt-privacy", BOLT_OUT]),
      opt_out_available_on: quote(["bolt-privacy", BOLT_OUT]),
      retention_period: quote(["bolt-privacy", BOLT_KEEP]),
    },
  },
  "kling.ai": {
    // The privacy policy page loaded without its text, so it is no longer cited or described.
    sources: ["kling-terms"],
    card: {
      summary: `"Kling AI may process usage data, aggregated data, or Input for its lawful business purposes" including to "${KLING_F}". "If you do not wish us to continue using all or part of the Content, you may notify us to revoke the authorization by sending an email to support@kling.ai." That is a support-only revocation on a default-on licence. The revocation may not reach usage or aggregated data. Source: Kling AI Terms of Service, last updated and effective 18 December 2026.`,
    },
    evidence: { trains_by_default: quote(["kling-terms", KLING_F]) },
  },
  "venice.ai": {
    sources: ["venice-terms", "venice-privacy-policy", "venice-privacy-modes", "venice-prompt-caching"],
    replace: [
      ["Venice's Privacy Policy says it won't access or store the content of your prompts or outputs,", "Venice's Privacy Policy says it processes your prompts and outputs only to provide the service and doesn't store them,"],
      ["but it stores videos you generate temporarily until you download them.", "but it stores videos and audio you generate temporarily until you download them."],
      ["In Anonymous mode, Venice's privacy page says you should assume the model provider is storing your content.", "In Anonymous mode, Venice's privacy page says you should assume the model provider is storing your content, and its Privacy Policy says those providers \"may store, retain, or use your Prompts or Outputs\" under their own policies."],
      ["Venice's API docs say the prompt cache keeps processed inputs for between a few minutes and about an hour.", "Venice's API docs say the prompt cache keeps processed inputs for between a few minutes and 24 hours, depending on the model and settings."],
      ["last updated 8 June 2026; Privacy Policy, effective 2 June 2026;", "last updated 15 November 2026; Privacy Policy, effective 26 November 2026;"],
      ["All were checked 18 November 2026.", "All were checked 30 December 2026."],
    ],
  },
  "duckduckgo.com": {
    sources: ["duckai-terms", "duckai-help", "duckduckgo-optional-ai"],
    replace: [["last updated 1 October 2026", "last updated 15 December 2026"], ["were fetched 10 November 2026", "were read on 30 December 2026"]],
  },
  "mailchimp.com": {
    sources: ["mailchimp-terms", "mailchimp-account-options"],
    replace: [["updated 10 October 2025", "updated 18 December 2026"], ["fetched 10 November 2026", "read on 30 December 2026"]],
  },
  "veed.io": { sources: ["veed-terms", "veed-privacy"], replace: [["both checked 18 November 2026", "both checked 30 December 2026"]] },
  "tldv.io": {
    sources: ["tldv-privacy"],
    card: { summary: `"${TLDV}"` },
    evidence: { trains_by_default: quote(["tldv-privacy", TLDV]) },
  },
  "frase.io": {
    sources: ["frase-terms"],
    card: { summary: `Frase's terms say: “${FRASE}” They add: "Frase may use aggregated, anonymized, or de-identified data that cannot be associated with you or your organization for analytical purposes and to improve our Services."` },
    evidence: { trains_by_default: quote(["frase-terms", FRASE]) },
  },
  "writesonic.com": {
    sources: ["writesonic-terms"],
    card: { summary: `"${WRITESONIC}" This "applies equally to Inputs, Outputs, and Usage Data generated under any Trial or free tier". Writesonic may use "de-identified, aggregated, anonymized Inputs, Outputs, and Usage Data" to improve the service.` },
    evidence: {
      trains_by_default: quote(["writesonic-terms", WRITESONIC]),
      business_plan_differs: quote(["writesonic-terms", "applies equally to Inputs, Outputs, and Usage Data generated under any Trial or free tier"]),
    },
  },
  "you.com": { sources: ["you-privacy"], card: { data_retention: YOU_KEEP } },
  // Same terms, new address.
  "base44.com": { sources: ["base44-terms", "base44-privacy"], facts: { source: "base44-terms" } },

  // --- Read again, nothing to reword: dates only ---
  "hancocyber.com": { sources: ["hancocyber-privacy"], retentionBasis: quote(["hancocyber-privacy", "the comment and its metadata are retained indefinitely"], ["hancocyber-privacy", "These cookies will last for one year."], ["hancocyber-privacy", "Login cookies last for two days, and screen options cookies last for a year. If you select “Remember Me”, your login will persist for two weeks."], ["hancocyber-privacy", "It expires after 1 day"]) },
  "tabnine.com": { sources: ["tabnine-privacy"], retentionBasis: quote(["tabnine-privacy", "The moment that output is generated, the code is discarded and is never stored."], ["tabnine-privacy", "Metrics and logs data are retained for a week."]) },
  "photoroom.com": { sources: ["photoroom-terms"] },
  "buffer.com": { sources: ["buffer-ai-assistant"] },
  "moises.ai": { sources: ["moises-terms", "moises-privacy"] },
  "pictory.ai": { sources: ["pictory-terms"] },
  "pika.art": { sources: ["pika-terms"] },
  "lumalabs.ai": { sources: ["luma-privacy"] },
  "abacus.ai": { sources: ["abacus-privacy"] },
  "fireflies.ai": { sources: ["fireflies-privacy"] },
  "monday.com": { sources: ["monday-ai-terms"] },
  "amazon.com": { sources: ["amazon-q-service-improvement"], ourWords: true, basis: quote(["amazon-q-service-improvement", "We may use certain content from Amazon Q Developer Free tier for service improvement."], ["amazon-q-service-improvement", "or for model training."], ["amazon-q-service-improvement", "In the IDE, for Amazon Q Developer Free Tier, adjust your settings in the IDE."]) },
};

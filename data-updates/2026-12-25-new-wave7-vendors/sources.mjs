/**
 * What each vendor's own pages say, read live on 25 December 2026. Facts only: no verdict is written
 * here. generate.mjs gets it from computeVerdict() in backend/src/rules.ts.
 *
 * To add a vendor: add it to TOOLS, take it out of NOT_READ, run generate.mjs, update the test's verdicts.
 *
 * trains / optOut / gdpr: true, false, or null for "not clear from the pages read".
 * quotes: exact fragments of the page text, all found in evidence/. Summaries and evidence may only quote these.
 * facts: structured facts for a clear verdict, each backed by recorded quotes.
 */
const q = (url, quote) => ({ url, quote });
const claim = (value, ...quotes) => ({ value, quotes });
const no = (...quotes) => ({ trains_by_default: claim("no", ...quotes), opt_out_available: claim("not_applicable", ...quotes) });
const yes = (...quotes) => ({ trains_by_default: claim("yes", ...quotes) });

const CN_HOME = "https://continue.dev/";
const CN_TERMS = "https://continue.dev/terms-conditions/";
const CN_SOLD = q(CN_HOME, "Continue was acquired by Cursor.");
const CN_GONE = q(CN_HOME, "All user data has been deleted in accordance with the privacy notice, except to the extent retention is required for legal, regulatory, tax, accounting, security, or other legitimate business purposes.");
const CN_USE = q(CN_TERMS, "for our business purposes, including improvement of our products and services");

const DS_TERMS = "https://www.docusign.com/legal/terms-and-conditions/ai-attachment-docusign-services";
const DS_HELP = "https://support.docusign.com/s/document-item?language=en_US&bundleId=fzd1707173174972&topicId=dcs1708531444159.html&_LANG=enus";
const DS_WEB = q(DS_HELP, "When customers purchase an IAM or eSignature plan on the Docusign website, they consent to sharing anonymized data for AI improvement in their Docusign service agreement.");
const DS_ON = q(DS_HELP, "If your organization has consented to sharing data, the AI data controls setting is turned on by default.");
const DS_OFF = q(DS_HELP, "This setting can be turned off at any time by your account administrator.");
const DS_WHERE = q(DS_HELP, "The AI data controls setting (toggle) is located on the AI Control Settings page under the Admin menu:");
const DS_NEW = q(DS_TERMS, "New customers who purchased eSignature on or after July 8, 2026");
const DS_LICENCE = q(DS_TERMS, "training artificial intelligence and computational algorithms, machine learning models");
const DS_MSA = q(DS_TERMS, "For Docusign eSignature customers with a Master Services Agreement, when used as a standalone service, Section 4 below will not apply");
const DS_HOW = "Admin > AI Control Settings > turn off AI data controls (administrators only)";

const DB_FAQ = "https://help.dropbox.com/security/privacy-policy-faq";
const DB_PAPER = "https://aem.dropbox.com/cms/content/dam/dropbox/warp/en-us/dash/Dash-Security-Architecture-Overview_Whitepaper.pdf";
const DB_MODELS = q(DB_FAQ, "We may build models that identify keywords and topics from a given document.");
const DB_TRAIN = q(DB_FAQ, "These models may be trained on your documents and metadata, and power features within Dropbox");
const DB_GEN = q("https://www.dropbox.com/ai-principles", "We will not build generative AI models using customer content without consent.");
const DB_USAGE = q(DB_PAPER, "We may use other types of data—like data related to your usage of or interactions with the product—to improve and fine-tune Dash.");
const DB_DASH = q(DB_PAPER, "Dash provides controls that let you opt out of having data used for these purposes.");

const BX_FAQ = "https://support.box.com/hc/en-us/articles/45720614801171-Box-AI-Frequently-Asked-Questions";
const BX_MODELS = "https://support.box.com/hc/en-us/articles/55414179268243-Admin-model-controls-for-the-Box-Agent-Sept-2026";
const BX_NO = q(BX_FAQ, "Box also does not train AI models based on customer data.");
const BX_VENDORS = q(BX_FAQ, "Box’s model providers do not train on any data that they receive from Box.");
const BX_APPROVE = q(BX_FAQ, "Box AI will only ever train on data with customer approval.");
const BX_ZERO = q(BX_MODELS, "Enterprise files are never used to train or improve Box or third-party AI models.");

const GG_TRUST = q("https://www.gong.io/platform/trust", "trust that your data is never used to train generative models.");
const GG_ML = q("https://www.gong.io/legal/privacy-policy", "including through the utilization and optimization of Artificial Intelligence and Machine Learning capabilities");

const CL_TERMS = "https://www.clay.com/legal/terms-of-service";
const CL_NO = q(CL_TERMS, "Clay will not use Customer Data, including Inputs and Outputs, to train or fine-tune any AI model without the prior express approval of Customer, except to train, fine-tune, or provide context or memory to a model solely for Customer’s benefit and use within Customer’s Clay Workspace.");
const CL_VENDORS = q("https://university.clay.com/docs/ai-in-clay", "strictly prohibit using customer data to train their models.");
const CL_DPA = q(CL_TERMS, "The Data Processing Agreement located at https://www.clay.com/dpa (“DPA”) is incorporated into this Agreement by reference.");

const CO_POLICY = "https://superhuman.com/legal/privacy-policy";
const CO_NAMED = q(CO_POLICY, "“Docs” (formerly known as “Coda”)");
const CO_TRAIN = q(CO_POLICY, "We also use information we collect to train our AI models.");
const CO_CONTROL = q(CO_POLICY, "You can decide whether Superhuman can use your user content to train our AI models by adjusting the available training control(s) in your account settings.");
const CO_BUSINESS = q("https://superhuman.com/legal/terms/customer-business-agreement", "will not use Customer Data to train any generative artificial intelligence models without Customer’s prior written consent.");
const CO_HOW = "Turn off the AI training control in account settings";
const coda = { ...yes(CO_TRAIN), opt_out_available: claim("yes", CO_CONTROL), opt_out_method: claim(CO_HOW, CO_CONTROL) };

const WF_NO = q("https://webflow.com/legal/ai-terms", "Webflow will not (and will not permit its subcontractors to) use them to train, improve, or fine-tune the AI Offerings or any underlying models without Customer’s prior consent.");
const WF_OPTIMIZE = q("https://webflow.com/legal/product-terms", "improving and enhancing the functionality of Webflow Optimize (which, for clarity, excludes any use related to training Webflow’s generative artificial intelligence models)");

const TF_BLOG = q("https://www.typeform.com/blog/typeform-launches-ai-engagement-platform", "trained on insights from over 1 billion anonymized responses");
const TF_TERMS = q("https://www.typeform.com/legal/service-terms-and-conditions", "solely for the limited purposes of providing and improving the Services");

/** Every quoted page, in order, without repeats. */
const vendor = (t) => ({ tiers: {}, ...t, urls: [...new Set(t.quotes.map((x) => x.url))] });

export const TOOLS = [
  vendor({
    domain: "continue.dev", name: "Continue",
    trains: null, optOut: null, gdpr: null,
    quotes: [CN_SOLD, CN_GONE, CN_USE],
    summary: `Policy unclear, and the service has closed. Its home page says: "${CN_SOLD.quote}" It adds that user data has been deleted, with some legal and business exceptions. The terms still online (October 2025) let it use output "${CN_USE.quote}", without saying whether that includes training. The open-source code is still available.`,
  }),
  vendor({
    domain: "docusign.com", name: "Docusign",
    trains: true, optOut: true, gdpr: null,
    quotes: [DS_WEB, DS_ON, DS_OFF, DS_WHERE, DS_NEW, DS_LICENCE, DS_MSA],
    facts: {
      ...yes(DS_WEB, DS_ON, DS_LICENCE),
      opt_out_method: claim(DS_HOW, DS_OFF, DS_WHERE), opt_out_url: claim(DS_HELP, DS_OFF, DS_WHERE), opt_out_available_on: claim("paid", DS_WEB, DS_OFF),
      business_plan_differs: claim("yes", DS_MSA),
      business_plan_note: claim("eSignature alone under a Master Services Agreement: no consent to AI training", DS_MSA),
    },
    summary: `Rated on plans bought online since 8 July 2026. Docusign says: "${DS_WEB.quote}" Administrators can switch it off: "${DS_OFF.quote}" That covers later use only. Customers who bought eSignature online earlier, or alone under a Master Services Agreement, have not agreed to training.`,
    tiers: {
      paid_personal: { ...yes(DS_WEB, DS_ON), opt_out_available: claim("yes", DS_OFF), opt_out_method: claim(DS_HOW, DS_OFF, DS_WHERE), opt_out_url: claim(DS_HELP, DS_OFF, DS_WHERE) },
    },
  }),
  vendor({
    domain: "dropbox.com", name: "Dropbox",
    trains: true, optOut: false, gdpr: null,
    quotes: [DB_MODELS, DB_TRAIN, DB_GEN, DB_USAGE, DB_DASH],
    facts: yes(DB_MODELS, DB_TRAIN),
    summary: `Dropbox's privacy FAQ says: "${DB_MODELS.quote}" "${DB_TRAIN.quote}". No opt-out from that is described. Generative AI is different: "${DB_GEN.quote}" For Dropbox Dash, a separate opt-out covers data about how you use the product.`,
  }),
  vendor({
    domain: "box.com", name: "Box",
    trains: false, optOut: false, gdpr: null,
    quotes: [BX_NO, BX_VENDORS, BX_APPROVE, BX_ZERO],
    facts: { trains_by_default: claim("no", BX_NO, BX_ZERO) },
    summary: `Box's AI help page says: "${BX_NO.quote}" It says the same of its AI providers: "${BX_VENDORS.quote}" Any future custom training would need the customer's approval. Box's terms and privacy policy could not be read.`,
    tiers: { business_team: no(BX_NO, BX_ZERO) },
  }),
  vendor({
    domain: "gong.io", name: "Gong",
    trains: null, optOut: null, gdpr: true,
    quotes: [GG_TRUST, GG_ML],
    summary: `Policy unclear: Gong rules out training generative AI, but not other kinds of model. Its trust page says to "${GG_TRUST.quote}" Its privacy policy says it uses personal data to improve its services, "${GG_ML.quote}". It doesn't say whether that means training on calls or messages. No opt-out is described.`,
  }),
  vendor({
    domain: "clay.com", name: "Clay",
    trains: false, optOut: false, gdpr: true,
    quotes: [CL_NO, CL_VENDORS, CL_DPA],
    facts: { trains_by_default: claim("no", CL_NO) },
    summary: `Clay's terms (updated 1 November 2026) say: "${CL_NO.quote}" Its AI guide says its contracts with AI providers "${CL_VENDORS.quote}"`,
    tiers: { business_team: { ...no(CL_NO), dpa_available: claim("yes", CL_DPA), dpa_url: claim("https://www.clay.com/dpa", CL_DPA) } },
  }),
  vendor({
    domain: "coda.io", name: "Coda (Superhuman Docs)",
    trains: true, optOut: true, gdpr: true,
    quotes: [CO_TRAIN, CO_CONTROL, CO_NAMED, CO_BUSINESS],
    facts: {
      ...yes(CO_TRAIN), opt_out_method: claim(CO_HOW, CO_CONTROL), opt_out_available_on: claim("free", CO_CONTROL),
      business_plan_differs: claim("yes", CO_BUSINESS),
      business_plan_note: claim("Customer Business Agreement: no generative AI training without prior written consent", CO_BUSINESS),
    },
    summary: `Rated on individual accounts. Coda is now Superhuman Docs, under Superhuman's privacy policy (16 November 2026): "${CO_TRAIN.quote}" "${CO_CONTROL.quote}" Business contracts differ: Superhuman "${CO_BUSINESS.quote}"`,
    tiers: { consumer_free: coda, paid_personal: coda, business_team: no(CO_BUSINESS) },
  }),
  vendor({
    domain: "webflow.com", name: "Webflow",
    trains: false, optOut: false, gdpr: true,
    quotes: [WF_NO, WF_OPTIMIZE],
    facts: { trains_by_default: claim("no", WF_NO) },
    summary: `Webflow's AI Terms (11 May 2026) say of AI inputs and outputs: "${WF_NO.quote}" The Webflow Optimize add-on is separate. It is a machine learning tool, and Webflow may use visitor data to improve it, but not to train generative AI.`,
    tiers: { consumer_free: no(WF_NO), business_team: no(WF_NO) },
  }),
  vendor({
    domain: "typeform.com", name: "Typeform",
    trains: null, optOut: null, gdpr: true,
    quotes: [TF_BLOG, TF_TERMS],
    summary: `Policy unclear: Typeform's launch post says its AI was "${TF_BLOG.quote}", but no policy page read says whether customer data still trains it. Its terms let it use form responses "${TF_TERMS.quote}", in aggregate for improvements, without mentioning training. No opt-out is described. Its AI help page could not be read.`,
  }),
];

/** No card: every policy page refused automated readers, so there is nothing to quote. */
export const NOT_READ = ["salesforce.com", "servicenow.com", "adobe.com"];
/** Already carded in wave 6 as `unrated`. Read again: still nothing on training, so nothing changes. */
export const RECHECKED = ["portkey.ai", "e2b.dev"];
/** Already carded in wave 6. Not read again. */
export const SKIPPED = ["atlassian.com", "loom.com"];

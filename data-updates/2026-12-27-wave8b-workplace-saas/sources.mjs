/**
 * What each vendor's own pages say, read live on 27 December 2026. Facts only: no verdict is written
 * here. generate.mjs gets it from computeVerdict() in backend/src/rules.ts.
 *
 * To change a vendor: edit it in TOOLS, run generate.mjs, update the test's verdicts.
 *
 * trains / optOut / gdpr: true, false, or null for "not clear from the pages read".
 * quotes: exact fragments of the page text, all found in evidence/. Summaries and evidence may only quote these.
 * facts: structured facts for a clear verdict, each backed by recorded quotes.
 * shared: the policy covers several products that treat training differently.
 * aliases: other domains of the same product. apply.sql refuses to run if one already has a card.
 */
const q = (url, quote) => ({ url, quote });
const claim = (value, ...quotes) => ({ value, quotes });
const no = (...quotes) => ({ trains_by_default: claim("no", ...quotes), opt_out_available: claim("not_applicable", ...quotes) });
const yes = (...quotes) => ({ trains_by_default: claim("yes", ...quotes) });
const dpa = (url, ...quotes) => ({ dpa_available: claim("yes", ...quotes), ...(url ? { dpa_url: claim(url, ...quotes) } : {}) });
const eu = (value, ...quotes) => ({ eu_data_residency: claim(value, ...quotes) });

const FA = "https://www.fathom.ai/privacy";
const FA_TRAIN = q(FA, "we may use and create de-identified data generated from Meeting Content Information to improve our Service by training, improving, and customizing our in-house artificial intelligence models.");
const FA_OUT = q(FA, "You can opt out from this use of your data in your account settings.");
const FA_THIRD = q(FA, "We do not authorize third parties (e.g., OpenAI, Anthropic, Google, etc) to use your personal information or Meeting Content Information to train their artificial intelligence models");
const FA_DPA = q(FA, "We obtain and process your personal information only on behalf of and at the instructions of our Customers in accordance with a Data Processing Agreement available at https://fathom.ai/dpa or other data processing addendum.");
const FA_HOW = "Turn it off in account settings";
const fathom = { ...yes(FA_TRAIN), opt_out_available: claim("yes", FA_OUT), opt_out_method: claim(FA_HOW, FA_OUT) };

const KR_NO = q("https://krisp.ai/", "customer data is not used for model training.");
const KR_ONLY = q("https://krisp.ai/security-for-ai-meeting-assistant/", "Meeting content is used only to deliver the features you turned on.");
const KR_THIRD = q("https://krisp.ai/security-for-ai-meeting-assistant/", "Krisp has opted out of model training with every third-party AI provider.");
const KR_GDPR = q("https://krisp.ai/privacy-policy/", "European Union’s General Data Protection Regulation (GDPR)");
const KR_DPA = q("https://krisp.ai/terms-of-use/", "COMPANY WILL PROCESS SUCH PERSONAL DATA SUBJECT TO ITS DATA PROCESSING ADDENDUM");

const NO_PAGE = "https://www.notta.ai/en/privacy";
const NO_IMPROVE = q(NO_PAGE, "to evaluate and improve the Notta Service.");
const NO_VOICE = q(NO_PAGE, "We do not use enrollment recordings or enrolled voiceprints to train AI models.");
const NO_GDPR = q(NO_PAGE, "Where the EU or UK GDPR applies");

const SU = "https://superhuman.com/legal/privacy-policy";
const SU_COVERS = q(SU, "this Privacy Policy covers our products, including those offered as “Grammarly”, “Docs” (formerly known as “Coda”), “Superhuman Go”, “Superhuman Mail”, and “GPTZero”.");
const SU_TRAIN = q(SU, "We also use information we collect to train our AI models.");
const SU_CONTROL = q(SU, "You can decide whether Superhuman can use your user content to train our AI models by adjusting the available training control(s) in your account settings.");
const SU_MAIL = q("https://help.superhuman.com/hc/en-us/articles/46005588676237-Superhuman-AI-Overview", "Neither Mail nor any vendor trains on your data.");

const FR_FAQ = "https://help.front.com/en/articles/2729408";
const FR_IMPROVE = q(FR_FAQ, "to improve the services we provide to you as well.");
const FR_OFF = q(FR_FAQ, "you can turn off the AI Features in your settings at any time.");
const FR_THIRD = q("https://front.com/legal/supplemental-terms", "Front prohibits Subprocessors to use Customer Data to train foundation models.");

const HS = "https://www.helpscout.com/company/legal/terms-of-service/";
const HS_SETS = q(HS, "Customer authorizes Help Scout to aggregate a de-identified version of Customer Data with similar de-identified data from other companies to create training datasets");
const HS_TRAIN = q(HS, "to train and develop Help Scout’s artificial intelligence offerings.");
const HS_OUT = q(HS, "Customer may opt out of having Customer Data used for creating Training Datasets at any time by emailing help@helpscout.com.");
const HS_BAA = q(HS, "Customers that have executed a BAA with Help Scout are automatically opted out of Training Datasets.");
const HS_DPA = q(HS, "Help Scout shall safeguard the Customer Data in accordance with the Help Scout Data Processing Amendment, available at https://www.helpscout.com/company/legal/dpa/");
const HS_LORA = q("https://www.helpscout.com/company/legal/ai-transparency/", "We may use limited samples of customer data to evaluate and improve feature quality");
const HS_HOW = "Email help@helpscout.com";

const MK_NO = q("https://apps.make.com/ai-tools", "Make does not store your data and your data is not used to train the AI.");

const RE_NO = q("https://reclaim.ai/", "No AI training on your data");
const RE_FREE = q("https://reclaim.ai/", "100% free forever plan");
const RE_GEN = q("https://reclaim.ai/privacy", "to train any large language or other generative AI models unless we have separately and explicitly obtained your prior consent");
const RE_DPA = q("https://reclaim.ai/privacy", "A copy of our Data Processing Addendum can be found at: https://reclaim.ai/dpa");
const RE_US = q("https://reclaim.ai/security", "All data is hosted in the USA, with redundancy between us-east-1 and us-east-2 regions.");
const RE_GDPR = q("https://reclaim.ai/security", "General Data Protection Regulation (GDPR)");
const RE_CLASSIC = q("https://help.reclaim.ai/en/articles/13178785-reclaim-ai-disclosure", "these capabilities rely on both classic machine-learning models and privately hosted large language models (LLMs)");

const MO_NEVER = q("https://www.usemotion.com/security", "Motion does not—and never will—train AI models using your data.");
const MO_MSA = q("https://www.usemotion.com/legal/master-subscription-agreement", "Motion may also use Service Data in an anonymized manner, such as conversion to numerical value, for the training of the machine learning models to support certain features and functionality within the Services.");
const MO_EU = q("https://www.usemotion.com/security", "Data is not stored in the European Union");

const OB = "https://obsidian.md/privacy";
const OB_LOCAL = q(OB, "All data is saved locally on your device and is never sent to our servers.");
const OB_SYNC = q(OB, "With Obsidian Sync, your data, including file names, is end-to-end encrypted.");
const OB_NONE = q(OB, "We do not collect any telemetry data.");

const CR = "https://www.craft.do/terms";
const CR_NO = q(CR, "Craft does not use your User Content, and does not permit any of its service providers or subprocessors to use your User Content, to train, fine-tune, or otherwise improve any artificial intelligence or machine learning models used to provide the Service or any AI feature within it.");
const CR_FEEDBACK = q(CR, "Craft may use the information you provide in that feedback to evaluate and improve the Service and the underlying models.");

const PI = "https://support.pipedrive.com/en/article/nova-faq";
const PI_NO = q(PI, "Pipedrive does not permit third parties to use client data to improve or train AI models, nor do we use client data to train our models without your permission.");
const PI_DPA = q(PI, "DPA, Section 8 and Annex 2 (Technical and Organizational Measures): https://www.pipedrive.com/en/privacy/dpa");
const PI_EU = q(PI, "New accounts are routed to the nearest regional data center based on your location: EU for EU clients");
const PI_KEEP = q(PI, "After an account is closed, content is deleted within 180 days (60 days for free trial accounts). Server archival backups are kept for 90 days after that.");

const CA = "https://calendly.com/help/where-is-my-callie-data-stored-and-how-is-it-protected";
const CA_NO = q(CA, "Calendly doesn't use your data to train AI models. Third-party AI companies also don't train on your data. This applies to all Calendly AI features.");
const CA_US = q(CA, "Calendly stores all data in secure, US-based data centers");

const LU = "https://help.lucid.co/hc/en-us/articles/31463501699476-AI-in-Lucid-overview";
const LU_HEDGE = q(LU, "Lucid does not use customer data to train models in a way that breaches the confidentiality of our customers' data.");
const LU_THIRD = q("https://lucid.co/supplemental-AI-terms", "Lucid does not permit third-party service providers to use Customer Data to improve or train artificial intelligence models.");
const LU_OFF = q(LU, "Admin on Team and Enterprise accounts can disable AI for their accounts.");

const SM = "https://www.smartsheet.com/enterprise-grade-security";
const SM_Q = q(SM, "Does Smartsheet use customer data to train AI models?");
const SM_NO = q(SM, "No, we do not.");
const SM_POOL = q(SM, "Smartsheet will never use your information to train our LLM providers’ models, nor do we aggregate or share your data across customers.");
const SM_TRUST = q("https://www.smartsheet.com/trust", "Your data is not used to train third-party foundational models.");
const SM_GDPR = q("https://www.smartsheet.com/trust", "international privacy standards including GDPR and CCPA");
const SM_EU = q("https://www.smartsheet.com/trust", "Smartsheet Regions lets you choose — US, EU, or Australia");

const BR = "https://www.braze.com/docs/user_guide/brazeai";
const BR_LLM = q(BR, "Data sent to a Braze-provided model is not used to train or improve it.");
const BR_LEARN = q(BR, "Features that learn find patterns in outcomes across many users, or across one user’s own history.");

const KL = "https://www.klaviyo.com/legal/ai-faqs";
const KL_TRAIN = q(KL, "To improve and train our proprietary models, Klaviyo uses aggregated or de-identified data.");
const KL_LIMIT = q(KL, "Klaviyo does not train AI models that allow other customers to replicate your proprietary content, brand voice, or strategy.");
const KL_FEATURES = q(KL, "you have full control on whether to use the features.");

const SE_TWILIO = q("https://www.twilio.com/en-us/legal/privacy", "training AI/ML models with performance metrics to optimize network reliability");
const SE_OWN = q("https://www.twilio.com/docs/segment/unify/traits/predictions/predictions-nutrition-facts", "Customer Data is used to develop a model created specifically for each customer and is never reused for other customers");

const AM_FAQ = "https://amplitude.com/docs/amplitude-ai/agent-analytics/faq";
const AM = "https://amplitude.com/docs/amplitude-ai/privacy-and-security";
const AM_NO = q(AM_FAQ, "Amplitude does not use your data to train AI models.");
const AM_EVERY = q(AM, "Amplitude applies privacy, isolation, and no-training controls to every AI feature, including Agents.");
const AM_LLM = q(AM, "Amplitude’s contracts with these LLMs prohibit them from using your data to train or improve their models.");
const AM_DPA = q(AM, "the broader platform remains covered by Amplitude’s Data Processing Addendum (DPA) and independent audits.");
const AM_EU = q(AM, "If Amplitude provisions your organization in Amplitude’s EU data center, your data never leaves the EU when you use Amplitude’s AI features, including Agents.");

const MX = "https://mixpanel.com/legal/supplemental-terms/";
const MX_NO = q(MX, "Mixpanel will not use Inputs or Outputs to train or fine-tune the AI Features, except solely for the benefit of Customer.");
const MX_IMPROVE = q(MX, "such usage does not include or involve training any large language model or generative artificial intelligence functionality.");
const MX_THIRD = q(MX, "Mixpanel will not permit its AI Service Providers for the AI Features to use Inputs or Outputs to train or improve their large language models or generative artificial intelligence functionality.");

/** The standard wording for a company-wide policy, as on google.com and microsoft.com. */
const SHARED = "Policy text is shared across multiple company products — not verified as specific to this tool.";

/** Every quoted page, in order, without repeats. */
const vendor = (t) => ({ tiers: {}, aliases: [], ...t, urls: [...new Set(t.quotes.map((x) => x.url))] });

export const TOOLS = [
  vendor({
    domain: "fathom.video", name: "Fathom", aliases: ["fathom.ai"],
    trains: true, optOut: true, gdpr: null,
    quotes: [FA_TRAIN, FA_OUT, FA_THIRD, FA_DPA],
    facts: { ...yes(FA_TRAIN), opt_out_method: claim(FA_HOW, FA_OUT), opt_out_available_on: claim("free", FA_OUT) },
    summary: `Fathom's privacy policy (16 August 2026) says: "${FA_TRAIN.quote}" "${FA_OUT.quote}" Outside AI companies may not train on it. Team, Business and Enterprise accounts are covered by a data processing agreement.`,
    tiers: { consumer_free: fathom, paid_personal: fathom, business_team: dpa("https://fathom.ai/dpa", FA_DPA) },
  }),
  vendor({
    domain: "krisp.ai", name: "Krisp",
    trains: false, optOut: false, gdpr: true,
    quotes: [KR_NO, KR_ONLY, KR_THIRD, KR_GDPR, KR_DPA],
    facts: { trains_by_default: claim("no", KR_NO, KR_ONLY) },
    summary: `Krisp's home page says "${KR_NO.quote}" Its security page adds: "${KR_ONLY.quote}" and "${KR_THIRD.quote}"`,
    tiers: { business_team: { ...no(KR_NO, KR_ONLY), ...dpa("https://krisp.ai/Krisp-DPA-MA.pdf", KR_DPA) } },
  }),
  vendor({
    domain: "notta.ai", name: "Notta",
    trains: null, optOut: null, gdpr: true,
    quotes: [NO_IMPROVE, NO_VOICE, NO_GDPR],
    summary: `Policy unclear: Notta's privacy policy (1 December 2026) lets it use information "${NO_IMPROVE.quote}" It doesn't say whether that includes training AI on recordings or transcripts. It rules out training only for some data, such as voice samples: "${NO_VOICE.quote}" No opt-out is described.`,
  }),
  vendor({
    domain: "superhuman.com", name: "Superhuman", shared: true,
    trains: true, optOut: true, gdpr: null,
    quotes: [SU_COVERS, SU_TRAIN, SU_CONTROL, SU_MAIL],
    summary: SHARED,
  }),
  vendor({
    domain: "front.com", name: "Front",
    trains: null, optOut: null, gdpr: null,
    quotes: [FR_IMPROVE, FR_OFF, FR_THIRD],
    summary: `Policy unclear: Front's AI FAQ says it may use what you share with its AI features "${FR_IMPROVE.quote}" It doesn't say whether that means training its own models. To avoid it, "${FR_OFF.quote}" Its terms (12 June 2026) cover outside providers: "${FR_THIRD.quote}"`,
  }),
  vendor({
    domain: "helpscout.com", name: "Help Scout",
    trains: true, optOut: true, gdpr: null,
    quotes: [HS_SETS, HS_TRAIN, HS_OUT, HS_BAA, HS_DPA, HS_LORA],
    facts: { ...yes(HS_SETS, HS_TRAIN), opt_out_method: claim(HS_HOW, HS_OUT), opt_out_url: claim(HS, HS_OUT), opt_out_available_on: claim("free", HS_OUT) },
    summary: `Help Scout's terms (June 2026) let it build training datasets from de-identified customer data, "${HS_TRAIN.quote}" There is an opt-out: "${HS_OUT.quote}" Customers with a signed HIPAA agreement (BAA) are opted out automatically.`,
    tiers: {
      business_team: {
        ...yes(HS_SETS, HS_TRAIN), opt_out_available: claim("yes", HS_OUT), opt_out_method: claim(HS_HOW, HS_OUT), opt_out_url: claim(HS, HS_OUT),
        ...dpa("https://www.helpscout.com/company/legal/dpa/", HS_DPA),
      },
    },
  }),
  vendor({
    domain: "make.com", name: "Make",
    trains: null, optOut: null, gdpr: null,
    quotes: [MK_NO],
    summary: `Policy unclear: the only clear statement found covers one app, the Make AI Toolkit: "${MK_NO.quote}" No page read says the same for Make's other AI features or for the data your scenarios process.`,
  }),
  vendor({
    domain: "reclaim.ai", name: "Reclaim.ai",
    trains: false, optOut: false, gdpr: true,
    quotes: [RE_NO, RE_GEN, RE_FREE, RE_DPA, RE_US, RE_GDPR, RE_CLASSIC],
    facts: { trains_by_default: claim("no", RE_NO, RE_GEN) },
    summary: `Reclaim's home page says: "${RE_NO.quote}". Its privacy policy says it won't use personal data, including calendars, "${RE_GEN.quote}". It also uses classic machine learning, which the policy doesn't cover separately. All data is hosted in the USA.`,
    tiers: {
      consumer_free: { ...no(RE_NO, RE_GEN, RE_FREE), ...eu("no", RE_US) },
      business_team: { ...no(RE_NO, RE_GEN), ...dpa("https://reclaim.ai/dpa", RE_DPA), ...eu("no", RE_US) },
    },
  }),
  vendor({
    domain: "usemotion.com", name: "Motion",
    trains: null, optOut: null, gdpr: null,
    quotes: [MO_NEVER, MO_MSA, MO_EU],
    summary: `Policy unclear: Motion's pages disagree. Its security page says: "${MO_NEVER.quote}" Its subscription agreement (14 October 2025) says: "${MO_MSA.quote}" No opt-out is described.`,
    tiers: { business_team: eu("no", MO_EU) },
  }),
  vendor({
    domain: "obsidian.md", name: "Obsidian",
    trains: null, optOut: null, gdpr: null,
    quotes: [OB_LOCAL, OB_SYNC, OB_NONE],
    summary: `Obsidian's privacy policy (November 2023) doesn't mention AI or training, so it can't be rated. It does limit what Obsidian receives: "${OB_LOCAL.quote}" "${OB_SYNC.quote}" "${OB_NONE.quote}"`,
  }),
  vendor({
    domain: "craft.do", name: "Craft",
    trains: false, optOut: false, gdpr: null,
    quotes: [CR_NO, CR_FEEDBACK],
    facts: { trains_by_default: claim("no", CR_NO) },
    summary: `Craft's terms (10 November 2025) say: "${CR_NO.quote}" The one exception is feedback you choose to send about an AI feature.`,
    tiers: { consumer_free: no(CR_NO), paid_personal: no(CR_NO), business_team: no(CR_NO) },
  }),
  vendor({
    domain: "pipedrive.com", name: "Pipedrive",
    trains: false, optOut: false, gdpr: null,
    quotes: [PI_NO, PI_DPA, PI_EU, PI_KEEP],
    facts: { trains_by_default: claim("no", PI_NO) },
    summary: `Pipedrive's AI help page (10 September 2026) says: "${PI_NO.quote}" New accounts in the EU are normally stored in the EU.`,
    tiers: {
      business_team: {
        ...no(PI_NO), ...dpa("https://www.pipedrive.com/en/privacy/dpa", PI_DPA), ...eu("yes", PI_EU),
        retention_note: claim("Deleted within 180 days of closing the account (60 days for free trials). Backups are kept 90 days longer.", PI_KEEP),
      },
    },
  }),
  vendor({
    domain: "calendly.com", name: "Calendly",
    trains: false, optOut: false, gdpr: null,
    quotes: [CA_NO, CA_US],
    facts: { trains_by_default: claim("no", CA_NO) },
    summary: `Calendly's help page (17 December 2026) says: "${CA_NO.quote}" All data is stored in the USA.`,
    tiers: { business_team: { ...no(CA_NO), ...eu("no", CA_US) } },
  }),
  vendor({
    domain: "lucid.co", name: "Lucid (Lucidchart, Lucidspark)",
    trains: null, optOut: null, gdpr: null,
    quotes: [LU_HEDGE, LU_THIRD, LU_OFF],
    summary: `Policy unclear: Lucid's promise about its own models has a condition: "${LU_HEDGE.quote}" That leaves room for training that keeps data confidential. Outside AI providers may not train on it. "${LU_OFF.quote}"`,
  }),
  vendor({
    domain: "smartsheet.com", name: "Smartsheet",
    trains: false, optOut: false, gdpr: true,
    quotes: [SM_Q, SM_NO, SM_POOL, SM_TRUST, SM_GDPR, SM_EU],
    facts: { trains_by_default: claim("no", SM_Q, SM_NO, SM_POOL) },
    summary: `Smartsheet's security page asks "${SM_Q.quote}" and answers: "${SM_NO.quote}" It adds: "${SM_POOL.quote}" Its Trust Center covers only outside companies' models. You can choose to store data in the US, EU or Australia.`,
    tiers: { business_team: { ...no(SM_Q, SM_NO, SM_POOL), ...eu("yes", SM_EU) } },
  }),
  vendor({
    domain: "braze.com", name: "Braze",
    trains: null, optOut: null, gdpr: null,
    quotes: [BR_LLM, BR_LEARN],
    summary: `Policy unclear: Braze's promise covers its generative AI only: "${BR_LLM.quote}" Its predictive features work differently: "${BR_LEARN.quote}" The page doesn't say whether what they learn stays within your account.`,
  }),
  vendor({
    domain: "klaviyo.com", name: "Klaviyo",
    trains: true, optOut: false, gdpr: null,
    quotes: [KL_TRAIN, KL_LIMIT, KL_FEATURES],
    facts: yes(KL_TRAIN),
    summary: `Klaviyo's AI FAQ (29 June 2026) says: "${KL_TRAIN.quote}" It adds: "${KL_LIMIT.quote}" You can choose not to use its generative AI features, but no opt-out from the training itself is described.`,
    tiers: { business_team: yes(KL_TRAIN) },
  }),
  vendor({
    domain: "segment.com", name: "Segment (Twilio)", shared: true,
    trains: null, optOut: null, gdpr: null,
    quotes: [SE_TWILIO, SE_OWN],
    summary: SHARED,
  }),
  vendor({
    domain: "amplitude.com", name: "Amplitude",
    trains: false, optOut: false, gdpr: null,
    quotes: [AM_NO, AM_EVERY, AM_LLM, AM_DPA, AM_EU],
    facts: { trains_by_default: claim("no", AM_NO, AM_EVERY) },
    summary: `Amplitude's Agent Analytics FAQ says: "${AM_NO.quote}" Its AI privacy page says: "${AM_EVERY.quote}" Its contracts stop its AI providers training on your data too. Organisations set up in its EU data centre keep their data in the EU.`,
    tiers: { business_team: { ...no(AM_NO, AM_EVERY), ...dpa(null, AM_DPA), ...eu("yes", AM_EU) } },
  }),
  vendor({
    domain: "mixpanel.com", name: "Mixpanel",
    trains: false, optOut: false, gdpr: null,
    quotes: [MX_NO, MX_IMPROVE, MX_THIRD],
    facts: { trains_by_default: claim("no", MX_NO) },
    summary: `Mixpanel's AI terms (2 June 2026) say: "${MX_NO.quote}" It may use de-identified inputs and outputs to improve its AI features in other ways, but not to train generative AI. Its AI providers may not train on them either.`,
    tiers: { business_team: no(MX_NO) },
  }),
];

/** The domain in the brief that belongs to someone else: Motion Industries, an industrial parts distributor. */
export const WRONG_DOMAIN = { "motion.com": "usemotion.com" };

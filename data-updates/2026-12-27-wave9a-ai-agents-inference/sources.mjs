/**
 * What each vendor's own pages say, read live on 27 December 2026. Facts only: no verdict is written
 * here. generate.mjs gets it from computeVerdict() in backend/src/rules.ts.
 *
 * To change a vendor: edit it in TOOLS, run generate.mjs, update the test's verdicts.
 *
 * trains / optOut / gdpr: true, false, or null for "not clear from the pages read".
 * quotes: exact fragments of the page text, all found in evidence/. Summaries and evidence may only quote these.
 * facts: structured facts for a clear verdict, each backed by recorded quotes.
 * shared: the only policy found covers a whole company's products.
 * aliases: other domains of the same product. apply.sql refuses to run if one already has a card.
 */
const q = (url, quote) => ({ url, quote });
const claim = (value, ...quotes) => ({ value, quotes });
const no = (...quotes) => ({ trains_by_default: claim("no", ...quotes), opt_out_available: claim("not_applicable", ...quotes) });
const yes = (...quotes) => ({ trains_by_default: claim("yes", ...quotes) });
const dpa = (value, url, ...quotes) => ({ dpa_available: claim(value, ...quotes), ...(url ? { dpa_url: claim(url, ...quotes) } : {}) });
const zdr = (...quotes) => ({ zero_data_retention: claim("yes", ...quotes) });
const noFacts = (...quotes) => ({ trains_by_default: claim("no", ...quotes) });
const zdrFact = (...quotes) => ({ zero_data_retention_offered: claim("yes", ...quotes) });

const OL = "https://ollama.com/privacy";
const OL_NO = q(OL, "We do not use your inputs or outputs to train any AI models");
const OL_LOCAL = q(OL, "We do not collect, store, transmit, or have access to your prompts, responses, model interactions, or other content you process locally.");
const OL_KEEP = q(OL, "this content is not stored beyond the time required to fulfill the request.");
const OL_GDPR = q(OL, "Under the GDPR, you have additional rights");
const OL_NOTE = claim("Cloud prompts and responses are not stored beyond the time needed to answer the request", OL_KEEP);

const LM = "https://lmstudio.ai/app-privacy";
const LM_LOCAL = q(LM, "If you download and run models locally, none of your messages, chat histories, and documents are ever transmitted from your system");
const LM_NO = q(LM, "Your request and the generated response is not retained after the request completes, and your data is not used for training or any other purpose.");
const LM_ZDR = q(LM, "All parties involved in processing your data operate under Zero Data Retention or substantially equivalent terms.");
const LM_GDPR = q(LM, "you have the following rights under the GDPR");

const GR = "https://www.greptile.com/security";
const GR_TRAIN = q(GR, "may use such data to train and improve artificial intelligence algorithms and models");
const GR_WHAT = q(GR, "Greptile may aggregate and anonymize Customer Data");
const GR_OUT = q(GR, "an organization admin can open Organization Settings, go to Data & Privacy, and turn off Help us improve Greptile.");
const GR_SELF = q(GR, "no Customer Data is collected or processed for machine learning purposes unless explicitly configured by the customer.");
const GR_DPA = q("https://www.greptile.com/security/dpa", "This DPA is incorporated into any master services agreement, subscription agreement, terms of service");
const GR_GDPR = q("https://www.greptile.com/security/dpa", "the EU General Data Protection Regulation 2016/679");
const GR_PAID = q("https://www.greptile.com/pricing", "Then pay as you go at $1 per credit");
const GR_HOW = "An organization admin turns off \"Help us improve Greptile\" in Organization Settings, Data & Privacy";

const GT_NO = q("https://graphite.com/docs/privacy-and-security", "These features are opt-in and do not store or train on your data.");
const GT_CODE = q("https://graphite.com/docs/code-indexing-security", "Neither we nor our subprocessors use your code to train any AI models.");
const GT_IMPROVE = q("https://graphite.com/terms-of-service", "for the purpose of providing, protecting, and improving the Services.");
const GT_DPA = q("https://graphite.com/terms-of-service", "Data Processing Addendum available at https://graphite.com/files/DPA.pdf");

const MI = "https://www.mintlify.com/legal/terms";
const MI_NO = q(MI, "Mintlify will not use Customer Data to train, fine-tune, improve, or develop any large language models (LLMs), generative AI models, machine learning models, or other artificial intelligence systems");
const MI_BUT = q(MI, "this restriction does not apply to Mintlify's use of Aggregated De-Identified Data as defined in this Agreement.");
const MI_DPA = q(MI, "the Data Processing Addendum located at https://security.mintlify.com/ (the \"DPA\") is hereby included and incorporated into this Agreement.");
const MI_PRIV = q("https://www.mintlify.com/legal/privacy", "we do not use customer content or user data to train large language models");
const MI_GDPR = q("https://www.mintlify.com/legal/privacy", "The General Data Protection Regulation (GDPR) and UK GDPR require us to explain");

const GB = "https://gitbook.com/docs/policies/policies/gitbook-ai-policy";
const GB_NO = q(GB, "GitBook does not use customer data to train AI or machine learning models. GitBook will not do so without prior written consent.");
const GB_ALL = q(GB, "It applies whether AI features are enabled or disabled.");
const GB_LINK = q(GB, "GitBook’s zero-retention, retention, and no-training terms do not apply.");
const GB_KEEP = q(GB, "GitBook stores the question, response, sources, and metadata for AI Insights.");
const GB_ROW = q(GB, "Question text and AI-generated response");
const GB_EVER = q(GB, "Indefinite");
const GB_DPA = q(GB, "GitBook’s Data Processing Agreement covers AI data processing.");
const GB_GDPR = q(GB, "GitBook’s SOC 2 Type II certification and GDPR compliance cover AI processing.");

const DI = "https://dify.ai/legal/privacy-policy";
const DI_NO = q(DI, "We do not train AI models ourselves, and we will not use your AI interaction data for model training.");
const DI_OWN = q(DI, "Whether such data is used for model training depends on the agreement between you and that provider");
const DI_SUB = q(DI, "they are prohibited from using your data for model training or their own purposes.");
const DI_GDPR = q(DI, "Instant EU GDPR Representative Ltd");

const CW = "https://crewai.com/terms-of-use";
const CW_TRAIN = q(CW, "improve and develop products and services, including by training and developing models and/or algorithms");
const CW_DATA = q(CW, "uploaded, input or otherwise made available by or on behalf of Customer");
const CW_GOOGLE = q("https://crewai.com/privacy-policy", "We never use Google user data for advertising or for training AI models.");

const MA = "https://mastra.ai/terms-of-service";
const MA_NO = q(MA, "Mastra does not, and will not, use Customer Inputs or Customer Outputs to train, fine-tune, or otherwise improve any foundation model or other Model owned by Mastra or by any Model Provider");
const MA_BUT = q(MA, "on the basis of aggregated, de-identified Usage Data");
const MA_USAGE = q(MA, "exclusive of the substantive content of Customer Inputs and Customer Outputs.");
const MA_DPA = q("https://mastra.ai/legal/dpa", "This DPA forms part of the Agreement.");
const MA_GDPR = q("https://mastra.ai/legal/dpa", "including, as and to the extent applicable, the State Privacy Laws and GDPR.");

const M0 = "https://mem0.ai/privacy-policy";
const M0_FREE = q(M0, "We use certain information from our Free Plan users' interactions with the Service to train our AI models and for other machine learning purposes.");
const M0_PAID = q(M0, "We do not train our AI models on data from Paid Plan users.");
const M0_CONSENT = q(M0, "(for Free Plan users) use of inputs and user-generated content to train our AI models. You may withdraw consent at any time.");
const M0_GDPR = q(M0, "EU General Data Protection Regulation (\"GDPR\")");
const M0_TERMS = q("https://mem0.ai/terms", "For Customers on a Free Plan, Customer grants Mem0 a non-exclusive, worldwide, perpetual, irrevocable, royalty-free and fully paid-up license");
const M0_HOW = "Withdraw consent to training. The policy does not name a setting";

const ZE = "https://www.getzep.com/legal/terms/";
const ZE_GRANT = q(ZE, "Customer hereby grants to Zep a non-exclusive, worldwide, perpetual, irrevocable, royalty-free and fully paid-up license");
const ZE_TRAIN = q(ZE, "to train and improve machine learning and artificial intelligence models");

const BA_NO = q("https://www.baseten.co/terms-and-conditions/", "Baseten will not use Customer Content, including Customer Models, Model Outputs, or inference logs, to train, fine-tune, or otherwise develop machine learning or artificial intelligence models.");
const BA_ZDR = q("https://www.baseten.co/zdr-policy/", "Model APIs and Dedicated Inference run in ZDR configurations by default.");
const BA_ASYNC = q("https://www.baseten.co/security/", "Async inference inputs are temporarily stored until processing completes, for up to 72 hours, then deleted; outputs are not stored.");
const BA_DPA = q("https://www.baseten.co/dpa/", "is incorporated into and forms part of the Baseten Terms and Conditions");
const BA_GDPR = q("https://www.baseten.co/dpa/", "the General Data Protection Regulation (EU) 2016/679");

const AN = "https://www.anyscale.com/terms";
const AN_NO = q(AN, "Anyscale shall not, nor shall it permit any AI Services to, use Customer Property to train, fine-tune, or improve any artificial intelligence or machine learning model, whether for Anyscale’s own use or for the benefit of any third party.");
const AN_USAGE = q(AN, "Anyscale may collect and use Usage Data to develop, improve, support, and operate its products and services.");
const AN_GDPR = q("https://www.anyscale.com/privacy-policy", "If the EU GDPR or the UK GDPR applies to our processing of personal information");

const RU_USE = q("https://www.runpod.io/legal/terms-of-service", "use Your Content in an aggregated and anonymized form to update and improve the Service and Runpod's related products and services.");
const RU_GDPR = q("https://www.runpod.io/legal/privacy-policy", "Runpod is the controller in respect of the processing of your personal information covered by this Privacy Policy for purposes of European data protection legislation (i.e., the EU GDPR");

const LA_USE = q("https://lambda.com/legal/terms-of-service", "Lambda may use data concerning Customer’s or its Users’ use of the Services in an aggregated and anonymous manner");
const LA_WHY = q("https://lambda.com/legal/terms-of-service", "improving the Services");
const LA_GDPR = q("https://lambda.com/legal/privacy-policy", "Pursuant to the European Union’s General Data Protection Regulation");

const DE = "https://docs.deepinfra.com/account/data-privacy";
const DE_NO = q("https://deepinfra.com/privacy", "We will not store, sell, or train using this data unless we have your explicit consent.");
const DE_GDPR = q("https://deepinfra.com/privacy", "If you are a resident of the European Union you may have additional rights under the General Data Protection Regulation.");
const DE_BUT = q(DE, "except when using Google or Anthropic models, where the receiving company’s training policy applies.");
const DE_ZDR = q("https://deepinfra.com/terms", "Zero Data Retention applies to models hosted by Provider");
const DE_TERMS = q("https://deepinfra.com/terms", "will not use Customer Data to train, fine-tune, or otherwise improve any model, except as necessary to provide the Services");
const DE_DPA = q("https://deepinfra.com/terms", "Provider's data processing agreement made available at https://trust.deepinfra.com");

const NV = "https://novita.ai/legal/terms-of-service";
const NV_NO = q(NV, "By Default, Novita AI will not use your Content to train our own models or to improve the Services.");
const NV_ZDR = q(NV, "Novita AI's Zero Data Retention commitment applies solely to Novita AI's own handling of your Content in connection with Novita-Hosted Models.");
const NV_THIRD = q(NV, "A Model Provider may log, retain, review, or use your Inputs and Outputs, including for model training, to the extent permitted by the applicable Model Terms.");

const LE_PAGE = q("https://www.nvidia.com/en-us/data-center/dgx-cloud-lepton/", "NVIDIA DGX Cloud Lepton is an AI platform that connects developers to global GPU compute across a network of cloud providers.");
const LE_POLICY = q("https://www.nvidia.com/en-us/about-nvidia/privacy-policy/", "We collect your information when you use NVIDIA software, including GeForce Experience, GeForce NOW");

/** The standard wording for a company-wide policy, as on google.com and microsoft.com. */
const SHARED = "Policy text is shared across multiple company products — not verified as specific to this tool.";

/** Every quoted page, in order, without repeats. */
const vendor = (t) => ({ tiers: {}, aliases: [], ...t, urls: [...new Set(t.quotes.map((x) => x.url))] });

const ollama = { ...no(OL_NO), retention_note: OL_NOTE };
const mem0Paid = no(M0_PAID);

export const TOOLS = [
  vendor({
    domain: "ollama.com", name: "Ollama",
    trains: false, optOut: false, gdpr: true,
    quotes: [OL_NO, OL_LOCAL, OL_KEEP, OL_GDPR],
    facts: noFacts(OL_NO),
    summary: `Ollama's privacy policy (March 2026) says: "${OL_NO.quote}". Models you run locally keep everything on your device. For its cloud models, "${OL_KEEP.quote}"`,
    tiers: { consumer_free: ollama, paid_personal: ollama },
  }),
  vendor({
    domain: "lmstudio.ai", name: "LM Studio",
    trains: false, optOut: false, gdpr: true,
    quotes: [LM_LOCAL, LM_NO, LM_ZDR, LM_GDPR],
    facts: { ...noFacts(LM_LOCAL, LM_NO), ...zdrFact(LM_ZDR) },
    summary: `LM Studio's app privacy policy (19 October 2026) says that with local models, nothing you type leaves your device. For its paid cloud features: "${LM_NO.quote}" The LM Studio Hub, for sharing publicly, has its own policy.`,
    tiers: { consumer_free: no(LM_LOCAL), paid_personal: { ...no(LM_NO), ...zdr(LM_ZDR) } },
  }),
  vendor({
    domain: "greptile.com", name: "Greptile",
    trains: true, optOut: true, gdpr: true,
    quotes: [GR_WHAT, GR_TRAIN, GR_OUT, GR_SELF, GR_DPA, GR_GDPR, GR_PAID],
    facts: { ...yes(GR_WHAT, GR_TRAIN), opt_out_method: claim(GR_HOW, GR_OUT), opt_out_available_on: claim("paid", GR_OUT, GR_PAID) },
    summary: `Greptile's security page (16 December 2026) says it can anonymize customer data and "${GR_TRAIN.quote}". To opt out, "${GR_OUT.quote}" Self-hosted customers are excluded unless they choose otherwise.`,
    tiers: {
      business_team: {
        ...yes(GR_WHAT, GR_TRAIN), opt_out_available: claim("yes", GR_OUT), opt_out_method: claim(GR_HOW, GR_OUT),
        ...dpa("yes", "https://www.greptile.com/security/dpa", GR_DPA),
      },
    },
  }),
  vendor({
    domain: "graphite.com", name: "Graphite", aliases: ["graphite.dev"],
    trains: false, optOut: false, gdpr: null,
    quotes: [GT_NO, GT_CODE, GT_IMPROVE, GT_DPA],
    facts: noFacts(GT_NO, GT_CODE),
    summary: `Graphite's privacy page says of its AI features: "${GT_NO.quote}" Its code indexing page adds: "${GT_CODE.quote}" Its terms (23 June 2025) also let it use content to improve its services, without mentioning training.`,
    tiers: { business_team: { ...no(GT_NO, GT_CODE), ...dpa("yes", "https://graphite.com/files/DPA.pdf", GT_DPA) } },
  }),
  vendor({
    domain: "mintlify.com", name: "Mintlify",
    trains: false, optOut: false, gdpr: true,
    quotes: [MI_NO, MI_BUT, MI_DPA, MI_PRIV, MI_GDPR],
    facts: noFacts(MI_NO, MI_PRIV),
    summary: `Mintlify's terms (15 December 2026) say: "${MI_NO.quote}". There is an exception for aggregated, de-identified data: the terms let Mintlify use that to improve its products, without saying whether that includes training.`,
    tiers: { business_team: { ...no(MI_NO, MI_PRIV), ...dpa("enterprise_only", "https://security.mintlify.com/", MI_DPA) } },
  }),
  vendor({
    domain: "gitbook.com", name: "GitBook",
    trains: false, optOut: false, gdpr: true,
    quotes: [GB_NO, GB_ALL, GB_LINK, GB_KEEP, GB_ROW, GB_EVER, GB_DPA, GB_GDPR],
    facts: noFacts(GB_NO, GB_ALL),
    summary: `GitBook's AI policy says: "${GB_NO.quote}" "${GB_ALL.quote}" It keeps questions asked of its AI assistant, and the answers, indefinitely. Links that open a page in ChatGPT or Claude fall outside the promise.`,
    tiers: { business_team: { ...no(GB_NO, GB_ALL), ...dpa("yes", null, GB_DPA), retention_note: claim("AI assistant questions and answers are kept indefinitely", GB_KEEP, GB_ROW, GB_EVER) } },
  }),
  vendor({
    domain: "dify.ai", name: "Dify",
    trains: false, optOut: false, gdpr: true,
    quotes: [DI_NO, DI_OWN, DI_SUB, DI_GDPR],
    facts: noFacts(DI_NO),
    summary: `Dify's privacy policy says: "${DI_NO.quote}" For AI models Dify manages, the providers may not train on your data either. If you connect your own provider account, that provider's terms decide.`,
    tiers: { consumer_free: no(DI_NO, DI_SUB), paid_personal: no(DI_NO, DI_SUB) },
  }),
  vendor({
    domain: "crewai.com", name: "CrewAI",
    trains: true, optOut: false, gdpr: null,
    quotes: [CW_DATA, CW_TRAIN, CW_GOOGLE],
    facts: yes(CW_DATA, CW_TRAIN),
    summary: `CrewAI's terms (29 November 2026) let it use data you put into its platform, and the outputs, to "${CW_TRAIN.quote}". No opt-out is described. Its privacy policy rules out training only for Google user data. This covers the hosted platform, not the open-source library.`,
    tiers: { business_team: yes(CW_DATA, CW_TRAIN) },
  }),
  vendor({
    domain: "mastra.ai", name: "Mastra",
    trains: false, optOut: false, gdpr: true,
    quotes: [MA_NO, MA_BUT, MA_USAGE, MA_DPA, MA_GDPR],
    facts: noFacts(MA_NO),
    summary: `Mastra's terms (26 October 2026) say: "${MA_NO.quote}", unless you opt in. They allow training on aggregated, de-identified usage data, which leaves out the content of your prompts and outputs.`,
    tiers: { api_sdk: { ...no(MA_NO), ...dpa("yes", "https://mastra.ai/legal/dpa", MA_DPA) } },
  }),
  vendor({
    domain: "mem0.ai", name: "Mem0",
    trains: true, optOut: true, gdpr: true,
    quotes: [M0_FREE, M0_PAID, M0_CONSENT, M0_GDPR, M0_TERMS],
    facts: {
      ...yes(M0_FREE), opt_out_method: claim(M0_HOW, M0_CONSENT), opt_out_available_on: claim("free", M0_CONSENT),
      business_plan_differs: claim("yes", M0_PAID), business_plan_note: claim("No training on data from paid plans", M0_PAID),
    },
    summary: `Rated on the Free Plan. Mem0's privacy policy says: "${M0_FREE.quote}" "${M0_PAID.quote}" It says Free Plan users can withdraw consent to training at any time, but names no setting for it.`,
    tiers: {
      consumer_free: { ...yes(M0_FREE), opt_out_available: claim("yes", M0_CONSENT), opt_out_method: claim(M0_HOW, M0_CONSENT) },
      paid_personal: mem0Paid, business_team: mem0Paid,
    },
  }),
  vendor({
    domain: "getzep.com", name: "Zep",
    trains: true, optOut: false, gdpr: null,
    quotes: [ZE_GRANT, ZE_TRAIN],
    facts: yes(ZE_GRANT, ZE_TRAIN),
    summary: `Zep's terms (17 August 2026) give it a permanent, irrevocable licence to use customer data, including "${ZE_TRAIN.quote}". The licence isn't limited to free accounts, and no opt-out is described.`,
    tiers: { api_sdk: yes(ZE_GRANT, ZE_TRAIN) },
  }),
  vendor({
    domain: "baseten.co", name: "Baseten",
    trains: false, optOut: false, gdpr: true,
    quotes: [BA_NO, BA_ZDR, BA_ASYNC, BA_DPA, BA_GDPR],
    facts: { ...noFacts(BA_NO), ...zdrFact(BA_ZDR) },
    summary: `Baseten's terms say: "${BA_NO.quote}" By default it doesn't store what you send to its model APIs or dedicated inference. Queued (async) requests are kept for up to 72 hours.`,
    tiers: {
      api_sdk: {
        ...no(BA_NO), ...zdr(BA_ZDR), ...dpa("yes", "https://www.baseten.co/dpa/", BA_DPA),
        retention_note: claim("Async inference inputs are kept for up to 72 hours. Outputs are not stored", BA_ASYNC),
      },
    },
  }),
  vendor({
    domain: "anyscale.com", name: "Anyscale",
    trains: false, optOut: false, gdpr: true,
    quotes: [AN_NO, AN_USAGE, AN_GDPR],
    facts: noFacts(AN_NO),
    summary: `Anyscale's terms (17 April 2026) say: "${AN_NO.quote}" That covers your code and data. Separate usage data, such as logs and metadata, can be used to improve its products.`,
    tiers: { business_team: no(AN_NO) },
  }),
  vendor({
    domain: "runpod.io", name: "Runpod",
    trains: null, optOut: null, gdpr: true,
    quotes: [RU_USE, RU_GDPR],
    summary: `Policy unclear: Runpod's terms (24 March 2026) let it "${RU_USE.quote}" They don't say whether that includes training AI, and neither does its privacy policy or data processing agreement. No opt-out is described.`,
  }),
  vendor({
    domain: "lambda.com", name: "Lambda", aliases: ["lambda.ai"],
    trains: null, optOut: null, gdpr: true,
    quotes: [LA_USE, LA_WHY, LA_GDPR],
    summary: `Policy unclear: neither Lambda's terms (August 2025) nor its privacy policy (1 January 2026) says whether it trains AI on customer data. The terms say "${LA_USE.quote}", including for improving its services.`,
  }),
  vendor({
    domain: "deepinfra.com", name: "DeepInfra",
    trains: false, optOut: false, gdpr: true,
    quotes: [DE_NO, DE_GDPR, DE_TERMS, DE_ZDR, DE_DPA, DE_BUT],
    facts: { ...noFacts(DE_NO, DE_TERMS), ...zdrFact(DE_ZDR) },
    summary: `DeepInfra's privacy policy (15 August 2026) says of API inputs and outputs: "${DE_NO.quote}" Its docs make one exception: with Google or Anthropic models, that company's own training policy applies.`,
    tiers: { api_sdk: { ...no(DE_NO, DE_TERMS), ...zdr(DE_ZDR), ...dpa("yes", "https://trust.deepinfra.com", DE_DPA) } },
  }),
  vendor({
    domain: "novita.ai", name: "Novita AI",
    trains: false, optOut: false, gdpr: null,
    quotes: [NV_NO, NV_ZDR, NV_THIRD],
    facts: { ...noFacts(NV_NO), ...zdrFact(NV_ZDR) },
    summary: `Novita's terms say: "${NV_NO.quote}" That covers models Novita hosts. For models it passes to another company: "${NV_THIRD.quote}"`,
    tiers: { api_sdk: { ...no(NV_NO), ...zdr(NV_ZDR) } },
  }),
  vendor({
    domain: "lepton.ai", name: "Lepton AI (NVIDIA DGX Cloud Lepton)", shared: true,
    trains: null, optOut: null, gdpr: null,
    quotes: [LE_PAGE, LE_POLICY],
    summary: SHARED,
  }),
];

/** The brief, as given. graphite.dev and lambda.ai now redirect, so their cards use the new domain. */
export const BRIEF = ["ollama.com", "lmstudio.ai", "greptile.com", "graphite.dev", "mintlify.com", "gitbook.com", "dify.ai", "crewai.com", "mastra.ai", "mem0.ai", "getzep.com", "baseten.co", "anyscale.com", "runpod.io", "lambda.ai", "letta.com", "supermaven.com", "deepinfra.com", "novita.ai", "lepton.ai"];

/** No card: no live policy page could be read. */
export const NOT_READ = ["letta.com", "supermaven.com"];

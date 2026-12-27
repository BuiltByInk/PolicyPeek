/**
 * What each vendor's own pages say, read live on 27 December 2026. Facts only: no verdict is written
 * here. generate.mjs gets it from computeVerdict() in backend/src/rules.ts.
 *
 * To change a vendor: edit it in TOOLS, run generate.mjs, update the test's verdicts.
 *
 * trains / optOut / gdpr: true, false, or null for "not clear from the pages read".
 * quotes: exact fragments of the page text, all found in evidence/. Summaries and evidence may only quote these.
 * facts: structured facts for a clear verdict, each backed by recorded quotes.
 * shared: one policy or site covers several separate products, so no single verdict fits.
 * aliases: other domains of the same product. apply.sql refuses to run if one already has a card.
 */
const q = (url, quote) => ({ url, quote });
const claim = (value, ...quotes) => ({ value, quotes });
const no = (...quotes) => ({ trains_by_default: claim("no", ...quotes), opt_out_available: claim("not_applicable", ...quotes) });
const yes = (...quotes) => ({ trains_by_default: claim("yes", ...quotes) });
const dpa = (url, ...quotes) => ({ dpa_available: claim("yes", ...quotes), ...(url ? { dpa_url: claim(url, ...quotes) } : {}) });

const RI_USAGE = q("https://www.rippling.com/platform/ai", "Your usage data will not be used to train AI models.");
const RI_THIRD = q("https://developer.rippling.com/documentation/rippling-platform/pipelines/faqs", "Rippling never permits third-party model providers to train LLMs on your company data or inputs.");

const DE = "https://www.deel.com/legal/ai-terms-of-service/";
const DE_NO = q(DE, "Deel does not use Clients' or Authorized Users personal data to train AI models.");
const DE_ANON = q(DE, "Deel may use anonymised and aggregated platform usage data");
const DE_NEVER = q("https://www.deel.com/blog/deel-in-chatgpt/", "Your data is never used to train AI models.");
const DE_GDPR = q(DE, "the General Data Protection Regulation");
const DE_DPA = q(DE, "where applicable, data processing is governed by our DPA.");

const WO = "https://doc.workday.com/admin-guide/en-us/workday-ai/ai-data-contributions/concept--machine-learning-for-umsa-subscribers.html";
const WO_FAQ = "https://doc.workday.com/admin-guide/en-us/workday-ai/ai-data-contributions/faq--transitioning-from-innovation-services-addend.html";
const WO_ON = q(WO, "For customers who are subject to the UMSA, Workday automatically enables data contributions for AI features in your purchased SKUs.");
const WO_TRAIN = q(WO, "Workday may use this data to train or enhance the associated AI feature.");
const WO_OUT = q(WO_FAQ, "To disable data contribution, you can use the Data Contribution for Workday AI report");
const WO_DELETE = q(WO, "Workday deletes your past data contributions within 30 days.");
const WO_HOW = "Turn it off in the Data Contribution for Workday AI report";

const BA_NO = q("https://help.bamboohr.com/s/article/1881521", "No, BambooHR does not use any customer data to train proprietary or third-party artificial intelligence models.");
const BA_ADD = "https://www.bamboohr.com/legal/bamboohr-artificial-intelligence-addendum";
const BA_ONLY = q(BA_ADD, "it will do so just to provide the Bamboo AI features to you");
const BA_OTHERS = q(BA_ADD, "BambooHR will not otherwise use the Customer Trained Model to provide services to other customers.");

const GR = "https://support.greenhouse.io/hc/en-us/articles/24315491395227-AI-ML-Security-Privacy";
const GR_TRAIN = q(GR, "Greenhouse’s internal ML and LLM models are trained using customer data solely in an anonymized and de-identified form");
const GR_TOGGLE = q(GR, "Customers may toggle AI features off/on in the “AI Features” menu within Greenhouse Recruiting (but this does not opt them out of training).");
const GR_PERSONAL = q(GR, "Greenhouse does not use any personal data that we store or process on behalf of our customers to train our internal LLMs/ML or third-party models.");
const GR_DPA = q("https://support.greenhouse.io/hc/en-us/articles/53746061320091-Candidate-Insights-Data-Processing-FAQ", "refer to your Greenhouse Data Processing Addendum and the Greenhouse Trust materials.");

const AS_NO = q("https://www.ashbyhq.com/resources/terms-ai-features", "Neither Ashby nor any of the Third-Party AI Services will use Customer Data to train machine learning models.");
const AS_VOICE = q("https://www.ashbyhq.com/resources/product-specific-terms", "Neither Ashby nor its AI service providers will use Customer Data, including candidate audio, voice recordings, video recordings, or transcripts, to train, fine-tune or improve machine-learning, voice, or other AI models");
const AS_GDPR = q("https://www.ashbyhq.com/ai", "All candidate information is handled in compliance with GDPR");

const BX_THIRD = q("https://www.brex.com/platform/intelligent-finance", "Your financial data is never used to train third-party AI models");
const BX_EXTERNAL = q("https://www.brex.com/journal/articles/intelligent-finance", "Brex does not use it to train external AI models.");

const RA_MASKED = q("https://ramp.com/blog/how-ramp-builds-customer-first-ai", "General models trained on aggregated and masked customer data to handle common tasks.");
const RA_NEVER = q("https://ramp.com/applied-ai-solutions", "AI models never train on or view your data.");
const RA_POLICY = q("https://support.ramp.com/policy-agent-overview/", "your business’s data is not used to train models for other customers.");

const XE_JAX = q("https://www.xero.com/us/ai-in-accounting/jax/", "No, JAX chat doesn’t use your data to train the LLMs it uses.");
const XE_ANON = q("https://www.xero.com/us/legal/terms/", "Once anonymised, we may use it for our own purposes, such as to provide and improve our services, to develop new services or product offerings");
const XE_GDPR = q("https://www.xero.com/us/data/", "European General Data Protection Regulation");

const IN = "https://www.intuit.com/privacy/statement/";
const IN_TRAIN = q(IN, "by training our artificial intelligence models and other machine learning models");
const IN_SHARED = q(IN, "Intuit uses that data together to power experiences across the Intuit Platform and products, not just within the individual offering(s) you’re using.");
const IN_GDPR = q(IN, 'Regulation (EU) 2016/679 (the "GDPR")');

const IR = "https://legal.ironcladapp.com/ai-addendum";
const IR_OPTIN = q(IR, "Customer may elect to enable the “AI Training Settings” through the settings available in the administrative section of the Enterprise Services (such election, an “Opt In”).");
const IR_CHOICE = q("https://ironcladapp.com/product/ironclad-ai", "it’s entirely optional, and your protections don’t change either way.");
const IR_THIRD = q(IR, "prohibit each AI Subprocessor from training their own AI models on Customer Data.");
const IR_OLD = q("https://support.ironcladapp.com/en-us/articles/18170922-ironclad-ai-assist-faqs", "Does my customer data interpreted in AI Assist get used to train the model for other Ironclad customers?");
const IR_GDPR = q("https://ironcladapp.com/product/ironclad-ai", "GDPR program");

const PA = "https://support.pandadoc.com/en/articles/13794735-pandadoc-ai-policy";
const PA_TRAIN = q(PA, "Anonymized and aggregated AI outputs, metadata and analytics such as usage data from your sessions may be used to improve our models unless you opt out of AI features.");
const PA_CONTENT = q(PA, "Customer Content is not used to train any AI LLMs.");
const PA_LICENCE = q("https://www.pandadoc.com/legal/ai-addendum/", "Customer hereby grants PandaDoc a perpetual, irrevocable, non-exclusive, sublicensable, worldwide, fully paid right and license, to use, host, reproduce, display, perform, and modify AI Output to create AI Improvement Data for PandaDoc’s AI Training.");
const PA_OUT = q("https://support.pandadoc.com/en/articles/16106373-ai-data-privacy-settings", "It turns AI features on or off for your entire workspace.");
const PA_ON = q("https://support.pandadoc.com/en/articles/16106373-ai-data-privacy-settings", "All accounts: AI features are enabled by default.");
const PA_DPA_URL = "https://www.pandadoc.com/legal/dpa/";
const PA_DPA = q(PA_DPA_URL, "This Data Processing Agreement (“DPA”) is incorporated into the agreement between PandaDoc, Inc. (“PandaDoc”) and Customer");
const PA_GDPR = q(PA_DPA_URL, "Article 28(3) of the GDPR");
const PA_HOW = "Admin turns off AI in Settings, Data privacy settings";

const OU = "https://www.outreach.ai/platform/sales-ai";
const OU_CONTRACT = q(OU, "Outreach only uses customer data per customers’ contractual commitments.");
const OU_SIGNALS = q(OU, "3 billion + signals used to train Outreach machine learning models");
const OU_AZURE = q("https://support.outreach.io/support/solutions/articles/159000425957-smart-email-assist-overview", "Customer data is also not incorporated or used to train Azure OpenAI models.");

const SA_NO = q("https://www.salesloft.com/platform-overview", "We use private AI models that ensure your data is never used to train models for other customers.");
const SA_THIRD = q("https://help.salesloft.com/s/article/Salesloft-AI", "The Sub-processors we utilize to provide our generative AI-powered services do not use customer data (as defined by the Salesloft Master Subscription Agreement) to train their AI models, except where a customer has given us permission or instructions to do so");
const SA_LEGAL = "https://www.salesloft.com/legal/privacy-policies";
const SA_DPA = q(SA_LEGAL, "the use of AI within Salesloft's products and services is governed separately by our Master Service Agreement (MSA), Data Processing Addendum (DPA), and AI Addendum");
const SA_GDPR = q(SA_LEGAL, "Where the GDPR or equivalent laws");

const ZI = "https://www.zoominfo.com/legal/privacy-policy";
const ZI_TRAIN = q(ZI, "Fine-tune or train LLMs or other Artificial Intelligence models");
const ZI_HOW = q(ZI, "to fine-tune or train large language models or other AI models using aggregated, de-identified, minimized, or other appropriately handled data where suitable");
const ZI_KINDS = q(ZI, "aggregated, de-identified, minimized, or other appropriately handled data");
const ZI_COLLECTED = q(ZI, "we may also use collected information for one or more of the following purposes");

const FW = "https://www.freshworks.com/terms/supplemental-terms/";
const FW_TRAIN = q(FW, "Unless the Customer opts out, as further set forth below, Customer expressly consents to its Customer Data being used and processed by or on behalf of Freshworks");
const FW_POOL = q(FW, "de-identification and aggregation in order to train Collaborative Models and/or create Synthetic Data.");
const FW_OUT = q(FW, "may do so by emailing support@freshworks.com and indicating they wish to opt out of all AI Training.");
const FW_THIRD = q(FW, "Freshworks will not use or permit Customer Data to train third-party hosted generative AI models");
const FW_HOW = "Email support@freshworks.com asking to opt out of all AI Training";

const ZO_CROPS = q("https://www.zoho.com/privacy.html", "using anonymized crops of service data to improve accuracy of the algorithms");
const ZO_PROJECTS = q("https://www.zoho.com/projects/ai.html", "We do not use your data to train any AI models, ours or third-party ones.");
const ZO_GDPR = q("https://www.zoho.com/privacy.html", "GDPR-compliant Data Processing Addendum");

const AI_NO = q("https://aircall.io/products/ai/ai-assist/", "Your call data, including recordings and transcripts, are protected and not provided to any third parties outside of Aircall or used to train any internal or third-party AI models.");
const AI_FAQ = "https://aircall.io/privacy-faqs/";
const AI_THIRD = q(AI_FAQ, "The AI Features do not use Customer Data submitted to the Services or the resulting AI outputs to train, retrain or improve the providers' foundational models.");
const AI_GDPR = q(AI_FAQ, "Is Aircall a processor under the GDPR and other European privacy laws?");
const AI_DPA = q(AI_FAQ, "Aircall concludes a Data Processing Agreement with its customers");

/** The standard wording for a company-wide policy, as on google.com and microsoft.com. */
const SHARED = "Policy text is shared across multiple company products — not verified as specific to this tool.";

/** Every quoted page, in order, without repeats. */
const vendor = (t) => ({ tiers: {}, aliases: [], ...t, urls: [...new Set(t.quotes.map((x) => x.url))] });

export const TOOLS = [
  vendor({
    domain: "rippling.com", name: "Rippling",
    trains: null, optOut: null, gdpr: null,
    quotes: [RI_USAGE, RI_THIRD],
    summary: `Policy unclear: Rippling's AI page says "${RI_USAGE.quote}" It doesn't define usage data, or say whether that covers the employee and company records you store. Its developer FAQ covers outside AI companies: "${RI_THIRD.quote}"`,
  }),
  vendor({
    domain: "deel.com", name: "Deel",
    trains: false, optOut: false, gdpr: true,
    quotes: [DE_NO, DE_NEVER, DE_ANON, DE_GDPR, DE_DPA],
    facts: { trains_by_default: claim("no", DE_NO, DE_NEVER) },
    summary: `Deel's AI terms say: "${DE_NO.quote}" Its ChatGPT page says: "${DE_NEVER.quote}" The terms add that "${DE_ANON.quote}" to improve its AI systems.`,
    tiers: { business_team: { ...no(DE_NO, DE_NEVER), ...dpa(null, DE_DPA) } },
  }),
  vendor({
    domain: "workday.com", name: "Workday",
    trains: true, optOut: true, gdpr: null,
    quotes: [WO_ON, WO_TRAIN, WO_OUT, WO_DELETE],
    facts: { ...yes(WO_ON, WO_TRAIN), opt_out_method: claim(WO_HOW, WO_OUT), opt_out_url: claim(WO_FAQ, WO_OUT), opt_out_available_on: claim("business", WO_OUT) },
    summary: `Rated on Workday's current contract, the UMSA. "${WO_ON.quote}" "${WO_TRAIN.quote}" An administrator can turn this off, and "${WO_DELETE.quote}" Customers on the older contract (MSA) opt in instead.`,
    tiers: { business_team: { ...yes(WO_ON, WO_TRAIN), opt_out_available: claim("yes", WO_OUT), opt_out_method: claim(WO_HOW, WO_OUT), opt_out_url: claim(WO_FAQ, WO_OUT) } },
  }),
  vendor({
    domain: "bamboohr.com", name: "BambooHR",
    trains: false, optOut: false, gdpr: null,
    quotes: [BA_NO, BA_ONLY, BA_OTHERS],
    facts: { trains_by_default: claim("no", BA_NO) },
    summary: `BambooHR's help centre says: "${BA_NO.quote}" Its AI addendum (11 September 2026) says that if it does train on your data, "${BA_ONLY.quote}", and "${BA_OTHERS.quote}"`,
    tiers: { business_team: no(BA_NO) },
  }),
  vendor({
    domain: "greenhouse.io", name: "Greenhouse", aliases: ["greenhouse.com"],
    trains: true, optOut: false, gdpr: null,
    quotes: [GR_TRAIN, GR_TOGGLE, GR_PERSONAL, GR_DPA],
    facts: yes(GR_TRAIN),
    summary: `Greenhouse's help centre (30 January 2026) says: "${GR_TRAIN.quote}". Turning off AI features doesn't stop it: "${GR_TOGGLE.quote}" It says it doesn't train on personal data.`,
    tiers: { business_team: { ...yes(GR_TRAIN), opt_out_available: claim("no", GR_TOGGLE), ...dpa(null, GR_DPA) } },
  }),
  vendor({
    domain: "ashbyhq.com", name: "Ashby",
    trains: false, optOut: false, gdpr: true,
    quotes: [AS_NO, AS_VOICE, AS_GDPR],
    facts: { trains_by_default: claim("no", AS_NO) },
    summary: `Ashby's AI terms (2 December 2026) say: "${AS_NO.quote}" Its product terms say the same for interview recordings and transcripts.`,
    tiers: { business_team: no(AS_NO) },
  }),
  vendor({
    domain: "brex.com", name: "Brex",
    trains: null, optOut: null, gdpr: null,
    quotes: [BX_THIRD, BX_EXTERNAL],
    summary: `Policy unclear: Brex rules out training other companies' AI. "${BX_THIRD.quote}", and "${BX_EXTERNAL.quote}" No page read says whether Brex trains its own models on customer data.`,
  }),
  vendor({
    domain: "ramp.com", name: "Ramp",
    trains: null, optOut: null, gdpr: null,
    quotes: [RA_MASKED, RA_NEVER, RA_POLICY],
    summary: `Policy unclear: Ramp's pages disagree. A blog post describes "${RA_MASKED.quote}" Its AI services page says "${RA_NEVER.quote}" Its Policy Agent help page says "${RA_POLICY.quote}"`,
  }),
  vendor({
    domain: "xero.com", name: "Xero",
    trains: null, optOut: null, gdpr: true,
    quotes: [XE_JAX, XE_ANON, XE_GDPR],
    summary: `Policy unclear: Xero rules out one kind of training. "${XE_JAX.quote}" Its terms (26 October 2026) let it anonymise your data: "${XE_ANON.quote}". They don't say whether that includes training Xero's own AI.`,
  }),
  vendor({
    domain: "intuit.com", name: "Intuit", shared: true,
    trains: true, optOut: null, gdpr: true,
    quotes: [IN_TRAIN, IN_SHARED, IN_GDPR],
    summary: SHARED,
  }),
  vendor({
    domain: "ironcladapp.com", name: "Ironclad",
    trains: false, optOut: false, gdpr: true,
    quotes: [IR_OPTIN, IR_CHOICE, IR_THIRD, IR_OLD, IR_GDPR],
    facts: { trains_by_default: claim("no", IR_OPTIN, IR_CHOICE) },
    summary: `Ironclad trains on your data only if you opt in. Its AI addendum (20 April 2026) says: "${IR_OPTIN.quote}" Its AI page says "${IR_CHOICE.quote}" Data is anonymised first. An older help page still says AI Assist data trains the model for other customers.`,
    tiers: { business_team: no(IR_OPTIN, IR_CHOICE) },
  }),
  vendor({
    domain: "pandadoc.com", name: "PandaDoc",
    trains: true, optOut: true, gdpr: true,
    quotes: [PA_TRAIN, PA_CONTENT, PA_LICENCE, PA_OUT, PA_ON, PA_DPA, PA_GDPR],
    facts: { ...yes(PA_TRAIN, PA_LICENCE), opt_out_method: claim(PA_HOW, PA_OUT), opt_out_url: claim(PA_OUT.url, PA_OUT), opt_out_available_on: claim("business", PA_OUT) },
    summary: `PandaDoc's AI policy (2 November 2026) says: "${PA_TRAIN.quote}" The only opt-out is turning AI off for the whole workspace, and it doesn't undo past training. For your documents, it says "${PA_CONTENT.quote}"`,
    tiers: { business_team: { ...yes(PA_TRAIN, PA_LICENCE), opt_out_available: claim("yes", PA_TRAIN, PA_OUT), opt_out_method: claim(PA_HOW, PA_OUT), opt_out_url: claim(PA_OUT.url, PA_OUT), ...dpa(PA_DPA_URL, PA_DPA) } },
  }),
  vendor({
    domain: "outreach.io", name: "Outreach", aliases: ["outreach.ai"],
    trains: null, optOut: null, gdpr: null,
    quotes: [OU_CONTRACT, OU_SIGNALS, OU_AZURE],
    summary: `Policy unclear: Outreach trains its own models ("${OU_SIGNALS.quote}") but doesn't say plainly whether customer data is included. It says "${OU_CONTRACT.quote}" For its email assistant: "${OU_AZURE.quote}"`,
  }),
  vendor({
    domain: "salesloft.com", name: "Salesloft",
    trains: false, optOut: false, gdpr: true,
    quotes: [SA_NO, SA_THIRD, SA_DPA, SA_GDPR],
    facts: { trains_by_default: claim("no", SA_NO) },
    summary: `Salesloft's platform page says: "${SA_NO.quote}" Its help centre says its generative AI suppliers don't train on customer data unless a customer allows it, which can include a model for that customer alone.`,
    tiers: { business_team: { ...no(SA_NO), ...dpa(null, SA_DPA) } },
  }),
  vendor({
    domain: "zoominfo.com", name: "ZoomInfo",
    trains: true, optOut: false, gdpr: null,
    quotes: [ZI_COLLECTED, ZI_TRAIN, ZI_HOW, ZI_KINDS],
    facts: yes(ZI_COLLECTED, ZI_TRAIN, ZI_HOW),
    summary: `ZoomInfo's privacy policy (16 November 2026) lists "${ZI_TRAIN.quote}" among its uses of the information it collects. It mentions "${ZI_KINDS.quote}". It describes no opt-out from AI training. Its Data Sharing setting covers data that customers contribute.`,
    tiers: { business_team: yes(ZI_COLLECTED, ZI_TRAIN, ZI_HOW) },
  }),
  vendor({
    domain: "freshworks.com", name: "Freshworks",
    trains: true, optOut: true, gdpr: null,
    quotes: [FW_TRAIN, FW_POOL, FW_OUT, FW_THIRD],
    facts: { ...yes(FW_TRAIN, FW_POOL), opt_out_method: claim(FW_HOW, FW_OUT), opt_out_url: claim(FW, FW_OUT), opt_out_available_on: claim("business", FW_OUT) },
    summary: `Freshworks' terms (14 December 2026) let it train AI on de-identified customer data by default, including models shared between customers. Customers who want to stop this "${FW_OUT.quote}" Outside generative AI is ruled out: "${FW_THIRD.quote}".`,
    tiers: { business_team: { ...yes(FW_TRAIN, FW_POOL), opt_out_available: claim("yes", FW_OUT), opt_out_method: claim(FW_HOW, FW_OUT), opt_out_url: claim(FW, FW_OUT) } },
  }),
  vendor({
    domain: "zoho.com", name: "Zoho", shared: true,
    trains: null, optOut: null, gdpr: true,
    quotes: [ZO_CROPS, ZO_PROJECTS, ZO_GDPR],
    summary: SHARED,
  }),
  vendor({
    domain: "aircall.io", name: "Aircall",
    trains: false, optOut: false, gdpr: true,
    quotes: [AI_NO, AI_THIRD, AI_GDPR, AI_DPA],
    facts: { trains_by_default: claim("no", AI_NO) },
    summary: `Aircall's AI page says: "${AI_NO.quote}" Its privacy FAQ says its AI features don't train its suppliers' models either.`,
    tiers: { business_team: { ...no(AI_NO), ...dpa(null, AI_DPA) } },
  }),
];

/** In the brief, but no card: every page tried showed a bot check instead of its text. */
export const NOT_READ = ["gusto.com", "clio.com"];

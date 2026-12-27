/**
 * What each vendor's own pages say, read live on 27 December 2026. Facts only: no verdict is written
 * here. generate.mjs gets it from computeVerdict() in backend/src/rules.ts.
 *
 * trains / optOut / gdpr: true, false, or null for "not clear from the pages read".
 * quotes: exact fragments of the page text, all in evidence/. One per page, under 15 words each (a test checks).
 *   Summaries may quote only these. Everything else in a summary is in our own words.
 * facts: structured facts for a clear verdict, each backed by recorded quotes.
 * aliases: other domains of the same product. The guard refuses to run if any is already in the catalogue.
 */
const q = (url, quote) => ({ url, quote });
const claim = (value, ...quotes) => ({ value, quotes });
const no = (...quotes) => ({ trains_by_default: claim("no", ...quotes), opt_out_available: claim("not_applicable", ...quotes) });
const yes = (...quotes) => ({ trains_by_default: claim("yes", ...quotes) });
/** The standard shared-domain wording, as on google.com, atlassian.com and vercel.com. */
const SHARED_SUMMARY = "Policy text is shared across multiple company products — not verified as specific to this tool.";

const SB = q("https://stackblitz.com/privacy-policy", "is not used for the model-development or dataset-licensing purposes described in this Section 5.C");
const NL = q("https://www.netlify.com/privacy/", "We do not use your code or content to train AI models");
const RD = q("https://render.com/terms", "The User Content you create remains yours.");
const FL = q("https://fly.io/legal/security-questionnaire/", "Fly.io does not train, fine-tune or improve AI or machine-learning models on customer data.");
const RW = q("https://railway.com/legal/privacy", "Improving the Services, including testing, research, internal analytics and product development.");
const NE_TERMS = q("https://neon.com/platform-terms", "subject to the terms of the then-current Databricks Master Cloud Services Agreement");
const NE_USAGE = q("https://www.databricks.com/legal/mcsa", "Databricks may collect and use Usage Data to develop, improve, operate, and support");
const TU_TERMS = q("https://turso.tech/pricing", "Your use of Turso is governed by the Supabase Terms of Service.");
const TU_NO = q("https://supabase.com/terms", "to train, fine-tune, or otherwise improve any artificial intelligence or machine learning model");
const UP = q("https://upstash.com/trust/privacy", "We do not intentionally collect information that is stored in your data spaces");
const CK = q("https://clerk.com/legal/standard-terms", "Customer Data will not be used to train third-party foundation models.");
const AU = q("https://auth0.com/legal", "Current Auth0 legal resources, including Sub-Processor List, Data Processing Addendum");
const CF_WAF = q("https://www.cloudflare.com/trust-hub/responsible-ai/", "We may also use samples of data transiting through our systems to train");
const CF_WAI = q("https://developers.cloudflare.com/workers-ai/platform/data-usage/", "Cloudflare does not use Customer Content processed by Workers AI to train AI models.");
const LL = q("https://docs.litellm.ai/docs/data_security", "No data or telemetry is stored on LiteLLM Servers when you self-host");
const LI = q("https://www.llamaindex.ai/terms-of-service", "we do not use User Content to train or fine-tune any artificial intelligence");
const WV = q("https://weaviate.io/dpa", "(including processing related to model training)");
const QD = q("https://cloud.qdrant.io/service-agreement", "any and all system performance data and machine learning");
const MV = q("https://milvus.io/", "Zilliz Cloud is fully managed Milvus, built by the creators of Milvus.");
const UN_TRAIN = q("https://unstructured.io/platform-terms-of-service", "developing, training, improving, testing, and operating Unstructured's machine learning models");
const UN_DEDICATED = q("https://docs.unstructured.io/business/dedicated-instances/security/security-common-questions", "Customer data processed within a dedicated instance is not used to train models.");
const AP_AI = q("https://docs.apify.com/legal/general-terms-and-conditions", "Your inputs and the resulting outputs are not used to train any foundation model.");
const AP_DATA = q("https://docs.apify.com/legal/privacy-policy", "to train AI models unless the customer has separately agreed");
const CP = q("https://docs.composio.dev/docs/security/data-retention", "Composio does not use request arguments, response data, or trigger payloads to train");

/** Every quoted page, in order, without repeats. */
const vendor = (t) => ({ tiers: {}, aliases: [], ...t, urls: [...new Set(t.quotes.map((x) => x.url))] });

export const TOOLS = [
  vendor({
    // One policy, opposite rules: Bolt content trains by default outside the EEA, UK and Switzerland. StackBlitz content doesn't.
    domain: "stackblitz.com", name: "StackBlitz", shared: true,
    trains: null, optOut: null, gdpr: true,
    quotes: [SB],
    summary: SHARED_SUMMARY,
  }),
  vendor({
    domain: "netlify.com", name: "Netlify",
    trains: false, optOut: false, gdpr: true,
    quotes: [NL],
    facts: { trains_by_default: claim("no", NL) },
    summary: `Netlify's privacy statement (17 December 2026) says: "${NL.quote}", unless you opt in. It says others may not train on customer content either. Enterprise customers are covered by a separate data processing agreement.`,
    tiers: { consumer_free: no(NL), paid_personal: no(NL) },
  }),
  vendor({
    domain: "render.com", name: "Render",
    trains: null, optOut: null, gdpr: null,
    quotes: [RD],
    summary: `Policy unclear: neither Render's terms nor its privacy policy (both 10 July 2026) mentions training AI. The terms say: "${RD.quote}" The privacy policy lists improving its services as a use of personal data, without saying whether that includes training.`,
  }),
  vendor({
    domain: "fly.io", name: "Fly.io",
    trains: false, optOut: false, gdpr: null,
    quotes: [FL],
    facts: { trains_by_default: claim("no", FL) },
    summary: `Fly.io's security questionnaire (16 December 2026) says: "${FL.quote}" It uses outside AI providers for its own internal tools only, on terms that bar them from training on what it sends.`,
    tiers: { paid_personal: no(FL), business_team: no(FL) },
  }),
  vendor({
    domain: "railway.com", name: "Railway", aliases: ["railway.app"],
    trains: null, optOut: null, gdpr: null,
    quotes: [RW],
    summary: `Policy unclear: Railway's privacy policy (20 April 2026) doesn't mention training AI. One listed purpose for personal data is "${RW.quote}" It doesn't say whether that includes training models. No opt-out from training is described.`,
  }),
  vendor({
    domain: "neon.com", name: "Neon", aliases: ["neon.tech"],
    trains: null, optOut: null, gdpr: null,
    quotes: [NE_TERMS, NE_USAGE],
    summary: `Policy unclear: Neon belongs to Databricks. Its terms (14 October 2026) don't mention training and are "${NE_TERMS.quote}". That agreement says "${NE_USAGE.quote}" its products, without saying whether that includes training. Usage Data can include the text of your queries, but not their results.`,
  }),
  vendor({
    domain: "turso.tech", name: "Turso",
    trains: false, optOut: false, gdpr: null,
    quotes: [TU_NO, TU_TERMS],
    facts: { trains_by_default: claim("no", TU_NO, TU_TERMS) },
    summary: `Turso is now part of Supabase: "${TU_TERMS.quote}" Those terms bar Supabase, and anyone it lets use the data, from using customer data "${TU_NO.quote}" without written consent.`,
    tiers: { consumer_free: no(TU_NO, TU_TERMS), paid_personal: no(TU_NO, TU_TERMS), business_team: no(TU_NO, TU_TERMS) },
  }),
  vendor({
    domain: "upstash.com", name: "Upstash",
    trains: null, optOut: null, gdpr: true,
    quotes: [UP],
    summary: `Policy unclear: Upstash's privacy policy (November 2026) doesn't mention training AI. It says: "${UP.quote}". Its Context7 product has its own terms, which rule out model training without consent. No such promise was found for Redis, Vector, QStash or its other products.`,
  }),
  vendor({
    domain: "clerk.com", name: "Clerk",
    trains: null, optOut: null, gdpr: null,
    quotes: [CK],
    summary: `Policy unclear: Clerk's terms (1 October 2026) say: "${CK.quote}" They also say some of its AI models are its own, and don't say whether customer data trains those. Clerk may use de-identified, aggregated customer data for product development. No opt-out is described.`,
  }),
  vendor({
    // Auth0's current legal documents are on okta.com, alongside every other Okta product.
    domain: "auth0.com", name: "Auth0", shared: true,
    trains: null, optOut: null, gdpr: null,
    quotes: [AU],
    summary: SHARED_SUMMARY,
  }),
  vendor({
    // The web application firewall may train on traffic samples. Workers AI doesn't train on customer content.
    domain: "cloudflare.com", name: "Cloudflare", shared: true,
    trains: null, optOut: null, gdpr: null,
    quotes: [CF_WAF, CF_WAI],
    summary: SHARED_SUMMARY,
  }),
  vendor({
    domain: "litellm.ai", name: "LiteLLM",
    trains: null, optOut: null, gdpr: null,
    quotes: [LL],
    summary: `Policy unclear: LiteLLM's data page doesn't mention training. For the version you host yourself, it says: "${LL.quote}", unless you point telemetry at them. The page doesn't cover the version LiteLLM hosts for you. The AI providers you connect have their own policies.`,
  }),
  vendor({
    domain: "llamaindex.ai", name: "LlamaIndex (LlamaCloud, LlamaParse)",
    trains: false, optOut: false, gdpr: null,
    quotes: [LI],
    facts: { trains_by_default: claim("no", LI) },
    summary: `LlamaIndex's terms (25 October 2026) say "${LI.quote}" or machine learning model, unless an account administrator accepts separate terms. Those are never on by default. AI providers it uses may not train on your content. Signed enterprise contracts have their own terms.`,
    tiers: { consumer_free: no(LI), paid_personal: no(LI), api_sdk: no(LI) },
  }),
  vendor({
    domain: "weaviate.io", name: "Weaviate",
    trains: null, optOut: null, gdpr: true,
    quotes: [WV],
    summary: `Policy unclear: Weaviate's data processing agreement (November 2026) says personal data you upload is only processed on your written instructions "${WV.quote}". That covers personal data, for customers who have the agreement. No page read says the same for other content.`,
  }),
  vendor({
    domain: "qdrant.tech", name: "Qdrant",
    trains: null, optOut: null, gdpr: true,
    quotes: [QD],
    summary: `Policy unclear: Qdrant's cloud agreement doesn't say whether customer data trains AI. It limits use of customer data to providing the service and support. It also says Qdrant owns "${QD.quote}", without saying what that learning is based on. No opt-out is described.`,
  }),
  vendor({
    domain: "milvus.io", name: "Milvus",
    trains: null, optOut: null, gdpr: null,
    quotes: [MV],
    summary: `Policy unclear: Milvus is open-source software you run yourself, and its home page links to no privacy policy. The hosted version belongs to another company: "${MV.quote}" No statement about training on user data was found on milvus.io.`,
  }),
  vendor({
    domain: "unstructured.io", name: "Unstructured",
    trains: true, optOut: false, gdpr: null,
    quotes: [UN_TRAIN, UN_DEDICATED],
    facts: {
      ...yes(UN_TRAIN),
      business_plan_differs: claim("yes", UN_DEDICATED),
      business_plan_note: claim("Dedicated instances: customer data is not used to train models", UN_DEDICATED),
    },
    summary: `Rated on the standard platform terms (5 December 2026). They give Unstructured a permanent licence to use your data for "${UN_TRAIN.quote}". No opt-out is described, and they say data you submit is not confidential. Data from Google APIs is excluded. Dedicated instances differ: "${UN_DEDICATED.quote}"`,
    tiers: { consumer_free: yes(UN_TRAIN), api_sdk: yes(UN_TRAIN), business_team: no(UN_DEDICATED) },
  }),
  vendor({
    domain: "apify.com", name: "Apify",
    trains: false, optOut: false, gdpr: null,
    quotes: [AP_AI, AP_DATA],
    facts: { trains_by_default: claim("no", AP_AI, AP_DATA) },
    summary: `Apify's terms (9 July 2026) say of its AI features: "${AP_AI.quote}" Its privacy policy says personal data it handles for customers isn't used "${AP_DATA.quote}". Apify can use usage data, including information derived from your data, for any lawful purpose. Tools by other developers have their own terms.`,
    tiers: { consumer_free: no(AP_AI, AP_DATA), business_team: no(AP_AI, AP_DATA) },
  }),
  vendor({
    domain: "composio.dev", name: "Composio",
    trains: false, optOut: false, gdpr: null,
    quotes: [CP],
    facts: { trains_by_default: claim("no", CP) },
    summary: `Composio's data page says: "${CP.quote}" or improve AI models, on any plan. It may train models on de-identified records of each call, such as which tool ran and whether it worked. Those never include the content. No opt-out from that is described.`,
    tiers: { consumer_free: no(CP), business_team: no(CP), api_sdk: no(CP) },
  }),
];

/** No card: the site's bot check never let the page load, so there is nothing to quote. */
export const NOT_READ = ["codesandbox.io"];
/** The 20 domains in the brief. Two have moved: the card is on the new domain and the old one is an alias. */
export const BRIEF = [
  "stackblitz.com", "codesandbox.io", "netlify.com", "render.com", "fly.io", "railway.app", "neon.tech", "turso.tech", "upstash.com", "clerk.com",
  "auth0.com", "cloudflare.com", "litellm.ai", "llamaindex.ai", "weaviate.io", "qdrant.tech", "milvus.io", "unstructured.io", "apify.com", "composio.dev",
];

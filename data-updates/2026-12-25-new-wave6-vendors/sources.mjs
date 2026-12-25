/**
 * What each vendor's own pages say, read live on 25 December 2026. Facts only: no verdict is written
 * here. generate.mjs gets it from computeVerdict() in backend/src/rules.ts.
 *
 * To add a vendor: add it to TOOLS, take it out of NOT_READ, run generate.mjs, update the test's verdicts.
 *
 * trains / optOut / gdpr: true, false, or null for "not clear from the pages read".
 * quotes: exact fragments of the page text. Summaries and evidence may only quote these.
 * facts: structured facts for a clear verdict, each backed by recorded quotes.
 * shared: the domain hosts products with different AI policies, so no one verdict fits it.
 */
const SUPPORT = "https://support.atlassian.com/security-and-access-policies/docs";
const SETTINGS = `${SUPPORT}/data-contribution-settings/`;
const AVAILABILITY = `${SUPPORT}/data-contribution-settings-availability/`;
const UNDERSTAND = `${SUPPORT}/understand-data-contribution/`;
const LOOM_AI = "https://www.loom.com/ai";
const q = (url, quote) => ({ url, quote });
const claim = (value, ...quotes) => ({ value, quotes });

const ALWAYS = q(SETTINGS, "Metadata contribution: Is always contributed");
const FIXED = q(SETTINGS, "Metadata contribution: You can’t change this setting.");
const ENTERPRISE_OFF = q(SETTINGS, "Metadata contribution: You can change this setting to Off.");
const IMPROVE = q(UNDERSTAND, "to improve our apps and AI experiences for all customers");
const RETRAIN = q(UNDERSTAND, "retrain any models previously trained on that data.");
const NOT_LOOM = q(AVAILABILITY, "Atlassian doesn’t use metadata or in-app data from apps that do not yet have data contribution settings available, such as Loom or Bitbucket.");
const OPENAI = q(LOOM_AI, "OpenAI receives transcript data as text files in order to generate titles and summaries.");

const no = (...quotes) => ({ trains_by_default: claim("no", ...quotes), opt_out_available: claim("not_applicable", ...quotes) });
const yes = (...quotes) => ({ trains_by_default: claim("yes", ...quotes) });

const CR_TERMS = q("https://www.coderabbit.ai/terms-of-service", "Neither CodeRabbit nor its Third-Party AI Model Providers use Customer's code to train any AI models.");
const CR_OSS = q("https://www.coderabbit.ai/privacy-policy", "We use OSS to train our systems.");

const COG_TERMS = "https://cognition.com/terms-of-service";
const COG_SECURITY = "https://docs.devin.ai/admin/security";
const COG_TRAIN = q(COG_TERMS, "Cognition may use Customer Data for model training purposes and to improve and enhance the Services.");
const COG_PAID = q(COG_TERMS, "If you subscribe to a paid Service Tier, you may opt out of this use");
const COG_ZDR = q(COG_TERMS, "Zero Data Retention will be enabled with our model providers.");
const COG_HOW = q(COG_SECURITY, "you can opt out at any time by turning off Allow training under Data controls & privacy");
const COG_ENT = q(COG_SECURITY, "If you are an Enterprise customer, we will never train on your data without your express prior written consent.");

const AUG_PAID = q("https://www.augmentcode.com/pricing", "No. All paid plans exclude any AI training on your data as part of our Commercial Terms of Service.");
const AUG_PRO = q("https://www.augmentcode.com/legal/professional-terms-of-service", "Company will not train its Models, using the Customer Code or Output.");
const AUG_FREE = q("https://www.augmentcode.com/legal/community-terms-of-service", "to train the artificial intelligence models used in connection with the Solution");

const E2B_IN = q("https://e2b.dev/terms", "a perpetual, irrevocable, worldwide, non-exclusive, fully paid-up and royalty-free license");
const E2B_FOR = q("https://e2b.dev/terms", "for the purposes of providing the Services to you and generally operating our business in compliance with these Terms");

const BB_NO = q("https://www.browserbase.com/privacy-policy", "We do not use your browser data to train any generative artificial intelligence models without your affirmative consent.");
const BB_ZDR = q("https://docs.browserbase.com/account/enterprise/zero-data-retention.md", "ZDR is available only on Enterprise plans.");

const FC_SECURITY = "https://docs.firecrawl.dev/security.md";
const FC_IMPROVE = q("https://www.firecrawl.dev/privacy-policy", "To determine how to improve our product;");
const FC_ZDR = q(FC_SECURITY, "It is available on Enterprise plans and must be enabled for your team.");
const FC_EU = q(FC_SECURITY, "Firecrawl does not offer EU data residency.");

const EXA_TRAIN = q("https://exa.ai/privacy-policy", "Query Data is used to improve our products and technology, including by training and fine-tuning models");
const EXA_SCOPE = q("https://exa.ai/privacy-policy", "including our search engine, search API and websets tool");
const EXA_BUSINESS = q("https://exa.ai/privacy-policy", "This Privacy Policy does not apply to content or other information that we process on behalf of customers");
const EXA_ZDR = q("https://exa.ai/docs/admin/security/zero-data-retention.md", "Zero Data Retention (ZDR) is available on Growth and Enterprise plans and enabled per team.");

const TAV_TRAIN = q("https://www.tavily.com/terms", "submitted to the AI Functionality and Outputs generated by the AI Functionality for purposes of training,");
const TAV_QUERY = q("https://www.tavily.com/privacy", "we may use certain portions of your query data to improve our responses to future queries.");
const TAV_OBJECT = q("https://www.tavily.com/privacy", "you can submit your objection via email to support@tavily.com.");

const PK_IMPROVE = q("https://portkey.ai/privacy-policy", "We process your information to provide, improve, and administer our Services");
const PK_DPA = q("https://portkey.ai/dpa", "provide, maintain, or improve the quality of the services.");

const BT_DPA = "https://www.braintrust.dev/legal/dpa";
const BT_NO = q(BT_DPA, "Braintrust agrees that it will not use any Customer Data to train, develop, or improve artificial intelligence");
const BT_NO2 = q(BT_DPA, "or machine learning models, algorithms, or systems.");

const BT_TERMS = q("https://www.braintrust.dev/legal/terms-of-service", "A Data Processing Addendum (DPA) is incorporated by reference where applicable");

const AZ_AI = q("https://arize.com/privacy-policy/", "We do not use your inputs to AI-powered features to train our models unless you separately consent to such use.");
const AZ_IMPROVE = q("https://arize.com/terms-of-service/", "to maintain, provide, enhance, and improve the Application and the Services");

const KR_BUSINESS = q("https://www.krea.ai/business-terms", "Krea commits that it will NOT use your Inputs or Outputs to train its AI models or algorithms.");
const KR_IMPROVE = q("https://www.krea.ai/privacy-policy", "Improving the Services, including testing, research, internal analytics and product development.");

const FR_NOTICE = "https://www.framer.com/legal/ai-notice/";
const FR_TRAIN = q(FR_NOTICE, "Unless AI model training is disabled in the applicable Workspace settings, Customers on a non-Enterprise plan grant Framer a worldwide, non-exclusive license to use their Inputs and Outputs to train and improve Framer's AI models.");
const FR_OFF = q(FR_NOTICE, "Where AI training is disabled in the applicable Workspace settings, Framer will not use Inputs or Outputs from that Workspace to train Framer's AI models going forward.");
const FR_ENT = q(FR_NOTICE, "Framer will not use the Inputs or Outputs of Customers on an Enterprise plan to train Framer's AI models.");
const FR_HOW = "Turn off AI model training in Workspace settings";
const framer = { ...yes(FR_TRAIN), opt_out_available: claim("yes", FR_TRAIN, FR_OFF), opt_out_method: claim(FR_HOW, FR_TRAIN, FR_OFF) };

const CU_PARTNERS = q("https://clickup.com/security", "ClickUp's AI partners are prohibited from using your data for training their models.");
const CU_IMPROVE = q("https://clickup.com/terms", "we may access Content to determine how we can improve our Service");
const CU_EU = q("https://clickup.com/security", "ClickUp customers who are on the Enterprise Plan have the option to host their core Workspace data in ClickUp’s US, European,");

const AT_TERMS = "https://www.airtable.com/company/ai-terms";
const AT_NO = q(AT_TERMS, "Airtable will not use, or permit the Third-Party AI Providers or others to use, Input, Output, or any other Customer Data to train generative artificial intelligence models.");
const AT_30 = q(AT_TERMS, "Third-Party AI Providers may retain Input and Output for up to thirty (30) days for the purpose of safety and compliance moderation");
const AT_0 = q(AT_TERMS, "Third-Party AI Providers will not (a) log Input or Output for human review, or (b) save or retain Input or Output.");

/** Every quoted page, in order, without repeats. */
const vendor = (t) => ({ tiers: {}, ...t, urls: [...new Set(t.quotes.map((x) => x.url))] });

export const TOOLS = [
  {
    domain: "atlassian.com", name: "Atlassian (Jira, Confluence, Rovo)", shared: true,
    trains: true, optOut: false, gdpr: null,
    urls: [SETTINGS, AVAILABILITY, UNDERSTAND],
    quotes: [ALWAYS, FIXED, ENTERPRISE_OFF, IMPROVE, RETRAIN, NOT_LOOM],
    // The standard shared-domain wording, as on google.com and microsoft.com.
    summary: "Policy text is shared across multiple company products — not verified as specific to this tool.",
    // Jira, Confluence, Jira Service Management and platform apps such as Rovo. Not Loom or Bitbucket.
    tiers: {
      consumer_free: { trains_by_default: claim("yes", ALWAYS, IMPROVE, RETRAIN), opt_out_available: claim("no", FIXED) },
      // Standard and Premium cannot turn metadata off, Enterprise can, so opt-out stays unclear.
      business_team: { trains_by_default: claim("yes", ALWAYS, IMPROVE, RETRAIN) },
    },
  },
  {
    domain: "loom.com", name: "Loom",
    trains: null, optOut: null, gdpr: null,
    urls: [AVAILABILITY, LOOM_AI],
    quotes: [NOT_LOOM, OPENAI],
    summary: `Policy unclear: no page read says outright whether Loom videos or transcripts train AI models. Loom belongs to Atlassian, whose help page says: "${NOT_LOOM.quote}" Loom's AI page says: "${OPENAI.quote}" It does not say whether OpenAI may train on them.`,
    tiers: {},
  },
  vendor({
    domain: "coderabbit.ai", name: "CodeRabbit",
    trains: null, optOut: null, gdpr: true,
    quotes: [CR_TERMS, CR_OSS],
    summary: `Policy unclear: CodeRabbit's own pages disagree about open-source projects. Its terms (updated 7 December 2026) say: "${CR_TERMS.quote}" Its privacy policy (updated 16 October 2026) also rules out training on code reviews, but exempts open-source projects: "${CR_OSS.quote}" No opt-out for those projects is described.`,
  }),
  vendor({
    domain: "cognition.ai", name: "Cognition (Devin)",
    trains: true, optOut: false, gdpr: null,
    quotes: [COG_TRAIN, COG_PAID, COG_ZDR, COG_HOW, COG_ENT],
    facts: {
      ...yes(COG_TRAIN),
      opt_out_method: claim("Settings > General > Data controls & privacy > turn off Allow training (paid plans only; Teams: admin only)", COG_PAID, COG_HOW),
      opt_out_available_on: claim("paid", COG_PAID),
      zero_data_retention_offered: claim("yes", COG_ZDR),
      business_plan_differs: claim("yes", COG_ENT),
      business_plan_note: claim("Enterprise: never trained on without express prior written consent", COG_ENT),
    },
    summary: `Rated on the free tier, like Windsurf, which Cognition also owns. Its terms (updated 16 November 2026) say: "${COG_TRAIN.quote}" Only paid plans get an opt-out: "${COG_PAID.quote}". Its security page adds: "${COG_ENT.quote}"`,
    tiers: {
      consumer_free: { ...yes(COG_TRAIN), opt_out_available: claim("no", COG_PAID) },
      paid_personal: { ...yes(COG_TRAIN), opt_out_available: claim("yes", COG_PAID), opt_out_method: claim("Settings > General > Data controls & privacy > turn off Allow training", COG_HOW) },
    },
  }),
  vendor({
    domain: "augmentcode.com", name: "Augment Code",
    trains: false, optOut: false, gdpr: true,
    quotes: [AUG_PAID, AUG_PRO, AUG_FREE],
    facts: { trains_by_default: claim("no", AUG_PAID, AUG_PRO) },
    summary: `Rated on the plans on sale, which are all paid. Asked whether it trains on your data, Augment's pricing page says: "${AUG_PAID.quote}" Its Community terms are different: they let it use your code "${AUG_FREE.quote}". The pricing page lists no free or Community plan, but those terms are still published.`,
    tiers: { paid_personal: no(AUG_PAID), business_team: no(AUG_PAID, AUG_PRO) },
  }),
  vendor({
    domain: "e2b.dev", name: "E2B",
    trains: null, optOut: null, gdpr: true,
    quotes: [E2B_IN, E2B_FOR],
    summary: `Policy unclear: no page read says whether data sent to E2B trains AI models. For data you submit, its terms take "${E2B_IN.quote}", limited to use "${E2B_FOR.quote}". They don't mention training, and no opt-out is described.`,
  }),
  vendor({
    domain: "browserbase.com", name: "Browserbase",
    trains: false, optOut: false, gdpr: null,
    quotes: [BB_NO, BB_ZDR],
    facts: { trains_by_default: claim("no", BB_NO), zero_data_retention_offered: claim("yes", BB_ZDR) },
    summary: `Browserbase's privacy policy (effective 1 June 2024) says: "${BB_NO.quote}" It covers generative models only, and the policy doesn't define browser data or say how consent is given. Zero data retention is for Enterprise plans only.`,
    tiers: { api_sdk: { ...no(BB_NO), zero_data_retention: claim("enterprise_only", BB_ZDR) } },
  }),
  vendor({
    domain: "firecrawl.dev", name: "Firecrawl",
    trains: null, optOut: null, gdpr: null,
    quotes: [FC_IMPROVE, FC_ZDR, FC_EU],
    summary: `Policy unclear: no page read says whether customer data trains AI models. Firecrawl's privacy policy (revised 26 December 2024) lists this among its uses of your information: "${FC_IMPROVE.quote}" It doesn't say whether that includes training. Of zero data retention, its security page says: "${FC_ZDR.quote}"`,
    tiers: { api_sdk: { zero_data_retention: claim("enterprise_only", FC_ZDR), eu_data_residency: claim("no", FC_EU) } },
  }),
  vendor({
    domain: "exa.ai", name: "Exa",
    trains: true, optOut: false, gdpr: null,
    quotes: [EXA_TRAIN, EXA_SCOPE, EXA_BUSINESS, EXA_ZDR],
    facts: { ...yes(EXA_TRAIN), zero_data_retention_offered: claim("yes", EXA_ZDR) },
    summary: `Exa's privacy policy (updated 29 June 2026) covers its services, "${EXA_SCOPE.quote}". It says of search queries: "${EXA_TRAIN.quote}". No opt-out is described. Business contracts may differ: the policy excludes data Exa processes for business customers. Exa doesn't say whether zero data retention (Growth and Enterprise) stops training.`,
  }),
  vendor({
    domain: "tavily.com", name: "Tavily",
    trains: true, optOut: false, gdpr: true,
    quotes: [TAV_TRAIN, TAV_QUERY, TAV_OBJECT],
    facts: yes(TAV_TRAIN),
    summary: `Tavily's terms (updated 4 May 2026) let it and its AI providers use input "${TAV_TRAIN.quote}" and more. Its privacy policy adds: "${TAV_QUERY.quote}" No general opt-out is described. Under GDPR you can object to that second use: "${TAV_OBJECT.quote}" Signed contracts can override this.`,
  }),
  vendor({
    domain: "portkey.ai", name: "Portkey",
    trains: null, optOut: null, gdpr: true,
    quotes: [PK_IMPROVE, PK_DPA],
    summary: `Policy unclear: no page read says whether customer data trains AI models. Portkey's privacy policy (updated 9 September 2023) says: "${PK_IMPROVE.quote}". Its data processing agreement also lets it use personal data to "${PK_DPA.quote}" Neither mentions training, and no opt-out is described. Its documentation could not be read.`,
  }),
  vendor({
    domain: "braintrust.dev", name: "Braintrust",
    trains: false, optOut: false, gdpr: true,
    quotes: [BT_NO, BT_NO2, BT_TERMS],
    facts: { trains_by_default: claim("no", BT_NO, BT_NO2) },
    summary: `Braintrust's data processing agreement (updated 20 November 2026) says: "${BT_NO.quote}" "${BT_NO2.quote}" Its terms include that agreement where it applies. The terms themselves, and its privacy notice, don't mention training.`,
    tiers: { business_team: { ...no(BT_NO, BT_NO2), dpa_available: claim("yes", BT_TERMS), dpa_url: claim(BT_DPA, BT_NO) } },
  }),
  vendor({
    domain: "arize.com", name: "Arize AI",
    trains: null, optOut: null, gdpr: true,
    quotes: [AZ_AI, AZ_IMPROVE],
    summary: `Policy unclear: Arize rules out training for its AI features, but not for the traces and logs you send it. Its privacy policy (updated 11 August 2026) says: "${AZ_AI.quote}" For customer data in general, its terms allow use "${AZ_IMPROVE.quote}", without saying whether that includes training.`,
  }),
  vendor({
    domain: "krea.ai", name: "Krea",
    trains: null, optOut: null, gdpr: true,
    quotes: [KR_BUSINESS, KR_IMPROVE],
    summary: `Policy unclear for Free and individual paid plans: no page read says whether their prompts, uploads or images train AI models. Krea's privacy policy lists only "${KR_IMPROVE.quote}" Business plans are different: "${KR_BUSINESS.quote}" Krea says the same of Enterprise.`,
    tiers: { business_team: no(KR_BUSINESS) },
  }),
  vendor({
    domain: "framer.com", name: "Framer",
    trains: true, optOut: true, gdpr: true,
    quotes: [FR_TRAIN, FR_OFF, FR_ENT],
    facts: {
      ...yes(FR_TRAIN), opt_out_method: claim(FR_HOW, FR_TRAIN, FR_OFF), opt_out_available_on: claim("free", FR_TRAIN),
      business_plan_differs: claim("yes", FR_ENT), business_plan_note: claim("Enterprise: inputs and outputs not used to train Framer's AI models", FR_ENT),
    },
    summary: `Rated on non-Enterprise plans. Framer's AI Notice (effective 12 November 2026) says: "${FR_TRAIN.quote}" Turning it off only covers use from then on. Enterprise is excluded: "${FR_ENT.quote}"`,
    tiers: { consumer_free: framer, paid_personal: framer },
  }),
  vendor({
    domain: "clickup.com", name: "ClickUp",
    trains: null, optOut: null, gdpr: true,
    quotes: [CU_PARTNERS, CU_IMPROVE, CU_EU],
    summary: `Policy unclear: ClickUp rules out training by its AI partners, but no page read says whether ClickUp trains its own models. Its security page says: "${CU_PARTNERS.quote}" Its terms (effective 27 June 2025) say "${CU_IMPROVE.quote}", without mentioning training. No opt-out is described.`,
    tiers: { business_team: { eu_data_residency: claim("enterprise_only", CU_EU) } },
  }),
  vendor({
    domain: "airtable.com", name: "Airtable",
    trains: false, optOut: false, gdpr: true,
    quotes: [AT_NO, AT_30, AT_0],
    facts: {
      trains_by_default: claim("no", AT_NO),
      retention_period: claim("AI providers may keep inputs and outputs for up to 30 days on Free, Team, Pro and Plus plans", AT_30),
      retention_days: claim(30, AT_30),
      business_plan_differs: claim("yes", AT_0),
      business_plan_note: claim("Business and Enterprise Scale: AI providers don't keep inputs or outputs", AT_0),
    },
    summary: `Airtable's AI Terms (updated 23 July 2026) say: "${AT_NO.quote}" That covers generative models only. On Free, Team, Pro and Plus plans, AI providers may keep inputs and outputs for up to 30 days for safety checks. On Business and Enterprise Scale, they don't keep them.`,
    tiers: {
      consumer_free: { ...no(AT_NO), retention_days: claim(30, AT_30), retention_note: claim("AI providers may keep inputs and outputs for up to 30 days", AT_30) },
      business_team: no(AT_NO),
    },
  }),
];

/** No card: the pages that could be read say nothing about user data, so there is nothing to quote. */
export const NOT_READ = ["continue.dev", "leonardo.ai", "udio.com"];

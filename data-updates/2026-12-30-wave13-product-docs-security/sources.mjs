/**
 * What each vendor's own pages say, read live on 30 December 2026. Facts only: no verdict is written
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
const dpa = (url, ...quotes) => ({ dpa_available: claim("yes", ...quotes), ...(url ? { dpa_url: claim(url, ...quotes) } : {}) });
const eu = (value, ...quotes) => ({ eu_data_residency: claim(value, ...quotes) });
const noFacts = (...quotes) => ({ trains_by_default: claim("no", ...quotes) });

const DV_NO = q("https://dovetail.com/legal/ai-features/", "Customer Data is never used to train large language models or third party models.");
const DV_ANY = q("https://docs.dovetail.com/help/security-and-trust", "No customer data is used to train or improve models — for Dovetail or for anyone else.");
const DV_EU = q("https://docs.dovetail.com/help/security-and-trust", "When you create a workspace, you choose whether its data is stored in the United States, Europe, or Australia.");
const DV_US = q("https://docs.dovetail.com/help/security-and-trust", "are always stored in the United States");
const DV_KEEP = q("https://docs.dovetail.com/help/security-and-trust", "Set a retention period — from 90 days up to 12 years, or indefinite — after which audio and video files are automatically deleted");
const DV_DPA = q("https://dovetail.com/privacy/data-processing-agreement/", "Our Data Processing Agreement (DPA) is incorporated into our Master Subscription Agreement in certain circumstances.");
const DV_GDPR = q("https://dovetail.com/legal/master-subscription-agreement/", "“GDPR” means the General Data Protection Regulation 2016 / 679");

const PB = "https://www.productboard.com/legal/productboard-ai-terms/";
const PB_NO = q(PB, "Productboard will not use Customer Property to train or fine-tune any proprietary AI models.");
const PB_THIRD = q(PB, "Productboard has prohibited such third parties from using your Customer Property to train or fine-tune their AI models or for other commercial purposes.");
const PB_USE = q(PB, "license to use AI Content for quality monitoring, statistical analysis, and diagnostics");
const PB_DPA = q("https://www.productboard.com/msa/", "The DPA is incorporated by reference herein and is part of this Agreement.");

const FS_SUB = q("https://help.fullstory.com/hc/en-us/articles/30944300173719-Overview-of-StoryAI", "Your data is not used by any of our sub-processors to train their generative AI models.");
const FS_USE = q("https://www.fullstory.com/legal/terms-and-conditions/", "to monitor, develop, and improve the SaaS Services and/or Professional Services");
const FS_DPA = q("https://www.fullstory.com/legal/terms-and-conditions/", "means the applicable Data Protection Addendum available at");
const FS_GDPR = q("https://www.fullstory.com/legal/form-of-standard-dpa/", "Regulation 2016/679 (the \"EU GDPR\")");
const FS_EU = q("https://help.fullstory.com/hc/en-us/articles/8901113940375-Fullstory-Data-Residency", "Customers now have the option to designate the location of the data center that supports their Fullstory account.");

const CS = "https://contentsquare.com/legal/terms-conditions/";
const CS_POLICY = "https://contentsquare.com/privacy-center/services-privacy-policy/";
const CS_DPA_URL = "https://contentsquare.com/privacy-center/data-processing-agreement/";
const CS_ML = q(CS, "for benchmarking or machine learning purposes");
const CS_ANON = q(CS, "use Customer Data in an anonymous or aggregated form where no such information could directly identify or will reasonably be used to identify Customer");
const CS_DEV = q(CS_POLICY, "machine learning (development, training, fine-tuning, evaluation and improvement)");
const CS_TEST = q(CS_POLICY, "We may use samples of real data, for example, to test the quality and the performance of our Services. If you do not wish to be part of this test, you can let us know at any time.");
const CS_SENSE = q("https://contentsquare.com/guides/sense/", "Your data is never used to train Sense’s AI models");
const CS_HOTJAR = q("https://contentsquare.com/hotjar/?utm_campaign=exp__hj_hp_redirection", "Hotjar is now part of Contentsquare.");
const CS_DPA = q(CS_DPA_URL, "Customer is the Controller of Personal Data, (ii) Contentsquare is the Processor of Personal Data");
const CS_DAYS = q(CS_DPA_URL, "Contentsquare will Process Personal Data pursuant to this DPA, Agreement and Services Schedules for 365 days, starting from the date of capture.");
const CS_GDPR = q(CS_DPA_URL, "GDPR");

const OP = "https://www.optimizely.com/products/ai";
const OP_NO = q(OP, "your data is never used to train any general models");
const OP_MARK = q("https://docs.optimizely.com/agent-platform/docs/agent-platform-overview", "Your data is never used to train the model or shared across customers.");
const OP_MEM = q(OP, "is processed in-memory and is not persistently stored in the LLMs we use");
const OP_DPA = q("https://www.optimizely.com/trust-center/privacy", "Data Processing Agreement (DPA)");
const OP_GDPR = q("https://www.optimizely.com/trust-center/privacy", "we have created a GDPR-ready");
const OP_EU = q("https://www.optimizely.com/trust-center/Optimizely-EU-Data-Privacy", "If you choose to select the EU Data Hosting (where applicable), your data will be stored in EU data centers");

const ST = "https://docs.statsig.com/compliance/ai_governance_security_privacy";
const ST_NO = q(ST, "Statsig doesn't use your data to build or develop any AI models unless you provide explicit written consent.");
const ST_THIRD = q(ST, "The underlying third-party model providers don't retain, access, or use data processed through these LLMs.");
const ST_USE = q("https://www.statsig.com/terms", "Statsig will process Customer Data to perform its obligations under this SSA, including to improve the Services");
const ST_OWNER = q("https://www.statsig.com/terms", "PROVIDED BY AMPLITUDE, INC. (“STATSIG”)");
const ST_DPA = q("https://www.statsig.com/terms", "in compliance with the Data Processing Addendum (“DPA”) available at https://statsig.com/legal/online-dpa, which is hereby incorporated by reference");
const ST_GDPR = q("https://statsig.com/legal/online-dpa", "the General Data Protection Regulation (Regulation (EU) 2016/679)");

const SO = "https://www.sonarsource.com/legal/cloud-free-and-team/";
const SO_TRAIN = q(SO, "SonarSource may use Customer Data and Usage Data provided to Free and Team Plans to develop, train, tune, and improve SonarSource’s products, services, and machine learning models");
const SO_HOW = q(SO, "to develop, train, tune, and improve");
const SO_ENT = q("https://www.sonarsource.com/legal/ai/", "SonarSource will Train on the Input Data of Customers of SonarQube Cloud Enterprise or SonarQube Server only if such Training is solely for the benefit of Customer.");
const SO_NODPA = q(SO, "The Data Processing Addendum referenced in Section 7 (Personal Data) of the Agreement does not apply to the Free and Team Plans.");
const SO_DPA = q("https://www.sonarsource.com/legal/primary-agreement/", "in accordance with the Data Processing Addendum set forth at sonarsource.com/legal/data-processing-addendum/");
const SO_EU = q("https://docs.sonarsource.com/sonarqube-cloud/getting-started/choosing-your-region", "SonarQube Cloud is available in three regions: EU (European Union), US (United States), and AU (Australia). Your choice of region determines where your data is stored");
const SO_GDPR = q("https://www.sonarsource.com/legal/data-processing-addendum/", "(General Data Protection Regulation, or GDPR)");

const VC = "https://www.veracode.com/blog/how-measurably-reduce-software-security-risk-veracode-fix/";
const VC_NO = q(VC, "Veracode does not use open-source code, code in the wild, or customer data to train the model.");
const VC_DEL = q(VC, "discarding it immediately after generating fix suggestions");
const VC_KEEP = q("https://www.veracode.com/products/fix/", "The architecture does not retain customer code");
const VC_DPA = q("https://www.veracode.com/legal-privacy/data-processing-addendum/", "Veracode has prepared a data processing addendum (“DPA”)");
const VC_GDPR = q("https://www.veracode.com/legal-privacy/data-processing-addendum/", "including GDPR, in many jurisdictions");

const OPW = "https://1password.com/legal/privacy";
const OPW_TRAIN = q(OPW, "we process your Contact Information, Service Data, and Diagnostic Data, to develop and train new technology");
const OPW_TECH = q(OPW, "to develop and train new technology");
const OPW_OBJECT = q(OPW, "you have the right to object to that use though, in some cases, this may mean no longer using the Services");
const OPW_NEVER = q("https://1password.com/blog/simplifying-credential-security-on-chatgpt-atlas", "never used to train AI models");
const OPW_LOCKED = q("https://support.1password.com/regions/", "1Password can’t decrypt your Vault Secrets without your key");
const OPW_EU = q("https://support.1password.com/regions/", "Your data stays in the region you choose.");
const OPW_REGION = q("https://support.1password.com/regions/", "You can create your 1Password account in one of three different regions.");
const OPW_GDPR = q("https://support.1password.com/regions/", "1Password is GDPR compliant.");
const OPW_DPA_URL = "https://1password.com/files/legal/agilebits-dpa-012026.pdf";
const OPW_DPA = q(OPW_DPA_URL, "This DPA forms part of the Master Services Agreement, Terms of Service or other such titled written or electronic agreement");

const TS = "https://tailscale.com/terms";
const TS_NO = q(TS, "Tailscale will not use, and will not allow third parties to use, Customer Data, Customer AI Content, or PAM Data to train generative artificial intelligence models, large language models, or other foundation models");
const TS_BUT = q(TS, "except where such processing is performed solely for Customer's benefit in connection with the Services and with Customer's prior consent");
const TS_USAGE = q(TS, "Nothing in this section restricts Tailscale's use of Usage Data or De-Identified Data as permitted under Section 5.3, including through machine learning models used to operate and improve the Services.");
const TS_DPA = q(TS, "the parties expressly incorporate by reference the Tailscale Data Processing Addendum (the “DPA”)");
const TS_ZERO = q("https://tailscale.com/resources/eu-data-sovereignty", "An optional zero-retention mode can be used to ensure that prompts and responses are never written to disk.");
const TS_GDPR = q("https://tailscale.com/dpa", "the General Data Protection Regulation, Regulation (EU) 2016/679 (“GDPR”)");

const PM = "https://www.postman.com/legal/postman-ai-terms/";
const PM_TRAIN = q(PM, "All non-Enterprise Plan customers hereby grant Postman a worldwide, limited, irrevocable, non-exclusive right and license to use and reproduce Customer's Inputs and Outputs in a deidentified manner for the purposes of training Postman's artificial intelligence models.");
const PM_ENT = q(PM, "For Enterprise Plan customers, Customer's Inputs and Outputs will not be used for training Postman or Postman's Sub-processors artificial intelligence models.");
const PM_STOP = q(PM, "For Non-Enterprise teams, control to turn off features is at the User level.");
const PM_CLAIM = q("https://www.postman.com/security/", "Your data doesn't train our models");
const PM_DPA = q("https://www.postman.com/legal/terms/", "the Data Privacy Agreement or Data Processing Addendum (\"DPA\") applies and shall govern");
const PM_EU = q("https://www.postman.com/legal/postman-product-terms/", "is an option for some Customers who have purchased an Enterprise Plan");
const PM_GDPR = q("https://privacy.postman.com/policies/", "the EU General Data Protection Regulation (GDPR)");

const RM = "https://readme.com/ai";
const RM_NO = q(RM, "Your data generates answers. It never trains a model.");
const RM_THIRD = q("https://docs.readme.com/main/docs/ai-overview", "No AI provider uses your data for model training.");
const RM_DPA = q(RM, "SOC 2 Type II, DPA, and security questionnaire support.");
const RM_KEEP = q("https://readme.com/privacy", "We retain Personal Data about you for as long as you have an open account with us and for 12 months after you close your account.");
const RM_GDPR = q("https://readme.com/privacy", "the EU General Data Protection Regulation (the “GDPR”)");

const AL = "https://www.algolia.com/policies/product-specific-terms";
const AL_DOC = "https://www.algolia.com/doc/guides/ai-relevance/neuralsearch/model-training";
const AL_BLOG = "https://www.algolia.com/blog/ai/language-model-training";
const AL_TRAIN = q(AL, "if Subscriber is on a plan that includes access to NeuralSearch, Subscriber hereby grants Algolia and its Affiliates a worldwide, nonexclusive, revocable, transferable, sublicensable, royalty-free and limited license to use, store, copy, modify, transmit, display, reproduce, and create derivative works of Subscriber Data to train Algolia’s NeuralSearch models.");
const AL_ON = q(AL_DOC, "By default, all applications in your organization are automatically included in model training.");
const AL_OUT = q(AL, "Subscriber can opt-out of training Algolia’s NeuralSearch models at any time via the Algolia user interface dashboard.");
const AL_HOW = q(AL_DOC, "In the General section, click Model Training.");
const AL_PERSONAL = q(AL, "This license does not give Algolia the right to train its NeuralSearch models using Subscriber Personal Data.");
const AL_PLAN = q(AL_BLOG, "At this stage, model training includes anonymized data from customers on the Elevate pricing plan.");
const AL_CONTRACT = q(AL_BLOG, "Customers operating under separate written agreements are automatically excluded from model training by default but can choose to opt in.");
const AL_KEEP = q(AL_BLOG, "The data aggregation process in the model training pipeline uses a 90-day data retention period.");
const AL_DPA = q("https://www.algolia.com/policies/terms", "(the \"DPA\"), which are incorporated herein by reference, will apply");
const AL_GDPR = q("https://www.algolia.com/policies/data-processing-addendum", "In relation to Subscriber Personal Data that is protected by the EU GDPR, the EU SCCs will apply as follows:");
const AL_STEPS = "Application owner turns it off in the dashboard: General section, Model Training";

const SA = "https://www.sanity.io/legal/tos-ai";
const SA_THIRD = q(SA, "All configurations explicitly prohibit or disable such training activity on all data transferred to third party AI providers");
const SA_USE = q(SA, "to help develop new technologies for Sanity");
const SA_KEEP = q("https://www.sanity.io/docs/content-agent/introduction", "Conversations may be stored for up to 30 days to improve the system.");
const SA_DPA = q("https://www.sanity.io/legal/tos", "is incorporated by reference into and forms part of the Agreement");
const SA_GDPR = q("https://www.sanity.io/legal/dpa", "\"EU GDPR\" means Regulation (EU) 2016/679");

const TW = "https://www.twilio.com/en-us/legal/ai-terms/predictive-generative-ai-features";
const TW_OTHER = q(TW, "AI/ML Content will not be used to improve, train, and fine-tune Twilio’s other AI/ML Features and any related models not used by Customer");
const TW_SAFE = q(TW, "development and model training to detect, investigate, and prevent security incidents, network exploits and abuse, spam");
const TW_MODEL = q(TW, "model training to detect, investigate, and prevent");
const TW_META = q("https://www.twilio.com/docs/messaging/features/sms-pumping-protection-programmable-messaging", "Customer messaging traffic metadata is used for model training.");
const TW_DPA = q("https://www.twilio.com/en-us/legal/tos", "“Twilio Data Protection Addendum” means the personal data processing-related terms for the Services");
const TW_GDPR = q("https://www.twilio.com/en-us/legal/data-protection-addendum", "General Data Protection Regulation EU 2016/679");

const SG_PRIV = q("https://www.twilio.com/en-us/legal/privacy", "The SendGrid Services also collect additional data through web beacons");
const SG_DPA = q("https://www.twilio.com/en-us/legal/data-protection-addendum", "6.2 SendGrid Services.");

/** The standard wording for a company-wide policy, as on google.com and microsoft.com. */
const SHARED = "Policy text is shared across multiple company products — not verified as specific to this tool.";

/** Every quoted page, in order, without repeats. */
const vendor = (t) => ({ tiers: {}, aliases: [], ...t, urls: [...new Set(t.quotes.map((x) => x.url))] });

export const TOOLS = [
  vendor({
    domain: "dovetail.com", name: "Dovetail",
    trains: false, optOut: false, gdpr: true,
    quotes: [DV_NO, DV_ANY, DV_EU, DV_US, DV_KEEP, DV_DPA, DV_GDPR],
    facts: noFacts(DV_NO, DV_ANY),
    summary: `Dovetail's terms for AI features (16 July 2025) say: "${DV_NO.quote}" Its docs go further: "${DV_ANY.quote}" You choose where a workspace is stored, including Europe, though some data such as support and billing details is always kept in the US.`,
    tiers: {
      business_team: {
        ...no(DV_NO, DV_ANY), ...dpa("https://dovetail.com/privacy/data-processing-agreement/", DV_DPA), ...eu("yes", DV_EU),
        retention_note: claim("On some plans, admins can have audio and video deleted after 90 days to 12 years", DV_KEEP),
      },
    },
  }),
  vendor({
    domain: "productboard.com", name: "Productboard",
    trains: false, optOut: false, gdpr: null,
    quotes: [PB_NO, PB_THIRD, PB_USE, PB_DPA],
    facts: noFacts(PB_NO, PB_THIRD),
    summary: `Productboard's AI terms (15 November 2026) say: "${PB_NO.quote}" Its AI providers are barred from training on it too. The same terms give it a permanent "${PB_USE.quote}".`,
    tiers: { business_team: { ...no(PB_NO, PB_THIRD), ...dpa("https://www.productboard.com/dpa/", PB_DPA) } },
  }),
  vendor({
    domain: "fullstory.com", name: "Fullstory",
    trains: null, optOut: null, gdpr: true,
    quotes: [FS_SUB, FS_USE, FS_DPA, FS_GDPR, FS_EU],
    summary: `Policy unclear: Fullstory's help center says of its AI features: "${FS_SUB.quote}" It doesn't say whether Fullstory trains its own models. Its terms (20 May 2026) let it use customer data "${FS_USE.quote}", without mentioning training.`,
    tiers: { business_team: { ...dpa("https://www.fullstory.com/legal/form-of-standard-dpa/", FS_DPA), ...eu("yes", FS_EU) } },
  }),
  vendor({
    domain: "contentsquare.com", name: "Contentsquare", aliases: ["hotjar.com"],
    trains: true, optOut: false, gdpr: true,
    quotes: [CS_ANON, CS_ML, CS_DEV, CS_TEST, CS_SENSE, CS_HOTJAR, CS_DPA, CS_DAYS, CS_GDPR],
    facts: yes(CS_ANON, CS_ML, CS_DEV),
    summary: `Contentsquare's contract lets it use customer data, in anonymous or aggregated form, "${CS_ML.quote}". Its services privacy policy (October 2026) says that covers model training. We found no way to opt out of it. Its guide to Sense, its AI assistant, says "${CS_SENSE.quote}". Hotjar is now part of Contentsquare.`,
    tiers: {
      business_team: {
        ...yes(CS_ANON, CS_ML, CS_DEV), ...dpa(CS_DPA_URL, CS_DPA),
        retention_days: claim(365, CS_DAYS), retention_note: claim("Personal data is processed for 365 days from capture", CS_DAYS),
      },
    },
  }),
  vendor({
    domain: "optimizely.com", name: "Optimizely",
    trains: false, optOut: false, gdpr: true,
    quotes: [OP_NO, OP_MARK, OP_MEM, OP_DPA, OP_GDPR, OP_EU],
    facts: noFacts(OP_NO, OP_MARK),
    summary: `Optimizely's page for its AI agent platform says "${OP_NO.quote}". Its docs say the same of the AI models it uses: "${OP_MARK.quote}" Its service description now needs a sign-in, so we couldn't check what that says.`,
    tiers: { business_team: { ...no(OP_NO, OP_MARK), ...dpa("https://www.optimizely.com/trust-center/data-processing-agreement/", OP_DPA), ...eu("yes", OP_EU) } },
  }),
  vendor({
    domain: "statsig.com", name: "Statsig",
    trains: false, optOut: false, gdpr: true,
    quotes: [ST_NO, ST_THIRD, ST_USE, ST_OWNER, ST_DPA, ST_GDPR],
    facts: noFacts(ST_NO),
    summary: `Statsig's AI governance page says: "${ST_NO.quote}" It adds that its AI providers don't keep or use your data. Its terms, now with Amplitude, Inc., let it use customer data to improve its services, without mentioning training.`,
    tiers: { business_team: { ...no(ST_NO), ...dpa("https://statsig.com/legal/online-dpa", ST_DPA) } },
  }),
  vendor({
    domain: "sonarsource.com", name: "Sonar",
    trains: true, optOut: false, gdpr: true,
    quotes: [SO_TRAIN, SO_HOW, SO_ENT, SO_NODPA, SO_DPA, SO_EU, SO_GDPR],
    facts: {
      ...yes(SO_TRAIN), business_plan_differs: claim("yes", SO_ENT),
      business_plan_note: claim("SonarQube Cloud Enterprise and SonarQube Server: trains only for that customer's own benefit", SO_ENT),
    },
    summary: `Rated on SonarQube Cloud's Free and Team plans. Their terms let Sonar use customer data "${SO_HOW.quote}" its products and machine learning models. We found no opt-out. For SonarQube Cloud Enterprise and SonarQube Server, it trains only for that customer's own benefit.`,
    tiers: {
      consumer_free: { ...yes(SO_TRAIN), dpa_available: claim("no", SO_NODPA), ...eu("yes", SO_EU) },
      business_team: { ...yes(SO_TRAIN), dpa_available: claim("enterprise_only", SO_NODPA, SO_DPA), dpa_url: claim("https://www.sonarsource.com/legal/data-processing-addendum/", SO_DPA), ...eu("yes", SO_EU) },
    },
  }),
  vendor({
    domain: "veracode.com", name: "Veracode",
    trains: false, optOut: false, gdpr: true,
    quotes: [VC_NO, VC_DEL, VC_KEEP, VC_DPA, VC_GDPR],
    facts: noFacts(VC_NO),
    summary: `Veracode's post about Veracode Fix, its AI code-fixing tool (28 June 2023), says: "${VC_NO.quote}" Its current product page says: "${VC_KEEP.quote}". Both cover Veracode Fix only. We didn't find a public customer contract to check.`,
    tiers: {
      business_team: {
        ...no(VC_NO), ...dpa("https://www.veracode.com/legal-privacy/data-processing-addendum/", VC_DPA),
        retention_note: claim("Veracode Fix discards customer code after generating a fix", VC_DEL, VC_KEEP),
      },
    },
  }),
  vendor({
    domain: "1password.com", name: "1Password",
    trains: null, optOut: null, gdpr: true,
    quotes: [OPW_TRAIN, OPW_TECH, OPW_OBJECT, OPW_NEVER, OPW_LOCKED, OPW_EU, OPW_REGION, OPW_GDPR, OPW_DPA],
    summary: `Policy unclear: a 1Password post (November 2025) says your data is "${OPW_NEVER.quote}". But its privacy policy says it uses contact, service and diagnostic data "${OPW_TECH.quote}", without saying if that means AI. You can object. Your saved passwords are encrypted, and it can't read them.`,
    tiers: { business_team: { ...dpa(OPW_DPA_URL, OPW_DPA), ...eu("yes", OPW_REGION, OPW_EU) } },
  }),
  vendor({
    domain: "tailscale.com", name: "Tailscale",
    trains: false, optOut: false, gdpr: true,
    quotes: [TS_NO, TS_BUT, TS_USAGE, TS_DPA, TS_ZERO, TS_GDPR],
    facts: noFacts(TS_NO, TS_BUT),
    summary: `Tailscale's terms (25 August 2026) rule out using customer data or AI content to train generative AI or other foundation models, by Tailscale or third parties, unless it is only for you and you agreed first. They do allow machine learning on usage and de-identified data to run and improve the service.`,
    tiers: {
      business_team: {
        ...no(TS_NO, TS_BUT), ...dpa("https://tailscale.com/dpa", TS_DPA),
        retention_note: claim("Aperture, its AI gateway, has an optional mode that never writes prompts and responses to disk", TS_ZERO),
      },
    },
  }),
  vendor({
    domain: "postman.com", name: "Postman",
    trains: true, optOut: false, gdpr: true,
    quotes: [PM_TRAIN, PM_ENT, PM_STOP, PM_CLAIM, PM_DPA, PM_EU, PM_GDPR],
    facts: {
      ...yes(PM_TRAIN), business_plan_differs: claim("yes", PM_ENT),
      business_plan_note: claim("Enterprise plan: AI inputs and outputs are not used for training", PM_ENT),
    },
    summary: `Rated on plans below Enterprise. Postman's AI terms (23 September 2025) let it train its AI models on de-identified inputs and outputs from those plans. They describe no opt-out, though you can turn AI features off. Enterprise data isn't used. Its security page says "${PM_CLAIM.quote}", without mentioning this.`,
    tiers: {
      consumer_free: yes(PM_TRAIN),
      business_team: { ...yes(PM_TRAIN), ...dpa(null, PM_DPA), ...eu("enterprise_only", PM_EU) },
    },
  }),
  vendor({
    domain: "readme.com", name: "ReadMe",
    trains: false, optOut: false, gdpr: true,
    quotes: [RM_NO, RM_THIRD, RM_DPA, RM_KEEP, RM_GDPR],
    facts: noFacts(RM_NO, RM_THIRD),
    summary: `ReadMe's AI page says: "${RM_NO.quote}" Its docs add: "${RM_THIRD.quote}" Its service agreement (13 August 2023) doesn't mention AI training.`,
    tiers: {
      business_team: {
        ...no(RM_NO, RM_THIRD), ...dpa(null, RM_DPA),
        retention_note: claim("Personal data is kept while the account is open and for 12 months after", RM_KEEP),
      },
    },
  }),
  vendor({
    domain: "algolia.com", name: "Algolia",
    trains: true, optOut: true, gdpr: true,
    quotes: [AL_TRAIN, AL_ON, AL_OUT, AL_HOW, AL_PERSONAL, AL_PLAN, AL_CONTRACT, AL_KEEP, AL_DPA, AL_GDPR],
    facts: {
      ...yes(AL_TRAIN, AL_ON), opt_out_method: claim(AL_STEPS, AL_OUT, AL_HOW), opt_out_url: claim(AL_DOC, AL_HOW),
      opt_out_available_on: claim("paid", AL_OUT, AL_PLAN), business_plan_differs: claim("yes", AL_CONTRACT),
      business_plan_note: claim("Customers with a separate written agreement are left out unless they opt in", AL_CONTRACT),
    },
    summary: `If your plan includes NeuralSearch, Algolia's terms (15 July 2026) let it train its search models on your data, but not on personal data. This is on by default, and you can turn it off in the dashboard. Its blog says only the Elevate plan is included for now, and that customers with their own written agreement are left out unless they opt in.`,
    tiers: {
      business_team: {
        ...yes(AL_TRAIN, AL_ON), opt_out_available: claim("yes", AL_OUT), opt_out_method: claim(AL_STEPS, AL_OUT, AL_HOW), opt_out_url: claim(AL_DOC, AL_HOW),
        ...dpa("https://www.algolia.com/policies/data-processing-addendum", AL_DPA),
        retention_note: claim("Data used for model training is kept for 90 days", AL_KEEP),
      },
    },
  }),
  vendor({
    domain: "sanity.io", name: "Sanity",
    trains: null, optOut: null, gdpr: true,
    quotes: [SA_THIRD, SA_USE, SA_KEEP, SA_DPA, SA_GDPR],
    summary: `Policy unclear: Sanity's AI terms (6 February 2025) say its AI providers are set up not to train on your data. They don't say whether Sanity trains its own models. They let it use usage data from AI features "${SA_USE.quote}". Its docs say of its AI agent: "${SA_KEEP.quote}"`,
    tiers: {
      business_team: {
        ...dpa("https://www.sanity.io/legal/dpa", SA_DPA),
        retention_note: claim("Content Agent conversations may be kept for up to 30 days", SA_KEEP),
      },
    },
  }),
  vendor({
    domain: "twilio.com", name: "Twilio",
    trains: null, optOut: null, gdpr: true,
    quotes: [TW_OTHER, TW_SAFE, TW_MODEL, TW_META, TW_DPA, TW_GDPR],
    summary: `Policy unclear: Twilio's AI terms (18 December 2026) say your AI content won't train AI features you don't use unless you agree. But they allow "${TW_MODEL.quote}" security incidents, abuse and spam, with no opt-out described. Its SMS fraud tool also trains on message metadata.`,
    tiers: { business_team: dpa("https://www.twilio.com/en-us/legal/data-protection-addendum", TW_DPA) },
  }),
  vendor({
    domain: "sendgrid.com", name: "Twilio SendGrid", shared: true,
    trains: null, optOut: null, gdpr: null,
    quotes: [SG_PRIV, SG_DPA],
    summary: SHARED,
  }),
];

/** The brief, as given, with its Zendesk slot filled by the first substitute that has no card: Kustomer. */
export const BRIEF = ["dovetail.com", "productboard.com", "fullstory.com", "hotjar.com", "contentsquare.com", "optimizely.com", "statsig.com", "sonarsource.com", "veracode.com", "1password.com", "tailscale.com", "postman.com", "readme.com", "gitbook.com", "algolia.com", "contentful.com", "sanity.io", "twilio.com", "sendgrid.com", "kustomer.com"];

/** No card: already in frontend/data/tools.json. The last four are the Zendesk slot's earlier choices. */
export const PRESENT = ["gitbook.com", "zendesk.com", "helpscout.com", "braze.com", "calendly.com"];
/** No card: the policy pages refuse automated reads. */
export const BLOCKED = ["contentful.com", "kustomer.com"];
/** No card of its own: merged into Contentsquare, and new accounts are closed. */
export const MERGED = ["hotjar.com"];

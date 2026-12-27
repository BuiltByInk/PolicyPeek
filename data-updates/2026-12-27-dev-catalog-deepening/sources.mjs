/**
 * What this package changes, with the vendor quote behind every fact.
 * No verdict is written here: generate.mjs gets each one from computeVerdict() in
 * backend/src/rules.ts. The state each card must be in first is in before.json.
 */
export const PACKAGE_ID = "dev-catalog-deepening-2026-12-27";
/** The day every page in evidence/ was read (UTC). */
export const CHECKED = "2026-12-27";
export const LAST_CHECKED_AT = "2026-12-27T11:30:00.000Z";

/** One or more word-for-word quotes, each from a file in evidence/. */
const quote = (...parts) => parts.map(([file, text]) => ({ file, text }));
const NOT_TRAINED = {
  trains_on_user_data: false,
  opt_out_available: false,
  opt_out_method: "Not applicable (does not train by default)",
  opt_out_url: null,
  opt_out_available_on: "not_applicable",
  business_plan_differs: "unclear",
  business_plan_note: null,
};
const NO_OPT_OUT = { trains_on_user_data: true, opt_out_available: false, opt_out_method: "None found", opt_out_url: null, opt_out_available_on: "none" };
/** Plan facts for a plan that does not train: the same quote answers both questions. */
const noTraining = (...q) => ({ trains_by_default: ["no", quote(...q)], opt_out_available: ["not_applicable", quote(...q)] });

const REV = ["rev-terms", "If you subscribe to any of Rev’s speech-to-text services, your Customer Content will be analyzed by our ASR models and other Rev artificial intelligence models and may be used for continuous training of those models."];
const HARVEY = ["harvey-platform-agreement", "Harvey will not train any AI models using Your Content or Customer Data."];
const INVIDEO = ["invideo-privacy", "We and our Affiliates may use your User Data (as defined in our Terms of Service) to research, train, fine-tune, evaluate and otherwise develop and improve artificial intelligence and machine-learning models"];
const INVIDEO_EEA = ["invideo-privacy", "If you are in the European Economic Area or the United Kingdom, we use your User Data for these purposes only if you have turned on model training in your privacy settings."];
const INVIDEO_OUT = ["invideo-privacy", "Everywhere else, you can stop these uses at any time by turning off model training in your privacy settings, or by deleting your account."];
const INVIDEO_BUSINESS = ["invideo-privacy", "We do not use User Data from Business or Enterprise plans for these purposes unless the workspace owner has consented."];
const INVIDEO_METHOD = "Turn off model training in privacy settings. Already off by default in the EEA and UK";
const SYNTHESIA = ["synthesia-ai-governance", "Synthesia does not use customer data, including inputs or outputs, to pre-train its AI components and any processing of customer data that requires, or results in, the fine-tuning of AI components is based on the written instructions of customers"];
const SYNTHESIA_TERMS = ["synthesia-customer-terms", "not use or process Customer Data for any purpose without Customer’s prior written instructions"];
const DUST = ["dust-security", "Your data is never used to train models."];
const DUST_DOCS = ["dust-docs-user-data", "Dust doesn't use your prompts or company data to train models."];
const DUST_REGION = ["dust-docs-region", "Dust hosts each workspace in one region: **US** or **EU**. You choose the region when you create the workspace."];
const REPLIT = ["replit-model-improvement", "We use content you provide, including your prompts, instructions, context, and responses generated for you, to help develop and improve our models and AI features."];
const REPLIT_PRO = ["replit-model-improvement", "This control is available to Pro users."];
const REPLIT_OUT = ["replit-model-improvement", "Pro users can opt out from their content being used to develop and improve our models."];
const REPLIT_ENTERPRISE = ["replit-model-improvement", "For Enterprise users, Replit does not use customer content to train its models."];
const SUPABASE = ["supabase-terms", "To the extent Supabase utilizes artificial intelligence to provide features to Customer via the Services, and in Supabase's provision of the AI Tools, Supabase will not use, nor allow any third-party to use, Customer Data, Customer's AI Input, or any AI Output to train, fine-tune, or otherwise improve any artificial intelligence or machine learning model, without Customer's prior written consent."];
const SUPABASE_DPA = ["supabase-terms", "The Parties agree to comply with the Data Processing Addendum, which is incorporated into this Agreement, except that it does not apply to Customer's use of any free tier of the Turso Services"];
const SUPABASE_REGION = ["supabase-regions", "The region you choose also determines where your primary project data is stored."];
const SUPABASE_EU = ["supabase-regions", "Central EU (Frankfurt) eu-central-1"];
const COHERE = ["cohere-privacy", "Analyzing usage patterns and using Trial or Research User Inputs/Outputs to improve the performance and safety of our AI models."];
const COHERE_TRIAL = ["cohere-privacy", "We may use this input and output data to conduct research and development. This includes analyzing usage trends and using inputs/outputs to improve the performance and safety of Cohere Products."];
const COHERE_OUT = ["cohere-data-commitments", "You can opt out from your prompts and generations being used to train Cohere models in your dashboard settings at any time."];
const COHERE_TOGGLE = ["cohere-data-commitments", "select “Data Controls” under your Settings in the left hand menu bar of the Cohere Platform. Adjust the toggle to ‘Off’ to opt out."];
const COHERE_LICENCE = ["cohere-saas-agreement", "TO IMPROVE AND ENHANCE THE SERVICES, COHERE PRODUCTS AND COHERE’S OTHER OFFERINGS."];
const COHERE_LIMIT = ["cohere-saas-agreement", "WHERE CUSTOMER HAS EXERCISED THE OPTION TO OPT-OUT FROM SUCH TRAINING"];
const COHERE_30 = ["cohere-data-commitments", "We automatically delete logged prompts and generations after 30 days, unless we need it to comply with a legal requirement or customer contract"];
const DATABRICKS_FREE = ["databricks-free-edition-terms", "You grant Databricks a royalty-free, perpetual, irrevocable, and worldwide license that covers any use (including relicensing and redistribution) of Your Content"];
const DATABRICKS_TRAIN = ["databricks-free-edition-terms", "This license allows us to do things such as operate and improve the Free Edition Services and other services, develop new technologies and services, train and improve AI models, market our products and services, and customize the services for you."];
const DATABRICKS_PAID = ["databricks-service-specific-terms", "Databricks shall not use Customer Content, Inputs, or Outputs to train, re-train, or fine-tune GenAI Models that Databricks makes available for use by third parties."];

/** Cards whose verdict changes. */
export const CORRECTIONS = {
  "rev.com": {
    facts: { ...NO_OPT_OUT, business_plan_differs: "unclear", business_plan_note: null },
    evidence: { trains_by_default: quote(REV) },
    sources: ["rev-terms", "rev-privacy"],
    summary: `Rated on the Free plan. Rev's terms (updated 16 December 2026) say: "${REV[1]}" They also say "Customer Content will not be used for any generative AI model training." No opt-out from the speech model training was found in the terms or privacy policy.`,
  },
  "harvey.ai": {
    facts: NOT_TRAINED,
    evidence: { trains_by_default: quote(HARVEY) },
    sources: ["harvey-platform-agreement", "harvey-privacy"],
    summary: `Harvey's platform agreement (updated 9 January 2026) says: "Harvey will not train any AI models using Your Content or Customer Data. Subprocessors will not train any AI models using Your Content or Customer Data." Its privacy policy says it does use "publicly available information (for example, judgments, decisions, public filings, etc.,) to develop, train, and improve our AI platform".`,
  },
  "invideo.io": {
    facts: {
      trains_on_user_data: true,
      opt_out_available: true,
      opt_out_method: INVIDEO_METHOD,
      opt_out_url: "https://invideo.io/privacy-policy/",
      opt_out_available_on: "free",
      business_plan_differs: "yes",
      business_plan_note: "Business and Enterprise plans are not used for training unless the workspace owner consents",
    },
    evidence: {
      trains_by_default: quote(INVIDEO),
      opt_out_method: quote(INVIDEO_EEA, INVIDEO_OUT),
      opt_out_available_on: quote(INVIDEO_OUT, INVIDEO_BUSINESS),
      business_plan_differs: quote(INVIDEO_BUSINESS),
    },
    sources: ["invideo-privacy"],
    summary: `InVideo's privacy policy (effective 19 November 2026) says it and its affiliates "may use your User Data" to "research, train, fine-tune, evaluate and otherwise develop and improve artificial intelligence and machine-learning models". In the EEA and UK this happens "only if you have turned on model training in your privacy settings". "${INVIDEO_OUT[1]}" The choice does not cover training of its safety and moderation systems, or models already trained.`,
  },
  "synthesia.io": {
    facts: NOT_TRAINED,
    evidence: { trains_by_default: quote(SYNTHESIA, SYNTHESIA_TERMS) },
    sources: ["synthesia-ai-governance", "synthesia-customer-terms"],
    summary: `Rated on the free Basic plan. Synthesia's AI governance page says: "${SYNTHESIA[1]}". Its customer terms say it will "${SYNTHESIA_TERMS[1]}". Information about how you use the service may be used to improve it.`,
  },
  "dust.tt": {
    facts: NOT_TRAINED,
    evidence: { trains_by_default: quote(DUST, DUST_DOCS) },
    sources: ["dust-security", "dust-docs-user-data", "dust-platform-privacy"],
    summary: `Dust's security page says: "${DUST[1]}" Its help pages say: "${DUST_DOCS[1]}" Its platform privacy policy lists "machine learning" among its internal development purposes, and says model providers "are prohibited from using any customer and personal data for model training".`,
  },
  "supabase.com": {
    facts: NOT_TRAINED,
    evidence: { trains_by_default: quote(SUPABASE) },
    sources: ["supabase-terms", "supabase-privacy"],
    summary: `Rated on the Free plan. Supabase's Terms of Service, which set no plan limit on this, say: "${SUPABASE[1]}" The privacy notice says queries to its AI tool are collected to improve the service, and does not mention model training.`,
  },
  "cohere.com": {
    facts: {
      trains_on_user_data: true,
      opt_out_available: false,
      opt_out_method: "Paid accounts only: Settings > Data Controls, set the toggle to Off",
      opt_out_url: null,
      opt_out_available_on: "paid",
      business_plan_differs: "yes",
      business_plan_note: "Paid accounts can opt out of training in the dashboard",
    },
    evidence: {
      trains_by_default: quote(COHERE),
      opt_out_method: quote(COHERE_OUT, COHERE_TOGGLE),
      opt_out_available_on: quote(["cohere-data-commitments", "Enterprise customers can access opt out toggle in the Cohere dashboard settings."]),
      business_plan_differs: quote(["cohere-privacy", "Enterprise Users can control how we train on their data"]),
    },
    sources: ["cohere-privacy", "cohere-data-commitments"],
    summary: `Rated on the free trial account. Cohere's privacy policy (last updated 1 May 2026) says of trial users' inputs and outputs: "${COHERE_TRIAL[1]}" Its legal bases table says: "${COHERE[1]}" No opt-out for trial accounts was found. Paid accounts differ: "${COHERE_OUT[1]}"`,
  },
  "databricks.com": {
    facts: { ...NO_OPT_OUT, business_plan_differs: "yes", business_plan_note: "Paid plans: customer content is not used to train generative AI models offered to third parties" },
    evidence: {
      trains_by_default: quote(DATABRICKS_FREE, DATABRICKS_TRAIN),
      business_plan_differs: quote(DATABRICKS_PAID),
    },
    sources: ["databricks-free-edition-terms", "databricks-service-specific-terms", "databricks-mcsa"],
    summary: `Rated on Databricks Free Edition. Its terms grant Databricks a "perpetual, irrevocable, and worldwide license" to your content, and say: "${DATABRICKS_TRAIN[1]}" No opt-out was found in those terms. Paid plans differ. Their terms (last updated 14 July 2026) say: "${DATABRICKS_PAID[1]}"`,
  },
};

CORRECTIONS["replit.com"] = {
  facts: {
    trains_on_user_data: true,
    opt_out_available: false,
    opt_out_method: "Pro plan only: Settings > Personalization, opt out of Model Improvement",
    opt_out_url: "https://replit.com/settings/personalization",
    opt_out_available_on: "paid",
    business_plan_differs: "yes",
    business_plan_note: "Pro users can opt out. Enterprise content is not used to train Replit's models",
  },
  evidence: {
    trains_by_default: quote(REPLIT),
    opt_out_method: quote(["replit-model-improvement", "Go to [Personalization](https://replit.com/settings/personalization) in **Settings**. 2. Opt out of **Model Improvement**."]),
    opt_out_available_on: quote(REPLIT_OUT, REPLIT_PRO),
    business_plan_differs: quote(REPLIT_OUT, REPLIT_ENTERPRISE),
  },
  sources: ["replit-model-improvement"],
  summary: `Rated on the free plan. Replit's model improvement page says: "${REPLIT[1]}" The page names no exception for free accounts. It offers an opt-out, but says: "${REPLIT_PRO[1]}" For Enterprise it says: "${REPLIT_ENTERPRISE[1]}"`,
};

/** New plan rows: [domain, tier, { field: [value, quotes] }]. The first quote's page is the row's source. */
export const NEW_TIERS = [
  ["rev.com", "consumer_free", { trains_by_default: ["yes", quote(REV)] }],
  ["invideo.io", "consumer_free", {
    trains_by_default: ["yes", quote(INVIDEO)],
    opt_out_available: ["yes", quote(INVIDEO_EEA, INVIDEO_OUT)],
    opt_out_method: [INVIDEO_METHOD, quote(INVIDEO_EEA, INVIDEO_OUT)],
  }],
  ["synthesia.io", "consumer_free", noTraining(SYNTHESIA, SYNTHESIA_TERMS)],
  ["dust.tt", "business_team", { ...noTraining(DUST, DUST_DOCS), eu_data_residency: ["yes", quote(DUST_REGION)] }],
  ...["consumer_free", "paid_personal"].map((tier) => ["replit.com", tier, {
    trains_by_default: ["yes", quote(REPLIT)],
    opt_out_available: ["no", quote(REPLIT_OUT, REPLIT_PRO)],
  }]),
  ["supabase.com", "consumer_free", {
    ...noTraining(SUPABASE),
    dpa_available: ["yes", quote(SUPABASE_DPA)],
    eu_data_residency: ["yes", quote(SUPABASE_REGION, SUPABASE_EU)],
  }],
  ["cohere.com", "consumer_free", { trains_by_default: ["yes", quote(COHERE, COHERE_TRIAL)] }],
  ["cohere.com", "business_team", {
    trains_by_default: ["yes", quote(COHERE_LICENCE, COHERE_LIMIT)],
    opt_out_available: ["yes", quote(COHERE_OUT)],
    opt_out_method: ["Cohere dashboard > Settings > Data Controls: set the toggle to Off", quote(COHERE_TOGGLE)],
    zero_data_retention: ["enterprise_only", quote(["cohere-data-commitments", "we only allow ZDR for enterprise customers who can make additional commitments about their usage of the Cohere Services."])],
    retention_days: [30, quote(COHERE_30)],
    retention_note: ["Applies to logged prompts and generations. Legal, contract and abuse exceptions apply, and training data may be kept separately.", quote(COHERE_30, ["cohere-data-commitments", "Data you allow us to use for training purposes may be retained separately in accordance with our agreement with you."])],
    dpa_available: ["yes", quote(["cohere-saas-agreement", "“DPA” means the Cohere Data Processing Addendum available to be reviewed and executed at: https://cohere.com/dpa."])],
    dpa_url: ["https://cohere.com/dpa", quote(["cohere-saas-agreement", "“DPA” means the Cohere Data Processing Addendum available to be reviewed and executed at: https://cohere.com/dpa."])],
  }],
  ["databricks.com", "consumer_free", { trains_by_default: ["yes", quote(DATABRICKS_FREE, DATABRICKS_TRAIN)] }],
  ["databricks.com", "business_team", { dpa_available: ["yes", quote(["databricks-mcsa", "The terms of the DPA are incorporated by reference and shall apply to the processing of Personal Data as described in the DPA."])] }],
  ["coderabbit.ai", "business_team", {
    ...noTraining(["coderabbit-msa", "Neither CodeRabbit nor its Third-Party AI Model Providers use Customer's code to train any AI models."]),
    dpa_available: ["yes", quote(["coderabbit-msa", "The DPA is hereby incorporated into and shall be fully governed by this Agreement."])],
    dpa_url: ["https://www.coderabbit.ai/dpa", quote(["coderabbit-msa", "the Data Protection Addendum available at https://www.coderabbit.ai/dpa (the “DPA”)"])],
  }],
  ["github.com", "business_team", {
    ...noTraining(
      ["github-copilot-terms", "Except as detailed below, Prompts are transmitted only to generate Suggestions in real-time, are deleted once Suggestions are generated, and are not used for any other purpose."],
      ["github-copilot", "for Individual subscribers only: GitHub may use Copilot interaction data — including prompts (inputs), suggestions (outputs), and code snippets generated during Copilot sessions — to train and improve AI models."],
    ),
    dpa_available: ["yes", quote(["github-copilot-terms", "you agree to the Data Protection Agreement unless your Agreement with GitHub already includes a different data protection agreement."])],
  }],
  ["deepseek.com", "api_sdk", { eu_data_residency: ["no", quote(["deepseek-privacy", "we directly collect, process and store your Personal Data in People's Republic of China."], ["deepseek-privacy", "When you use paid services in our open platform, we collect your payment order and transaction Personal Data"])] }],
  ["e2b.dev", "api_sdk", { dpa_available: ["yes", quote(["e2b-security", "For GDPR, a Data Processing Addendum is available; request the template from the Trust Center, or email trust@e2b.dev for a signed copy."])] }],
  ["portkey.ai", "api_sdk", {
    dpa_available: ["yes", quote(["portkey-dpa", "BY ACCEPTING THIS DATA PROCESSING ADDENDUM OR ACCESSING OR USING THE SERVICE, YOU ARE AGREEING TO THE TERMS AND CONDITIONS OF THIS DATA PROCESSING ADDENDUM."])],
    dpa_url: ["https://portkey.ai/dpa", quote(["portkey-dpa", "BY ACCEPTING THIS DATA PROCESSING ADDENDUM OR ACCESSING OR USING THE SERVICE, YOU ARE AGREEING TO THE TERMS AND CONDITIONS OF THIS DATA PROCESSING ADDENDUM."])],
  }],
  ...["consumer_free", "business_team"].map((tier) => ["arize.com", tier, {
    eu_data_residency: ["yes", quote(["arize-regions", "Your account is provisioned in one of these regions and its data stays there"], ["arize-regions", "Arize AX runs in the United States, the European Union, and Canada."], ["arize-pricing", "Data region US or EU or CA US or EU or CA US or EU or CA"])],
  }]),
  ["qodo.ai", "business_team", { dpa_available: ["enterprise_only", quote(["qodo-pricing", "Everything in Pro Team On-prem/air-gapped Gerrit support BYOK (bring your own LLM keys) Audit logs Priority support/SLA Dedicated CSM MSA/DPA"])] }],
  ["datadoghq.com", "business_team", {
    dpa_available: ["yes", quote(["datadog-msa", "The Parties agree to comply with the Data Processing Addendum, which is incorporated into this Agreement."])],
    dpa_url: ["https://www.datadoghq.com/legal/data-processing-addendum/", quote(["datadog-dpa", "This Data Processing Addendum with its appendices (together, this “DPA”) is incorporated into the Subscription Agreement"])],
    eu_data_residency: ["yes", quote(["datadog-sites", "Each site is completely independent, and you cannot share data across sites. Each site gives you benefits (for example, government security regulations) or allows you to store your data in specific locations around the world."], ["datadog-sites", "EU1 https://app.datadoghq.eu datadoghq.eu EU (Germany)"])],
  }],
  ["snowflake.com", "business_team", { eu_data_residency: ["yes", quote(["snowflake-regions", "These regions are supported for organizations that prefer or require their data to be stored in the European Union (EU), United Kingdom (UK), Middle East, or Africa."], ["snowflake-regions", "eu-central-1 EU (Frankfurt)"])] }],
];

const ELEVEN_ENTERPRISE = ["elevenlabs-data-residency", "Data residency is an Enterprise feature."];
const ELEVEN_US = ["elevenlabs-data-residency", "As a standard, ElevenLabs’ customer data is hosted/stored in the U.S., however ElevenLabs has released additional storage locations in the EU, India, and Singapore."];
const DEEPSEEK_CHINA = ["deepseek-privacy", "we directly collect, process and store your Personal Data in People's Republic of China."];

/** Gaps filled in rows that already exist. Every field listed must be `unclear` or empty before apply. */
export const FILLED_TIERS = [
  ...["consumer_free", "paid_personal"].map((tier) => ["elevenlabs.io", tier, { eu_data_residency: ["no", quote(ELEVEN_ENTERPRISE, ELEVEN_US)] }]),
  ...["business_team", "api_sdk"].map((tier) => ["elevenlabs.io", tier, { eu_data_residency: ["enterprise_only", quote(ELEVEN_ENTERPRISE, ELEVEN_US)] }]),
  ["supabase.com", "paid_personal", { dpa_available: ["yes", quote(SUPABASE_DPA)], eu_data_residency: ["yes", quote(SUPABASE_REGION, SUPABASE_EU)] }],
  ["supabase.com", "business_team", { eu_data_residency: ["yes", quote(SUPABASE_REGION, SUPABASE_EU)] }],
  ["deepseek.com", "consumer_free", { eu_data_residency: ["no", quote(DEEPSEEK_CHINA)] }],
  ["huggingface.co", "business_team", { dpa_available: ["enterprise_only", quote(["huggingface-security", "Hugging Face can also offer Business Associate Addendums or GDPR data processing agreements through an Enterprise Plan."])] }],
  ["firecrawl.dev", "api_sdk", { dpa_available: ["yes", quote(["firecrawl-pricing", "This contract covers how we process data for you, and we countersign one on a paid plan."], ["firecrawl-security", "Enterprise customers can sign a Data Processing Agreement and custom MSAs"])] }],
];

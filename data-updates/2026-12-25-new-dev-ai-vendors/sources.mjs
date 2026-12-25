/**
 * Single source of truth for this package. generate.mjs turns it into SQL.
 *
 * - Every quote comes from the vendor's own live page. The paragraph it sits in is in
 *   evidence/, and generate.mjs refuses to run if a quote is not there word for word.
 * - Nothing here states a verdict. `trains` and `optOut` are facts; computeVerdict() in
 *   backend/src/rules.ts turns them into compliance_status.
 * - `trains: null` means the pages read do not settle it. Those tools get no structured
 *   policy facts, which is how the catalogue treats every "Policy unclear" card.
 */
export const PACKAGE_ID = "new-dev-ai-vendors-2026-12-25";

const claim = (value, page, ...quote) => ({ value, page, quote });
const noTraining = (page, ...quote) => ({
  trains_by_default: claim("no", page, ...quote),
  opt_out_available: claim("not_applicable", page, ...quote),
});

const GROQ_NO = "Groq is not permitted to use Inputs or Outputs for training or fine-tuning any AI Model Services or other models, unless explicitly granted permission or instructed by Customer.";
const GROQ_LOGS = "These logs are retained for up to 30 days, unless legally required to retain longer.";
const GROQ_ZDR = "All customers may enable Zero Data Retention (ZDR) in Data Controls settings.";
const groq = {
  ...noTraining("groq-services-agreement", GROQ_NO),
  zero_data_retention: claim("yes", "groq-your-data", GROQ_ZDR),
  retention_note: claim("Not retained by default. Reliability and abuse logs up to 30 days; batch files 30 days", "groq-your-data",
    "By default, Groq does not retain customer data for inference requests.", GROQ_LOGS,
    "Input and output files retained for 30 days unless deleted earlier by the customer."),
  dpa_available: claim("yes", "groq-services-agreement", "Groq will only access, use, and otherwise process any Personal Data contained in the Customer Data in accordance with the DPA"),
  dpa_url: claim("https://console.groq.com/docs/legal/customer-data-processing-addendum", "groq-services-agreement", "the then current addendum to this Agreement published at https://console.groq.com/docs/legal/customer-data-processing-addendum"),
  eu_data_residency: claim("no", "groq-your-data", "All customer data is retained in Google Cloud Platform (GCP) buckets located in the United States."),
};

const TOGETHER_NO = "We do not use any data collected from you to train our models without your explicit opt-in and consent.";
const TOGETHER_ZDR = "New organizations start with zero data retention (ZDR) on, so Together doesn’t store your prompts and model responses.";

const FIREWORKS_NO = "We do not use your prompts, training data, or API inputs to train or improve our AI models without your explicit opt-in.";
const FIREWORKS_ZDR = "Fireworks does not log or store prompt or generation data for open models, without explicit user opt-in.";
const FIREWORKS_30 = "Stored conversation data is kept for up to 30 days and is automatically deleted no later than that.";

const OR_ZDR = claim("yes", "openrouter-provider-logging", "You can enforce Zero Data Retention (ZDR) routing in your privacy settings, in guardrails, or per request with provider.zdr: true.");
const OR_REGION = "On the Business and Enterprise plans, OpenRouter supports in-region routing in the EU and US.";
const orDpa = (...quote) => claim("yes", "openrouter-pricing", ...quote);

const HF_REGION = "For non-Team or Enterprise users, repositories are always stored in the US.";

const trainsYes = (page, trainQuote, optPage, optQuote, method, url) => ({
  trains_by_default: claim("yes", page, trainQuote),
  opt_out_available: claim("yes", optPage, optQuote),
  opt_out_method: claim(method, optPage, optQuote),
  opt_out_url: claim(url, optPage, optQuote),
});
const optOutFacts = (t, available) => ({
  trains_by_default: t.trains_by_default, opt_out_method: t.opt_out_method, opt_out_url: t.opt_out_url,
  opt_out_available_on: { ...t.opt_out_method, value: available },
});

const DG_OPT = "Add mip_opt_out=true as a query parameter of all API requests that you want to be excluded from the Model Improvement Program.";
const DG_DROP = "Data from opted-out requests is retained only for the duration necessary to process the request.";
const DEEPGRAM = trainsYes("deepgram-privacy", "We may use your Content to train and improve our models.", "deepgram-mip", DG_OPT,
  "Add mip_opt_out=true to every API request", "https://developers.deepgram.com/docs/the-deepgram-model-improvement-partnership-program");

const AAI_TRAIN = "to train AssemblyAI’s artificial intelligence and machine learning models";
const AAI_FREE = "Free users do not have the ability to opt out of the model improvement program.";
const AAI_PAID = "Paid customers can opt out self-serve, at no additional cost, from the Data Controls page in the AssemblyAI dashboard.";
const AAI_ZDR = "If you are opted out of model training, we offer zero data retention of audio and transcripts for our Streaming product.";
const ASSEMBLY = trainsYes("assemblyai-terms", AAI_TRAIN, "assemblyai-opt-out", AAI_PAID,
  "Owner or Admin turns on the opt-out on the Data Controls page of the dashboard (paid accounts only)", "https://www.assemblyai.com/docs/faq/how-to-opt-out-of-data-sharing-for-our-model-improvement-program");

const LC_NO = "We do not use data that customers process or store in the LangSmith Platform to train or fine-tune our AI models unless the customer opts in through the LangSmith Platform.";
const LC_DPA = claim("yes", "langchain-standard-terms", "it will be governed by the Standard Data Processing Addendum located at langchain.com/standard-dpa");
const LC_KEEP = claim("Traces: 14 days (base) or 180 days (extended)", "langchain-pricing", "Base traces have a shorter retention period of 14 days. Extended traces have a longer retention period of 180 days.");
const langsmith = { ...noTraining("langchain-privacy", LC_NO), dpa_available: LC_DPA, retention_note: LC_KEEP };

const CB_NO = "For clarity, the foregoing does not grant Cerebras the right to use Service Content for the purpose of training or fine-tuning models.";
const CB_ZDR = "We do not retain inputs and outputs associated with our training, inference and chatbot Services.";

const MODAL_NO = "Modal will not, except with Customer's prior written consent: (i) train any AI model using Customer Data";
const MODAL_ZDR = "Servers, Endpoints, and Model APIs have zero data retention.";

const CA_OPT = "You may request that we not use certain categories of Your Content to train our Models by completing this online form.";
const CARTESIA = trainsYes("cartesia-terms", "Inputs, Outputs, and user interactions with the Services may be used by Cartesia to train, enhance, evolve and improve its machine learning and artificial intelligence models and algorithms",
  "cartesia-terms", CA_OPT, "Complete Cartesia's online training opt-out form", "https://www.cartesia.ai/legal/terms");

const VO_OPT = "You will need to have a payment method on file to opt-out.";
const VOYAGE = trainsYes("voyage-terms", "to train, improve, and otherwise further develop the Service (such as by training the artificial intelligence models we use)", "voyage-terms", VO_OPT,
  "Dashboard > Terms of Service > scroll to the bottom and switch the toggle (admin, with a payment method on file)", "https://docs.voyageai.com/docs/faq");
const VO_ZDR = "customers can opt-out from Voyage storing and using their data for future model training so that there is a zero-day retention of the data.";

const BFL_OPT = "you may opt out of Company using your Input and Output to train our Flux models by contacting us at legal@blackforestlabs.ai.";
const BFL = trainsYes("bfl-terms", "to provide, develop, train and improve our technologies, products and services, including the Services", "bfl-terms", BFL_OPT,
  "Email legal@blackforestlabs.ai asking to opt out of training", "https://bfl.ai/legal/terms-of-service");

const WB_DPA = claim("yes", "wandb-terms", "With respect to any Customer Data that constitutes Personal Data (as such term is defined in the DPA), the parties will comply with the DPA.");
const WB_URL = claim("https://wandb.ai/site/dpa", "wandb-terms", "W&B’s Data Processing Addendum located at: https://wandb.ai/site/dpa");

const LF_NO = "Langfuse does not train or fine-tune ML/LLM models on customer data.";
const langfuse = {
  ...noTraining("langfuse-privacy-faq", LF_NO),
  eu_data_residency: claim("yes", "langfuse-pricing", "Langfuse Cloud is hosted on AWS and data is stored in the US, EU, or Japan depending on your selection."),
  dpa_available: claim("yes", "langfuse-security", "You can enter into a DPA with Langfuse."),
  retention_note: claim("Not deleted automatically unless you set a retention policy; plans only limit how far back you can view", "langfuse-retention", "Without a retention policy, Langfuse does not automatically delete event data (Traces, Observations, Scores, and Media Assets)."),
};

const HE_EU = claim("yes", "helicone-data-security", "Choose between EU and US regions to meet your data residency and compliance requirements.");
const heliconeKeep = (value) => claim(value, "helicone-pricing", "Retention 7 days 1 month 3 months Forever");

export const TOOLS = [
  {
    name: "Groq", domain: "groq.com", checkedAt: "2026-12-25T07:52:00.000Z",
    trains: false, optOut: false, gdpr: null,
    retention: "Not retained by default; reliability and abuse logs up to 30 days",
    pages: ["groq-services-agreement", "groq-your-data"],
    summary: `Rated on GroqCloud, whose agreement says it is "not for consumer use". Groq's Services Agreement (last modified June 22, 2026) says: "${GROQ_NO}" Inference data is not kept by default, but may be logged for up to 30 days for reliability or abuse checks. Beta services can have different terms.`,
    facts: {
      trains_by_default: claim("no", "groq-services-agreement", GROQ_NO),
      retention_period: claim("Up to 30 days for reliability and abuse logs", "groq-your-data", GROQ_LOGS),
      retention_days: claim(30, "groq-your-data", GROQ_LOGS),
      zero_data_retention_offered: claim("yes", "groq-your-data", GROQ_ZDR),
    },
    tiers: { api_sdk: groq, business_team: groq },
  },
  {
    name: "Together AI", domain: "together.ai", checkedAt: "2026-12-25T07:52:00.000Z",
    trains: false, optOut: false, gdpr: null, retention: "Zero data retention on by default for new organizations",
    pages: ["together-privacy", "together-data-settings"],
    summary: `Rated on a standard account. Together AI's privacy policy (updated December 21, 2026) says: "${TOGETHER_NO}" Its docs list model training as off by default. If an admin turns on prompt storage, Together "may use them for product improvements". Models served by other providers follow those providers' policies.`,
    facts: {
      trains_by_default: claim("no", "together-privacy", TOGETHER_NO),
      zero_data_retention_offered: claim("yes", "together-data-settings", TOGETHER_ZDR),
    },
    tiers: {
      api_sdk: {
        ...noTraining("together-data-settings", "Using your prompts and responses to train models requires a separate opt-in, which is off by default.", "They apply to every request sent with your organization’s API keys, regardless of which member sends it."),
        zero_data_retention: claim("yes", "together-data-settings", TOGETHER_ZDR),
      },
    },
  },
  {
    name: "Fireworks AI", domain: "fireworks.ai", checkedAt: "2026-12-25T07:52:00.000Z",
    trains: false, optOut: false, gdpr: true, retention: "Open-model prompts and outputs not stored by default; Responses API up to 30 days",
    pages: ["fireworks-privacy", "fireworks-data-handling"],
    summary: `Rated on a standard account. Fireworks AI's privacy notice (last modified 16 September 2026) says: "${FIREWORKS_NO}" Its docs say prompts and outputs for open models are not stored without opt-in. The Responses API is an exception: it stores conversations for up to 30 days unless you set store=False.`,
    facts: {
      trains_by_default: claim("no", "fireworks-privacy", FIREWORKS_NO),
      retention_period: claim("Responses API: up to 30 days by default", "fireworks-data-handling", FIREWORKS_30),
      retention_days: claim(30, "fireworks-data-handling", FIREWORKS_30),
      zero_data_retention_offered: claim("yes", "fireworks-data-handling", FIREWORKS_ZDR),
    },
    tiers: {
      api_sdk: {
        ...noTraining("fireworks-privacy", FIREWORKS_NO),
        zero_data_retention: claim("yes", "fireworks-data-handling", FIREWORKS_ZDR),
        retention_note: claim("Open-model inference not stored; Responses API up to 30 days unless store=False", "fireworks-data-handling", FIREWORKS_ZDR, FIREWORKS_30),
      },
    },
  },
  {
    name: "OpenRouter", domain: "openrouter.ai", checkedAt: "2026-12-25T07:52:00.000Z",
    trains: null, optOut: null, gdpr: true, retention: null,
    pages: ["openrouter-privacy", "openrouter-provider-logging", "openrouter-pricing"],
    summary: "Rated on the Free plan. Policy unclear: it depends on which model provider handles your request. OpenRouter's privacy policy (last updated December 2, 2026) says \"OpenRouter does not use your Inputs or Outputs for model training\", but also that \"Some Model Providers may use your Inputs and Outputs for model training or improvement.\" An account setting can block providers that train; the pages read do not say how it is set by default.",
    clauses: [["openrouter-privacy", "OpenRouter does not use your Inputs or Outputs for model training"], ["openrouter-privacy", "Some Model Providers may use your Inputs and Outputs for model training or improvement."]],
    tiers: {
      consumer_free: { dpa_available: orDpa("DPA Free Via Terms of Service"), eu_data_residency: claim("no", "openrouter-pricing", "EU in-region routing Learn more → Free No") },
      paid_personal: { dpa_available: orDpa("DPA Free Via Terms of Service Standard Via Terms of Service"), eu_data_residency: claim("no", "openrouter-pricing", "EU in-region routing Learn more → Free No Standard No"), zero_data_retention: OR_ZDR },
      business_team: { dpa_available: orDpa("Business Via Terms of Service, signed copy on request"), eu_data_residency: claim("yes", "openrouter-provider-logging", OR_REGION, "its prompts and completions are processed within that region and do not leave it."), zero_data_retention: OR_ZDR },
      api_sdk: { zero_data_retention: OR_ZDR },
    },
  },
  {
    name: "Hugging Face", domain: "huggingface.co", checkedAt: "2026-12-25T07:52:00.000Z",
    trains: null, optOut: null, gdpr: true, retention: null,
    pages: ["huggingface-privacy", "huggingface-terms", "huggingface-inference-providers", "huggingface-storage-regions"],
    summary: "Rated on a free Hub account. Policy unclear: neither the privacy policy (effective March 28, 2023) nor the terms (effective September 15, 2022) says whether private content on the Hub is used to train models. The terms say Hugging Face \"may aggregate, anonymize, or otherwise learn from data relating to your use of the Services\". Its Inference Providers docs are clearer: \"Hugging Face does not store any user data for training purposes.\"",
    clauses: [["huggingface-terms", "may aggregate, anonymize, or otherwise learn from data relating to your use of the Services"], ["huggingface-inference-providers", "Hugging Face does not store any user data for training purposes."]],
    tiers: {
      consumer_free: { eu_data_residency: claim("no", "huggingface-storage-regions", HF_REGION) },
      paid_personal: { eu_data_residency: claim("no", "huggingface-storage-regions", HF_REGION) },
      business_team: { eu_data_residency: claim("yes", "huggingface-storage-regions", "This feature is part of the Team & Enterprise plans.", "datasets, models, buckets and inference endpoints all stored in EU data centers.") },
      api_sdk: {
        ...noTraining("huggingface-inference-providers", "Hugging Face does not store any user data for training purposes.", "We do not store the request body or response when routing requests through Hugging Face."),
        retention_note: claim("Request and response bodies not stored; debugging logs up to 30 days", "huggingface-inference-providers", "Logs are kept for debugging purposes for up to 30 days, but no user data or tokens are stored."),
      },
    },
  },
  {
    name: "Replicate", domain: "replicate.com", checkedAt: "2026-12-25T07:52:00.000Z",
    trains: null, optOut: null, gdpr: null, retention: "API predictions deleted after an hour by default; web predictions kept indefinitely",
    pages: ["replicate-terms", "replicate-privacy", "replicate-data-retention"],
    summary: "Rated on a standard account. Policy unclear: neither the terms nor the privacy policy (last updated April 1, 2026) says whether Replicate trains its own models on your inputs and outputs. The terms license your data to \"train and generate Customer Derivative Models\", meaning the ones you fine-tune, and to compile \"aggregated and anonymized\" usage data. API predictions are deleted after an hour by default; web ones are \"kept indefinitely\".",
    clauses: [["replicate-terms", "train and generate Customer Derivative Models"], ["replicate-terms", "aggregated and anonymized"], ["replicate-data-retention", "kept indefinitely"]],
    tiers: {
      api_sdk: { retention_note: claim("Inputs, outputs, files and logs deleted after an hour by default", "replicate-data-retention", "For predictions created through the API, all input parameters, output values, output files, and logs are automatically removed after an hour, by default.") },
    },
  },
  {
    name: "Deepgram", domain: "deepgram.com", checkedAt: "2026-12-25T07:59:00.000Z",
    trains: true, optOut: true, gdpr: true, retention: "Opted-out requests kept only as long as needed to process them",
    pages: ["deepgram-privacy", "deepgram-mip", "deepgram-pricing"],
    summary: "Rated on a standard API account. Deepgram's privacy notice (updated November 5, 2026) says: \"We may use your Content to train and improve our models.\" You can opt out, but only one request at a time: its docs say to add mip_opt_out=true to \"all API requests that you want to be excluded\". Saga app users opt out in settings.",
    facts: optOutFacts(DEEPGRAM, "free"),
    tiers: {
      api_sdk: {
        ...DEEPGRAM,
        retention_note: claim("Opted-out requests kept only while processed", "deepgram-mip", DG_DROP),
        dpa_available: claim("yes", "deepgram-privacy", "We enter into data processing agreements with our customers"),
        eu_data_residency: claim("yes", "deepgram-pricing", "We offer a dedicated EU endpoint to ensure data processing stays within the European Union (api.eu.deepgram.com)."),
      },
    },
  },
  {
    name: "AssemblyAI", domain: "assemblyai.com", checkedAt: "2026-12-25T07:59:00.000Z",
    trains: true, optOut: false, gdpr: true, retention: null,
    pages: ["assemblyai-terms", "assemblyai-opt-out", "assemblyai-retention"],
    summary: `Rated on a Free account. AssemblyAI's terms (last modified December 22, 2026) let it use customer data "${AAI_TRAIN}". Its docs say: "${AAI_FREE}" Paid customers can opt out in the dashboard at no extra cost, and customers who have signed a BAA (a healthcare data agreement) are opted out automatically. Files sent to its European servers are not used for training.`,
    facts: { ...optOutFacts(ASSEMBLY, "paid"), zero_data_retention_offered: claim("yes", "assemblyai-retention", AAI_ZDR) },
    tiers: {
      consumer_free: {
        trains_by_default: claim("yes", "assemblyai-terms", AAI_TRAIN),
        opt_out_available: claim("no", "assemblyai-opt-out", AAI_FREE),
      },
      api_sdk: {
        ...ASSEMBLY,
        zero_data_retention: claim("yes", "assemblyai-retention", AAI_ZDR),
        dpa_available: claim("yes", "assemblyai-dpa", "This Data Processing Addendum (“DPA”) supplements the Terms of Service"),
      },
    },
  },
  {
    name: "Pinecone", domain: "pinecone.io", checkedAt: "2026-12-25T07:59:00.000Z",
    trains: null, optOut: null, gdpr: true, retention: null,
    pages: ["pinecone-agreement", "pinecone-security", "pinecone-privacy"],
    summary: "Rated on a standard account. Policy unclear: none of the pages read says whether customer data trains AI models. The customer agreement (dated 2026-02-23) lets Pinecone use customer data to \"provide, maintain, operate, improve, and support Services used by Customer\". Its security page says your data \"is only used for servicing API calls\". Usage data, which includes end-user queries, can also be used to develop future products.",
    clauses: [["pinecone-agreement", "provide, maintain, operate, improve, and support Services used by Customer"], ["pinecone-security", "is only used for servicing API calls"]],
    tiers: {
      api_sdk: {
        dpa_available: claim("yes", "pinecone-agreement", "The terms of the DPA are hereby incorporated by reference into this Agreement"),
        dpa_url: claim("https://www.pinecone.io/legal/data-processing-addendum/", "pinecone-agreement", "“DPA” means Pinecone’s Data Processing Addendum, made available at https://www.pinecone.io/legal/data-processing-addendum/."),
      },
    },
  },
  {
    name: "LangChain (LangSmith)", domain: "langchain.com", checkedAt: "2026-12-25T07:59:00.000Z",
    trains: false, optOut: false, gdpr: true, retention: "Traces kept 14 days (base) or 180 days (extended)",
    pages: ["langchain-privacy", "langchain-standard-terms", "langchain-enterprise-terms", "langchain-pricing"],
    summary: `Rated on LangSmith, the hosted platform, not the open-source libraries. LangChain's privacy policy (updated December 3, 2026) says: "${LC_NO}" The standard terms do let it use customer data to "improve and enhance the LangSmith Platform".`,
    facts: {
      trains_by_default: claim("no", "langchain-privacy", LC_NO),
      retention_period: claim("Base traces 14 days; extended traces 180 days", "langchain-pricing", ...LC_KEEP.quote),
      business_plan_differs: claim("yes", "langchain-enterprise-terms", "LangChain agrees that it will not use Customer Data to train on, develop, or otherwise improve its products, including any large language models."),
      business_plan_note: claim("Enterprise terms rule out training with no opt-in exception", "langchain-enterprise-terms", "LangChain agrees that it will not use Customer Data to train on, develop, or otherwise improve its products, including any large language models."),
    },
    tiers: { consumer_free: langsmith, business_team: langsmith },
  },
  {
    name: "Cerebras", domain: "cerebras.ai", checkedAt: "2026-12-25T07:59:00.000Z",
    trains: false, optOut: false, gdpr: null, retention: "Inputs and outputs not retained",
    pages: ["cerebras-terms", "cerebras-privacy"],
    summary: `Rated on the standard terms (effective August 27, 2024), which cover the API and chatbot. After allowing use of your content to run the service, they say: "${CB_NO}" The privacy policy says: "${CB_ZDR}"`,
    facts: {
      trains_by_default: claim("no", "cerebras-terms", CB_NO),
      retention_period: claim("Inputs and outputs not retained", "cerebras-privacy", CB_ZDR),
      zero_data_retention_offered: claim("yes", "cerebras-privacy", CB_ZDR),
    },
    tiers: { api_sdk: { ...noTraining("cerebras-terms", CB_NO), zero_data_retention: claim("yes", "cerebras-privacy", CB_ZDR) } },
  },
  {
    name: "Modal", domain: "modal.com", checkedAt: "2026-12-25T07:59:00.000Z",
    trains: false, optOut: false, gdpr: true, retention: "Varies by product; no retention for Servers, Endpoints and Model APIs",
    pages: ["modal-terms", "modal-security"],
    summary: `Rated on the standard terms (effective May 2026), which say: "${MODAL_NO}". Modal's docs say: "${MODAL_ZDR}" Other products keep data for set periods, and files you store stay until you delete them.`,
    facts: {
      trains_by_default: claim("no", "modal-terms", MODAL_NO),
      zero_data_retention_offered: claim("yes", "modal-security", MODAL_ZDR),
    },
    tiers: {
      api_sdk: {
        ...noTraining("modal-terms", MODAL_NO),
        zero_data_retention: claim("yes", "modal-security", MODAL_ZDR),
        dpa_available: claim("yes", "modal-terms", "Modal's Data Processing Addendum attached as Exhibit A, which is incorporated herein by reference"),
        dpa_url: claim("https://modal.com/legal/terms", "modal-terms", "Modal's Data Processing Addendum attached as Exhibit A, which is incorporated herein by reference"),
      },
    },
  },
  {
    name: "Cartesia", domain: "cartesia.ai", checkedAt: "2026-12-25T07:59:00.000Z",
    trains: true, optOut: true, gdpr: null, retention: null,
    pages: ["cartesia-terms", "cartesia-privacy", "cartesia-pricing"],
    summary: "Rated on the standard terms (last revised June 14, 2024). Unless agreed otherwise, inputs and outputs \"may be used by Cartesia to train, enhance, evolve and improve\" its AI models. You can ask it not to use \"certain categories\" of your content by completing an online form. That covers future training only, not anything already used.",
    facts: optOutFacts(CARTESIA, "free"),
    tiers: {
      consumer_free: CARTESIA, paid_personal: CARTESIA,
      business_team: { dpa_available: claim("enterprise_only", "cartesia-pricing", "Everything in Scale, plus Custom concurrency limits DPAs and BAAs for compliance") },
      api_sdk: CARTESIA,
    },
  },
  {
    name: "Voyage AI", domain: "voyageai.com", checkedAt: "2026-12-25T07:59:00.000Z",
    trains: true, optOut: true, gdpr: null, retention: "No retention after opting out",
    pages: ["voyage-terms", "voyage-faq", "voyage-privacy"],
    summary: "Rated on a standard API account. Unless you opt out, Voyage AI's terms (updated October 29, 2026) let it use your content \"to train, improve, and otherwise further develop the Service\". An admin can opt out in the dashboard, but \"You will need to have a payment method on file to opt-out.\" After that, its docs say content is discarded straight after processing.",
    facts: { ...optOutFacts(VOYAGE, "paid"), zero_data_retention_offered: claim("yes", "voyage-faq", VO_ZDR) },
    tiers: {
      api_sdk: {
        ...VOYAGE,
        zero_data_retention: claim("yes", "voyage-faq", VO_ZDR),
        dpa_available: claim("yes", "voyage-terms", "the terms of the Voyage AI Data Processing Agreement available at https://www.voyageai.com/dpa (the “DPA”) are hereby incorporated into this Agreement"),
        dpa_url: claim("https://www.voyageai.com/dpa", "voyage-terms", "the terms of the Voyage AI Data Processing Agreement available at https://www.voyageai.com/dpa (the “DPA”) are hereby incorporated into this Agreement"),
      },
    },
  },
  {
    name: "Black Forest Labs (FLUX)", domain: "bfl.ai", checkedAt: "2026-12-25T07:59:00.000Z",
    trains: true, optOut: true, gdpr: true, retention: null,
    pages: ["bfl-terms", "bfl-privacy", "bfl-api-terms"],
    summary: "Rated on the Playground terms (last revised August 1, 2026), which license your inputs and outputs to \"train and improve\" its products. They say you may opt out by emailing legal@blackforestlabs.ai. The separate FLUX API terms (August 4, 2026) also allow training but mention no opt-out; the privacy policy gives privacy@blackforestlabs.ai for training objections.",
    facts: optOutFacts(BFL, "free"),
    tiers: {
      api_sdk: { trains_by_default: claim("yes", "bfl-api-terms", "Developer acknowledges that the foregoing means the Company may use Inputs and Outputs to train and improve its artificial intelligence models, algorithms, and related technology, products, and services.") },
    },
  },
  {
    name: "fal", domain: "fal.ai", checkedAt: "2026-12-25T07:59:00.000Z",
    trains: null, optOut: null, gdpr: null, retention: null,
    pages: ["fal-terms", "fal-api-terms", "fal-enterprise"],
    summary: "Rated on a standard self-serve account. Policy unclear: fal's terms (updated September 8, 2026) let it use anonymized or aggregated usage data, which \"may include data based on or derived from Customer Input\", to develop \"AI models\". Its API terms say fal \"will not use Client Content to create, train, develop\" its products, except for models it marks as excluded. It says it never trains on enterprise customers' data.",
    clauses: [["fal-terms", "may include data based on or derived from Customer Input"], ["fal-terms", "to design, develop, and offer Company products, services, and AI models"], ["fal-api-terms", "Company will not use Client Content to create, train, develop (directly or indirectly) Company’s products or services."]],
    tiers: {
      business_team: noTraining("fal-enterprise", "We never train our models on our enterprise customers' data."),
      api_sdk: {
        ...noTraining("fal-api-terms", "Company will not use Client Content to create, train, develop (directly or indirectly) Company’s products or services.", "except for APIs marked as “Pending Enterprise Ready” (or another designation notified by Company to Client in advance) (“Excluded Models”)."),
        dpa_available: claim("yes", "fal-terms", "Company's Data Processing Addendum located at https://fal.ai/legal/data-processing-addendum is incorporated by reference into these Terms of Service."),
        dpa_url: claim("https://fal.ai/legal/data-processing-addendum", "fal-terms", "Company's Data Processing Addendum located at https://fal.ai/legal/data-processing-addendum is incorporated by reference into these Terms of Service."),
      },
    },
  },
  {
    name: "Weights & Biases", domain: "wandb.ai", checkedAt: "2026-12-25T07:59:00.000Z",
    trains: null, optOut: null, gdpr: true, retention: null,
    pages: ["wandb-terms", "wandb-privacy", "wandb-dpa"],
    summary: "Rated on the Free plan. Policy unclear: the terms (last updated December 14, 2026) let W&B use customer data to \"provide and improve the W&B Assets\", to \"develop new product offerings\", and for \"providing and improving AI Features\", but do not say whether that includes training AI models. The privacy policy, now CoreWeave's, does not say either.",
    clauses: [["wandb-terms", "provide and improve the W&B Assets"], ["wandb-terms", "develop new product offerings"], ["wandb-terms", "providing and improving AI Features"]],
    tiers: {
      consumer_free: { dpa_available: WB_DPA, dpa_url: WB_URL },
      paid_personal: { dpa_available: WB_DPA, dpa_url: WB_URL },
      business_team: { dpa_available: WB_DPA, dpa_url: WB_URL },
    },
  },
  {
    name: "Langfuse", domain: "langfuse.com", checkedAt: "2026-12-25T07:59:00.000Z",
    trains: false, optOut: false, gdpr: true, retention: "Kept until you delete it or set a retention policy",
    pages: ["langfuse-privacy-faq", "langfuse-ai-features", "langfuse-security", "langfuse-pricing", "langfuse-retention"],
    summary: `Rated on Langfuse Cloud, not self-hosting. Asked whether customer data trains AI models, its privacy FAQ says: "No. ${LF_NO}" AI features are off until an admin turns them on. If AI data sharing is enabled, Langfuse may keep those inputs and outputs to improve its product.`,
    facts: {
      trains_by_default: claim("no", "langfuse-privacy-faq", LF_NO),
      retention_period: claim("Kept until deleted, unless a retention policy is set", "langfuse-retention", ...langfuse.retention_note.quote),
    },
    tiers: { consumer_free: langfuse, paid_personal: langfuse, business_team: langfuse },
  },
  {
    name: "Helicone", domain: "helicone.ai", checkedAt: "2026-12-25T07:59:00.000Z",
    trains: null, optOut: null, gdpr: true, retention: "Logs kept 7 days on Hobby, 1 month on Pro, 3 months on Team, no limit on Enterprise",
    pages: ["helicone-privacy", "helicone-terms", "helicone-pricing", "helicone-data-security"],
    summary: "Rated on the free Hobby plan. Policy unclear: neither the privacy policy (last updated February 28, 2023) nor the terms (September 17, 2024) says whether your logged prompts and responses train AI models. The privacy policy says \"We use your data to provide and improve Service.\" Logs are kept for 7 days on Hobby, longer on paid plans.",
    clauses: [["helicone-privacy", "We use your data to provide and improve Service."]],
    tiers: {
      consumer_free: { retention_days: heliconeKeep(7), retention_note: heliconeKeep("7 days on Hobby"), eu_data_residency: HE_EU },
      paid_personal: { retention_note: heliconeKeep("1 month on Pro"), eu_data_residency: HE_EU },
      business_team: { retention_note: heliconeKeep("3 months on Team; no limit on Enterprise"), eu_data_residency: HE_EU },
    },
  },
];

/** Asked for, but not in this package, with the reason. Listed in README.md. */
export const LEFT_OUT = [["x.ai", "xAI's site refused every policy page with HTTP 403 on 25 December 2026, so there is nothing to quote."]];

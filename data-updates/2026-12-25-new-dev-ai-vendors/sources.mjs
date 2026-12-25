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
];

/** Asked for, but not in this package. Listed in README.md. */
export const PENDING = ["x.ai", "deepgram.com", "assemblyai.com", "pinecone.io", "langchain.com", "cerebras.ai", "modal.com", "cartesia.ai", "voyageai.com", "bfl.ai", "fal.ai", "wandb.ai", "langfuse.com", "helicone.ai"];

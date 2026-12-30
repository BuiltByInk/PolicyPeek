/**
 * The plan facts this package adds, with the vendor quote behind every one.
 * It only touches tool_tier_facts. No card, verdict or tool_policy_facts row is changed.
 * The state each filled row must be in first is in before.json.
 */
export const PACKAGE_ID = "deepening-batch1-dev-2026-12-29";
/** The day every page in evidence/ was read (UTC). */
export const CHECKED = "2026-12-29";

/** The 30 tools in this batch, in the order they were asked for. */
export const TARGETS = [
  "openai.com", "claude.com", "cursor.com", "github.com", "windsurf.com", "jetbrains.com", "tabnine.com", "sourcegraph.com",
  "augmentcode.com", "coderabbit.ai", "groq.com", "together.ai", "fireworks.ai", "openrouter.ai", "huggingface.co",
  "replicate.com", "deepseek.com", "mistral.ai", "cohere.com", "deepgram.com", "assemblyai.com", "elevenlabs.io",
  "supabase.com", "neon.com", "pinecone.io", "langchain.com", "langfuse.com", "sentry.io", "posthog.com", "linear.app",
];

/** One or more word-for-word quotes, each from a file in evidence/. */
const quote = (...parts) => parts.map(([file, text]) => ({ file, text }));
/** A DPA and its address. The page at that address must be one of the quoted pages. */
const dpa = (url, ...q) => ({ dpa_available: ["yes", quote(...q)], dpa_url: [url, quote(...q)] });
const dpaUrl = (url, ...q) => ({ dpa_url: [url, quote(...q)] });
/** Plan facts for a plan that does not train: the same quote answers both questions. */
const noTraining = (...q) => ({ trains_by_default: ["no", quote(...q)], opt_out_available: ["not_applicable", quote(...q)] });

const OPENAI_30 = ["openai-your-data", "By default, abuse monitoring logs are generated for all API feature usage and retained for up to 30 days, unless longer retention is required by law, or is reasonably necessary to protect our services or any third party from harm."];
const OPENAI_ZDR = ["openai-your-data", "Currently, these controls are subject to prior approval by OpenAI and acceptance of additional requirements."];
const OPENAI_THREADS = ["openai-your-data", "/v1/threads No 30 days Until deleted No No"];

const CLAUDE_DPA = ["claude-dpa", "This Data Processing Addendum (“DPA”) is incorporated into and forms part of the Anthropic Commercial Terms of Service or other agreement between Customer and Anthropic that references this DPA"];
const CLAUDE_30 = ["claude-retention", "For Anthropic API users, we automatically delete inputs and outputs on our backend within 30 days of receipt or generation, except:"];
const CLAUDE_ZDR = ["claude-zdr", "Your Anthropic account team must enable it for each new organization."];
const CLAUDE_TEAMS = ["claude-zdr", "Claude Teams and Claude Enterprise product interfaces: These interfaces are not ZDR-eligible. The one exception is Claude Code on Claude Enterprise, which has its own ZDR offering"];
const CLAUDE_GEO = ["claude-data-residency", "Workspace geo is set when you create a workspace and can’t be changed afterward. Currently, \"us\" is the only available workspace geo."];

const CURSOR_TEAMS = ["cursor-privacy", "For Teams and Enterprise customers, the DPA and privacy and data governance docs describe processor commitments and sub-processor coverage."];
const CURSOR_SOLO = ["cursor-privacy", "If you are on an individual plan, the DPA does not apply; your data handling follows the Privacy Policy."];
const CURSOR_DPA = ["cursor-dpa", "This Data Processing Addendum (“DPA”) governs Anysphere, Inc.’s (“Anysphere” or “Vendor”) processing of Personal Data provided by Customer through the Service, in accordance with the Master Services Agreement between Anysphere and Customer (“Agreement”)."];

const GITHUB_TERMS = ["github-copilot-terms", "you agree to the Data Protection Agreement unless your Agreement with GitHub already includes a different data protection agreement."];
const GITHUB_DPA = ["github-dpa", "This DPA applies to all Online Services except:"];
const GITHUB_PROMPTS = ["github-copilot-terms", "Except as detailed below, Prompts are transmitted only to generate Suggestions in real-time, are deleted once Suggestions are generated, and are not used for any other purpose."];
const GITHUB_CLI = ["github-copilot-terms", "If you use GitHub Copilot tools that operate outside of your code editor, such as Copilot for the Command Line Interface, GitHub Copilot retains your Prompts to those tools to provide the service."];

const WINDSURF_TERMS = ["windsurf-platform-terms", "Cognition's Data Processing Addendum posted at cognition.ai/dpa shall apply."];
const WINDSURF_DPA = ["windsurf-dpa", "This Data Processing Addendum (“DPA”) governs Cognition AI, Inc. (“Licensor”)’s processing of Customer Data that Licensor processes on behalf of and under the instruction of Customer through Licensor’s enterprise or software services as applicable (“Services”)"];
const WINDSURF_KEEP = ["windsurf-security", "Cognition only retains data processed through Devin for the duration of the relationship with a given Customer, unless otherwise specified by the Customers."];

const JETBRAINS_DPA = ["jetbrains-dpa", "By placing an order or requesting a quote, you agree to be bound by this Data Processing Addendum."];

const TABNINE_POLICY = ["tabnine-privacy", "Tabnine has a *no-train-no-retain* policy. This is in place regardless which model is being used."];
const TABNINE_CODE = ["tabnine-privacy", "**Tabnine doesn’t retain any user code beyond the immediate time frame** required for inferencing the model."];

const SOURCEGRAPH_DPA = ["sourcegraph-dpa", "This DPA governs any processing by Provider with regard to Customer, where Provider acts as the Processor and Customer as the Controller under privacy law."];
const SOURCEGRAPH_SCOPE = ["sourcegraph-dpa", "Sourcegraph's Code Intelligence Platform, including any of the products or features listed on any active Customer Order Forms during the Term of this DPA"];

const CODERABBIT_US = ["coderabbit-privacy", "The servers which process your personal data are located in the United States."];

const OPENROUTER_TERMS = ["openrouter-terms", "The DPA is incorporated by reference into, and made a part of, these Terms."];
const OPENROUTER_DPA = ["openrouter-dpa", "This Data Processing Agreement, including its Schedules (the \"DPA\"), forms a part of the Terms of Service or other written or electronic agreement (the \"Agreement\") between OpenRouter, Inc. (\"OpenRouter\") and the individual or entity that accepts or otherwise agrees to the Agreement."];
const OPENROUTER_URL = "https://openrouter.ai/data-processing-agreement";

const MISTRAL_TERMS = ["mistral-commercial-terms", "the Data Processing Agreement available at https://legal.mistral.ai/terms/data-processing-addendum (or such other URL as Mistral AI may provide from time to time) will apply between the Parties."];
const MISTRAL_DPA = ["mistral-dpa", "This Data Processing Addendum (the “Data Processing Addendum” or the “DPA”) forms part of and supplements the Agreement entered into by and between Mistral AI and Customer as of the Effective Date."];
const MISTRAL_URL = "https://legal.mistral.ai/terms/data-processing-addendum/";
const MISTRAL_EU = ["mistral-hosting", "By default, your data is hosted in the European Union."];
const MISTRAL_US = ["mistral-hosting", "You may, however, explicitely use our US API endpoint and in such a case your data is hosted in the United States."];
const MISTRAL_ZDR = ["mistral-zdr", "Zero Data Retention (ZDR) is available only with pay-as-you-go and only for stateless API calls."];
const MISTRAL_REVIEW = ["mistral-zdr", "We will review your request and, at our discretion, approve or deny it."];
const MISTRAL_VIBE_ZDR = ["mistral-zdr", "ZDR is not available for Vibe Work or Chat, regardless of your subscription plan."];
const MISTRAL_TRAIN = ["mistral-opt-out", "Vibe: users are not opted out by default and can opt out at any time in their settings."];
const MISTRAL_METHOD = ["mistral-opt-out", "Under the Privacy section, disable the toggle labelled Allow your interactions to be used to train our models."];

const COHERE_TERMS = ["cohere-saas-agreement", "“DPA” means the Cohere Data Processing Addendum available to be reviewed and executed at: https://cohere.com/dpa."];
const COHERE_DPA = ["cohere-dpa", "This DPA is incorporated into, and is supplemental to the Cohere Commercial SaaS Agreement located at https://cohere.com/saas-agreement"];
const DEEPGRAM_ZDR = ["deepgram-your-data", "Opting out gives you zero data retention: Deepgram does not store your audio, text, transcripts, or synthesized audio after the response is returned."];

const ASSEMBLYAI_AUTO = ["assemblyai-dpa-faq", "As an AssemblyAI customer, you automatically agree to a Data Processing Addendum (DPA) as part of our terms of service."];
const ASSEMBLYAI_DPA = ["assemblyai-dpa", "This Data Processing Addendum (“DPA”) supplements the Terms of Service or other written or digital agreement (the “Agreement”)"];
const ASSEMBLYAI_EU = ["assemblyai-region", "The EU endpoint (api.eu.assemblyai.com) processes your audio and transcript data in the European Union."];
const ASSEMBLYAI_STORE = ["assemblyai-region", "Audio and transcript data will be stored in the endpoint region you select."];

const ELEVEN_DPA = ["elevenlabs-dpa", "This ElevenLabs Data Processing Addendum (“DPA”) forms part of the agreement between the Customer and ElevenLabs that references or otherwise incorporates this DPA."];
const ELEVEN_SELF_SERVE = ["elevenlabs-dpa", "For entities using Self-Serve Services (defined below), references to “Agreement” herein refer to the Terms, and references to “Customer” herein refer to “you” as provided in the Terms."];

const SUPABASE_DPA = ["supabase-dpa", "This Data Processing Addendum (the “DPA”) supplements and forms part of the Supabase Terms of Service available at https://supabase.com/terms"];

const NEON_DPA = ["neon-security", "We offer Data Processing Agreements (DPA) and support compliant cross-border data transfers."];
const NEON_ONE = ["neon-regions", "Each Neon project exists in exactly one region. Your database runs in that region."];
const NEON_EU = ["neon-regions", "AWS Europe (Frankfurt): aws-eu-central-1"];

const LANGCHAIN_DPA = ["langchain-dpa", "This Data Processing Addendum (“DPA”) forms an integral part of the agreement between Customer and LangChain"];
const LANGCHAIN_TERMS = ["langchain-standard-terms", "it will be governed by the Standard Data Processing Addendum located at langchain.com/standard-dpa (\"DPA\") that is incorporated into this Agreement by reference."];
const LANGCHAIN_PLANS = ["langchain-regions-faq", "Yes, you can sign up for supported regional instances on all plans including free plans."];
const LANGCHAIN_EU = ["langchain-regions", "GCP EU GCP europe-west4 (Netherlands) AWS eu-central-1 (Germany)"];

const LANGFUSE_DPA = ["langfuse-dpa", "This Data Processing Addendum (\"DPA\") forms part of and is subject to the agreement, whether written or electronic, between Customer (as defined below) and ClickHouse (as defined below) for the Services"];
const LANGFUSE_SCOPE = ["langfuse-dpa", "For ClickHouse Cloud and Langfuse Cloud, ClickHouse will only host Customer Personal Data in the region(s) offered by ClickHouse and selected by Customer"];

const SENTRY_TRAIN = ["sentry-data-usage", "Access Type Is the underlying data identifiable? Who will this data (or any output) be shared with? Will this data be used for training Sentry models? Will this data be used to train 3rd party models? Non-identifying data No Other Sentry customers* Yes No"];
const SENTRY_DPA = ["sentry-dpa", "This Data Processing Addendum (this “DPA”) is entered into by and between Functional Software, Inc. d/b/a Sentry (“Sentry”, “we”, or “us”) and the party that electronically accepts or otherwise agrees or opts-in to this DPA"];
const SENTRY_EU = ["sentry-storage", "You can choose where to store your data when you’re setting up your Sentry account"];
const SENTRY_FRANKFURT = ["sentry-storage", "European Union (EU) EU Frankfurt, Germany"];
const SENTRY_PLANS = ["sentry-retention", "Data Type Developer Team Business / Enterprise Errors 30 days 90 days 90 days Logs 30 days 30 days 30 days Spans/Transactions 30 days 30 days* 30 days + 13 months sampled* Session Replays 30 days 90 days 90 days Profiles 30 days 30 days 30 days Feedback 30 days 90 days 90 days Crons Check-Ins 30 days 30 days 30 days Uptime 30 days 90 days 90 days Attachments 30 days 90 days 90 days Size Analysis 30 days 30 days 13 months"];
const sentry = {
  trains_by_default: ["yes", quote(SENTRY_TRAIN)],
  ...dpa("https://sentry.io/legal/dpa/", SENTRY_DPA),
  eu_data_residency: ["yes", quote(SENTRY_EU, SENTRY_FRANKFURT)],
};

const POSTHOG_TRAIN = ["posthog-allow-access", "Internal AI training is on by default for new organizations on US Cloud and off by default on EU Cloud."];
const POSTHOG_OUT = ["posthog-ai-faq", "PostHog does train its own models on anonymized data. That's a separate setting, \"Enable AI training on anonymized data\", and you can disable it."];
const POSTHOG_DPA = ["posthog-dpa", "It's effective the moment you do. Any plan, including the free one."];
const POSTHOG_ZDR = ["posthog-ai-faq", "We can't yet promise zero data retention (ZDR) on our AI features, because the underlying model providers don't consistently offer it."];
const POSTHOG_EU = ["posthog-gdpr", "PostHog Cloud EU – a managed version of PostHog that's hosted on servers based in Frankfurt."];
const POSTHOG_EVENTS = ["posthog-pricing", "Events are retained for 1 year on free plans and 2 years on pay-as-you-go plans."];
const POSTHOG_AI_30 = ["posthog-storage", "The large properties of $ai_ events, like prompts and outputs, are deleted after 30 days."];
const posthog = (years) => ({
  trains_by_default: ["yes", quote(POSTHOG_TRAIN)],
  opt_out_available: ["yes", quote(POSTHOG_OUT)],
  opt_out_method: ["Organization settings: turn off \"Enable AI training on anonymized data\". Already off by default on EU Cloud", quote(POSTHOG_OUT, POSTHOG_TRAIN)],
  zero_data_retention: ["no", quote(POSTHOG_ZDR)],
  retention_note: [`Events: ${years}. Prompts and outputs in AI events: 30 days`, quote(POSTHOG_EVENTS, POSTHOG_AI_30)],
  ...dpa("https://posthog.com/dpa", POSTHOG_DPA),
  eu_data_residency: ["yes", quote(POSTHOG_EU)],
});

const LINEAR_TRAIN = ["linear-ai-addendum", "Linear will not use Customer Data, including Prompts or Outputs, to train, fine-tune, or otherwise improve Linear’s own AI models."];
const LINEAR_TERMS = ["linear-terms", "Linear will, during the Term, process all Customer Data in accordance with Linear’s data protection agreement, a copy of which can be found at linear.app/dpa."];
const LINEAR_DPA = ["linear-dpa", "By executing the Agreement, Customer enters into this DPA on behalf of itself"];
const LINEAR_EU = ["linear-security", "When creating a new workspace, you can choose to store data in the United States or European Union."];
const LINEAR_US = ["linear-security", "Regardless of the region you select for your workspace, the following data is always stored in the United States:"];
const linear = { ...noTraining(LINEAR_TRAIN), ...dpa("https://linear.app/dpa", LINEAR_TERMS, LINEAR_DPA), eu_data_residency: ["yes", quote(LINEAR_EU, LINEAR_US)] };

/** [domain, plan, { field: [value, quotes] }]. A field that is left out stays "unclear" or empty. */
export const NEW_TIERS = [
  ["cursor.com", "paid_personal", { dpa_available: ["no", quote(CURSOR_SOLO)] }],
  ["mistral.ai", "paid_personal", {
    trains_by_default: ["yes", quote(MISTRAL_TRAIN)],
    opt_out_available: ["yes", quote(MISTRAL_TRAIN)],
    opt_out_method: ["Admin panel > Vibe > Privacy: turn off \"Allow your interactions to be used to train our models\"", quote(MISTRAL_METHOD)],
    zero_data_retention: ["no", quote(MISTRAL_VIBE_ZDR)],
    eu_data_residency: ["yes", quote(MISTRAL_EU)],
  }],
  ["neon.com", "consumer_free", { eu_data_residency: ["yes", quote(NEON_ONE, NEON_EU)], dpa_available: ["yes", quote(NEON_DPA)] }],
  ["neon.com", "business_team", { eu_data_residency: ["yes", quote(NEON_ONE, NEON_EU)], dpa_available: ["yes", quote(NEON_DPA)] }],
  ["sentry.io", "consumer_free", { ...sentry, retention_days: [30, quote(SENTRY_PLANS)] }],
  ["sentry.io", "business_team", { ...sentry, retention_note: ["Errors: 90 days. Logs and full spans: 30 days. The Business plan keeps sampled spans for 13 months", quote(SENTRY_PLANS)] }],
  ["posthog.com", "consumer_free", posthog("1 year")],
  ["posthog.com", "business_team", posthog("2 years")],
  ["linear.app", "consumer_free", linear],
  ["linear.app", "business_team", linear],
];

/** Facts added to rows that already exist. Each field must be "unclear" or empty before. */
export const FILLED_TIERS = [
  ["openai.com", "api_sdk", {
    retention_days: [30, quote(OPENAI_30)],
    retention_note: ["Abuse monitoring logs. Some endpoints also keep stored data until you delete it. Zero retention needs OpenAI's approval first", quote(OPENAI_30, OPENAI_THREADS, OPENAI_ZDR)],
  }],
  ["claude.com", "api_sdk", {
    ...dpaUrl("https://www.anthropic.com/legal/data-processing-addendum", CLAUDE_DPA),
    retention_days: [30, quote(CLAUDE_30)],
    retention_note: ["Exceptions apply. Zero retention has to be enabled by Anthropic's account team for each organization", quote(CLAUDE_30, CLAUDE_ZDR)],
    eu_data_residency: ["no", quote(CLAUDE_GEO)],
  }],
  ["claude.com", "business_team", {
    ...dpaUrl("https://www.anthropic.com/legal/data-processing-addendum", CLAUDE_DPA),
    retention_note: ["Zero retention isn't offered for the Claude Team and Enterprise apps, except Claude Code on Enterprise", quote(CLAUDE_TEAMS)],
  }],
  ["cursor.com", "business_team", dpa("https://cursor.com/terms/dpa", CURSOR_TEAMS, CURSOR_DPA)],
  ["github.com", "business_team", {
    ...dpaUrl("https://github.com/customer-terms/github-data-protection-agreement", GITHUB_TERMS, GITHUB_DPA),
    retention_note: ["Prompts are deleted once suggestions are generated. Tools outside the editor, such as the CLI, keep them", quote(GITHUB_PROMPTS, GITHUB_CLI)],
  }],
  ["windsurf.com", "business_team", {
    ...dpa("https://cognition.com/legal/data-processing-statement", WINDSURF_TERMS, WINDSURF_DPA),
    retention_note: ["Kept for as long as you are a customer, unless you specify otherwise", quote(WINDSURF_KEEP)],
  }],
  ["jetbrains.com", "business_team", dpa("https://www.jetbrains.com/legal/dpa/", JETBRAINS_DPA)],
  ["tabnine.com", "business_team", { zero_data_retention: ["yes", quote(TABNINE_POLICY, TABNINE_CODE)] }],
  ["sourcegraph.com", "business_team", dpa("https://sourcegraph.com/terms/dpa", SOURCEGRAPH_DPA, SOURCEGRAPH_SCOPE)],
  ["coderabbit.ai", "business_team", { eu_data_residency: ["no", quote(CODERABBIT_US)] }],
  ...["consumer_free", "paid_personal", "business_team"].map((tier) => ["openrouter.ai", tier, dpaUrl(OPENROUTER_URL, OPENROUTER_TERMS, OPENROUTER_DPA)]),
  ["openrouter.ai", "api_sdk", dpa(OPENROUTER_URL, OPENROUTER_TERMS, OPENROUTER_DPA)],
  ["mistral.ai", "api_sdk", {
    ...dpa(MISTRAL_URL, MISTRAL_TERMS, MISTRAL_DPA),
    retention_note: ["Zero retention is for stateless pay-as-you-go API calls only, and needs Mistral's approval first", quote(MISTRAL_ZDR, MISTRAL_REVIEW)],
    eu_data_residency: ["yes", quote(MISTRAL_EU, MISTRAL_US)],
  }],
  ["mistral.ai", "business_team", {
    ...dpa(MISTRAL_URL, MISTRAL_TERMS, MISTRAL_DPA),
    zero_data_retention: ["no", quote(MISTRAL_VIBE_ZDR)],
    eu_data_residency: ["yes", quote(MISTRAL_EU)],
  }],
  ["cohere.com", "api_sdk", dpaUrl("https://cohere.com/dpa", COHERE_TERMS, COHERE_DPA)],
  ["deepgram.com", "api_sdk", { zero_data_retention: ["yes", quote(DEEPGRAM_ZDR)] }],
  ["assemblyai.com", "api_sdk", {
    ...dpaUrl("https://www.assemblyai.com/legal/data-processing-addendum", ASSEMBLYAI_AUTO, ASSEMBLYAI_DPA),
    eu_data_residency: ["yes", quote(ASSEMBLYAI_EU, ASSEMBLYAI_STORE)],
  }],
  ["elevenlabs.io", "api_sdk", dpa("https://elevenlabs.io/dpa", ELEVEN_DPA, ELEVEN_SELF_SERVE)],
  ["elevenlabs.io", "business_team", dpaUrl("https://elevenlabs.io/dpa", ELEVEN_DPA, ELEVEN_SELF_SERVE)],
  ...["consumer_free", "paid_personal", "business_team"].map((tier) => ["supabase.com", tier, dpaUrl("https://supabase.com/legal/customer-resources/data-processing-addendum", SUPABASE_DPA)]),
  ...["consumer_free", "business_team"].map((tier) => ["langchain.com", tier, {
    ...dpaUrl("https://www.langchain.com/standard-dpa", LANGCHAIN_TERMS, LANGCHAIN_DPA),
    eu_data_residency: ["yes", quote(LANGCHAIN_PLANS, LANGCHAIN_EU)],
  }]),
  ...["consumer_free", "paid_personal", "business_team"].map((tier) => ["langfuse.com", tier, dpaUrl("https://clickhouse.com/legal/agreements/data-processing-addendum", LANGFUSE_DPA, LANGFUSE_SCOPE)]),
];

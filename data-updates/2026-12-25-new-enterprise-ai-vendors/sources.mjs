/**
 * What each vendor's own pages say, read on 25 December 2026. Facts only: the verdict is never written
 * here. generate.mjs gets it from computeVerdict() in backend/src/rules.ts.
 *
 * trains / optOut / gdpr: true, false, or null for "not clear from the pages read".
 * quotes: exact fragments of the page text. The summary may only quote these.
 * facts: structured facts, each backed by one of the quotes ([value, quote index]).
 */
const page = (url, ...quotes) => quotes.map((quote) => ({ quote, url }));

export const TOOLS = [
  {
    domain: "linear.app",
    name: "Linear",
    trains: false, optOut: false, gdpr: true,
    urls: ["https://linear.app/legal/ai-addendum", "https://linear.app/privacy", "https://linear.app/terms"],
    quotes: [
      ...page("https://linear.app/legal/ai-addendum",
        "Linear will not use Customer Data, including Prompts or Outputs, to train, fine-tune, or otherwise improve",
        "require that Customer Data not be used by such providers to train such providers’ own AI models"),
      ...page("https://linear.app/privacy", "We retain Personal Data about you for as long as you have an open account with us"),
    ],
    retentionQuote: 2,
    trainsQuote: 0,
    summary: `Linear's AI Addendum, which sets no plan limit on this (effective 13 November 2026), says "{0}" its own AI models. It also says Linear's agreements with AI providers "{1}". Aggregated and anonymised service data is treated separately: Linear's terms leave it free to use.`,
  },
  {
    domain: "vercel.com",
    name: "Vercel",
    shared: true,
    trains: true, optOut: true, gdpr: null,
    urls: ["https://vercel.com/legal/terms", "https://vercel.com/changelog/updates-to-terms-of-service-march-2026"],
    quotes: [
      ...page("https://vercel.com/legal/terms",
        "if you are on a Hobby plan or trial Pro plan, you agree that we may use Your Content to train our artificial intelligence",
        "You may opt-out of Model Training at any time by adjusting your Team account settings"),
    ],
    summary: "Policy text is shared across multiple company products — not verified as specific to this tool.",
  },
  {
    domain: "databricks.com",
    name: "Databricks",
    trains: null, optOut: null, gdpr: true,
    urls: [
      "https://docs.databricks.com/aws/en/databricks-ai/databricks-ai-trust",
      "https://www.databricks.com/legal/mcsa",
      "https://www.databricks.com/legal/privacynotice",
    ],
    quotes: [
      ...page("https://docs.databricks.com/aws/en/databricks-ai/databricks-ai-trust",
        "Databricks does not use data, prompts, or responses submitted to or output from these features",
        "to train generative foundation models that Databricks makes available for use by third parties."),
      ...page("https://www.databricks.com/legal/mcsa",
        "to develop, improve, operate, and support its products and services.",
        "Usage Data may contain queries entered by an Authorized User but not the results of those queries."),
    ],
    summary: `Policy unclear: Databricks rules out one kind of training, but does not say whether it trains its own internal models on customer data. Of its AI assistive features, its trust page says "{0}" and then "{1}" Its customer agreement (last updated 20 February 2026) lets it use Usage Data "{2}" and adds "{3}" No opt-out from training is described.`,
  },
  {
    domain: "snowflake.com",
    name: "Snowflake Cortex AI",
    trains: null, optOut: null, gdpr: null,
    urls: [
      "https://docs.snowflake.com/en/user-guide/snowflake-cortex/cortex-analyst",
      "https://docs.snowflake.com/en/guides-overview-ai-features",
    ],
    quotes: [
      ...page("https://docs.snowflake.com/en/user-guide/snowflake-cortex/cortex-analyst",
        "Cortex Analyst does not train on Customer Data."),
      ...page("https://docs.snowflake.com/en/guides-overview-ai-features",
        "Snowflake never uses your Customer Data to train models made available to our customer base."),
    ],
    summary: `Policy unclear: the pages read do not say whether the questions you type are used for training. Snowflake's AI overview says: "{1}" Its Cortex Analyst page says: "{0}" But that page classes the questions you type as Usage Data, not Customer Data, and neither page says how Usage Data is handled. Snowflake's AI terms and trust page could not be read.`,
  },
  {
    domain: "posthog.com",
    name: "PostHog",
    trains: true, optOut: true, gdpr: null,
    urls: [
      "https://posthog.com/docs/posthog-ai/allow-access",
      "https://posthog.com/docs/posthog-ai/faq",
      "https://posthog.com/blog/training-ai-models",
    ],
    quotes: [
      ...page("https://posthog.com/docs/posthog-ai/allow-access",
        "Internal AI training is on by default for new organizations on US Cloud and off by default on EU Cloud."),
      ...page("https://posthog.com/docs/posthog-ai/faq",
        "PostHog does train its own models on anonymized data.",
        "We can't yet promise zero data retention (ZDR) on our AI features"),
      ...page("https://posthog.com/blog/training-ai-models",
        "You can opt out at any time via your org settings in PostHog (admin access required).",
        "So too users with agreements that prevent training (e.g. BAA, MSA, or similar)"),
    ],
    trainsQuote: 0,
    facts: {
      opt_out_method: ["Organization settings: turn off 'Enable AI training on anonymized data' (admin access required)", 3],
      zero_data_retention_offered: ["no", 2],
    },
    summary: `Rated on US Cloud, where training is on by default. PostHog's docs say: "{0}" and "{1}" You can opt out: "{3}" EU Cloud organisations are not included unless they opt in, and neither are customers whose agreement rules training out, such as a BAA.`,
  },
  {
    domain: "sentry.io",
    name: "Sentry",
    trains: true, optOut: false, gdpr: true,
    urls: ["https://docs.sentry.io/security-legal-pii/security/ai-ml-policy/", "https://sentry.io/terms/"],
    quotes: [
      ...page("https://docs.sentry.io/security-legal-pii/security/ai-ml-policy/",
        // Table cells, joined with […]: row label, column heading, answer.
        "Non-identifying data […] Will this data be used for training Sentry models? […] Yes",
        "By default, your data will not be used to train any generative AI models without your permission."),
      ...page("https://sentry.io/terms/",
        "In addition to the rights granted above, Sentry may use Non-Identifying Data for Additional Uses."),
    ],
    extraQuotes: page("https://docs.sentry.io/security-legal-pii/security/ai-ml-policy/",
      "Will this data be used for training Sentry models?", "Yes"),
    trainsQuote: 0,
    summary: `Sentry trains its own models on non-identifying customer data by default, and no opt-out from that is described. For non-identifying data, the table on its data usage page asks "Will this data be used for training Sentry models?" and answers "Yes". Its terms say: "{2}" Identifying data is different and needs your permission: "{1}" Sentry says customer data does not train third-party models.`,
  },
  {
    domain: "datadoghq.com",
    name: "Datadog",
    trains: null, optOut: null, gdpr: true,
    urls: [
      "https://www.datadoghq.com/legal/msa/",
      "https://www.datadoghq.com/legal/service-terms/",
      "https://www.datadoghq.com/legal/privacy/",
    ],
    quotes: [
      ...page("https://www.datadoghq.com/legal/msa/",
        "Customer agrees that Datadog may use aggregated or anonymized Customer Data and Usage Data for any business purpose"),
      ...page("https://www.datadoghq.com/legal/service-terms/",
        "Datadog will have the right to use Generative AI Service output for quality control and service improvements."),
    ],
    summary: `Policy unclear: no page read says whether customer data trains AI models. Datadog's master agreement (last updated 27 July 2023) says: "{0}". Its service terms say: "{1}" Neither mentions model training, and no opt-out is described.`,
  },
  {
    domain: "vapi.ai",
    name: "Vapi",
    trains: true, optOut: false, gdpr: true,
    urls: [
      "https://vapi.ai/privacy",
      "https://vapi.ai/terms-of-service",
      "https://docs.vapi.ai/security-and-privacy/zero-data-retention",
      "https://docs.vapi.ai/assistants/call-recording",
    ],
    quotes: [
      ...page("https://vapi.ai/privacy",
        "Call recordings, transcripts and logs may be retained to help train and improve the AI models",
        "Retention periods depend on the customer's configuration and data is deleted on request."),
      ...page("https://vapi.ai/terms-of-service",
        "We do not share Your Content with third-party services for their independent model training purposes.",
        "When ZDR is enabled, we do not store any call data"),
      ...page("https://docs.vapi.ai/security-and-privacy/zero-data-retention", "Plan availability depends on your package"),
      ...page("https://docs.vapi.ai/assistants/call-recording",
        "Select Audio Recording, Logging, and Transcript to enable or disable each artifact."),
    ],
    retentionQuote: 1,
    trainsQuote: 0,
    facts: { zero_data_retention_offered: ["yes", 3] },
    summary: `Vapi's privacy policy (last updated 9 September 2023) says: "{0}". You can turn off call recordings, logs and transcripts for each assistant. Vapi's docs say: "{5}" Zero Data Retention goes further: "{3}", but "{4}". Vapi does not describe any of these settings as an opt-out from training, and no other opt-out is described. Its terms (last updated 14 September 2026) add: "{2}"`,
  },
  {
    domain: "retellai.com",
    name: "Retell AI",
    trains: true, optOut: false, gdpr: true,
    urls: ["https://www.retellai.com/legal/privacy-policy", "https://www.retellai.com/legal/terms-of-service"],
    quotes: [
      ...page("https://www.retellai.com/legal/privacy-policy",
        "to train the artificial intelligence models that support our Services",
        "Where we act as a service provider to a customer, our customer determines the retention period."),
      ...page("https://www.retellai.com/legal/terms-of-service",
        "If you do not opt-out of recording, you give Retell AI permission to record calls made using the Service and process communication data (“Communications”) and User Content for offering AI-powered analytics and the development, training, and improvement of artificial intelligence and machine learning models that are included in the Service."),
    ],
    retentionQuote: 1,
    trainsQuote: 2,
    summary: `Retell's terms (last updated 25 October 2026) say: "{2}" They say the data is de-identified and aggregated first. Its privacy policy (last updated 11 December 2026) lists the same use of personal information: "{0}". The pages read do not say how to opt out of recording, and describe no separate opt-out from training. A separate written agreement can change this.`,
  },
  {
    domain: "glean.com",
    name: "Glean",
    trains: null, optOut: null, gdpr: true,
    urls: ["https://www.glean.com/website-terms", "https://www.glean.com/privacy"],
    quotes: [
      ...page("https://www.glean.com/website-terms",
        "customer data will not be used to inform or train Azure OpenAI/OpenAI's generative AI model."),
      ...page("https://www.glean.com/privacy", "does not apply to your use of our products and services"),
    ],
    summary: `Policy unclear: the pages read do not say whether Glean trains its own models on customer data. Its service agreement (last updated 17 May 2024) covers OpenAI and Azure OpenAI only, when Glean's own key is used: "{0}" Glean's privacy policy "{1}", so it does not settle the question.`,
  },
  {
    domain: "qodo.ai",
    name: "Qodo",
    trains: null, optOut: null, gdpr: null,
    urls: [
      "https://www.qodo.ai/terms/",
      "https://www.qodo.ai/pricing/",
      "https://www.qodo.ai/business-terms-of-service/",
    ],
    quotes: [
      ...page("https://www.qodo.ai/terms/", "to train and improve the Platform’s, the Qodo Models and Services’ performance"),
      ...page("https://www.qodo.ai/pricing/", "No. Qodo does not train models on your code."),
      ...page("https://www.qodo.ai/business-terms-of-service/",
        "Qodo shall not use the Customer Data to train, develop, improve or teach any AI model"),
    ],
    summary: `Policy unclear: Qodo's own pages contradict each other for Developer and Team plans. Its general terms (last updated 17 February 2025) license Customer Data "{0}". Its pricing page answers "Do you train AI models on my code?" with "{1}" Enterprise plans have separate terms (last updated 7 January 2026): "{2}", apart from fine-tuning the customer asks for in writing.`,
    extraQuotes: page("https://www.qodo.ai/pricing/", "Do you train AI models on my code?"),
  },
  {
    domain: "hebbia.com",
    name: "Hebbia",
    trains: false, optOut: false, gdpr: true,
    urls: ["https://www.hebbia.com/security", "https://www.hebbia.com/dpa/", "https://www.hebbia.com/privacy"],
    quotes: [
      ...page("https://www.hebbia.com/security",
        "Your documents, prompts, and outputs are never used to train Hebbia's models or any model provider we work with."),
      ...page("https://www.hebbia.com/dpa/",
        "Hebbia will not use, and will contractually require its third-party AI model providers not to use",
        "to train or fine-tune any artificial intelligence or machine learning model",
        "Hebbia will delete Customer Materials, Prompts, and Outputs within thirty (30) days after termination"),
    ],
    retentionQuote: 3,
    trainsQuote: 0,
    facts: { retention_period: ["Deleted within 30 days after termination", 3], retention_days: [30, 3] },
    summary: `Hebbia's security page says: "{0}" Its services agreement (last updated 14 December 2026) says "{1}" customer materials, prompts or outputs "{2}", unless the customer agrees in writing.`,
  },
];

/** Vendors in the brief with no card, and why. */
export const LEFT_OUT = {
  "atlassian.com": "www.atlassian.com returned only its navigation menus, and support.atlassian.com did not resolve in this session.",
  "loom.com": "loom.com/privacy redirects to Atlassian's privacy policy, which could not be read.",
  "gamma.app": "gamma.app refuses automated reads (HTTP 403).",
};

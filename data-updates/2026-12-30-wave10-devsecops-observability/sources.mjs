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
const dpa = (url, ...quotes) => ({ dpa_available: claim("yes", ...quotes), dpa_url: claim(url, ...quotes) });
const eu = (value, ...quotes) => ({ eu_data_residency: claim(value, ...quotes) });
const noFacts = (...quotes) => ({ trains_by_default: claim("no", ...quotes) });

const SN = "https://snyk.io/policies/terms-of-service/";
const SN_DATA = "https://docs.snyk.io/snyk-data-and-governance/how-snyk-handles-your-data";
const SN_NO = q(SN, "Snyk will not use (or permit any of its Affiliates, sub-processors, or other third parties to use) any Inputs to train, enhance or improve any AI Models incorporated within the Services");
const SN_BUT = q(SN, "except where such training, enhancements, or improvements are provided for you, are not shared with other customers or third parties");
const SN_CODE = q("https://docs.snyk.io/snyk-data-and-governance/how-snyk-incorporates-generative-ai-into-the-platform", "Snyk does not use customer proprietary software code to train, optimize, fine-tune, or improve any AI models");
const SN_DPA = q("https://snyk.io/policies/dpa/", "is incorporated into and subject to the Terms of Service or the Snyk Master Service Agreement, as applicable");
const SN_EU = q(SN_DATA, "Snyk supports multi- and single-tenant options in the US, EU, and AU regions.");
const SN_AWS = q(SN_DATA, "For AWS tenants - EU/AU/Private Tenant: 24 to 48 hours under the S3 policy");
const SN_GCP = q(SN_DATA, "For GCP tenants - US (Default): 24 hours under the Google Cloud Storage Policy");
const SN_GDPR = q("https://snyk.io/policies/privacy/", "Snyk adheres to the General Data Protection Regulation");

const WZ = "https://cloud.google.com/terms/cloud-acquisitions-privacy-notice";
const WZ_ANNEX = q(WZ, "This Annex also serves to supplement the Google Cloud Acquisitions Privacy Notice by detailing additional data processing activities specific to Wiz.");
const WZ_ALSO = q(WZ, "Unless specifically addressed in this Annex, the Google Cloud Acquisitions Privacy Notice also applies with respect to Service Data, as applicable.");

const VA = "https://www.vanta.com/legal/terms";
const VA_NO = q(VA, "Vanta will not, and will not permit any third party to, use any Customer Information to train any artificial intelligence or machine learning models.");
const VA_NOW = q("https://www.vanta.com/resources/ai-commitments-to-customers", "Vanta does not train models on customer data today. Should this change, we will provide our customers with advanced notice");
const VA_ON = q("https://www.vanta.com/legal/terms-faq", "These features are on by default but can be turned off for your entire Vanta instance by any administrator-level user.");
const VA_DPA = q("https://www.vanta.com/legal/dpa", "This Data Processing Addendum (“DPA”) supplements the Vanta Master Subscription Agreement or other agreement for access to and use of the Services");
const VA_GDPR = q("https://www.vanta.com/legal/dpa", "(ii) the General Data Protection Regulation");

const SE = "https://support.secureframe.com/en/articles/15111057-artificial-intelligence-ai-and-machine-learning-ml";
const SE_NO = q(SE, "Secureframe does not use any customer data to train AI or machine learning models.");
const SE_OPENAI = q(SE, "OpenAI is not permitted to use any Secureframe or Secureframe customer data for machine learning or to train its algorithms.");
const SE_USAGE = q("https://secureframe.com/terms", "information related to Customer’s use of the Services to train its algorithms through machine learning techniques");
const SE_DPA = q("https://secureframe.com/terms", "the Data Processing Addendum provided at https://secureframe.com/dpa (“DPA”) is hereby incorporated into, and shall be fully governed by, this Agreement.");
const SE_GDPR = q("https://secureframe.com/dpa", "where the GDPR applies, a transfer of Personal Data from the EEA to a country outside of the EEA");

const PA = "https://www.patronus.ai/privacy-policy";
const PA_NO = q(PA, "We do not train models on your data.");
const PA_BUT = q(PA, "this does not include training models on your data.");
const PA_DEL = q(PA, "Your data will be deleted within 30 days.");
const PA_GDPR = q(PA, "In accordance with GDPR and other applicable data privacy regulations");

const LD_NO = q("https://launchdarkly.com/docs/home/agentcontrol/privacy", "LaunchDarkly does not use information you provide to fine-tune or train models.");
const LD_THIRD = q("https://launchdarkly.com/policies/product-specific-terms/", "Our third-party providers are prohibited from using Customer Data for their own model training.");
const LD_USE = q("https://launchdarkly.com/policies/product-specific-terms/", "Information collected from Customer interactions with the Services may be used for product maintenance, improvement and support.");
const LD_DPA = q("https://launchdarkly.com/policies/subscription-terms/", "is also governed by the LaunchDarkly Data Processing Addendum (“DPA”)");
const LD_EU = q("https://launchdarkly.com/docs/home/infrastructure/eu", "The EU instance resides in the AWS Frankfurt (eu-central-1) region");
const LD_ENT = q("https://launchdarkly.com/docs/home/infrastructure/eu", "The EU instance only supports net new Enterprise plan accounts and LaunchDarkly trials.");
const LD_GDPR = q("https://launchdarkly.com/policies/data-processing-addendum/", "the General Data Protection Regulation, Regulation (EU) 2016/679 (“GDPR”)");

const CI = "https://circleci.com/legal/ai-terms/";
const CI_BUILD = q(CI, "we may process, store, and otherwise use Your Data/Customer Data to build, and improve existing and new versions of the Services and Al Features, unless you expressly opt out with written notice to us.");
const CI_THIRD = q(CI, "We do not permit our AI Providers to use Your Data/Customer Data to train or improve their foundation or large language models");
const CI_NEVER = q("https://circleci.com/ai-responsibility-commitment/", "never used for model training without explicit consent");
const CI_GDPR = q("https://circleci.com/legal/privacy/", "Data Subjects may exercise their rights under GDPR");

const GL = "https://docs.gitlab.com/user/gitlab_duo/data_usage/";
const GL_NO = q(GL, "GitLab does not train generative AI models.");
const GL_SUB = q(GL, "All GitLab AI model sub-processors are restricted from using model input and output to train models.");
const GL_LOG = q(GL, "This data is used exclusively for service improvement and debugging, and not for training AI models.");
const GL_KEEP = q(GL, "Certain Anthropic and OpenAI models, including when hosted on Amazon Bedrock and Gemini Enterprise Agent Platform, are subject to limited vendor-side data retention.");
const GL_DPA = q("https://handbook.gitlab.com/handbook/legal/subscription-agreement/", "If this Agreement is entered into on behalf of an Enterprise, the terms of the data processing addendum at https://about.gitlab.com/handbook/legal/data-processing-agreement/ (“DPA”) are hereby incorporated by reference");
const GL_GDPR = q("https://about.gitlab.com/privacy/", "the General Data Protection Regulation (\"GDPR\")");

const NR = "https://newrelic.com/termsandconditions/service-specific";
const NR_OWN = q(NR, "Inputs and outputs to the GenAI are Customer Data");
const NR_USE = q("https://newrelic.com/termsandconditions/paid", "to the extent necessary to manage, improve, and provide the Service and related services");
const NR_AZURE = q("https://newrelic.com/blog/ai/protecting-data-privacy-and-security-with-generative-ai", "Azure OpenAI is committed to not storing customer information or using customer information to improve their models");
const NR_DPA = q(NR, "applies to the extent your configuration or use of the New Relic Services processes Personal Data (as defined in the DPA).");
const NR_GDPR = q("https://newrelic.com/termsandconditions/dataprotection", "in accordance with the requirements of the EU GDPR and UK GDPR (as applicable)");

const GF = "https://grafana.com/docs/grafana-cloud/platform/grafana-assistant/privacy-and-security/privacy/";
const GF_NO = q("https://grafana.com/legal/supplemental-terms/", "Grafana Labs will not use Customer Data to train models or permit its subcontractors, including third-party AI providers, to use Customer Data to train their models.");
const GF_KEEP = q(GF, "Conversation history is stored in Grafana Cloud so you can reopen chats, provide feedback, and manage history.");
const GF_DAYS = q(GF, "Select a retention period of 30, 90, or 180 days.");
const GF_EU = q(GF, "If your stack is in the EU, Assistant stores and processes your data and runs LLM inference in the EU.");
const GF_DPA = q("https://grafana.com/legal/data-processing-agreement/", "Click the link to download the Data Processing Agreement (PDF)");
const GF_GDPR = q("https://grafana.com/legal/privacy-policy/", "under the General Data Protection Regulations (GDPR)");

const PD_NO = q("https://www.pagerduty.com/security/generative-ai-guidelines/", "we will not use that customer’s data to train an AI model that may benefit other parties unless that customer gives explicit permission for that type of training.");
const PD_OPTIN = q("https://www.pagerduty.com/security/generative-ai-guidelines/", "Generative AI will not be used to provide the PagerDuty service to a customer unless that customer opts-in to the use.");
const PD_DPA = q("https://www.pagerduty.com/terms-of-service/", "Each party agrees to comply with the applicable terms of the PagerDuty Data Processing Addendum");
const PD_GDPR = q("https://www.pagerduty.com/privacy-policy/", "This Supplemental GDPR Privacy Statement is relevant to any individual located in the European Economic Area");

const HC = "https://docs.honeycomb.io/security-compliance/ai-policies";
const HC_TUNE = q(HC, "We may fine-tune pre-trained models to provide a better product offering.");
const HC_THIRD = q(HC, "Honeycomb does not use any AI model providers that train foundation models based on input.");
const HC_TEAM = q(HC, "training a model on your Team’s data specifically");
const HC_USE = q("https://www.honeycomb.io/ai-terms", "creating and improving Honeycomb Intelligence features");
const HC_DPA = q("https://www.honeycomb.io/terms", "these Terms further incorporate the terms of the Honeycomb Data Processing Addendum, available at https://www.honeycomb.io/dpa");

const LB = "https://assets.linearb.io/image/upload/v1757449068/resources/LinearB-AI-Features-SecurityFAQ.pdf";
const LB_NO = q(LB, "No, LinearB does not use customer data to train our AI models.");
const LB_GDPR = q(LB, "our AI features are developed in compliance with GDPR, SOC 2 Type II, DPF, ISO 27001");
const LB_LINK = q("https://linearb.io/services-agreement", "LinearB may use artificial intelligence capabilities as described in accordance with the policy set forth at https://linearb.io/security-faq.");
const LB_BUT = q("https://linearb.io/services-agreement", "LinearB may also use aggregate or anonymous data for the purpose of improving the Solution, including the algorithms and models used by the Solution.");
const LB_MODELS = q("https://linearb.io/services-agreement", "the algorithms and models used by the Solution");
const LB_DPA = q("https://linearb.io/services-agreement", "the Data Processing Agreement available at https://linearb.io/data-processing-agreement/ (the “DPA”)");
const LB_EU = q("https://linearb.io/platform/ai-code-reviews", "EU data hosting available on request.");

const CO = "https://coder.com/docs/coder-agents";
const CO_SELF = q(CO, "There is no SaaS or managed component, and your code never passes through Coder's infrastructure.");
const CO_LLM = q(CO, "prompts go only to the LLM providers you approve, including self-hosted models.");
const CO_TEL = q("https://coder.com/docs/admin/setup/telemetry", "Coder collects telemetry from all installations by default.");
const CO_GDPR = q("https://coder.com/legal/privacy-policy", "we make sure both parties comply with GDPR and clarify our respective responsibilities.");

/** The standard wording for a company-wide policy, as on google.com and microsoft.com. */
const SHARED = "Policy text is shared across multiple company products — not verified as specific to this tool.";

/** Every quoted page, in order, without repeats. */
const vendor = (t) => ({ tiers: {}, aliases: [], ...t, urls: [...new Set(t.quotes.map((x) => x.url))] });

export const TOOLS = [
  vendor({
    domain: "snyk.io", name: "Snyk",
    trains: false, optOut: false, gdpr: true,
    quotes: [SN_NO, SN_BUT, SN_CODE, SN_DPA, SN_EU, SN_AWS, SN_GCP, SN_GDPR],
    facts: noFacts(SN_NO, SN_CODE),
    summary: `Snyk's terms rule out using what you put in to train its AI models. The one exception is training done for you alone and not shared with others. Its docs add: "${SN_CODE.quote}". Scanned source code is cached for about 24 to 48 hours, depending on region.`,
    tiers: {
      business_team: {
        ...no(SN_NO, SN_CODE), ...dpa("https://snyk.io/policies/dpa/", SN_DPA), ...eu("yes", SN_EU),
        retention_note: claim("Vulnerability source data is cached for about 24 hours (US) or 24 to 48 hours (EU, AU and private tenants)", SN_GCP, SN_AWS),
      },
    },
  }),
  vendor({
    domain: "wiz.io", name: "Wiz", shared: true,
    trains: null, optOut: null, gdpr: null,
    quotes: [WZ_ANNEX, WZ_ALSO],
    summary: SHARED,
  }),
  vendor({
    domain: "vanta.com", name: "Vanta",
    trains: false, optOut: false, gdpr: true,
    quotes: [VA_NO, VA_NOW, VA_ON, VA_DPA, VA_GDPR],
    facts: noFacts(VA_NO, VA_NOW),
    summary: `Vanta's terms say: "${VA_NO.quote}" Its AI features are on by default, and an administrator can turn them off. Vanta says it would give customers notice before changing this.`,
    tiers: { business_team: { ...no(VA_NO, VA_NOW), ...dpa("https://www.vanta.com/legal/dpa", VA_DPA) } },
  }),
  vendor({
    domain: "secureframe.com", name: "Secureframe",
    trains: false, optOut: false, gdpr: true,
    quotes: [SE_NO, SE_OPENAI, SE_USAGE, SE_DPA, SE_GDPR],
    facts: noFacts(SE_NO, SE_OPENAI),
    summary: `Secureframe's help center says: "${SE_NO.quote}" Its AI provider, OpenAI, may not train on it either. Its terms (4 April 2025) do let it use "${SE_USAGE.quote}". That is worded as information about your use, not the data you upload.`,
    tiers: { business_team: { ...no(SE_NO, SE_OPENAI), ...dpa("https://secureframe.com/dpa", SE_DPA) } },
  }),
  vendor({
    domain: "patronus.ai", name: "Patronus AI",
    trains: false, optOut: false, gdpr: true,
    quotes: [PA_NO, PA_BUT, PA_DEL, PA_GDPR],
    facts: noFacts(PA_NO, PA_BUT),
    summary: `Patronus AI's privacy policy (7 August 2024) says: "${PA_NO.quote}" It can use data to improve its platform, but "${PA_BUT.quote}" If you ask for complete deletion, it says your data is deleted within 30 days.`,
    tiers: { business_team: { ...no(PA_NO, PA_BUT), retention_note: claim("Deleted within 30 days of a complete deletion request", PA_DEL) } },
  }),
  vendor({
    domain: "launchdarkly.com", name: "LaunchDarkly",
    trains: false, optOut: false, gdpr: true,
    quotes: [LD_NO, LD_THIRD, LD_USE, LD_DPA, LD_EU, LD_ENT, LD_GDPR],
    facts: noFacts(LD_NO, LD_THIRD),
    summary: `The privacy page for AgentControl, LaunchDarkly's AI product, says: "${LD_NO.quote}" Its product terms add: "${LD_THIRD.quote}" Those terms also let it use information from your interactions to improve its product, without mentioning training.`,
    tiers: { business_team: { ...no(LD_NO, LD_THIRD), ...dpa("https://launchdarkly.com/policies/data-processing-addendum/", LD_DPA), ...eu("enterprise_only", LD_EU, LD_ENT) } },
  }),
  vendor({
    domain: "circleci.com", name: "CircleCI",
    trains: null, optOut: null, gdpr: true,
    quotes: [CI_BUILD, CI_THIRD, CI_NEVER, CI_GDPR],
    summary: `Policy unclear: CircleCI's AI commitment page says your code and data are "${CI_NEVER.quote}". But its AI terms (15 August 2025) let it use customer data to build and improve its AI features unless you opt out in writing, and don't say whether that includes training. Its AI providers may not train on it.`,
  }),
  vendor({
    domain: "gitlab.com", name: "GitLab",
    trains: false, optOut: false, gdpr: true,
    quotes: [GL_NO, GL_SUB, GL_LOG, GL_KEEP, GL_DPA, GL_GDPR],
    facts: noFacts(GL_NO, GL_SUB),
    summary: `GitLab's docs for its AI features, GitLab Duo, say: "${GL_NO.quote}" "${GL_SUB.quote}" Some Anthropic and OpenAI models keep data for a limited time. If you turn on usage data collection, GitLab logs AI interactions, but not for training.`,
    tiers: {
      business_team: {
        ...no(GL_NO, GL_SUB, GL_LOG), ...dpa("https://handbook.gitlab.com/handbook/legal/data-processing-agreement/", GL_DPA),
        retention_note: claim("Some Anthropic and OpenAI models have limited retention by the model vendor", GL_KEEP),
      },
    },
  }),
  vendor({
    domain: "newrelic.com", name: "New Relic",
    trains: null, optOut: null, gdpr: true,
    quotes: [NR_OWN, NR_USE, NR_AZURE, NR_DPA, NR_GDPR],
    summary: `Policy unclear: New Relic's terms for its generative AI (17 September 2026) treat what you enter as customer data, but don't say whether it is used for training. Its main terms let it use customer data "${NR_USE.quote}". Its blog says Azure OpenAI doesn't use customer data to improve its models.`,
    tiers: { business_team: dpa("https://newrelic.com/termsandconditions/dataprotection", NR_DPA) },
  }),
  vendor({
    domain: "grafana.com", name: "Grafana",
    trains: false, optOut: false, gdpr: true,
    quotes: [GF_NO, GF_KEEP, GF_DAYS, GF_EU, GF_DPA, GF_GDPR],
    facts: noFacts(GF_NO),
    summary: `Grafana's terms for AI features say: "${GF_NO.quote}" Grafana Cloud keeps your AI Assistant chats, and an administrator can set how long: 30, 90 or 180 days. This covers Grafana Labs' own AI features.`,
    tiers: {
      business_team: {
        ...no(GF_NO), ...dpa("https://grafana.com/legal/data-processing-agreement/", GF_DPA), ...eu("yes", GF_EU),
        retention_note: claim("AI Assistant chats are stored. An administrator can choose 30, 90 or 180 days", GF_KEEP, GF_DAYS),
      },
    },
  }),
  vendor({
    domain: "pagerduty.com", name: "PagerDuty",
    trains: false, optOut: false, gdpr: true,
    quotes: [PD_NO, PD_OPTIN, PD_DPA, PD_GDPR],
    facts: noFacts(PD_NO),
    summary: `PagerDuty's generative AI guidelines say that if you turn on an AI feature, "${PD_NO.quote}" Its generative AI features are opt-in.`,
    tiers: { business_team: { ...no(PD_NO, PD_OPTIN), ...dpa("https://www.pagerduty.com/data-processing-addendum/", PD_DPA) } },
  }),
  vendor({
    domain: "honeycomb.io", name: "Honeycomb",
    trains: null, optOut: null, gdpr: null,
    quotes: [HC_TUNE, HC_THIRD, HC_TEAM, HC_USE, HC_DPA],
    summary: `Policy unclear: asked whether your data trains models, Honeycomb's AI policy (21 September 2026) says: "${HC_TUNE.quote}" It doesn't say whose data that uses. Some features may train a model on your team's data for your team. Its AI providers don't train foundation models on what you enter.`,
    tiers: { business_team: dpa("https://www.honeycomb.io/dpa", HC_DPA) },
  }),
  vendor({
    domain: "linearb.io", name: "LinearB",
    trains: false, optOut: false, gdpr: true,
    quotes: [LB_NO, LB_GDPR, LB_LINK, LB_BUT, LB_MODELS, LB_DPA, LB_EU],
    facts: noFacts(LB_NO),
    summary: `LinearB's AI security FAQ (March 2025), which its terms point to, says: "${LB_NO.quote}" But its terms (17 October 2026) let it use aggregate or anonymous data to improve "${LB_MODELS.quote}", without saying whether that includes training.`,
    tiers: { business_team: { ...no(LB_NO), ...dpa("https://linearb.io/data-processing-agreement", LB_DPA), ...eu("yes", LB_EU) } },
  }),
  vendor({
    domain: "coder.com", name: "Coder",
    trains: null, optOut: null, gdpr: true,
    quotes: [CO_SELF, CO_LLM, CO_TEL, CO_GDPR],
    summary: `Policy unclear: none of the Coder pages we read says whether it trains AI on customer data. Its AI agent product runs on your own servers: "${CO_SELF.quote}" Prompts go to the AI provider you choose, whose own terms apply. Usage telemetry is on by default and can be turned off.`,
  }),
];

/** The brief, as given. */
export const BRIEF = ["snyk.io", "wiz.io", "vanta.com", "drata.com", "secureframe.com", "sprinto.com", "lakera.ai", "patronus.ai", "galileo.ai", "humanloop.com", "promptlayer.com", "launchdarkly.com", "circleci.com", "gitlab.com", "newrelic.com", "grafana.com", "pagerduty.com", "honeycomb.io", "linearb.io", "coder.com"];

/** No card: the policy pages refuse automated reads. */
export const BLOCKED = ["drata.com", "sprinto.com", "lakera.ai", "galileo.ai"];
/** No card: the product has shut down. */
export const CLOSED = ["humanloop.com", "promptlayer.com"];

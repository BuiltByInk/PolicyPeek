/**
 * What each vendor's own pages say, read live on 25 December 2026. Facts only: no verdict is written
 * here. generate.mjs gets it from computeVerdict() in backend/src/rules.ts.
 *
 * To add a vendor: add it to TOOLS, take it out of NOT_READ, run generate.mjs, update the test's verdicts.
 *
 * trains / optOut / gdpr: true, false, or null for "not clear from the pages read".
 * quotes: exact fragments of the page text. Summaries and evidence may only quote these.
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
];

/** Asked for, but the hosts could not be reached from this session, so there is nothing to quote. */
export const NOT_READ = [
  "coderabbit.ai", "cognition.ai", "augmentcode.com", "continue.dev", "e2b.dev", "browserbase.com",
  "firecrawl.dev", "exa.ai", "tavily.com", "portkey.ai", "braintrust.dev", "arize.com", "krea.ai",
  "leonardo.ai", "udio.com", "framer.com", "clickup.com", "airtable.com",
];

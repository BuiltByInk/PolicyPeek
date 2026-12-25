/**
 * Single source of truth for the wave 2 `tool_tier_facts` package.
 *
 * Same rules as wave 1 (../2026-12-24-tier-facts/sources.mjs), plus two:
 * - Every quote comes from a live vendor page read on 2026-12-24. The paragraph it
 *   sits in is stored in evidence/, whose "Source:" line gives the URL.
 *   generate.mjs refuses to run if a quote is not found there word for word.
 * - A claim quotes one page only. A quote array means separate pieces of that page,
 *   joined with " […] ".
 *
 * STATUS is "approved": Elliot ran this package on the live D1 on 25 December 2026.
 */
export const STATUS = "approved";
export const PACKAGE_ID = "tier-facts-2026-12-24-wave2";

const CHECKED = "2026-12-24";
const page = (name) => `data-updates/2026-12-24-tier-facts-wave2/evidence/${name}.txt`;
const claim = (value, quote, name) => ({ value, quote, file: page(name) });
const noTraining = (quote, name) => ({
  trains_by_default: claim("no", quote, name),
  opt_out_available: claim("not_applicable", quote, name),
});
/** One row per tier, all with the same claims. The first claim's page is the row's source. */
const rows = (domain, tiers, claims) =>
  tiers.map((tier) => ({ domain, tier, checked: CHECKED, claims }));

// github.com
const GITHUB_SCOPE = "How does GitHub use the Copilot data from Individual (Free/Pro/Pro+) Subscribers?";
const GITHUB_OPT_OUT = "Individual subscribers can opt out of having their data used for AI model training at any time through";
const GITHUB_OPT_OUT_URL = "https://github.com/settings/copilot/features";
const github = {
  trains_by_default: claim("yes", [
    GITHUB_SCOPE,
    "In addition, for Individual subscribers only: GitHub may use Copilot interaction data — including prompts (inputs),",
    "suggestions (outputs), and code snippets generated during Copilot sessions — to train and improve AI models.",
  ], "github-copilot"),
  opt_out_available: claim("yes", [GITHUB_SCOPE, GITHUB_OPT_OUT], "github-copilot"),
  opt_out_method: claim("Change the AI model training setting in Copilot settings", GITHUB_OPT_OUT, "github-copilot"),
  opt_out_url: claim(GITHUB_OPT_OUT_URL, [GITHUB_OPT_OUT, GITHUB_OPT_OUT_URL], "github-copilot"),
};

// figma.com
const FIGMA_STARTER_OUT = "Admins of a Starter team can toggle off content training at any time in the team's settings.";
const FIGMA_PRO_OUT = "Admins of a Professional team can toggle off content training at any time in the team's settings.";
const FIGMA_ORG = "By default, content training is turned off on Organization and Enterprise plans.";

// elevenlabs.io
const ELEVEN_OUT = "In addition, you may opt out of our use of your Content for training at any time by navigating to the 'Data use' menu in the 'Terms and Privacy' section of your ElevenLabs account.";
const ELEVEN_IMPROVE = "Your Content will no longer be used to improve our Services (including the Models) once the request has been processed by our team";
const ELEVEN_DOC_OUT = "Anyone can opt out of data use at any time by following the instructions below.";
const ELEVEN_METHOD = "Turn off \"Improve the models for everyone\" under Terms and privacy > Data use";
const eleven = (scope) => ({
  trains_by_default: claim("yes", [scope, ELEVEN_OUT, ELEVEN_IMPROVE], "elevenlabs-terms"),
  opt_out_available: claim("yes", ELEVEN_OUT, "elevenlabs-terms"),
  opt_out_method: claim(ELEVEN_METHOD, ELEVEN_OUT, "elevenlabs-terms"),
});
const ELEVEN_ZRM = claim("enterprise_only", "Zero Retention Mode is available to select enterprise customers.", "elevenlabs-zero-retention");

// deepseek.com
const DEEPSEEK_OUT = "If you refuse to allow us to process the data in the manner described above, you can opt out by turning off \"Improve the model for everyone\".";

// cohere.com
const COHERE_OUT = "You can opt out from your prompts and generations being used to train Cohere models in your dashboard settings at any time.";

// replit.com
const REPLIT_OUT = "Customers can opt out of the use of Customer Content to develop, train, and improve models and AI Features through the settings page.";

// bolt.new
const BOLT_OUT = "Except as described under “Bolt Forge” below, you may opt out of the model-development and dataset-licensing uses of Bolt Model Development Content described above at any time, free of charge and regardless of your plan, through your account settings or by contacting privacy@stackblitz.com.";
const bolt = {
  trains_by_default: claim("yes", "Unless you opt out and subject to the regional and consent rules below, we may use Bolt Model Development Content that is eligible under “Prospective Application” below to train, fine-tune, evaluate, benchmark, and improve artificial-intelligence models developed by or for StackBlitz.", "stackblitz-privacy"),
  opt_out_available: claim("yes", BOLT_OUT, "stackblitz-privacy"),
  opt_out_method: claim("Opt out in account settings or email privacy@stackblitz.com. EEA, UK and Swiss accounts are already excluded", [
    BOLT_OUT,
    "These practices also do not apply to accounts located in the European Economic Area, the United Kingdom, or Switzerland",
  ], "stackblitz-privacy"),
};

// lovable.dev
const LOVABLE_OUT = "You can opt out of model training at any time in your account settings, on any plan, at no cost, and it does not affect your use of AI features.";
const lovable = {
  trains_by_default: claim("yes", ["We use Customer Content and Usage Data — which may include Personal Data — to train, develop, fine-tune, and improve our AI models and AI-powered features", LOVABLE_OUT], "lovable-privacy"),
  opt_out_available: claim("yes", LOVABLE_OUT, "lovable-privacy"),
  opt_out_method: claim("Opt out of model training in account settings", LOVABLE_OUT, "lovable-privacy"),
};

// runway.com and suno.com: no training opt-out was found, so opt_out_available stays unclear.
const runway = {
  trains_by_default: claim("yes", "You acknowledge that Inputs and Outputs may be used by the Company to train and improve its AI models, algorithms and related technology, products and services (including for labeling, classification, content moderation and model training purposes).", "runway-terms"),
};
const suno = {
  trains_by_default: claim("yes", "We use certain User Activity Information, Submissions, Interactive Chat Information, and other Content to improve our Services, product offerings, promotional activity, and business, including to train and enhance the models that power our Services", "suno-privacy"),
};

// hubspot.com
const HUBSPOT = [
  "All products and plans",
  "Configure the AI model training settings to control if HubSpot may use your account's customer data to train HubSpot AI models.",
  "Toggle the AI Model Training switch on or off. By default, this setting will be toggled on.",
];
const hubspot = {
  trains_by_default: claim("yes", HUBSPOT, "hubspot-ai-settings"),
  opt_out_available: claim("yes", HUBSPOT, "hubspot-ai-settings"),
  opt_out_method: claim("A Super Admin turns off AI Model Training under Settings > Account management > AI > Access", [
    "Super Admins can opt out of AI model training at any time by configuring the AI model training option in your AI settings.",
    "On the Access tab, at the bottom, click to toggle the AI Model Training switch off. By default, the setting will be turned on.",
  ], "hubspot-ai-training"),
};

// intercom.com
const INTERCOM_OUT = "If you want to opt out of AI model training and fine-tuning, you can request an opt-out through Settings > Workspace > Security > AI model training and fine-tuning.";

// zendesk.com
const ZENDESK_OUT = "While most customers instruct Zendesk to train such functionality in order to improve the Services, Customer may opt out of research and model training by contacting Zendesk customer support and identifying the Zendesk subdomains that Customer wishes to be opted out.";

// zoom.com
const zoom = noTraining("Zoom does not use any of your audio, video, chat, screen sharing, attachments or other communications-like Customer Content (such as poll results, whiteboard and reactions) to train Zoom or third-party artificial intelligence models, unless authorized through your account settings.", "zoom-terms");

// fireflies.ai
const FIREFLIES_NO = "Fireflies does not use your meeting data to train AI models";
const fireflies = noTraining(FIREFLIES_NO, "fireflies-pricing");

// granola.ai
const GRANOLA_DEFAULT = "By default on Basic and Business plans, Granola may use anonymized data to improve our services.";
const GRANOLA_TOGGLE = "Open Settings > Preferences and find Use my data to improve models for everyone under Data & sharing.";
const granola = {
  trains_by_default: claim("yes", ["How Granola handles model training", GRANOLA_DEFAULT, "You can opt out at any time."], "granola-model-training"),
  opt_out_available: claim("yes", [GRANOLA_DEFAULT, "You can opt out at any time."], "granola-model-training"),
  opt_out_method: claim("Settings > Preferences > Data & sharing: turn off Use my data to improve models for everyone", GRANOLA_TOGGLE, "granola-model-training"),
};

// n8n.io
const n8n = noTraining("n8n will not (a) use Customer Content or Output to train any ML models", "n8n-ai-terms");

// supabase.com
const supabase = noTraining("To the extent Supabase utilizes artificial intelligence to provide features to Customer via the Services, and in Supabase's provision of the AI Tools, Supabase will not use, nor allow any third-party to use, Customer Data, Customer's AI Input, or any AI Output to train, fine-tune, or otherwise improve any artificial intelligence or machine learning model, without Customer's prior written consent.", "supabase-terms");

/** { domain, tier, checked, claims } */
export const TIER_FACTS = [
  ...rows("github.com", ["consumer_free", "paid_personal"], github),
  ...rows("figma.com", ["consumer_free"], {
    trains_by_default: claim("yes", "By default, content training is turned on for Starter teams.", "figma-content-training"),
    opt_out_available: claim("yes", FIGMA_STARTER_OUT, "figma-content-training"),
    opt_out_method: claim("A team admin turns off Content training in the team's settings", FIGMA_STARTER_OUT, "figma-content-training"),
  }),
  ...rows("figma.com", ["business_team"], {
    trains_by_default: claim("yes", ["By default, content training is turned on for Professional teams.", FIGMA_ORG], "figma-content-training"),
    opt_out_available: claim("yes", [FIGMA_PRO_OUT, FIGMA_ORG], "figma-content-training"),
    opt_out_method: claim("Professional: a team admin turns off Content training in the team's settings. Off by default on Organization and Enterprise", [FIGMA_PRO_OUT, FIGMA_ORG], "figma-content-training"),
  }),
  ...rows("elevenlabs.io", ["consumer_free"], eleven("if you access or use our Services free of charge (such a user, a “Free User”)")),
  ...rows("elevenlabs.io", ["paid_personal"], eleven("if you access or use our Services through a paid subscription plan (such a user, a “Paid User”)")),
  ...rows("elevenlabs.io", ["api_sdk"], {
    ...eleven("services (including mobile applications) and products accessible via the Website or our application programming interfaces (APIs), or otherwise made available to you by us (together with the Website, the “Services”)"),
    zero_data_retention: ELEVEN_ZRM,
  }),
  ...rows("elevenlabs.io", ["business_team"], {
    trains_by_default: claim("yes", [
      "ElevenLabs uses certain data you provide to us to improve the quality of our audio models for everyone.",
      "By default, we don't train on any data from our Enterprise customers, other than as may be necessary to provide services to such Enterprise customers.",
    ], "elevenlabs-data-use"),
    opt_out_available: claim("yes", ELEVEN_DOC_OUT, "elevenlabs-data-use"),
    opt_out_method: claim(`${ELEVEN_METHOD}. Off by default on Enterprise`, [
      ELEVEN_DOC_OUT,
      "In the Data use menu, you'll see a toggle called Improve the models for everyone.",
      "By default, we don't train on any data from our Enterprise customers",
    ], "elevenlabs-data-use"),
    zero_data_retention: ELEVEN_ZRM,
    dpa_available: claim("yes", "where you agree to these terms on behalf of an entity, you agree that the Data Processing Agreement governs ElevenLabs’s processing of any personal data contained within any content you input to our Services", "elevenlabs-terms"),
  }),
  ...rows("deepseek.com", ["consumer_free"], {
    trains_by_default: claim("yes", ["we may, to a minimal extent, use Inputs and Outputs to provide, maintain, operate, develop or improve the Services or the underlying technologies supporting the Services.", DEEPSEEK_OUT], "deepseek-terms"),
    opt_out_available: claim("yes", DEEPSEEK_OUT, "deepseek-terms"),
    opt_out_method: claim("Turn off \"Improve the model for everyone\"", DEEPSEEK_OUT, "deepseek-terms"),
  }),
  ...rows("cohere.com", ["api_sdk"], {
    trains_by_default: claim("yes", [
      "TO IMPROVE AND ENHANCE THE SERVICES, COHERE PRODUCTS AND COHERE’S OTHER OFFERINGS.",
      "COHERE SHALL NOT TRAIN COHERE MODELS ON CUSTOMER INPUTS OR CUSTOMER OUTPUTS",
      "WHERE CUSTOMER HAS EXERCISED THE OPTION TO OPT-OUT FROM SUCH TRAINING",
    ], "cohere-saas-agreement"),
    opt_out_available: claim("yes", COHERE_OUT, "cohere-data-commitments"),
    opt_out_method: claim("Cohere dashboard > Settings > Data Controls: set the toggle to Off", [COHERE_OUT, "select “Data Controls” under your Settings in the left hand menu bar of the Cohere Platform. Adjust the toggle to ‘Off’ to opt out."], "cohere-data-commitments"),
    zero_data_retention: claim("enterprise_only", "Because of this, we only allow ZDR for enterprise customers who can make additional commitments about their usage of the Cohere Services.", "cohere-data-commitments"),
    retention_days: claim(30, "We automatically delete logged prompts and generations after 30 days, unless we need it to comply with a legal requirement or customer contract", "cohere-data-commitments"),
    retention_note: claim("Applies to logged prompts and generations. Legal, contract and abuse exceptions apply, and training data may be kept separately.", ["We automatically delete logged prompts and generations after 30 days, unless we need it to comply with a legal requirement or customer contract", "Data you allow us to use for training purposes may be retained separately in accordance with our agreement with you."], "cohere-data-commitments"),
    dpa_available: claim("yes", "Contact privacy@cohere.com if you are a SaaS Platform customer and need a Data Processing Addendum.", "cohere-data-commitments"),
  }),
  ...rows("supabase.com", ["paid_personal"], supabase),
  ...rows("supabase.com", ["business_team"], {
    ...supabase,
    dpa_available: claim("yes", "The Parties agree to comply with the Data Processing Addendum, which is incorporated into this Agreement", "supabase-terms"),
  }),
  ...rows("replit.com", ["business_team"], {
    trains_by_default: claim("yes", ["Replit may also use Customer Content to develop, train, and improve its models and AI Features.", REPLIT_OUT], "replit-pro-agreement"),
    opt_out_available: claim("yes", REPLIT_OUT, "replit-pro-agreement"),
    opt_out_method: claim("Opt out on the Replit settings page", REPLIT_OUT, "replit-pro-agreement"),
    dpa_available: claim("yes", "forms part of and is incorporated into the applicable Replit Pro Agreement or Replit Enterprise Agreement", "replit-dpa"),
  }),
  ...rows("bolt.new", ["consumer_free", "paid_personal"], bolt),
  ...rows("bolt.new", ["business_team"], noTraining([
    "Excluded Accounts. This Section 3.5 does not apply to:",
    "organization-managed accounts, including Teams and Enterprise workspaces",
  ], "stackblitz-terms")),
  ...rows("lovable.dev", ["consumer_free", "paid_personal"], lovable),
  ...rows("lovable.dev", ["business_team"], {
    ...noTraining(["What we do not train on.", "Business and Enterprise Customer Content or Usage Data. We set out this prohibition in our Data Processing Agreement."], "lovable-privacy"),
    dpa_available: claim("yes", "If you're on a Business or Enterprise plan, your usage includes our Data Processing Agreement (DPA).", "lovable-dpa"),
  }),
  ...rows("runway.com", ["consumer_free", "paid_personal"], runway),
  ...rows("suno.com", ["consumer_free", "paid_personal"], suno),
  ...rows("hubspot.com", ["consumer_free", "business_team"], hubspot),
  ...rows("intercom.com", ["business_team"], {
    trains_by_default: claim("yes", ["The Fin CX Models are trained using de-identified customer data (as described below) from production Fin conversation logs.", INTERCOM_OUT], "intercom-model-training"),
    opt_out_available: claim("yes", INTERCOM_OUT, "intercom-model-training"),
    opt_out_method: claim("Request an opt-out under Settings > Workspace > Security > AI model training and fine-tuning", INTERCOM_OUT, "intercom-model-training"),
    dpa_available: claim("yes", "All data processing activities carried out as part of the Services will be governed by the Data Processing Addendum", "intercom-terms"),
  }),
  ...rows("zendesk.com", ["business_team"], {
    trains_by_default: claim("yes", ["Zendesk provides certain artificial intelligence or machine learning functionality built on models trained on Zendesk customer experience data.", ZENDESK_OUT], "zendesk-supplemental-terms"),
    opt_out_available: claim("yes", ZENDESK_OUT, "zendesk-supplemental-terms"),
    opt_out_method: claim("Contact Zendesk customer support and name the subdomains to opt out", ZENDESK_OUT, "zendesk-supplemental-terms"),
  }),
  ...rows("zoom.com", ["consumer_free", "paid_personal"], zoom),
  ...rows("zoom.com", ["business_team"], {
    ...zoom,
    dpa_available: claim("yes", "Zoom provides these commitments to enterprise and business customers by incorporating the Zoom DPA into the Zoom Terms of Service and other applicable Zoom terms.", "zoom-gdpr"),
  }),
  ...rows("fireflies.ai", ["consumer_free", "paid_personal"], fireflies),
  ...rows("fireflies.ai", ["business_team"], {
    ...fireflies,
    dpa_available: claim("yes", "If you are an organization, company, legal entity, or authorized user acting on behalf of such entity, these Terms incorporate by reference Fireflies' Data Processing Addendum (“DPA”).", "fireflies-terms"),
  }),
  ...rows("fireflies.ai", ["api_sdk"], noTraining([
    "our application programming interfaces and model context protocol servers (the “APIs”)",
    "will not use your User Content to train, retrain, fine-tune or otherwise improve any generative artificial intelligence models.",
  ], "fireflies-terms")),
  ...rows("granola.ai", ["consumer_free"], granola),
  ...rows("granola.ai", ["business_team"], {
    ...granola,
    opt_out_method: claim("Business: Settings > Preferences > Data & sharing, turn off Use my data to improve models for everyone. Enterprise is opted out by default", [GRANOLA_TOGGLE, "Enterprise customers are opted out by default."], "granola-model-training"),
  }),
  ...rows("n8n.io", ["paid_personal"], n8n),
  ...rows("n8n.io", ["business_team"], {
    ...n8n,
    dpa_available: claim("yes", "If you would like to sign our Data Processing Agreement, please do so", "n8n-dpa"),
  }),
];

/** Things to check before approving. Rendered into README.md. */
export const NOTES = [
  ["\"Trains by default: yes\"", "mostly rests on \"may use\" or \"we use\" together with an opt-out. Only Figma, HubSpot and Granola use the words \"by default\"."],
  ["supabase.com", "the no-training term contradicts the published red `not_compliant` verdict, which rests on a privacy-notice line about improving the service. No `consumer_free` row was seeded, because that would override the published verdict in the default view. See `research/2026-12-24-published-verdict-recheck.md`."],
  ["cohere.com / `api_sdk`", "the SaaS Agreement lets Cohere train unless the customer opts out, but another page says data is used \"if you are opted in\". The contract was followed. It covers paid accounts on Cohere's own platform, not trial keys or private and cloud deployments. The published `compliant` verdict is covered in `research/2026-12-24-published-verdict-recheck.md`."],
  ["bolt.new / `consumer_free`, `paid_personal`", "accounts in the EEA, UK and Switzerland are excluded from training. The schema has no region field, so the row shows the rule for everyone else and the opt-out text says who is excluded."],
  ["bolt.new / `business_team`", "the terms exclude Teams and Enterprise outright. The privacy policy adds that an organisation's admin can turn training on."],
  ["Mixed business plans: figma.com, elevenlabs.io, granola.ai, replit.com", "Enterprise plans are not trained on by default, but a smaller team plan is. The row records the weaker plan, as wave 1 did for Zapier and Grammarly. For Replit it rests on the Pro Agreement (up to 15 collaborators)."],
  ["lovable.dev", "the privacy policy excludes Business and Enterprise content and usage data. The older DPA (November 2025) still lets Lovable tune its own models on \"Service Data\" with no opt-out. Lovable markets Pro to \"teams\"; it is recorded as `paid_personal`."],
  ["runway.com and suno.com", "no training opt-out was found on the terms or privacy pages. `opt_out_available` is left `unclear`, which evaluates to `not_compliant`, the same as the published verdict."],
  ["zoom.com", "\"unless authorized through your account settings\" is an opt-in. Zoom's update notes describe it for Virtual Agent and Contact Center customers who enrol."],
  ["fireflies.ai", "the API row covers generative AI models only. The terms also allow Fireflies to derive usage and statistical data from content."],
  ["intercom.com", "trial, HIPAA and EU or Australia hosted workspaces, and some older contracts, are excluded from training automatically."],
  ["n8n.io", "the privacy policy separately allows de-identified data derived from content to be used to improve features."],
  ["figma.com / `consumer_free`", "the page does not call Starter free, but contrasts it with paid teams (\"a Starter or paid team\")."],
  ["One statement for every customer", "DeepSeek, HubSpot, Runway, Suno and Zoom do not split their training terms by plan, so each row rests on a statement covering all users."],
  ["github.com / `paid_personal`", "the FAQ heading names Pro and Pro+. It does not mention Copilot Max."],
];

/** Considered and left out, with the reason. Rendered into README.md. */
export const OMITTED = [
  ["midjourney.com, miro.com, canva.com", "**No usable page.** Midjourney's and Miro's help centres and Canva's trust, terms and AI pages refuse automated reads (HTTP 403). Canva's privacy policy loaded, but it does not say whether training is on or off by default."],
  ["otter.ai", "Training is stated for all users, but the privacy policy names no opt-out and the enterprise page offers one to Enterprise only. The opt-out used for the published verdict is on help.otter.ai, which was not reachable, so a row would have turned the verdict red on missing evidence."],
  ["supabase.com (`consumer_free`, `api_sdk`)", "Free: see the note above. API: no separate terms."],
  ["cohere.com (`consumer_free`, `business_team`)", "Free: trial inputs may be used to improve Cohere's models, with no opt-out stated. That conflicts with the published `compliant` verdict, so no row was seeded until it is settled. Business: no separate team plan was described."],
  ["deepseek.com (`api_sdk`)", "The API has its own terms, which do not say whether inputs train models."],
  ["replit.com (`consumer_free`, `paid_personal`)", "The terms and privacy policy do not say whether Starter or Core content trains models."],
  ["runway.com (`business_team`, `api_sdk`)", "Enterprise content is not trained on, but the Team plan falls under the consumer terms. Those have no opt-out, so one verdict would be wrong for one of the two plans. The developer API terms are on a host that was not reachable."],
  ["figma.com, granola.ai (`paid_personal`)", "Neither vendor's page describes an individual paid plan."],
  ["n8n.io (`consumer_free`)", "The terms cover paid and Enterprise plans. The free self-hosted edition is not addressed."],
  ["bolt.new, lovable.dev, zoom.com, granola.ai, n8n.io, hubspot.com, intercom.com, zendesk.com, suno.com (`api_sdk`)", "No page read states training terms for a separate API tier."],
  ["hubspot.com, intercom.com, zendesk.com, suno.com (other tiers)", "No matching plan was described on the pages read."],
  ["github.com (`business_team`)", "GitHub's Generative AI Services Terms say \"GitHub will not use Inputs or Outputs to train generative AI models\", but only for purchases made directly under a volume licensing agreement. Other Copilot Business purchases are not covered, and the Copilot FAQ does not say."],
  ["github.com (`api_sdk`)", "No page read states terms for an API tier."],
  ["google.com, microsoft.com, amazon.com", "`shared_domain` is true in `frontend/data/tools.json`, and the evaluator ignores tier facts for shared domains."],
];

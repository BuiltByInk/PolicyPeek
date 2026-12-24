/**
 * Single source of truth for the 2026-12-24 `tool_tier_facts` package.
 *
 * Rules this file follows:
 * - A field that is not listed is written as 'unclear' / NULL. Nothing is inferred
 *   from a consumer plan, a marketing page or general knowledge.
 * - Every listed value carries a verbatim vendor quote already stored in this repo.
 *   `file` names where; generate.mjs refuses to run if any quote part is not
 *   found there word for word (only whitespace and quote-mark style may differ).
 * - A quote array means separate sentences from the same page. They are joined
 *   with " […] " so a reader can see the join.
 * - "Trains: no" is only recorded where the quote covers every plan in that tier.
 *
 * STATUS gates the bundled snapshots: scripts/generate-registry-snapshot.mjs puts
 * tier facts in the CLI/MCP/extension/website data only when it is "approved".
 * Elliot flips it at the same time as apply.sql is run on production.
 */
export const STATUS = "approved";
export const PACKAGE_ID = "tier-facts-2026-12-24";

const QA = "research/qa-sources";
const FACTS_EVIDENCE = "frontend/data/policy-facts-evidence.json";
const CATALOG = "frontend/data/tools.json";

/** One sourced claim. */
const claim = (value, quote, file) => ({ value, quote, file });
const NO_TRAINING = (quote, file) => ({
  trains_by_default: claim("no", quote, file),
  opt_out_available: claim("not_applicable", quote, file),
});

const OPENAI = "By default, we don't use inputs or outputs from ChatGPT Business, ChatGPT Enterprise, ChatGPT Edu, or our API to improve our models.";
const OPENAI_URL = "https://help.openai.com/en/articles/5722486-how-your-data-is-used-to-improve-model-performance";
const ANTHROPIC_TERMS = `${QA}/2026-11-18-anthropic/commercial-terms.txt`;
const ANTHROPIC_URL = "https://www.anthropic.com/legal/commercial-terms";
const anthropic = {
  ...NO_TRAINING("Anthropic may not train models on Customer Content from Services.", ANTHROPIC_TERMS),
  dpa_available: claim(
    "yes",
    "Data submitted through the Services will be processed in accordance with the Anthropic Data Processing Addendum",
    ANTHROPIC_TERMS,
  ),
};
const MISTRAL = `${QA}/2026-10-28/audit/mistral.txt`;
const MISTRAL_URL = "https://help.mistral.ai/en/articles/455207-can-i-opt-out-of-my-input-or-output-data-being-used-for-training";
const RECRAFT = "Content submitted through a Group Workspace subscription, or through our API, is not used to train Recraft's models, and no opt-out is needed for that content.";
const RECRAFT_FILE = "data-updates/2026-12-23-wave1-facts-enrichment/web-evidence.json";
const RECRAFT_URL = "https://www.recraft.ai/legal/privacy";
const JETBRAINS = `${QA}/2026-10-28/audit/jbdata.txt`;
const JETBRAINS_URL = "https://www.jetbrains.com/legal/docs/terms/product_data_collection/";
const NOTION = `${QA}/2026-10-28/notion-ai-security-practices.txt`;
const WINDSURF_TRAINS = "By default, we may use your data for model training purposes to improve and enhance the Services.";
const WINDSURF_URL = "https://docs.devin.ai/admin/security";
const WINDSURF_PAID = "If you’re on a paid plan, you can opt out at any time by turning off Allow training under Data controls & privacy in Settings > General.";
const WINDSURF_TEAM = "On the Teams plan, only an administrator can exercise the opt-out.";

/**
 * { domain, tier, source_url, checked, claims, retention_note? }
 * `checked` is the date the quoted page was last read, taken from the evidence.
 */
export const TIER_FACTS = [
  { domain: "openai.com", tier: "api_sdk", source_url: OPENAI_URL, checked: "2026-10-28", claims: NO_TRAINING(OPENAI, FACTS_EVIDENCE) },
  { domain: "openai.com", tier: "business_team", source_url: OPENAI_URL, checked: "2026-10-28", claims: NO_TRAINING(OPENAI, FACTS_EVIDENCE) },
  { domain: "claude.com", tier: "api_sdk", source_url: ANTHROPIC_URL, checked: "2026-11-18", claims: anthropic },
  { domain: "claude.com", tier: "business_team", source_url: ANTHROPIC_URL, checked: "2026-11-18", claims: anthropic },
  {
    domain: "mistral.ai",
    tier: "api_sdk",
    source_url: MISTRAL_URL,
    checked: "2026-10-28",
    claims: {
// trains_by_default stays unclear: the page tells API customers how to opt out
      // but never states that API data is used by default.
      opt_out_available: claim("yes", "You may opt out of data training for Mistral Studio and related API services by following the steps below:", MISTRAL),
      opt_out_method: claim(
        "Admin panel > Privacy > Anonymous improvement data: turn the toggle off",
        "In the Admin panel, open the Privacy menu in the left-hand navigation bar. Under the Anonymous improvement data section, disable the toggle to prevent API calls and related data from being used to improve Mistral's services.",
        MISTRAL,
      ),
    },
  },
  {
    domain: "mistral.ai",
    tier: "business_team",
    source_url: MISTRAL_URL,
    checked: "2026-10-28",
    claims: {
      trains_by_default: claim("yes", ["Vibe: users are not opted out by default and can opt out at any time in their settings.", "Vibe (Teams): Administrators can disable data training usage for the entire organization."], MISTRAL),
      opt_out_available: claim("yes", "Vibe (Teams): Administrators can disable data training usage for the entire organization.", MISTRAL),
      opt_out_method: claim(
        "An administrator opens the Admin panel, selects Vibe, then turns off \"Allow your interactions to be used to train our models\" under Privacy",
        "Select Vibe under the Manage section. Under the Privacy section, disable the toggle labelled Allow your interactions to be used to train our models.",
        MISTRAL,
      ),
    },
  },
  {
    domain: "perplexity.ai",
    tier: "business_team",
    source_url: "https://www.perplexity.ai/help-center/en/articles/11564572-data-collection-at-perplexity",
    checked: "2026-10-28",
    claims: {
      ...NO_TRAINING("As a Perplexity Enterprise user, your data is never used for AI training purposes.", `${QA}/2026-10-28/perplexity-data-collection.txt`),
      retention_note: claim("Uploaded files are kept for 7 days. No single period is stated for other data.", "Uploaded files are retained for only 7 days", `${QA}/2026-10-28/perplexity-data-collection.txt`),
    },
  },
  { domain: "deepl.com", tier: "business_team", source_url: "https://www.deepl.com/en/privacy", checked: "2026-10-15", claims: NO_TRAINING("your texts will not be used to improve the quality of our services.", FACTS_EVIDENCE) },
  { domain: "recraft.ai", tier: "api_sdk", source_url: RECRAFT_URL, checked: "2026-12-23", claims: NO_TRAINING(RECRAFT, RECRAFT_FILE) },
  { domain: "recraft.ai", tier: "business_team", source_url: RECRAFT_URL, checked: "2026-12-23", claims: NO_TRAINING(RECRAFT, RECRAFT_FILE) },
  {
    domain: "kimi.com",
    tier: "business_team",
    source_url: "https://www.kimi.com/en/help/others/data-usage",
    checked: "2026-10-24",
    claims: NO_TRAINING("A core commitment of Kimi Business (the enterprise plan) is that enterprise data does not enter the model training pipeline, and personal and enterprise workspaces are fully isolated.", FACTS_EVIDENCE),
  },
  {
    domain: "notion.com",
    tier: "business_team",
    source_url: "https://www.notion.com/help/notion-ai-security-practices",
    checked: "2026-10-28",
    claims: {
      ...NO_TRAINING("By default, neither Notion nor our AI providers use your Customer Data to train any models.", NOTION),
      retention_days: claim(30, ["Free, Plus, and Business", "AI provider retains your data for 30 days or fewer, then deletes it."], NOTION),
      retention_note: claim("Applies to Notion's AI providers on the Free, Plus and Business plans. Enterprise varies by model.", ["Free, Plus, and Business", "AI provider retains your data for 30 days or fewer, then deletes it."], NOTION),
      dpa_available: claim("yes", "enter into a written agreement that imposes data protection obligations consistent with our commitments to you, as described in our Data Processing Addendum", NOTION),
    },
  },
  {
    domain: "slack.com",
    tier: "business_team",
    source_url: "https://slack.com/intl/en-gb/trust/data-management/privacy-principles",
    checked: "2026-11-09",
    claims: {
      trains_by_default: claim("yes", ["To develop predictive models for features such as emoji and channel recommendations, our systems analyse Customer Data (e.g. messages, content and files) submitted to Slack", "If you want to exclude your Customer Data from helping to train Slack global models, you can opt out."], CATALOG),
      opt_out_available: claim("yes", "If you want to exclude your Customer Data from helping to train Slack global models, you can opt out.", CATALOG),
      opt_out_method: claim(
        "A workspace or org owner emails feedback@slack.com with the workspace/org URL and the subject line 'Slack global model opt-out request'",
        "To opt out, please have your org, workspace owners or primary owner contact our Customer Experience team at feedback@slack.com with your workspace/org URL and the subject line 'Slack global model opt-out request'.",
        CATALOG,
      ),
    },
  },
  { domain: "jetbrains.com", tier: "paid_personal", source_url: JETBRAINS_URL, checked: "2026-10-28", claims: NO_TRAINING("We do not collect Detailed code-related data from our commercial users unless explicit, informed consent has been obtained in advance.", JETBRAINS) },
  { domain: "jetbrains.com", tier: "business_team", source_url: JETBRAINS_URL, checked: "2026-10-28", claims: NO_TRAINING(["Detailed code-related data can be used for product improvement and training AI models.", "Additionally, collecting Detailed code-related data is disallowed by default and can only be enabled by a company admin."], JETBRAINS) },
  {
    domain: "grammarly.com",
    tier: "business_team",
    source_url: "https://support.grammarly.com/hc/en-us/articles/25555503115277-Product-Improvement-and-Training-Control",
    checked: "2026-10-28",
    claims: {
      trains_by_default: claim("yes", "For multi-user team accounts purchased directly through our website, Product Improvement and Training will initially be on, and an admin can opt out for their entire organization.", `${QA}/2026-10-28/audit/gram.txt`),
      opt_out_available: claim("yes", "For multi-user team accounts purchased directly through our website, Product Improvement and Training will initially be on, and an admin can opt out for their entire organization.", `${QA}/2026-10-28/audit/gram.txt`),
      opt_out_method: claim("An admin turns off Product Improvement and Training at account.grammarly.com/admin/data_settings", "Only admins can change the Product Improvement and Training setting for multi-user accounts at account.grammarly.com/admin/data_settings.", CATALOG),
    },
  },
  {
    domain: "cursor.com",
    tier: "business_team",
    source_url: "https://docs.grok.com/build/agents-window/help/security-and-privacy/privacy",
    checked: "2026-12-15",
    claims: NO_TRAINING(["Privacy Mode ensures your code is never used for training by Grok Build or other AI model providers.", "For teams, Privacy Mode is enabled by default for all team members."], CATALOG),
  },
  {
    domain: "windsurf.com",
    tier: "paid_personal",
    source_url: WINDSURF_URL,
    checked: "2026-12-12",
    claims: {
      trains_by_default: claim("yes", WINDSURF_TRAINS, CATALOG),
      opt_out_available: claim("yes", WINDSURF_PAID, CATALOG),
      opt_out_method: claim("Settings > General > Data controls & privacy: turn off Allow training", WINDSURF_PAID, CATALOG),
    },
  },
  {
    domain: "windsurf.com",
    tier: "business_team",
    source_url: WINDSURF_URL,
    checked: "2026-12-12",
    claims: {
      trains_by_default: claim("yes", WINDSURF_TRAINS, CATALOG),
      opt_out_available: claim("yes", WINDSURF_TEAM, CATALOG),
      opt_out_method: claim("An administrator turns off Allow training under Data controls & privacy in Settings > General", [WINDSURF_PAID, WINDSURF_TEAM], CATALOG),
    },
  },
  { domain: "sourcegraph.com", tier: "business_team", source_url: "https://sourcegraph.com/terms/cody-notice", checked: "2026-11-30", claims: NO_TRAINING("No, Cody does not train on your code unless you provide permission.", FACTS_EVIDENCE) },
  { domain: "tabnine.com", tier: "business_team", source_url: "https://docs.tabnine.com/main/welcome/readme/privacy.md", checked: "2026-10-24", claims: NO_TRAINING("Tabnine does not train on your code.", FACTS_EVIDENCE) },
  {
    domain: "zapier.com",
    tier: "business_team",
    source_url: "https://zapier.com/legal/automation-platform-information",
    checked: "2026-10-24",
    claims: {
      trains_by_default: claim("yes", "Enterprise customers are automatically opted out of Zapier using their content for model training and improvement purposes. All other customers may opt out at any time.", CATALOG),
      opt_out_available: claim("yes", "All other customers may opt out at any time.", CATALOG),
    },
  },
  {
    domain: "v0.app",
    tier: "paid_personal",
    source_url: "https://v0.app/policy",
    checked: "2026-12-02",
    claims: NO_TRAINING("(b) on a paid Pro plan and have not opted in to Model Training as described in Section 3 of our Terms of Service, we will not use or share the content you input and output through our AI products for Model Training", CATALOG),
  },
  {
    domain: "asana.com",
    tier: "business_team",
    source_url: "https://asana.com/terms/privacy-statement",
    checked: "2026-12-23",
    claims: {
      trains_by_default: claim("yes", "When features powered by Asana AI are enabled in your domain, we use metadata related to your domain’s use of Asana to train machine learning models.", CATALOG),
      opt_out_available: claim("yes", "To opt out of data contributions for LLM analysis of usage patterns to improve our products and services, you may change your settings in the Admin Console.", CATALOG),
      opt_out_method: claim("Change the data contribution setting in the Admin Console", "To opt out of data contributions for LLM analysis of usage patterns to improve our products and services, you may change your settings in the Admin Console.", CATALOG),
    },
  },
];

/** Considered and left out, with the reason. Rendered into README.md. */
export const OMITTED = [
  ["github.com", "The stored quote says Business and Enterprise users are \"not affected by this update\". That is not a statement that they are never trained on."],
  ["figma.com", "Training is off on Organization and Enterprise, but Starter teams are on by default, and Professional is not covered by a stored quote."],
  ["miro.com, meshy.ai, v0.app (business)", "The stored quotes cover the Enterprise plan only, not every team plan."],
  ["deepl.com (API)", "The no-training quote covers API Pro. API Free is not covered, so the API tier stays unverified."],
  ["cohere.com (API)", "The stored quote covers private and third-party cloud deployments only, not Cohere's own hosted API."],
  ["elevenlabs.io, deepseek.com, supabase.com, runway.com, lovable.dev", "No verbatim API or business-plan quote is stored in this repo."],
  ["amazon.com, google.com, microsoft.com", "Shared-domain tools: the evaluator ignores tier facts for these by design."],
  ["groq.com, together.ai, replicate.com", "Not in the catalog."],
];

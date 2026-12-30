/**
 * What this package changes. Every quote is in evidence/ word for word: generate.mjs refuses it otherwise.
 * No verdict is written here. generate.mjs gets it from computeVerdict() in backend/src/rules.ts, and stops
 * if any verdict would change. The state each card must be in first is in before.json.
 */
export const PACKAGE_ID = "flagship-freshness-refresh-2026-12-30";
export const CHECKED = "2026-12-30";
export const LAST_CHECKED_AT = "2026-12-30T10:45:00.000Z";

const quote = (...parts) => parts.map(([file, text]) => ({ file, text }));

const COPILOT = ["github-copilot-policies", "Starting on April 24, 2026, if you have a Copilot Free, Copilot Pro, Copilot Pro+, or Copilot Max plan, GitHub may use your interactions with GitHub features and services—including inputs, outputs, code snippets, and associated context—to train and improve AI models."];
const COPILOT_OUT = ["github-copilot-policies", "Select the \"Allow GitHub to use my data for AI model training\" dropdown menu and click Disabled."];
const COPILOT_BUSINESS = ["github-copilot-policies", "GitHub does not use Copilot Business or Copilot Enterprise customer data to train AI models."];
const FIGMA_STARTER = "By default, content training is turned on for Starter teams. Admins of a Starter team can toggle off content training at any time in the team's settings.";
const FIGMA_PRO = "By default, content training is turned on for Professional teams. Admins of a Professional team can toggle off content training at any time in the team's settings.";
const FIGMA_ORG = "By default, content training is turned off on Organization and Enterprise plans.";
const GRAM_ON = "Data Training is on for individual users by default.";
const GRAM_OUT = [["grammarly-data-training", "Go to your account’s privacy settings at account.grammarly.com/security/privacy."], ["grammarly-data-training", "Click the “Data Training” toggle to change its setting."]];
const GRAM_KEEP = "We retain personal data for as long as necessary to provide our products to you, to complete the transactions you have requested, to comply with our legal obligations, to resolve disputes, and for other legitimate business purposes. We retain the data we collect for different periods of time depending on what it is, how it’s used, and how you configure your settings.";
const PPLX_OUT = ["Go to the Preferences page", "Under Artificial Intelligence, locate the AI data retention toggle", "Toggle off to opt out of AI training data collection"];
const JB_TRAINS = "Detailed code-related data can be used for product improvement and training AI models.";
const JB_DEFAULT = "We may collect analytics as specified above by default based on our legitimate interest. You may opt out in the product settings.";

/**
 * `sources`: the evidence files behind the card, in the order the card cites them.
 * `card`, `facts`, `evidence`: only what changes. Every other stored quote is looked up again in `sources`
 * and re-dated, so a quote the vendor has removed stops the build.
 */
export const CHANGES = {
  // --- Wording or sources refreshed ---
  "github.com": {
    sources: ["github-copilot-policies", "github-privacy-statement"],
    card: {
      summary: `Rated on Copilot's individual plans. GitHub's Copilot settings page says: "${COPILOT[1]}" To opt out, open Copilot settings and set "Allow GitHub to use my data for AI model training" to Disabled. Students and teachers who get Copilot Pro free through GitHub Education "aren’t affected by this change and don’t need to opt out." Business plans: "${COPILOT_BUSINESS[1]}"`,
    },
    facts: {
      opt_out_method: "Copilot settings: set \"Allow GitHub to use my data for AI model training\" to Disabled",
      opt_out_url: "https://docs.github.com/en/copilot/how-tos/manage-your-account/manage-policies",
      business_plan_note: "Copilot Business and Copilot Enterprise customer data is not used to train AI models",
      source: "github-copilot-policies",
    },
    evidence: { trains_by_default: quote(COPILOT), opt_out_method: quote(COPILOT_OUT), opt_out_available_on: quote(COPILOT), business_plan_differs: quote(COPILOT_BUSINESS) },
  },
  "figma.com": {
    sources: ["figma-content-training", "figma-privacy"],
    card: { summary: `Rated on the free Starter plan: "${FIGMA_STARTER}" The paid Professional plan starts the same way: "${FIGMA_PRO}" Higher plans: "${FIGMA_ORG}"` },
  },
  "grammarly.com": {
    sources: ["grammarly-data-training", "superhuman-privacy"],
    card: {
      summary: `Grammarly has renamed this setting "Data Training". Its help page says: "${GRAM_ON}" To switch it off on Free and Premium, use the Data Training toggle at account.grammarly.com/security/privacy. On Pro with one user, it is at account.grammarly.com/admin/data_settings. "Only admins can change the Data Training setting for multi-user accounts." With it off, your content "will not be used for data training", but "We may still collect non-content data, such as writing statistics (total words written, types of suggestions accepted, mistakes made, etc.), and may use that data for training." On accounts bought through Grammarly's sales team and Grammarly for Education accounts, "Data Training is off by default".`,
      data_retention: GRAM_KEEP,
    },
    facts: { opt_out_method: "Switch off the Data Training toggle at account.grammarly.com/security/privacy", source: "grammarly-data-training", opt_out: "grammarly-data-training" },
    evidence: {
      trains_by_default: quote(["grammarly-data-training", GRAM_ON]),
      opt_out_method: quote(...GRAM_OUT),
      opt_out_available_on: quote(["grammarly-data-training", "The Data Training control allows users of Grammarly Free, Premium, and Pro accounts to opt out of allowing us to use their content to train our AI models."]),
    },
  },
  "perplexity.ai": {
    sources: ["perplexity-data-collection", "perplexity-account-settings"],
    card: {
      summary: `"For Free, Perplexity Pro and Perplexity Max users, AI Data Retention is enabled by default. However, these users can control whether their data is used for AI model training." To opt out, open your settings, then: "${PPLX_OUT[0]}", "${PPLX_OUT[1]}", "${PPLX_OUT[2]}". "Opt-outs only apply to data collected after the opt-out date". "Previously collected training data cannot be deleted or removed". "Enterprise customers’ data is never used or retained for training AI models". After opting out, "Data may still be processed for service operation, legal compliance, and product improvement". Source: Data Collection at Perplexity (last modified 20 November 2026).`,
    },
    evidence: { opt_out_method: quote(...PPLX_OUT.map((x) => ["perplexity-data-collection", x])) },
  },
  "jetbrains.com": {
    sources: ["jetbrains-data-collection", "jetbrains-ai-platform-terms"],
    card: {
      summary: `Rated on the free Non-commercial licence. JetBrains' data collection notice (version 1.6, updated 7 July 2026) says: "${JB_TRAINS}" For that licence: "${JB_DEFAULT}" Individual commercial licences are asked first: "We start collecting analytics only with your explicit consent." JetBrains' AI terms (effective 15 December 2026) separately say it will not use inputs or outputs to train language models that could reveal them, "unless You expressly agree to it."`,
    },
    facts: { source: "jetbrains-data-collection" },
  },
  "slack.com": {
    sources: ["slack-principles", "slack-ai-security"],
    // Same quotes. Only the closing note about when the pages were read changes.
    replace: [
      "Sources have no page date; privacy principles fetched 8 November 2026 and re-checked 9 November 2026; Security for AI features fetched 9 November 2026.",
      "The two pages have no page date; both were read on 30 December 2026.",
    ],
  },
  "granola.ai": {
    sources: ["granola-privacy", "granola-model-training"],
    evidence: {
      opt_out_method: quote(["granola-model-training", "On Basic and Business plans, you can opt out at any time:"]),
      opt_out_available_on: quote(["granola-model-training", "Granola may use anonymized data to improve our services on Basic and Business plans, unless you opt out."]),
    },
  },
  "deepseek.com": {
    sources: ["deepseek-terms"],
    // The card had no quote behind "trains by default". The clause was already on the cited page.
    evidence: { trains_by_default: quote(["deepseek-terms", "we may, to a minimal extent, use Inputs and Outputs to provide, maintain, operate, develop or improve the Services or the underlying technologies supporting the Services."]) },
  },

  // --- Read again, nothing to reword: dates only ---
  "claude.com": { sources: ["claude-privacy", "claude-commercial-terms"] },
  "notion.com": { sources: ["notion-ai-security"] },
  "runway.com": { sources: ["runway-terms"] },
  "copy.ai": { sources: ["copyai-privacy"] },
  "ideogram.ai": { sources: ["ideogram-privacy"] },
  "lovable.dev": { sources: ["lovable-privacy"] },
  "semrush.com": { sources: ["semrush-ai-terms"] },
  "zapier.com": { sources: ["zapier-automation-info", "zapier-terms"] },
  "poe.com": { sources: ["poe-privacy"] },
  "suno.com": { sources: ["suno-privacy"] },
  "ahrefs.com": { sources: ["ahrefs-terms"] },
  "mistral.ai": { sources: ["mistral-opt-out"] },
};

/**
 * What this package changes. Every quote is in evidence/ word for word: generate.mjs refuses it otherwise.
 * No verdict is written here. generate.mjs gets it from computeVerdict() in backend/src/rules.ts, and stops
 * if any verdict would change. The state each card must be in first is in before.json.
 */
export const PACKAGE_ID = "quote-source-fixes-2026-12-30";
export const CHECKED = "2026-12-30";
export const LAST_CHECKED_AT = "2026-12-30T11:25:00.000Z";

/** The repo has policy facts for these, but live D1 may not (DECISIONS_NEEDED.md, 25 December). Both states are accepted. */
export const FACTS_OPTIONAL = ["raycast.com", "retool.com"];

const quote = (...parts) => parts.map(([file, text]) => ({ file, text }));

const N8N = "We do not use personal data processed in connection with the Website or Services, including data from third-party services or integrations, to train n8n or third party machine learning (ML) models.";
const RAYCAST = "Raycast does not use Inputs to train, tune or customise its models.";
const RAYCAST_PROVIDERS = "Where available, we configure AI providers so that inputs and outputs are not used to train their models and are subject to zero data retention.";
const KAGI = "When you use the Assistant by Kagi, your data is never used to train AI models (not by us or by the LLM providers), and no account information is shared with the LLM providers.";
const RETOOL_AGENTS = "Neither Retool nor the providers of the third-party models will use agent inputs or outputs to train or fine-tune models.";
const RETOOL_APPS = "Retool does not use chat history to train or fine-tune internal models and does not permit external LLM providers to do so.";

/**
 * `sources`: the evidence files behind the card, in the order the card cites them.
 * `card`, `facts`, `evidence`: only what changes. Every other stored quote is looked up again in `sources`
 * and re-dated, so a quote the vendor has removed stops the build.
 */
export const CHANGES = {
  "n8n.io": {
    sources: ["n8n-privacy"],
    card: { summary: `n8n's privacy policy (updated 21 December 2026) says: "${N8N}"` },
    evidence: { trains_by_default: quote(["n8n-privacy", N8N]) },
  },
  "raycast.com": {
    sources: ["raycast-terms", "raycast-privacy"],
    card: {
      summary: `Raycast's terms (updated 21 December 2026) say: "${RAYCAST}" On the outside AI providers it uses, its privacy policy says: "${RAYCAST_PROVIDERS}" If you connect your own AI account to Raycast Agents, those chats "are governed by your agreement with that provider".`,
    },
    facts: { source: "raycast-terms" },
    evidence: { trains_by_default: quote(["raycast-terms", RAYCAST]) },
  },
  "kagi.com": {
    sources: ["kagi-assistant", "kagi-llm-privacy", "kagi-privacy"],
    card: {
      summary: `Kagi's Assistant page says: "${KAGI}" Its list of AI providers says "No" to training for every model except Qwen3.8 Flash, which is marked "Not verified". For its AI tools in general, its privacy policy says it uses services "that do not save the data or use it for training, whenever possible."`,
    },
    facts: { source: "kagi-assistant" },
    evidence: { trains_by_default: quote(["kagi-assistant", KAGI]) },
  },
  "retool.com": {
    sources: ["retool-agents-faq", "retool-app-security", "retool-customer-terms", "retool-privacy"],
    card: {
      summary: `Retool's Agents FAQ says: "${RETOOL_AGENTS}" For its AI app builder with Retool's own AI key: "${RETOOL_APPS}" If an Enterprise customer brings its own key: "Usage of your data depends on your negotiated agreement with the LLM provider."`,
    },
    facts: { source: "retool-agents-faq" },
    evidence: { trains_by_default: quote(["retool-agents-faq", RETOOL_AGENTS], ["retool-app-security", RETOOL_APPS]) },
  },
};

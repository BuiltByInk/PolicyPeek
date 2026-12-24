/**
 * Single source of truth for the wave 2 `tool_tier_facts` package.
 *
 * Same rules as wave 1 (../2026-12-24-tier-facts/sources.mjs), plus one:
 * every quote comes from a live vendor page read on 2026-12-24 and is stored in
 * evidence/. generate.mjs refuses to run if a quote is not found there word for word.
 * A quote array means separate pieces of the same page, joined with " […] ".
 *
 * STATUS stays "held" until Elliot approves the rows.
 */
export const STATUS = "held";
export const PACKAGE_ID = "tier-facts-2026-12-24-wave2";

const GITHUB = "data-updates/2026-12-24-tier-facts-wave2/evidence/github-copilot.txt";
const GITHUB_URL = "https://github.com/features/copilot";
const SCOPE = "How does GitHub use the Copilot data from Individual (Free/Pro/Pro+) Subscribers?";
const TRAINS = [
  SCOPE,
  "In addition, for Individual subscribers only: GitHub may use Copilot interaction data — including prompts (inputs),",
  "suggestions (outputs), and code snippets generated during Copilot sessions — to train and improve AI models.",
];
const OPT_OUT = "Individual subscribers can opt out of having their data used for AI model training at any time through";
const OPT_OUT_URL = "https://github.com/settings/copilot/features";

const claim = (value, quote, file = GITHUB) => ({ value, quote, file });
const copilotIndividual = {
  trains_by_default: claim("yes", TRAINS),
  opt_out_available: claim("yes", [SCOPE, OPT_OUT]),
  opt_out_method: claim("Change the AI model training setting in Copilot settings", OPT_OUT),
  opt_out_url: claim(OPT_OUT_URL, [OPT_OUT, OPT_OUT_URL]),
};

/** { domain, tier, source_url, checked, claims } */
export const TIER_FACTS = ["consumer_free", "paid_personal"].map((tier) => ({
  domain: "github.com",
  tier,
  source_url: GITHUB_URL,
  checked: "2026-12-24",
  claims: copilotIndividual,
}));

/** Considered and left out, with the reason. Rendered into README.md. */
export const OMITTED = [
  ["github.com (`business_team`)", "GitHub's Generative AI Services Terms say \"GitHub will not use Inputs or Outputs to train generative AI models\", but only for purchases made directly under a volume licensing agreement. Other Copilot Business purchases are not covered, and the Copilot FAQ does not say."],
  ["github.com (`api_sdk`)", "No page read states terms for an API tier."],
  ["google.com, microsoft.com, amazon.com", "`shared_domain` is true in `frontend/data/tools.json`, and the evaluator ignores tier facts for shared domains."],
  ["figma.com, elevenlabs.io, deepseek.com, cohere.com, supabase.com, replit.com, bolt.new, lovable.dev, runway.com, canva.com, hubspot.com, intercom.com, zendesk.com, zoom.com, otter.ai, fireflies.ai, granola.ai, n8n.io, miro.com", "**Not researched.** No vendor page could be loaded in this session, so nothing is known either way."],
  ["midjourney.com, suno.com", "**Not researched.** Their hosts were not requested in the network change (limit of 20 hosts)."],
];

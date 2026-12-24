// What the popup shows for a tool in the local catalog.
import { BADGE_COPY } from "./badgeCopy.js";
import { httpsUrl } from "./catalog.js";

const TIER_LABEL = { business_team: "Business / team", api_sdk: "API / SDK" };

/** One block per plan. A plan nobody checked says so and gives no verdict. */
export function planBlocks(entry, plan) {
  if (plan === "consumer") {
    return [{ title: null, label: BADGE_COPY[entry.status].label, quote: entry.quote, source: httpsUrl(entry.source_url), checked: entry.checked, note: null }];
  }
  return Object.entries(TIER_LABEL).map(([tier, title]) => {
    const t = entry.tiers?.[tier];
    if (t && BADGE_COPY[t.status]) return { title, label: BADGE_COPY[t.status].label, quote: t.quote, source: httpsUrl(t.source_url), checked: t.checked, note: null };
    return { title, label: "Not checked separately", quote: null, source: null, checked: null, note: tier === "business_team" ? entry.business_note : null };
  });
}

export const snippetFor = (domain) => `npx policypeek lookup ${domain}

# or ask your agent, with the PolicyPeek MCP server:
Use PolicyPeek lookup_tool with tool "${domain}" and context "api_sdk".`;

export const stackUrl = (domain) => `https://getpolicypeek.com/stack/?add=${encodeURIComponent(domain)}`;

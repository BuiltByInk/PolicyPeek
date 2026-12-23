// Two-tier verdicts (personal plans v business plans and API), for the card and
// the tool page. Data: frontend/data/tiers.json, written by
// scripts/generate-tiers-json.mjs from D1's v_card_ui. It holds only tools
// where every tier that applies has been approved by Elliot; every other tool
// keeps today's card and page. Nothing here derives a verdict: statuses, the
// proof label and the proof link are used exactly as exported.
//
// Build flag (astro.config.mjs): TWO_TIER_UI unset = off, "on" = live data,
// "preview" = tests/fixtures/tiers-preview.json (never into frontend/dist).
// @ts-ignore -- virtual module, see twoTierPlugin in astro.config.mjs
import tiersData from "virtual:tiers";
import type { Tool } from "./types";
import { safeHttpUrl } from "./verdicts";

type Status = Tool["compliance_status"];

export interface TierRow { plans: string; status: Status; quote: string | null; scope_quote: string | null; url: string }
export interface Tier { tier: "consumer" | "business" | "all"; status: Status; plans: string /* plan groups joined with "; ", names may hold commas */; varies: boolean; rows: TierRow[] }
export interface TierCard {
  domain: string;
  tier_relation: "same_policy" | "same_verdict" | "different" | "business_only" | "personal_only";
  verdict_checked_at: string; // YYYY-MM-DD
  proof_label: "Verified snapshot" | "Vendor policy"; // from v_card_ui, never worked out here
  proof_url: string;
  policy_url: string;
  policy_sha256_hash: string | null;
  policy_captured_at: string | null; // YYYY-MM-DD
  tiers: Tier[];
}

export const TIER_LABEL: Record<Tier["tier"], string> = { consumer: "Personal", business: "Business and API", all: "Every plan" };

const byDomain = new Map((tiersData as TierCard[]).map((c) => [c.domain, c]));

/** The tool's approved tiers, or null to keep today's layout. Also null if the
 *  headline badge has moved since the tiers were approved, so a page can never
 *  show a headline and tiers that contradict each other. */
export function tiersFor(tool: Tool): TierCard | null {
  const c = byDomain.get(tool.domain);
  if (!c || !c.tiers.length) return null;
  if (c.tiers[0].status !== tool.compliance_status) {
    console.warn(`tiers: ${tool.domain} headline is ${tool.compliance_status} but its first tier is ${c.tiers[0].status}. Showing today's layout.`);
    return null;
  }
  return safeHttpUrl(c.proof_url) && safeHttpUrl(c.policy_url) ? c : null;
}

/** The card's reason text with the quotes already shown under a tier removed, so
 *  nothing is printed twice. If what's left is a loose fragment of a sentence,
 *  the whole reason is kept, so a qualification can never be cut off. */
export function reasonBeyondTiers(reason: string | null, card: TierCard): string | null {
  let rest = reason ?? "";
  for (const t of card.tiers) for (const r of t.rows) for (const q of [r.quote, r.scope_quote]) if (q) rest = rest.replace(`"${q}"`, "");
  rest = rest.replace(/\s+/g, " ").trim();
  if (!/[\p{L}\p{N}]/u.test(rest.replace(/\b(which|and|also)\b/g, ""))) return null;
  return /^["\p{Lu}]/u.test(rest) ? rest : reason;
}

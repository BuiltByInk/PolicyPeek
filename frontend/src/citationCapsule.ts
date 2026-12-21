// Answer-first Citation Capsule for /tools/<domain>/ (AEO upgrade).
//
// Builds a self-contained, 40-60 word citation block from the tool's catalog
// row (`tools.json`) and structured `policy_facts` (`tool_policy_facts`):
//  - Full named entities only (tool name + plan tier scope; never "it", "its",
//    "the platform", "the tool", or "the service").
//  - Exact deterministic verdict from `compliance_status` / `policy_facts`.
//  - Last-verified date from `policy_facts.last_verified_at` (fallback: `last_checked_at`).
//  - Zero invented claims and never uses the word "compliant".
import type { Tool } from "./types";
import { VERDICTS } from "./verdicts";
import { fmtDay } from "./policyFacts";
import { checkedDate, primarySource, vendorUsesMay } from "./toolAnswer";
import { overrideFor } from "./toolOverrides";

export interface CitationCapsule {
  /** Plain text of the 40-60 word citation capsule (40-60 words). */
  text: string;
  /** ISO date (YYYY-MM-DD) used for `<time datetime="...">`, or null. */
  verifiedIso: string | null;
  /** Human-readable UTC date (e.g. "4 November 2026"), or null. */
  verifiedDate: string | null;
  /** Named plan tier scope derived strictly from the catalog row / policy_facts. */
  planTier: string;
  /** Word count of `text`. */
  wordCount: number;
}

const ISO_DAY = /^\d{4}-\d{2}-\d{2}$/;

/** Word counter matching seo-aeo-2026-12-10.test.mjs. */
export const capsuleWords = (s: string): number =>
  s.split(/\s+/).filter((w) => /[A-Za-z0-9]/.test(w)).length;

/** Last-verified date: prefers `policy_facts.last_verified_at`, falls back to `last_checked_at`. */
export function verifiedDateInfo(tool: Tool): { iso: string | null; label: string | null } {
  const pfDate = tool.policy_facts?.last_verified_at;
  if (pfDate && ISO_DAY.test(pfDate)) {
    return { iso: pfDate, label: fmtDay(pfDate) };
  }
  const checked = checkedDate(tool);
  if (checked && tool.last_checked_at) {
    const d = new Date(tool.last_checked_at);
    if (!Number.isNaN(d.getTime())) {
      return { iso: d.toISOString().slice(0, 10), label: checked };
    }
  }
  return { iso: null, label: null };
}

/**
 * Plan tier scope derived strictly from the catalog row's "Rated on ..." lead
 * or structured `policy_facts`. Never invents a plan name not in the data.
 */
export function planTierFor(tool: Tool): string {
  const summary = tool.summary?.trim() ?? "";
  const m = summary.match(/^Rated on ([^.:;]+?)(?:\s*,|\.|:\s)/i);
  if (m) {
    let raw = m[1].trim();
    // Strip leading articles or redundant tool-name possessives ("DeepL's free tier" -> "Free tier").
    raw = raw.replace(/^(?:the|a|an)\s+/i, "");
    const nameEsc = tool.name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    raw = raw.replace(new RegExp(`^${nameEsc}(?:'s|’s)?\\s+`, "i"), "");
    // Drop trailing parenthetical qualifiers that bloat word count if very long.
    if (raw.length > 0 && raw.length <= 42) {
      return raw.charAt(0).toUpperCase() + raw.slice(1);
    }
  }
  const pf = tool.policy_facts;
  if (tool.compliance_status === "not_ai_tool") return "Published website";
  if (pf?.opt_out_available_on === "paid") return "Free tier";
  if (pf?.business_plan_differs === "no") return "Free and paid plans";
  if (pf?.business_plan_differs === "yes") return "Standard consumer plans";
  return "Standard plans";
}

function verdictLabel(tool: Tool): string {
  return VERDICTS.find((v) => v.status === tool.compliance_status)?.label ?? tool.compliance_status;
}

/**
 * Deterministic lead sentence using full named entities (tool name + plan tier)
 * and exact verdict from `tools` / `tool_policy_facts`. Never uses pronouns.
 */
function leadSentence(tool: Tool, dateLabel: string | null, tier: string): string {
  const n = tool.name;
  const pf = tool.policy_facts;
  const prefix = dateLabel ? `As of ${dateLabel}, ` : "";
  const entity = `${n} (${tier})`;

  switch (tool.compliance_status) {
    case "compliant":
      return `${prefix}${entity} does not train AI models on user data by default under ${n}'s published policy.`;
    case "compliant_with_caveats": {
      const trainsVerb =
        overrideFor(tool.domain)?.answer && vendorUsesMay(tool)
          ? "may train AI models on user data"
          : pf?.trains_by_default === "yes"
            ? "trains AI models on user data by default"
            : "may train AI models on user data";
      const optScope =
        pf?.opt_out_available_on === "free"
          ? `with an opt-out available on free and paid ${n} plans`
          : pf?.opt_out_available_on === "paid"
            ? `with an opt-out available on paid ${n} plans`
            : pf?.opt_out_available_on === "business"
              ? `with an opt-out limited to business ${n} plans`
              : `with a documented opt-out in ${n}'s published policy`;
      return `${prefix}${entity} ${trainsVerb}, ${optScope}.`;
    }
    case "not_compliant": {
      const optNote =
        pf?.opt_out_available_on === "paid"
          ? `with no opt-out found on the rated ${n} free tier (paid ${n} plans offer an opt-out)`
          : `with no opt-out found in ${n}'s published policy`;
      return `${prefix}${entity} trains AI models on user data by default, ${optNote}.`;
    }
    case "unrated":
      return `${prefix}${entity} has an unclear AI training policy because ${n}'s published policy does not state a clear default.`;
    case "shared_domain_unverified":
      return `${prefix}${entity} has no product-specific AI training policy verified because the published policy covers ${n}'s parent company rather than ${n} alone.`;
    case "not_ai_tool":
      return `${prefix}${n} is classified by PolicyPeek as not an AI tool because ${n}'s published policy shows no AI model training terms.`;
    default:
      return `${prefix}${entity} carries PolicyPeek's "${verdictLabel(tool)}" rating.`;
  }
}

/** Deterministic verdict + plan-difference detail sentence (full named entities only). */
function detailSentence(tool: Tool): string {
  const n = tool.name;
  const pf = tool.policy_facts;
  const badge = verdictLabel(tool);

  if (tool.compliance_status === "not_ai_tool") {
    return `PolicyPeek assigns ${n} the deterministic "${badge}" badge and excludes ${n} from AI data-training comparisons.`;
  }

  const planClause =
    pf?.business_plan_differs === "yes"
      ? `${n} business or enterprise plans follow separate data-use terms.`
      : pf?.business_plan_differs === "no"
        ? `${n} applies the same training terms across free and paid plans.`
        : `${n}'s published policy does not state separate business-plan training terms.`;

  return `PolicyPeek rates ${n} "${badge}." ${planClause}`;
}

/** Short attribution sentence when needed to stay inside 40-60 words. */
function sourceSentence(tool: Tool, dateLabel: string | null): string {
  const n = tool.name;
  const host = primarySource(tool)?.host;
  if (host && dateLabel) {
    return `PolicyPeek verified ${n}'s policy at ${host} on ${dateLabel}.`;
  }
  if (host) {
    return `PolicyPeek verified ${n}'s published policy at ${host}.`;
  }
  return `PolicyPeek's verdict for ${n} comes directly from ${n}'s published policy.`;
}

/** Concise fallback sentence when lead + detail + source exceeds 60 words. */
function shortVerdictSentence(tool: Tool): string {
  return `PolicyPeek's deterministic verdict for ${tool.name} is "${verdictLabel(tool)}."`;
}

/** Extra neutral padding sentence (only used if a very short name leaves total < 40 words). */
function scopePadding(tool: Tool): string {
  return `PolicyPeek checks ${tool.name}'s published terms for model training defaults and opt-outs.`;
}

/**
 * Builds the 40-60 word, answer-first Citation Capsule for any tool page.
 */
export function buildCitationCapsule(tool: Tool): CitationCapsule {
  const { iso, label } = verifiedDateInfo(tool);
  const tier = planTierFor(tool);
  const lead = leadSentence(tool, label, tier);
  const detail = detailSentence(tool);
  const src = sourceSentence(tool, label);
  const shortV = shortVerdictSentence(tool);
  const pad = scopePadding(tool);

  // Ordered candidate assemblies, preferring richest verified facts within 40-60 words.
  const candidates = [
    [lead, detail, src].join(" "),
    [lead, shortV, src].join(" "),
    [lead, detail].join(" "),
    [lead, shortV, src, pad].join(" "),
    [lead, detail, pad].join(" "),
    [lead, src, pad].join(" "),
    [lead, shortV].join(" "),
  ];

  const inRange = candidates.find((c) => {
    const w = capsuleWords(c);
    return w >= 40 && w <= 60;
  });

  const chosen =
    inRange ??
    candidates
      .slice()
      .sort((a, b) => Math.abs(capsuleWords(a) - 50) - Math.abs(capsuleWords(b) - 50))[0];

  return {
    text: chosen,
    verifiedIso: iso,
    verifiedDate: label,
    planTier: tier,
    wordCount: capsuleWords(chosen),
  };
}

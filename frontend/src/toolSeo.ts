// Tool page <title>, meta description and "Similar tools" links (CTR pass v2,
// 22 Dec 2026). Everything here comes from the tool's catalog row in
// data/tools.json; nothing is invented and no verdict is changed.
//
//   title:       "Does {Tool} train on your data? {Hook} · PolicyPeek"
//   description: "{Proof/curiosity summary with GDPR & opt-out hook}. Checked {d Mon yyyy}."
//
// Search Console data (Sep-Dec 2026) showed answer-first binary titles
// ("Yes, opt out" / "No") caused zero-click searches on page-1 cards and missed
// high-volume "[Tool] GDPR" and "[Tool] opt out" queries. The title now pairs
// the primary question with an honest hook derived from compliance_status:
//   compliant_with_caveats (trains by default, opt-out)   -> "Opt-Out & GDPR"
//   compliant / not_compliant / unrated / shared_domain   -> "Policy & GDPR"
//   not_ai_tool            (noindex page)                 -> no hook
import type { Tool } from "./types";
import { overrideFor } from "./toolOverrides";
import { primarySource } from "./toolAnswer";
import { categoryFor } from "./categories";

export const SITE_SUFFIX = " · PolicyPeek";
export const TITLE_MAX = 60;
export const DESC_MIN = 120;
export const DESC_MAX = 155;
/** The opt-out method sentence is only used when the method is under 12 words. */
export const OPT_OUT_MAX_WORDS = 11;

export type ShortVerdict = "Yes, opt out" | "Yes, no opt-out" | "No" | "Unclear";
export const SHORT_VERDICTS: readonly ShortVerdict[] = ["Yes, opt out", "Yes, no opt-out", "No", "Unclear"];

export type TitleHook = "Opt-Out & GDPR" | "Policy & GDPR" | "Opt-Out" | "Policy Check";
export const TITLE_HOOKS: readonly TitleHook[] = ["Opt-Out & GDPR", "Policy & GDPR", "Opt-Out", "Policy Check"];

export function shortVerdict(tool: Tool): ShortVerdict | null {
  switch (tool.compliance_status) {
    case "compliant_with_caveats": return "Yes, opt out";
    case "not_compliant": return "Yes, no opt-out";
    case "compliant": return "No";
    case "unrated":
    case "shared_domain_unverified": return "Unclear";
    default: return null;
  }
}

export function titleHook(tool: Tool): { full: TitleHook; short: TitleHook } | null {
  switch (tool.compliance_status) {
    case "compliant_with_caveats": return { full: "Opt-Out & GDPR", short: "Opt-Out" };
    case "compliant":
    case "not_compliant": return { full: "Policy & GDPR", short: "Policy Check" };
    case "unrated":
    case "shared_domain_unverified": return { full: "Policy & GDPR", short: "Policy Check" };
    default: return null;
  }
}

/** Name used in the title and description: a steward-approved search name
 *  (toolOverrides.ts `seoName`, e.g. "Grok Build (Cursor)") or the card name. */
export function seoName(tool: Tool): string {
  return overrideFor(tool.domain)?.seoName ?? tool.name;
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** Last-checked date as "d Mon yyyy" (UTC), e.g. "4 Nov 2026", or null. Fixed
 *  month names: en-GB locale data writes "Sept" in some ICU versions. */
export function checkedShort(tool: Tool): string | null {
  const d = tool.last_checked_at ? new Date(tool.last_checked_at) : null;
  if (!d || Number.isNaN(d.getTime())) return null;
  return `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
}

export interface SeoTitle {
  /** The full document title, exactly as rendered in <title>, og:title and twitter:title. */
  full: string;
  /** Title without the site suffix (for callers that pass it to Layout). */
  base: string;
  suffix: boolean;
}

const short = (name: string) => (name.includes(" (") ? name.slice(0, name.indexOf(" (")) : name);

/** CTR-focused <title>. Order of fallbacks when too long: drop " · PolicyPeek",
 *  then the part of the name in brackets, then shorten the question or hook. */
export function toolSeoTitle(tool: Tool, max = TITLE_MAX): SeoTitle {
  const hook = titleHook(tool);
  if (!hook) {
    const base = `${tool.name}: not an AI tool`;
    return { base, full: base + SITE_SUFFIX, suffix: true };
  }
  const names = [...new Set([seoName(tool), short(seoName(tool))])];
  const candidates: SeoTitle[] = [];
  // A steward-approved seoName (e.g. "Grok Build (Cursor)") is the name people
  // search for, so drop the site suffix before cutting its bracket.
  if (overrideFor(tool.domain)?.seoName) {
    const base = `Does ${seoName(tool)} train on your data? ${hook.full}`;
    candidates.push({ base, full: base + SITE_SUFFIX, suffix: true }, { base, full: base, suffix: false });
  }
  for (const n of names) {
    const base = `Does ${n} train on your data? ${hook.full}`;
    candidates.push({ base, full: base + SITE_SUFFIX, suffix: true });
  }
  for (const n of names) {
    const base = `Does ${n} train on your data? ${hook.full}`;
    candidates.push({ base, full: base, suffix: false });
  }
  for (const n of names) {
    for (const base of [
      `Does ${n} train on data? ${hook.full}`,
      `Does ${n} train on your data? ${hook.short}`,
      `${n}: AI training & GDPR`,
    ]) {
      candidates.push({ base, full: base, suffix: false });
    }
  }
  const fit = candidates.find((c) => c.full.length <= max);
  if (fit) return fit;
  // Last resort: cut the name, keep the GDPR hook.
  const tail = ": AI training & GDPR";
  const n = short(seoName(tool)).slice(0, Math.max(1, max - tail.length - 1)).trimEnd() + "…";
  return { base: n + tail, full: n + tail, suffix: false };
}

/** Truthful, proof-and-curiosity summary sentences for the meta description
 *  (no clickbait, no em-dashes, never contradicting the catalog verdict). */
function descriptionLeadOptions(tool: Tool, name: string, published: boolean): string[] {
  const pol = `${name}'s ${published ? "published " : ""}policy`;
  switch (tool.compliance_status) {
    case "compliant":
      return [
        `See what ${pol} says about AI training, data retention, and GDPR, with exact quotes and sources.`,
        `See what ${pol} says about AI training and GDPR, with exact policy quotes and sources.`,
      ];
    case "compliant_with_caveats":
      return [
        `Find out when ${name} trains on your data, how to opt out, and what ${pol} says about GDPR, with exact quotes.`,
        `Find out when ${name} trains on your data, how to opt out, and what it says about GDPR, with policy quotes.`,
        `See when ${name} trains on your data, how to opt out, and its GDPR policy quotes.`,
      ];
    case "not_compliant":
      return [
        `See what ${pol} says about AI training, opt-out limits, and GDPR, with word-for-word quotes and sources.`,
        `See what ${pol} says about AI training, opt-out limits, and GDPR, with exact policy quotes.`,
      ];
    case "unrated":
      return [
        `See what ${pol} says and leaves unclear about AI training, data retention, and GDPR, with exact quotes.`,
        `See what ${pol} says and leaves unclear about AI training and GDPR, with source links.`,
      ];
    case "shared_domain_unverified":
      return [
        `See what ${name}'s company-wide policy says and leaves unclear about AI training, opt-out options, and GDPR.`,
        `See what ${name}'s company-wide policy says about AI training, opt-out options, and GDPR.`,
      ];
    default:
      return [`PolicyPeek's data-training check doesn't apply to ${name}: the policy we found shows no sign it's an AI product.`];
  }
}

/** The card's opt-out method as short sentences, longest first, or []. */
export function optOutSentences(tool: Tool): string[] {
  if (tool.compliance_status !== "compliant_with_caveats") return [];
  const raw = tool.policy_facts?.opt_out_method?.trim();
  if (!raw || /^(none found|not applicable|unclear)/i.test(raw)) return [];
  const words = (s: string) => s.split(/\s+/).filter((w) => /[A-Za-z0-9]/.test(w)).length;
  const balanced = (s: string) => (s.match(/\(/g)?.length ?? 0) === (s.match(/\)/g)?.length ?? 0);
  const forms = [raw];
  for (const sep of ["; ", ", or "]) {
    const last = forms[forms.length - 1];
    const i = last.indexOf(sep);
    if (i > 0 && balanced(last.slice(0, i))) forms.push(last.slice(0, i));
  }
  return [...new Set(forms.map((m) => m.replace(/[.;,\s]+$/, "")))]
    .filter((m) => words(m) <= OPT_OUT_MAX_WORDS)
    // "Opt out: Vibe: opt out in …" reads badly; a method with its own label is left out.
    .filter((m) => !/:\s/.test(m))
    .map((m) => (/^opt out\b/i.test(m) ? `${m[0].toUpperCase()}${m.slice(1)}.` : `Opt out: ${m}.`));
}

/** Meta description, 120–155 characters where the data allows. */
export function toolMetaDescription(tool: Tool): string {
  if (tool.compliance_status === "not_ai_tool") {
    return `PolicyPeek's data-training check doesn't apply to ${tool.name}: the policy we found shows no sign it's an AI product.`;
  }
  const date = checkedShort(tool);
  const checked = date ? `Checked ${date}.` : "";
  const host = primarySource(tool)?.host;
  const descName = overrideFor(tool.domain)?.seoName ?? short(tool.name);
  const names = [...new Set([descName, short(descName)])];

  // A steward-approved verdict sentence (toolOverrides.ts `descVerdict`) replaces
  // the generated one for cards whose page answer is narrower than the badge.
  const fixedVerdict = overrideFor(tool.domain)?.descVerdict;
  if (fixedVerdict) {
    const opts = optOutSentences(tool);
    const candidates: string[] = [];
    for (const opt of [...opts, null]) {
      candidates.push([fixedVerdict, opt, checked].filter(Boolean).join(" "));
      if (host) candidates.push([fixedVerdict, opt, `Source: ${host}.`, checked].filter(Boolean).join(" "));
    }
    const inRange = candidates.find((d) => d.length >= DESC_MIN && d.length <= DESC_MAX);
    if (inRange) return inRange;
    const fits = candidates.filter((d) => d.length <= DESC_MAX).sort((a, b) => b.length - a.length)[0];
    return fits ?? candidates.sort((a, b) => a.length - b.length)[0];
  }

  const options: string[] = [];
  for (const name of names) {
    for (const published of [true, false]) {
      for (const lead of descriptionLeadOptions(tool, name, published)) {
        options.push([lead, checked].filter(Boolean).join(" "));
        if (host) options.push([lead, `Source: ${host}.`, checked].filter(Boolean).join(" "));
      }
    }
  }
  const inRange = options.find((d) => d.length >= DESC_MIN && d.length <= DESC_MAX);
  if (inRange) return inRange;
  const fits = options.filter((d) => d.length <= DESC_MAX).sort((a, b) => b.length - a.length)[0];
  return fits ?? options.sort((a, b) => a.length - b.length)[0];
}

/** "Similar tools": 3–4 other live tools in the same category (fewer when the
 *  category is smaller). Never this tool, never a noindex not-an-AI-tool page,
 *  no duplicates. Rotated alphabetically from this tool's name so links spread
 *  across the category instead of always pointing at the same few cards. */
export function similarTools(tool: Tool, all: Tool[], count = 4): Tool[] {
  const cat = categoryFor(tool.domain);
  if (!cat) return [];
  const seen = new Set<string>([tool.domain]);
  const peers = all
    .filter((t) => t.compliance_status !== "not_ai_tool" && categoryFor(t.domain)?.slug === cat.slug)
    .filter((t) => (seen.has(t.domain) ? false : (seen.add(t.domain), true)))
    .sort((a, b) => a.name.localeCompare(b.name));
  const i = peers.findIndex((t) => t.name.localeCompare(tool.name) > 0);
  const rotated = i <= 0 ? peers : [...peers.slice(i), ...peers.slice(0, i)];
  return rotated.slice(0, count);
}

// Tool page <title>, meta description and "Similar tools" links (CTR pass,
// 6 Dec 2026). Everything here comes from the tool's catalog row in
// data/tools.json; nothing is invented and no verdict is changed.
//
//   title:       "Does {Tool} train on your data? {Short verdict} · PolicyPeek"
//   description: "{Verdict sentence}. {How to opt out, if known}. Checked {d Mon yyyy}."
//
// The short verdict is read off compliance_status, which rules.ts already
// derives from trains_on_user_data + opt_out_available, so the title can never
// disagree with the badge:
//   compliant_with_caveats (trains by default, opt-out)   -> "Yes, opt out"
//   not_compliant          (trains, no opt-out found)     -> "Yes, no opt-out"
//   compliant              (doesn't train by default)     -> "No"
//   unrated / shared_domain_unverified                    -> "Unclear"
//   not_ai_tool            (noindex page)                 -> no verdict
import type { Tool } from "./types";
import { overrideFor } from "./toolOverrides";
import { vendorUsesMay, primarySource } from "./toolAnswer";
import { VERDICTS } from "./verdicts";
import { categoryFor } from "./categories";

export const SITE_SUFFIX = " · PolicyPeek";
export const TITLE_MAX = 60;
export const DESC_MIN = 120;
export const DESC_MAX = 155;
/** The opt-out method sentence is only used when the method is under 12 words. */
export const OPT_OUT_MAX_WORDS = 11;

export type ShortVerdict = "Yes, opt out" | "Yes, no opt-out" | "No" | "Unclear";
export const SHORT_VERDICTS: readonly ShortVerdict[] = ["Yes, opt out", "Yes, no opt-out", "No", "Unclear"];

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

/** Answer-first <title>. Order of fallbacks when too long: drop " · PolicyPeek",
 *  then the part of the name in brackets, then shorten the question. The verdict
 *  is never dropped. */
export function toolSeoTitle(tool: Tool, max = TITLE_MAX): SeoTitle {
  const v = shortVerdict(tool);
  if (!v) {
    const base = `${tool.name}: not an AI tool`;
    return { base, full: base + SITE_SUFFIX, suffix: true };
  }
  const names = [...new Set([seoName(tool), short(seoName(tool))])];
  const candidates: SeoTitle[] = [];
  // A steward-approved seoName (e.g. "Grok Build (Cursor)") is the name people
  // search for, so drop the site suffix before cutting its bracket (15 Dec 2026:
  // otherwise Cursor's "Unclear" title became "Does Grok Build train…", the
  // terminal tool's name, which this card doesn't rate).
  if (overrideFor(tool.domain)?.seoName) {
    const base = `Does ${seoName(tool)} train on your data? ${v}`;
    candidates.push({ base, full: base + SITE_SUFFIX, suffix: true }, { base, full: base, suffix: false });
  }
  for (const n of names) {
    const base = `Does ${n} train on your data? ${v}`;
    candidates.push({ base, full: base + SITE_SUFFIX, suffix: true });
  }
  for (const n of names) {
    const base = `Does ${n} train on your data? ${v}`;
    candidates.push({ base, full: base, suffix: false });
  }
  for (const n of names) {
    for (const base of [`Does ${n} train on data? ${v}`, `${n}: trains on your data? ${v}`]) candidates.push({ base, full: base, suffix: false });
  }
  const fit = candidates.find((c) => c.full.length <= max);
  if (fit) return fit;
  // Last resort: cut the name, keep the verdict.
  const tail = `: trains on your data? ${v}`;
  const n = short(seoName(tool)).slice(0, Math.max(1, max - tail.length - 1)).trimEnd() + "…";
  return { base: n + tail, full: n + tail, suffix: false };
}

const label = (t: Tool) => VERDICTS.find((v) => v.status === t.compliance_status)?.label ?? t.compliance_status;
const hasQuote = (t: Tool) => Boolean(t.summary && t.summary.trim());

/** The verdict sentence, in the same fixed wording as the answer line under the
 *  H1 (toolAnswer.ts fixedAnswerLine), keeping "may" where the vendor uses it. */
function verdictSentence(tool: Tool, name: string, withOptOutClause: boolean, published: boolean): string {
  const pol = `${name}'s ${published ? "published " : ""}policy`;
  const trains = vendorUsesMay(tool) ? "it may train on your data" : "it trains on your data";
  switch (tool.compliance_status) {
    case "compliant":
      return hasQuote(tool) ? `No. ${pol} says it doesn't train on your data by default.` : `No. PolicyPeek's badge for ${name} is "${label(tool)}".`;
    case "compliant_with_caveats": {
      // A steward-approved answer line (toolOverrides.ts `answer`) replaces the
      // fixed "Yes, by default" wording on the page, e.g. Claude's policy doesn't
      // state a default. The description then doesn't claim one either.
      const lead = overrideFor(tool.domain)?.answer ? "Yes." : "Yes, by default.";
      if (!hasQuote(tool)) return `${lead} PolicyPeek's badge for ${name} is "${label(tool)}".`;
      return withOptOutClause ? `${lead} ${pol} says ${trains}, but you can opt out.` : `${lead} ${pol} says ${trains}.`;
    }
    case "not_compliant":
      return hasQuote(tool) ? `Yes. ${pol} says ${trains}, and we found no way to opt out.` : `Yes, with no opt-out found. PolicyPeek's badge for ${name} is "${label(tool)}".`;
    case "unrated":
      return `Unclear. ${pol} doesn't clearly say whether it trains on your data.`;
    case "shared_domain_unverified":
      return `Unclear. The only policy we found covers the whole company, not ${name} itself.`;
    default:
      return `Not applicable. Nothing in the policy we found suggests ${name} is an AI product.`;
  }
}

/** The card's opt-out method as short sentences, longest first, or [].
 *  Only for tools rated "trains by default, opt-out". Never guessed: an empty or
 *  "None found" field gives []. Shorter forms only cut at "; " or ", or " (where
 *  an alternative or an extra note starts), never inside a qualifier in
 *  brackets. Every form is under 12 words; a longer method, or one that has its
 *  own "Label: …" prefix, is left out. */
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
  const opts = optOutSentences(tool);
  const nothingToOptOut = tool.compliance_status === "compliant" ? "There is nothing to opt out of." : null;
  // Brackets in a card name read badly as a possessive ("Luma AI (Dream
  // Machine)'s policy"), so the description uses the name before the bracket
  // unless a steward-approved seoName is set.
  const descName = overrideFor(tool.domain)?.seoName ?? short(tool.name);
  const names = [...new Set([descName, short(descName)])];

  // A steward-approved verdict sentence (toolOverrides.ts `descVerdict`) replaces
  // the generated one for cards whose page answer is narrower than the badge.
  const fixedVerdict = overrideFor(tool.domain)?.descVerdict;
  const build = (name: string, published: boolean, opt: string | null, withSource: boolean) => [
    fixedVerdict ?? verdictSentence(tool, name, !opt, published),
    opt,
    withSource && host ? `Source: ${host}.` : null,
    checked,
  ].filter(Boolean).join(" ");

  // Preferred first: keep the opt-out method over the word "published"; the
  // source line is only added to reach the minimum length.
  const optSlots: (string | null)[] = opts.length ? [...opts, null] : [nothingToOptOut, null];
  const options: string[] = [];
  for (const name of names) for (const opt of optSlots) for (const published of [true, false]) {
    options.push(build(name, published, opt, false));
    options.push(build(name, published, opt, true));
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

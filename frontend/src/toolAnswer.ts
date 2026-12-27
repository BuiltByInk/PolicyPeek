// Answer-engine layout for /tools/<domain>/ (AEO, 2026-11-09).
//
// STRICT SOURCING RULE, same as toolSummary.ts / toolFaq.ts: everything here
// is built ONLY from the tool's catalog row in data/tools.json. The answer
// line is a fixed phrasing per compliance_status (never generated); any
// "<Tool>'s published policy says ..." wording is used only when the row has
// a stored policy quote (`summary`), otherwise a neutral badge-based line is
// used. Quotes shown here are cut out of `summary` verbatim -- never
// paraphrased -- and a section or FAQ is skipped when the data can't support it.
import type { Tool } from "./types";
import { VERDICTS } from "./verdicts";
import { overrideFor } from "./toolOverrides";

export const ICO_AI_GUIDANCE = "https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/artificial-intelligence/";


const hasQuote = (t: Tool) => Boolean(t.summary && t.summary.trim());
const label = (t: Tool) => VERDICTS.find((v) => v.status === t.compliance_status)?.label ?? t.compliance_status;

/** True when the stored policy wording uses "may" about training or use of content. Keep that wording on the page. */
export function vendorUsesMay(tool: Tool): boolean {
  const s = tool.summary ?? "";
  return /\bmay\b[\s\S]{0,100}\b(train|use|process|analyse|analyze|include|be used)\b/i.test(s)
    || /\b(train|use your|use (the )?(input|content|user))[\s\S]{0,100}\bmay\b/i.test(s);
}

function trainsPhrase(tool: Tool): string {
  return vendorUsesMay(tool) ? "it may train on your data" : "it trains on your data";
}


/** The direct answer under the H1: a steward-approved per-tool override
 *  (toolOverrides.ts) when one exists, else the fixed wording per status. */
export function answerLine(tool: Tool): string {
  return overrideFor(tool.domain)?.answer ?? fixedAnswerLine(tool);
}

/** Deterministic: status -> fixed wording. */
export function fixedAnswerLine(tool: Tool): string {
  const n = tool.name;
  if (hasQuote(tool)) {
    switch (tool.compliance_status) {
      case "compliant": return `No. ${n}'s published policy says it doesn't train on your data by default.`;
      case "compliant_with_caveats": return `Yes, by default. ${n}'s published policy says ${trainsPhrase(tool)}, but you can opt out.`;
      case "not_compliant": return `Yes. ${n}'s published policy says ${trainsPhrase(tool)}, and we found no way to opt out.`;
      default: break;
    }
  } else {
    // No stored quote: say what the badge is, not what the policy "says".
    switch (tool.compliance_status) {
      case "compliant": return `No. PolicyPeek's badge for ${n} is "${label(tool)}".`;
      case "compliant_with_caveats": return `Yes, by default, with an opt-out. PolicyPeek's badge for ${n} is "${label(tool)}".`;
      case "not_compliant": return `Yes, with no opt-out found. PolicyPeek's badge for ${n} is "${label(tool)}".`;
      default: break;
    }
  }
  switch (tool.compliance_status) {
    case "unrated": return `We can't tell. ${n}'s published policy doesn't clearly say.`;
    case "shared_domain_unverified": return `We can't say yet. The only policy we found covers the whole company, not ${n} itself.`;
    case "not_ai_tool": return `Not applicable. Nothing in the policy we found suggests ${n} is an AI product.`;
    default: return `See PolicyPeek's badge for ${n}: "${label(tool)}".`;
  }
}

/** "28 October 2026" (UTC) or null. */
export function checkedDate(tool: Tool): string | null {
  const d = tool.last_checked_at ? new Date(tool.last_checked_at) : null;
  return d && !Number.isNaN(d.getTime()) ? d.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }) : null;
}

/** First http(s) source with a short host label, or null. */
export function primarySource(tool: Tool): { href: string; host: string } | null {
  for (const raw of tool.source_urls) {
    try {
      const u = new URL(raw);
      if (u.protocol === "https:" || u.protocol === "http:") return { href: u.href, host: u.hostname.replace(/^www\./, "") };
    } catch { /* skip */ }
  }
  return null;
}

/** "Last checked: 28 October 2026. Source: notion.com." -- the same plain text
 *  is used on the page and in JSON-LD, so the two can't drift. */
export function asOfText(tool: Tool): string {
  const d = checkedDate(tool), s = primarySource(tool);
  return [d ? `Last checked: ${d}.` : "", s ? `Source: ${s.host}.` : ""].filter(Boolean).join(" ");
}

// ---- BLUF paragraph (AEO template, 10 Dec 2026) ----
// One 40-60 word paragraph under the H1: the fixed verdict line, then plan
// nuance and opt-out route from the tool's structured policy_facts (reviewed
// catalog data, never generated), then "Last checked" and the source. Every
// sentence comes from the catalog row; a sentence is dropped, never invented,
// to stay inside the word range.
const words = (s: string) => s.split(/\s+/).filter((w) => /[A-Za-z0-9]/.test(w)).length;
const end = (s: string) => (/[.!?]$/.test(s.trim()) ? s.trim() : `${s.trim()}.`);
const NONE = /^(none( found)?|not applicable\b.*|n\/a)$/i;

/** Plan nuance (Free vs Paid/Enterprise) from policy_facts, or null. */
export function planSentence(tool: Tool): string | null {
  const pf = tool.policy_facts;
  if (!pf || tool.compliance_status === "not_ai_tool") return null;
  const note = pf.business_plan_note?.trim();
  if (note) return end(`Plan differences: ${note}`);
  if (pf.business_plan_differs === "yes") return "The policy treats business or enterprise plans differently; check your plan.";
  if (pf.business_plan_differs === "no") return "The policy gives the same answer for free and paid plans.";
  return "The policy we hold doesn't say whether paid or enterprise plans are treated differently.";
}

/** How to opt out (or why there's nothing to do), from policy_facts, or null. */
export function optOutSentence(tool: Tool): string | null {
  const method = tool.policy_facts?.opt_out_method?.trim();
  switch (tool.compliance_status) {
    case "compliant_with_caveats":
      return method && !NONE.test(method) ? end(`To opt out: ${method}`) : "The opt-out steps aren't recorded; check the source.";
    case "not_compliant":
      return tool.policy_facts?.opt_out_available_on === "paid" ? "Only paid plans can opt out; this verdict is for the free plan." : null;
    case "compliant": return "There is nothing to opt out of.";
    case "unrated":
    case "shared_domain_unverified": return "Read the source policy before you share sensitive data.";
    default: return null;
  }
}

const FILLER = "PolicyPeek reads the tool's own published policy. Not legal advice.";

/** The BLUF sentences between the answer line and "Last checked", sized so the
 *  whole paragraph (answer + these + asOfText) is 40-60 words where the data allows. */
export function blufMiddle(tool: Tool): string[] {
  if (tool.compliance_status === "not_ai_tool") return [];
  const head = answerLine(tool), tail = asOfText(tool);
  const optional = [planSentence(tool), optOutSentence(tool)].filter((x): x is string => Boolean(x));
  const total = (mid: string[]) => words([head, ...mid, tail].join(" "));
  let mid = [...optional];
  // Too long: drop the plan sentence first, then the opt-out sentence.
  while (mid.length && total(mid) > 60) mid = mid.length === 2 ? [mid[1]] : [];
  // Too short: try the opt-out sentence alone if it was dropped, then the filler.
  if (total(mid) < 40 && total([...mid, FILLER]) <= 60) mid = [...mid, FILLER];
  return mid;
}

/** Full BLUF text, exactly as it reads on the page (and in FAQPage JSON-LD). */
export function blufText(tool: Tool): string {
  return [answerLine(tool), ...blufMiddle(tool), asOfText(tool)].filter(Boolean).join(" ");
}

/** Top-level straight-quoted strings in `s`, keeping any quotes nested inside
 *  them (D2, 18 Nov 2026: DeepSeek's `"you can opt out by turning off
 *  "Improve the model for everyone"."` used to render as just "you can opt out
 *  by turning off", because the old regex paired the first two quote marks).
 *  A `"` after the start, a space or an opening bracket opens a quote; one
 *  before the end, a space or punctuation closes it; when both apply it closes
 *  an open quote, otherwise opens one. Returns null (caller falls back to the
 *  old pairing) when the marks don't balance, so odd rows render as before.
 *  Pieces shorter than 12 characters are dropped, as before. */
export function outerQuotes(s: string): string[] | null {
  const out: string[] = [];
  let depth = 0, start = -1;
  for (let i = 0; i < s.length; i++) {
    if (s[i] !== '"') continue;
    const prev = i === 0 ? " " : s[i - 1], next = i === s.length - 1 ? " " : s[i + 1];
    const canOpen = /[\s([{]/.test(prev), canClose = /[\s.,;:!?)\]}]/.test(next);
    let open: boolean;
    if (canOpen && !canClose) open = true;
    else if (canClose && !canOpen) open = false;
    else if (canOpen && canClose) open = depth === 0;
    else continue; // e.g. a"b: not a quote boundary
    if (open) { if (depth++ === 0) start = i + 1; }
    else {
      if (depth === 0) return null;
      if (--depth === 0) { const piece = s.slice(start, i).trim(); if (piece.length >= 12) out.push(piece); }
    }
  }
  return depth === 0 ? out : null;
}

/** The stored policy wording split into verbatim pieces: the quoted strings
 *  when the summary uses quotes, otherwise its sentences. Quotes under five
 *  words that don't end a sentence are fragments inside PolicyPeek's own sentence ("not for consumer
 *  use"), and short replies ("No, we do not.") mean nothing without their question. Neither is a
 *  clause that can stand alone, so both are left out. If only
 *  fragments are left there is no clause to show, unless the summary opens with
 *  the quoted term: then it is the policy's own definition, shown whole.
 *  A company-wide card's summary is PolicyPeek's own sentence, never a quote. */
export function quoteParts(tool: Tool): string[] {
  if (tool.compliance_status === "shared_domain_unverified") return [];
  const s = tool.summary?.trim();
  if (!s) return [];
  const quoted = outerQuotes(s) ?? [...s.matchAll(/"([^"]{12,})"/g)].map((m) => m[1].trim());
  if (quoted.length) {
    const clauses = quoted.filter((p) => p.split(/\s+/).length >= 5 || (/[.!?]$/.test(p) && !/^(?:yes|no)\b/i.test(p)));
    if (clauses.length || !s.startsWith('"')) return clauses;
  }
  return s.split(/(?<=[.!?])\s+(?=["A-Z])/).map((x) => x.trim()).filter(Boolean);
}

const OPT_OUT = /\bopt(?:ed|s|ing)?[ -]?out\b|\bturn(?:ed)? off\b|\bswitch(?:ed)? off\b|\btoggle\b|\bdisable\b|\bsettings\b/i;
const TRAINING = /\btrain\w*|\bmodels?\b|\bfine-tun\w*/i;

/** "How to opt out": only for opt-out-able verdicts, with the stored wording
 *  that mentions the opt-out. `quotes` empty means "see the source". */
export function optOut(tool: Tool): { quotes: string[] } | null {
  if (tool.compliance_status !== "compliant_with_caveats") return null;
  return { quotes: quoteParts(tool).filter((q) => OPT_OUT.test(q)) };
}

const q = (parts: string[]) => parts.map((p) => `"${p.replace(/^"|"$/g, "")}"`).join(" ");

/** Generic answer-engine questions, answered only where the tool's stored
 *  wording addresses them (otherwise the question is skipped). */
export function genericFaq(tool: Tool): { q: string; a: string }[] {
  if (tool.compliance_status === "not_ai_tool") return [];
  const n = tool.name, parts = quoteParts(tool), out: { q: string; a: string }[] = [];
  // (?<!royalty-) so "royalty-free" (a licence term, not a plan) is not read as a plan.
  const plan = parts.filter((p) => /\b(?<!royalty-)(free|paid|enterprise|consumer|plans?|tiers?)\b/i.test(p) && TRAINING.test(p));
  if (plan.length) out.push({ q: "Do free AI tools use my data for training?", a: `It depends on the tool, and sometimes on the plan. For ${n}, the policy wording PolicyPeek recorded mentions plans: ${q(plan)}` });
  const del = parts.filter((p) => /\bdelet\w*/i.test(p) && TRAINING.test(p));
  if (del.length) out.push({ q: "Does deleting my chat history stop training?", a: `For ${n}, the policy wording PolicyPeek recorded says: ${q(del)}` });
  const up = parts.filter((p) => /\b(upload\w*|files?|documents?|attachments?)\b/i.test(p) && TRAINING.test(p));
  if (up.length) out.push({ q: "If I upload documents, are they used for training?", a: `For ${n}, the policy wording PolicyPeek recorded says: ${q(up)} PolicyPeek's badge: "${label(tool)}".` });
  return out;
}

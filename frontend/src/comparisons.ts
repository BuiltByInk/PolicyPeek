// Comparison pages (/compare/<slug>/, 10 Dec 2026): "Tool A vs Tool B: which
// trains on your data?".
//
// STRICT SOURCING RULE, same as toolAnswer.ts / toolSummary.ts:
// data/comparisons.json holds editorial text only (slug, the pair, a short
// intro). Every fact on a comparison page is read at build time from:
//   - the open-dataset rows (datasetRows(), the same rows /data/policypeek.json
//     is built from): verdict label, trains-by-default, opt-out, business-plan
//     note, source policy URL;
//   - the tool's catalog row in tools.json: name, last-checked date and the
//     stored policy wording (the dataset leaves vendor quotes out by design);
//   - data/policy-facts-evidence.json: word-for-word vendor quotes with URLs.
// Quotes are shown verbatim, never paraphrased. Which tool is "more private by
// default" is a fixed ranking of the two badges (rankOf below), not a judgment
// made per page. A pair whose domain is missing from the dataset fails the build.
import toolsData from "../data/tools.json";
import config from "../data/comparisons.json";
import evidenceData from "../data/policy-facts-evidence.json";
import type { Tool } from "./types";
import { categoryFor } from "./categories";
import { VERDICTS, type Status } from "./verdicts";
import { datasetRows, type DatasetRow } from "./openDataset";
import { answerLine, checkedDate, quoteParts, optOut } from "./toolAnswer";
import { qaForDomain } from "./qa";
import { toolPath, toolUrl } from "./toolPaths.mjs";
import { fmtDay, type FactEvidenceMap } from "./policyFacts";
import { hasPlanChecksFor, planRowsFor } from "./planData";
import { NOT_CHECKED, type PlanRow } from "./planMatrix";

export const SITE = "https://getpolicypeek.com";
const TITLE_SUFFIX = " · PolicyPeek";

interface PairConfig { slug: string; a: string; b: string; published: string; intro: string; names?: Record<string, string>; tableNames?: Record<string, string> }

export interface Quote { text: string; url: string; host: string }

export interface Side {
  domain: string;
  /** Name used in the H1, title and prose (catalog name unless the pair config shortens it). */
  name: string;
  /** Catalog name, exactly as on the tool page. */
  catalogName: string;
  /** Comparison-table column heading (pair config `tableNames`, else the catalog name). */
  tableName: string;
  status: Status;
  label: string;
  toolPath: string;
  toolUrl: string;
  mdUrl: string;
  /** "28 October 2026" or null. */
  checked: string | null;
  /** YYYY-MM-DD or null. */
  checkedIso: string | null;
  trainsByDefault: string;
  optOut: string;
  optOutHow: string | null;
  /** Unclear card, but its policy does describe an opt-out. */
  unclearDefaultOnly: boolean;
  businessNote: string | null;
  source: { href: string; host: string } | null;
  /** Verbatim training clause(s). Empty when there is no product-specific wording to quote. */
  trainingQuotes: Quote[];
  /** Verbatim opt-out clause(s), only for "trains by default, you can opt out". */
  optOutQuotes: Quote[];
  /** Unclear policy: the card's own explanation, with the pages it was read from. */
  finding: { text: string; sources: { href: string; host: string }[] } | null;
  /** Direct answer line, same as the tool page (toolAnswer.ts). */
  answer: string;
  /** By-plan /questions/ page, when one is published. */
  qaPath: string | null;
  /** One row per plan (planMatrix.ts). */
  plans: PlanRow[];
  /** At least one plan beyond the card's was checked separately. */
  plansChecked: boolean;
}

export interface Comparison {
  slug: string;
  published: string;
  modified: string;
  intro: string;
  a: Side;
  b: Side;
  /** The more private side by default, or null (tie, or can't tell). */
  winner: Side | null;
  h1: string;
  seoTitle: string;
  description: string;
  bluf: string;
  bottomLine: string[];
  faqs: { q: string; a: string }[];
  /** One line for llms.txt and the /compare/ index. */
  oneLine: string;
}

const tools = toolsData as Tool[];
const evidence = evidenceData as Record<string, FactEvidenceMap>;
const label = (s: Status) => VERDICTS.find((v) => v.status === s)?.label ?? s;
const TRAINING = /\btrain\w*|\bmodels?\b|\bfine-tun\w*|machine learning/i;

const host = (u: string) => { try { return new URL(u).hostname.replace(/^www\./, ""); } catch { return null; } };
const httpUrl = (u: string | null | undefined) => {
  if (!u) return null;
  try { const p = new URL(u); return p.protocol === "https:" || p.protocol === "http:" ? p.href : null; } catch { return null; }
};
const clean = (q: string) => q.trim().replace(/^["“]|["”]$/g, "").replace(/\s+/g, " ");

/** More private by default = higher. null = we can't place it (unclear or company-wide policy). */
export function rankOf(s: Status): number | null {
  switch (s) {
    case "compliant": return 3;
    case "compliant_with_caveats": return 2;
    case "not_compliant": return 0;
    default: return null;
  }
}

export function trainsText(row: DatasetRow, status: Status): string {
  if (status === "shared_domain_unverified") return "Not verified for this product (company-wide policy only)";
  return row.trains_by_default === "yes" ? "Yes, according to its policy"
    : row.trains_by_default === "no" ? "No, according to its policy"
    : "Unclear from the policy";
}

const PLAN: Record<string, string> = { free: "all plans, including free", paid: "paid plans only", business: "business plans only" };

/** An unclear card whose policy does describe an opt-out (Cursor's Privacy Mode):
 *  what's unclear is the default, so we can't say the opt-out is unclear too. */
const unclearDefaultOnly = (tool: Pick<Tool, "compliance_status" | "opt_out_available">) =>
  tool.compliance_status === "unrated" && tool.opt_out_available === true;

export function optOutText(row: DatasetRow, tool: Pick<Tool, "compliance_status" | "opt_out_available">): string {
  const status = tool.compliance_status;
  if (unclearDefaultOnly(tool)) return "Yes, but the policy doesn't clearly say what the default is";
  const on = String(row.opt_out_available_on);
  switch (status) {
    case "compliant": return "Not needed: doesn't train by default";
    case "compliant_with_caveats": return PLAN[on] ? `Yes, on ${PLAN[on]}` : "Yes";
    case "not_compliant": return PLAN[on] ? `No opt-out on the plan rated (the policy describes one on ${PLAN[on]})` : "No opt-out found";
    case "shared_domain_unverified": return "Not verified for this product";
    default: return on === "none" ? "No opt-out found" : "Unclear from the policy";
  }
}

function quotesFor(tool: Tool, src: { href: string; host: string } | null): { training: Quote[]; opt: Quote[] } {
  // A company-wide policy has no product-specific wording; its stored summary
  // is our own placeholder line, never a vendor quote.
  if (tool.compliance_status === "shared_domain_unverified") return { training: [], opt: [] };
  // An unclear policy has no clause that answers the question, and one lifted out
  // reads as if it did. The card's own explanation is shown instead (Side.finding).
  if (tool.compliance_status === "unrated" && tool.summary?.trim()) return { training: [], opt: [] };
  // Word-for-word evidence carries its own vendor URL, so it is preferred.
  // Summary pieces (what the tool page quotes) fall back to the dataset's
  // source_url, the page the card's facts come from.
  const fromEvidence = (key: string): Quote | null => {
    const ev = evidence[tool.domain]?.[key];
    const url = ev ? httpUrl(ev.url?.[0]) : null;
    return ev?.quote && url ? { text: clean(ev.quote), url, host: host(url) ?? url } : null;
  };
  const fromSummary = (text: string): Quote | null => (src ? { text: clean(text), url: src.href, host: src.host } : null);
  const overlaps = (t: string, qs: Quote[]) => qs.some((q) => q.text === t || q.text.includes(t) || t.includes(q.text));

  const training: Quote[] = [];
  const ev = fromEvidence("trains_by_default");
  if (ev && TRAINING.test(ev.text)) training.push(ev);
  else for (const p of quoteParts(tool).filter((x) => TRAINING.test(x)).slice(0, 2)) { const q = fromSummary(p); if (q) training.push(q); }

  const opt: Quote[] = [];
  if (tool.compliance_status === "compliant_with_caveats") {
    const candidates = [fromEvidence("opt_out_method"), ...(optOut(tool)?.quotes ?? []).map(fromSummary)];
    const pick = candidates.find((q): q is Quote => Boolean(q) && !overlaps(q!.text, training));
    if (pick) opt.push(pick);
  }
  return { training, opt };
}

function side(domain: string, cfg: PairConfig, rows: DatasetRow[]): Side {
  // Display name (pair config `names`) replaces the catalog name in reused
  // tool-page wording too, so a long catalog name only appears in the table.
  const tool = tools.find((t) => t.domain === domain);
  const row = rows.find((r) => r.domain === domain);
  if (!tool || !row) throw new Error(`comparisons: ${cfg.slug}: ${domain} is not a rated tool in the open dataset`);
  const sourceHref = httpUrl(String(row.source_url ?? ""));
  const source = sourceHref ? { href: sourceHref, host: host(sourceHref) ?? sourceHref } : null;
  const { training, opt } = quotesFor(tool, source);
  const d = tool.last_checked_at ? new Date(tool.last_checked_at) : null;
  const iso = d && !Number.isNaN(d.getTime()) ? d.toISOString().slice(0, 10) : null;
  const how = typeof row.opt_out_method === "string" && row.opt_out_method && !/^(None found|Not applicable)/.test(row.opt_out_method) ? row.opt_out_method : null;
  const qa = qaForDomain(domain);
  const name = cfg.names?.[domain] ?? tool.name;
  return {
    domain,
    name,
    catalogName: tool.name,
    tableName: cfg.tableNames?.[domain] ?? tool.name,
    status: tool.compliance_status,
    label: label(tool.compliance_status),
    toolPath: toolPath(domain),
    toolUrl: toolUrl(domain),
    mdUrl: `${SITE}${toolPath(domain).replace(/\/$/, "")}.md`,
    checked: checkedDate(tool),
    checkedIso: iso,
    trainsByDefault: trainsText(row, tool.compliance_status),
    optOut: optOutText(row, tool),
    optOutHow: tool.compliance_status === "compliant" ? null : how ?? (unclearDefaultOnly(tool) ? "See the source policy" : null),
    unclearDefaultOnly: unclearDefaultOnly(tool),
    businessNote: row.business_plan_differs === "yes" && typeof row.business_plan_note === "string" && row.business_plan_note ? row.business_plan_note : null,
    source,
    trainingQuotes: training,
    optOutQuotes: opt,
    finding: tool.compliance_status === "unrated" && tool.summary?.trim()
      ? { text: tool.summary.trim(), sources: tool.source_urls.map(httpUrl).filter((u): u is string => Boolean(u)).map((href) => ({ href, host: host(href) ?? href })) }
      : null,
    answer: answerLine(tool).split(tool.name).join(name),
    qaPath: qa ? `/questions/${qa.slug}/` : null,
    plans: planRowsFor(domain),
    plansChecked: hasPlanChecksFor(domain),
  };
}

export function pickWinner(a: Side, b: Side): Side | null {
  const ra = rankOf(a.status), rb = rankOf(b.status);
  if (ra !== null && rb !== null) return ra === rb ? null : ra > rb ? a : b;
  // One side unplaceable: only a "doesn't train" badge beats "we can't tell".
  if (ra === 3) return a;
  if (rb === 3) return b;
  return null;
}

const unknownWhy = (s: Side) => s.status === "shared_domain_unverified"
  ? `the only policy we found for ${s.name} covers the whole company, not the product`
  : s.unclearDefaultOnly ? `${s.name}'s policy describes an opt-out but doesn't clearly say what the default is`
  : `${s.name}'s policy doesn't clearly say whether it trains on your data`;

function seoTitle(a: string, b: string): string {
  const budget = 60 - TITLE_SUFFIX.length;
  for (const t of [`${a} vs ${b}: Which Trains on Your Data?`, `${a} vs ${b}: Which Trains on Data?`, `${a} vs ${b}: AI Training Compared`, `${a} vs ${b}: AI Training`]) if (t.length <= budget) return t;
  return `${a} vs ${b}`.slice(0, budget);
}

const words = (s: string) => s.split(/\s+/).filter(Boolean).length;

function bluf(a: Side, b: Side, w: Side | null): string {
  const dates = `Last checked: ${a.name} ${a.checked ?? "not recorded"}; ${b.name} ${b.checked ?? "not recorded"}.`;
  const badges = `PolicyPeek rates ${a.name} "${a.label}" and ${b.name} "${b.label}", from each company's own policy.`;
  if (w) {
    const l = w === a ? b : a;
    const why = w.status === "compliant"
      ? `its policy says it doesn't train on your data by default${rankOf(l.status) === null ? `, while ${l.status === "shared_domain_unverified" ? `${l.name} has only a company-wide policy` : `${l.name}'s policy is unclear`}` : ""}`
      : `it lets you opt out; we found no opt-out for ${l.name} on the plan rated`;
    if (w.status !== "compliant") return `${w.name} is more private: both train by default, but only ${w.name} offers an opt-out on the plan rated. ${badges} ${dates}`;
    return `${w.name} is more private by default: ${why}. ${badges} ${dates}`;
  }
  if (a.status === b.status && rankOf(a.status) !== null) {
    const same = a.status === "compliant" ? "both say they don't train on your data by default"
      : a.status === "compliant_with_caveats" ? "both train on your data by default and both let you opt out"
      : "both may train on your data and we found no opt-out for either";
    return `Neither is more private by default: ${same}. PolicyPeek gives ${a.name} and ${b.name} the same badge, "${a.label}", from each company's own policy. ${dates}`;
  }
  const unk = [a, b].filter((s) => rankOf(s.status) === null);
  return `We can't call a winner yet: ${unk.map(unknownWhy).join(", and ")}. ${badges} ${dates}`;
}

function bottomLine(a: Side, b: Side, w: Side | null): string[] {
  const out: string[] = [];
  if (w && w.status === "compliant") out.push(`Safer out of the box for client and customer data: ${w.name}, whose policy says it doesn't train on your data by default.`);
  else if (w) out.push(`Safer out of the box: ${w.name}, but only once you switch training off; its policy trains by default.`);
  else if (a.status === "compliant" && b.status === "compliant") out.push(`Both say they don't train on your data by default, so neither needs a setting changed before staff use it with client data.`);
  else if (a.status === b.status && a.status === "compliant_with_caveats") out.push(`Neither is safe out of the box: both train by default, so switch training off in each before anyone enters client or customer data.`);
  else out.push(`Neither is a clear choice from the published policies alone, so check the terms for the plan you would buy before staff enter client or customer data.`);

  const actions = [a, b].flatMap((s) => {
    switch (s.status) {
      case "compliant_with_caveats": return [`Switch training off in ${s.name} before rollout${s.optOutHow ? ` (${s.optOutHow.replace(/\.$/, "")})` : ""}.`];
      case "not_compliant": return [`Keep client personal data out of ${s.name}: we found no opt-out on the plan rated.`];
      case "unrated": return [`Ask ${s.name}, or check your contract, before using it with personal data: its policy is unclear on training.`];
      case "shared_domain_unverified": return [`Check the terms for your ${s.name} plan before using it with personal data: the only policy we found is company-wide.`];
      default: return [];
    }
  });
  if (actions.length) out.push(actions.join(" "));

  const biz = [a, b].filter((s) => s.businessNote).map((s) => `${s.name} (${s.businessNote!.replace(/\.$/, "")})`);
  out.push(biz.length
    ? `Business plans are treated differently for ${biz.join(" and ")}, so UK and EU businesses should check which plan their contract is on. Not legal advice.`
    : `For UK and EU businesses, training is one question among several: you still need a lawful basis and a data processing agreement before sharing personal data with either vendor. Not legal advice.`);
  return out.slice(0, 3);
}

function optOutAnswer(s: Side): string {
  switch (s.status) {
    case "compliant": return `${s.name}: there is nothing to opt out of; its policy says it doesn't train on your data by default.`;
    case "compliant_with_caveats": return `${s.name}: yes${s.optOut.startsWith("Yes, on") ? `, ${s.optOut.slice(5)}` : ""}.${s.optOutHow ? ` ${s.optOutHow.replace(/\.$/, "")}.` : ""}`;
    case "not_compliant": return `${s.name}: ${s.optOut.charAt(0).toLowerCase()}${s.optOut.slice(1)}.`;
    case "shared_domain_unverified": return `${s.name}: not verified; the only policy we found covers the whole company.`;
    default: return s.unclearDefaultOnly ? `${s.name}: yes, but its policy doesn't clearly say what the default is.` : `${s.name}: unclear; the policy doesn't clearly say.`;
  }
}

function build(cfg: PairConfig, rows: DatasetRow[]): Comparison {
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(cfg.slug)) throw new Error(`comparisons: bad slug ${cfg.slug}`);
  if (cfg.a === cfg.b) throw new Error(`comparisons: ${cfg.slug} compares a tool with itself`);
  const a = side(cfg.a, cfg, rows), b = side(cfg.b, cfg, rows);
  const w = pickWinner(a, b);
  const text = bluf(a, b, w);
  const n = words(text);
  if (process.env.PP_CMP_DEBUG) console.log(`[cmp] ${cfg.slug} ${n}w: ${text}`);
  if (!process.env.PP_CMP_DEBUG && (n < 40 || n > 60)) throw new Error(`comparisons: ${cfg.slug}: verdict summary is ${n} words (want 40-60): ${text}`);
  const verdictSentence = text.split(/(?<=\.)\s/)[0];
  const dates = [a.checkedIso, b.checkedIso].filter((d): d is string => Boolean(d)).sort();
  const modified = [cfg.published, ...dates].sort().at(-1)!;
  const quoted = a.trainingQuotes.length + b.trainingQuotes.length > 0;
  const desc = `${a.name} vs ${b.name} on AI training: ${a.label.toLowerCase()} vs ${b.label.toLowerCase()}. ${quoted ? "Exact policy quotes" : "What each policy says"}, sources and check dates.`;
  return {
    slug: cfg.slug,
    published: cfg.published,
    modified,
    intro: cfg.intro,
    a, b, winner: w,
    h1: `${a.name} vs. ${b.name}: Which Trains on Your Data?`,
    seoTitle: seoTitle(a.name, b.name),
    description: desc.length <= 160 ? desc : `${a.name} vs ${b.name}: which trains on your data? Badges, ${quoted ? "exact policy quotes" : "what each policy says"} and check dates.`.slice(0, 160),
    bluf: text,
    bottomLine: bottomLine(a, b, w),
    faqs: [
      { q: `Does ${a.name} or ${b.name} train on your data?`, a: `${a.name}: ${a.answer} ${b.name}: ${b.answer}` },
      { q: `Which is more private: ${a.name} or ${b.name}?`, a: `${verdictSentence} PolicyPeek's badge covers AI training only, not every privacy question. Not legal advice.` },
      { q: `Can you opt out of AI training in ${a.name} and ${b.name}?`, a: `${optOutAnswer(a)} ${optOutAnswer(b)}` },
    ],
    oneLine: `${a.name}: ${a.label} (checked ${a.checked ?? "n/a"}). ${b.name}: ${b.label} (checked ${b.checked ?? "n/a"}). ${w ? `More private by default: ${w.name}.` : "No clear winner by default."}`,
  };
}

const PAIRS = (config as { comparisons: PairConfig[] }).comparisons;
const ROWS = datasetRows();
export const COMPARISONS: Comparison[] = PAIRS.map((c) => build(c, ROWS));
{
  const slugs = new Set<string>();
  for (const c of COMPARISONS) { if (slugs.has(c.slug)) throw new Error(`comparisons: duplicate slug ${c.slug}`); slugs.add(c.slug); }
}

/** Other pairs to link from a page: ones sharing a tool first, then the same category, then the rest. */
export function relatedComparisons(c: Comparison, count = 12): Comparison[] {
  const domains = [c.a.domain, c.b.domain];
  const cats = new Set(domains.map((d) => categoryFor(d)?.slug).filter(Boolean));
  const score = (x: Comparison) => {
    const sides = [x.a.domain, x.b.domain];
    return sides.some((d) => domains.includes(d)) ? 2 : sides.some((d) => cats.has(categoryFor(d)?.slug)) ? 1 : 0;
  };
  return COMPARISONS.filter((x) => x.slug !== c.slug).sort((x, y) => score(y) - score(x)).slice(0, count);
}

export const comparePath = (c: Comparison) => `/compare/${c.slug}/`;
export const compareUrl = (c: Comparison) => `${SITE}${comparePath(c)}`;
export const comparisonsForDomain = (domain: string) => COMPARISONS.filter((c) => c.a.domain === domain || c.b.domain === domain);
export const otherSide = (c: Comparison, domain: string) => (c.a.domain === domain ? c.b : c.a);

/** The page shows "Verdict by Plan" when either tool had another plan checked. */
export const hasPlanTable = (c: Comparison) => c.a.plansChecked || c.b.plansChecked;

const mdEsc = (s: string) => s.replace(/\|/g, "\\|").replace(/\n/g, " ");

/** Clean Markdown twin of a comparison page (/compare/<slug>.md), built from the same object as the HTML. */
export function comparisonMarkdown(c: Comparison): string {
  const { a, b } = c;
  const src = (s: Side) => (s.source ? `[${s.source.host}](${s.source.href})` : "Not recorded");
  const row = (k: string, f: (s: Side) => string) => `| ${k} | ${mdEsc(f(a))} | ${mdEsc(f(b))} |`;
  const quoteBlock = (s: Side) => {
    const lines = [`### ${s.name}`, ""];
    if (s.finding) lines.push(s.finding.text, "", `Read the sources: ${s.finding.sources.map((x) => `[${x.host}](${x.href})`).join(", ")}.`, "");
    else if (!s.trainingQuotes.length && !s.optOutQuotes.length) {
      lines.push(s.status === "shared_domain_unverified"
        ? `No product-specific clause to quote: the only policy we found covers the whole company.${s.source ? ` Source: ${src(s)}.` : ""}`
        : `No clause to quote.${s.source ? ` Read the source: ${src(s)}.` : ""}`, "");
    }
    for (const q of [...s.trainingQuotes, ...s.optOutQuotes]) lines.push(`> ${q.text}`, ">", `> Source: [${q.host}](${q.url})`, "");
    lines.push(`PolicyPeek badge: **${s.label}**. Full card: [${s.name}](${s.toolUrl})${s.qaPath ? `; by plan: ${SITE}${s.qaPath}` : ""}.`);
    return lines.join("\n");
  };
  const planCell = ({ verdict: v }: PlanRow) => !v ? NOT_CHECKED
    : [`**${label(v.status)}**`, v.source && `[${v.source.host}](${v.source.href})`, v.verified && `verified ${fmtDay(v.verified)}`].filter(Boolean).join(", ");
  const planTable = hasPlanTable(c) ? `## Verdict by Plan

| Plan | ${mdEsc(a.tableName)} | ${mdEsc(b.tableName)} |
|---|---|---|
${a.plans.map((p, i) => `| ${p.label} | ${mdEsc(planCell(p))} | ${mdEsc(planCell(b.plans[i]))} |`).join("\n")}

` : "";
  return `---
title: ${JSON.stringify(c.seoTitle + TITLE_SUFFIX)}
description: ${JSON.stringify(c.description)}
url: ${compareUrl(c)}
---

# ${c.h1}

${c.bluf}

${c.intro}

## ${a.name} vs ${b.name} at a glance

| | ${mdEsc(a.tableName)} | ${mdEsc(b.tableName)} |
|---|---|---|
${row("PolicyPeek badge", (s) => `**${s.label}**`)}
${row("Trains on your data by default?", (s) => s.trainsByDefault)}
${row("Opt-out available?", (s) => s.optOut)}
${row("How to opt out", (s) => s.optOutHow ?? (s.status === "compliant" ? "Not needed" : "Not stated"))}
${row("Source policy", src)}
${row("Last checked", (s) => s.checked ?? "Not recorded")}

${planTable}## What each policy says

${quoteBlock(a)}

${quoteBlock(b)}

## Bottom line for teams and UK and EU businesses

${c.bottomLine.map((l) => `- ${l}`).join("\n")}

## FAQ

${c.faqs.map((f) => `### ${f.q}\n\n${f.a}`).join("\n\n")}

Verdicts come from each company's own published policy, read by PolicyPeek: an AI model extracts the facts, then fixed rules decide the badge ([methodology](${SITE}/methodology/)). Not legal advice. Last updated ${c.modified}.

[All comparisons](${SITE}/compare/) · [All tools](${SITE}/tools/) · [Open dataset](${SITE}/data/)
`;
}

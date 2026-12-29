// Builds the /for/<slug>/ pages' tool rows and Markdown twins. Every vendor fact is
// read from the catalog at build time; the copy is in src/data/verticals.ts.
// (The leading underscore keeps Astro from turning this file into a page.)
import { evaluateContext } from "../../../../packages/core/src/index.ts";
import toolsData from "../../../data/tools.json";
import { VERTICALS, type Vertical, type VerticalStep } from "../../data/verticals";
import { CLI_QUICKSTART, KEY_PLACEHOLDER, signSnippet } from "../../devtools";
import { PLAN_RECORDS } from "../../planData";
import { NOT_CHECKED, planRows, type PlanRow } from "../../planMatrix";
import { fmtDay } from "../../policyFacts";
import { SITE } from "../../siteEntity";
import { toolPath, toolUrl } from "../../toolPaths.mjs";
import type { Tool } from "../../types";
import { VERDICTS, safeHttpUrl, type VerdictInfo } from "../../verdicts";

export const verticalUrl = (v: Vertical) => `${SITE}/for/${v.slug}/`;
export const NOT_ON_FILE = "Not on file";
export const TABLE_NOTE = `The verdict is the one on each tool's catalog card. The Business and API columns show only plans whose terms we read separately; the rest say "${NOT_CHECKED}". "${NOT_ON_FILE}" means we have no published answer recorded, not that the vendor said no. "Offered" means zero retention is an option, often with conditions, so read the source.`;

/** One DPA or zero-retention answer, for the plans it covers, with the page it came from. */
export interface PlanFact {
  text: string;
  source: { href: string; host: string } | null;
  /** Word-for-word vendor text. Untrusted: render it as text only. */
  quote: string | null;
}

export interface ToolRow {
  tool: Tool;
  path: string;
  verdict: VerdictInfo;
  checked: string | null;
  business: PlanRow;
  api: PlanRow;
  /** Empty = nothing on file. */
  dpa: PlanFact[];
  zeroRetention: PlanFact[];
}

const WORDS = {
  dpa_available: { yes: "Yes", no: "No", enterprise_only: "Enterprise plans only" },
  zero_data_retention: { yes: "Offered", no: "No", enterprise_only: "Enterprise plans only" },
} as Record<"dpa_available" | "zero_data_retention", Record<string, string>>;
const PLAN_NAMES = { business_team: "Business", api_sdk: "API" } as const;

/** What we have on file for the business and API plans we checked. The same answer
 *  from the same page is one entry naming both plans. */
function planFacts(record: (typeof PLAN_RECORDS)[number], field: keyof typeof WORDS): PlanFact[] {
  const found: { word: string; plans: string[]; source: PlanFact["source"]; quote: string | null }[] = [];
  for (const context of ["business_team", "api_sdk"] as const) {
    const ev = evaluateContext(record, context);
    const word = ev.tier_verified ? WORDS[field][ev[field]] : undefined;
    if (!word) continue;
    const evidence = record.tier_facts?.[context]?.evidence?.[field];
    const href = safeHttpUrl([evidence?.url ?? []].flat()[0] ?? "");
    const same = found.find((f) => f.word === word && (f.source?.href ?? null) === href);
    if (same) same.plans.push(PLAN_NAMES[context]);
    else found.push({ word, plans: [PLAN_NAMES[context]], source: href ? { href, host: new URL(href).hostname.replace(/^www\./, "") } : null, quote: evidence?.quote?.trim() || null });
  }
  return found.map(({ word, plans, source, quote }) => ({ text: `${word} (${plans.join(" & ")})`, source, quote }));
}

export function toolRows(v: Vertical): ToolRow[] {
  return v.tools.map((domain) => {
    const tool = (toolsData as Tool[]).find((t) => t.domain === domain);
    const record = PLAN_RECORDS.find((t) => t.domain === domain);
    if (!tool || !record) throw new Error(`/for/${v.slug}/: ${domain} is not a rated catalog tool`);
    const plans = planRows(record);
    const day = tool.last_checked_at?.slice(0, 10);
    return {
      tool,
      path: toolPath(domain),
      verdict: VERDICTS.find((x) => x.status === tool.compliance_status)!,
      checked: day ?? null,
      business: plans.find((p) => p.context === "business_team")!,
      api: plans.find((p) => p.context === "api_sdk")!,
      dpa: planFacts(record, "dpa_available"),
      zeroRetention: planFacts(record, "zero_data_retention"),
    };
  });
}

/** How many of the page's tools have each verdict, leaving out the zeros. */
export const verdictCounts = (rows: ToolRow[]) =>
  VERDICTS.map((verdict) => ({ verdict, n: rows.filter((r) => r.verdict === verdict).length })).filter((c) => c.n > 0);

/** The vendors' own words on zero retention, because it usually comes with conditions. */
export const zeroRetentionNotes = (rows: ToolRow[]) =>
  rows.flatMap(({ tool, path, zeroRetention }) => {
    const f = zeroRetention.find((x) => x.quote && x.source);
    return f ? [{ name: tool.name, path, domain: tool.domain, quote: f.quote!, source: f.source! }] : [];
  });

/** Sentences on this page's cards that mention a BAA, word for word from the card. */
export const baaNotes = (rows: ToolRow[]) =>
  rows.flatMap(({ tool, path }) => {
    const text = (tool.summary ?? "").split(/(?<=[.!?]["”]?)\s+/).filter((s) => /\bBAAs?\b/.test(s)).join(" ");
    return text ? [{ name: tool.name, path, domain: tool.domain, text }] : [];
  });

/** The stack checker with this page's tools already added. */
export const stackLink = (v: Vertical) => `/stack/?tools=${v.tools.join(",")}`;

export const commandFor = (step: VerticalStep): string | null =>
  step.code === "scan" ? "npx policypeek scan" : step.code === "sign" ? signSnippet(KEY_PLACEHOLDER) : null;
if (!CLI_QUICKSTART.includes("npx policypeek scan")) throw new Error("/for/: the scan command changed in src/devtools.ts");

const mdEsc = (s: string) => s.replace(/[\\`*_[\]<>|]/g, "\\$&").replace(/\s+/g, " ");
const mdHref = (href: string) => href.replace(/[()|]/g, (c) => ({ "(": "%28", ")": "%29", "|": "%7C" })[c]!);
const mdFacts = (facts: PlanFact[]) => facts.map((f) => (f.source ? `${f.text} ([source](${mdHref(f.source.href)}))` : f.text)).join("; ") || NOT_ON_FILE;
const abs = (href: string) => `${SITE}${href}`;

export function verticalMarkdown(v: Vertical): string {
  const rows = toolRows(v);
  const plan = ({ verdict }: PlanRow) => {
    if (!verdict) return NOT_CHECKED;
    const label = VERDICTS.find((x) => x.status === verdict.status)!.label;
    return verdict.source ? `${label} ([source](${mdHref(verdict.source.href)}))` : label;
  };
  const zdr = zeroRetentionNotes(rows);
  const notes = v.baa ? baaNotes(rows) : [];
  const steps = v.steps.map((s, i) => {
    const command = commandFor(s);
    return `### ${i + 1}. ${s.title}\n\n${s.text}\n\n${command ? `\`\`\`\n${command}\n\`\`\`\n\n` : ""}${s.links.map((l) => `[${l.label}](${abs(l.href)})`).join(" · ")}`;
  });
  return `---
title: ${JSON.stringify(v.h1)}
description: ${JSON.stringify(v.description)}
url: ${verticalUrl(v)}
---

# ${v.h1}

${v.lead}

[Check these ${rows.length} tools](${abs(stackLink(v))}) · [Generate an AI policy](${SITE}/stack/#aup) · [Plans and pricing](${SITE}/pricing/)

## ${v.problem.title}

${v.problem.text}

## How it works

${steps.join("\n\n")}

## ${v.toolsTitle}

${v.toolsIntro} ${TABLE_NOTE}

| Tool | Verdict | Business & Team | API & SDK | DPA | Zero retention | Last checked |
|---|---|---|---|---|---|---|
${rows.map((r) => `| [${mdEsc(r.tool.name)}](${toolUrl(r.tool.domain)}) | **${r.verdict.label}** | ${plan(r.business)} | ${plan(r.api)} | ${mdFacts(r.dpa)} | ${mdFacts(r.zeroRetention)} | ${r.checked ? fmtDay(r.checked) : "Not recorded"} |`).join("\n")}

${zdr.length ? `## What the vendors say about zero retention

${zdr.map((n) => `- [${mdEsc(n.name)}](${toolUrl(n.domain)}): "${mdEsc(n.quote)}" Source: [${n.source.host}](${mdHref(n.source.href)})`).join("\n")}

` : ""}${v.baa ? `## What our cards say about BAAs

We don't track BAAs as a separate field. ${notes.length ? "These cards mention one:" : "None of these cards mention one."}

${notes.map((n) => `- [${mdEsc(n.name)}](${toolUrl(n.domain)}): ${mdEsc(n.text)}`).join("\n")}

` : ""}## What this doesn't tell you

${v.limits.map((l) => `- ${l}`).join("\n")}

## Questions

${v.faqs.map((f) => `### ${f.q}\n\n${f.a}`).join("\n\n")}

## More

${VERTICALS.filter((x) => x.slug !== v.slug).map((x) => `- [${x.h1}](${verticalUrl(x)})`).join("\n")}
- [Methodology](${SITE}/methodology/): how verdicts are made
`;
}

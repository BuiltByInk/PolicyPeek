// Build-time data for the picker on /compare/ (served as /compare/tools.json).
//
// Nothing here decides a verdict. Which plans have one, and its status, source
// and date, come from planRowsFor() -- the same rows as "Verdict by Plan" -- so
// a plan nobody checked is null, never the consumer verdict in disguise.
import { evaluateContext } from "../../packages/core/src/index.ts";
import toolsData from "../data/tools.json";
import { COMPARE_PLANS, type ComparePlan, type PickerData, type PickerTool, type PlanCell } from "./comparePicker";
import { COMPARISONS, optOutText, trainsText } from "./comparisons";
import { HOST_ALIASES } from "../../packages/core/src/aliases.ts";
import { reportRows } from "./lib/trustReport";
import { datasetRows } from "./openDataset";
import { PLAN_RECORDS, planRowsFor } from "./planData";
import { SEARCH_ALIASES } from "./searchAliases";
import { toolPath } from "./toolPaths.mjs";
import type { Tool } from "./types";
import { VERDICTS, safeHttpUrl } from "./verdicts";

const SHARED = "Not verified for this product";
const NA = "Not applicable";
const rows = new Map(datasetRows().map((r) => [r.domain, r]));
const records = new Map(PLAN_RECORDS.map((t) => [t.domain, t]));
const links = (urls: (string | null | undefined)[]) =>
  [...new Set(urls.map((u) => (u ? safeHttpUrl(u) : null)).filter((u): u is string => Boolean(u)))];
const day = (iso: string | null | undefined) => (/^\d{4}-\d{2}-\d{2}/.test(iso ?? "") ? iso!.slice(0, 10) : null);

/** Not an AI product: the card says so, and there is nothing to say per plan. */
function notAiCell(tool: Tool): PlanCell {
  return {
    status: tool.compliance_status, trains: NA, optOut: NA, optOutHow: null, dpa: NA, dpaUrl: null, retention: NA,
    sources: links(tool.source_urls), verified: day(tool.last_checked_at),
  };
}

function cell(tool: Tool, plan: ComparePlan): PlanCell | null {
  if (tool.compliance_status === "not_ai_tool") return plan === "consumer_free" ? notAiCell(tool) : null;
  const verdict = planRowsFor(tool.domain).find((r) => r.context === plan)?.verdict;
  if (!verdict) return null;
  const record = records.get(tool.domain)!;
  const ev = evaluateContext(record, plan);
  const base = { status: verdict.status, verified: verdict.verified };
  if (verdict.status === "shared_domain_unverified") {
    return { ...base, trains: `${SHARED} (company-wide policy only)`, optOut: SHARED, optOutHow: null, dpa: SHARED, dpaUrl: null, retention: SHARED, sources: links([verdict.source?.href, ...tool.source_urls]) };
  }
  const filed = reportRows([ev], {})[0];
  const rest = { dpa: filed.dpa, dpaUrl: filed.dpaUrl };
  const how = (m: string | null | undefined) => (m && !/^(None found|Not applicable)/.test(m) ? m : null);
  const row = rows.get(tool.domain);
  if (plan === "consumer_free" && row) {
    // The card's own wording, as on the comparison pages.
    const period = tool.policy_facts?.retention_period;
    return {
      ...base, ...rest,
      trains: trainsText(row, verdict.status),
      optOut: optOutText(row, tool),
      optOutHow: verdict.status === "compliant" ? null : how(tool.policy_facts?.opt_out_method),
      retention: period || filed.retention,
      sources: links([verdict.source?.href, ...tool.source_urls]),
    };
  }
  return {
    ...base, ...rest,
    trains: ev.trains_by_default === "yes" ? "Yes, according to its policy" : ev.trains_by_default === "no" ? "No, according to its policy" : "Unclear from the policy",
    optOut: verdict.status === "compliant" ? "Not needed: doesn't train by default" : ev.opt_out_available === "yes" ? "Yes" : ev.opt_out_available === "no" ? "No opt-out found" : "Unclear from the policy",
    optOutHow: verdict.status === "compliant" ? null : how(ev.opt_out_method),
    retention: filed.retention,
    // Only the page this plan was checked against: the card's other sources are about the consumer plan.
    sources: links([verdict.source?.href]),
  };
}

export const PICKER_DATA: PickerData = {
  labels: Object.fromEntries(VERDICTS.map((v) => [v.status, v.label])),
  tools: (toolsData as Tool[]).map((t): PickerTool => ({
    domain: t.domain,
    name: t.name,
    aliases: [...(SEARCH_ALIASES[t.domain] ?? []), ...Object.keys(HOST_ALIASES).filter((h) => HOST_ALIASES[h] === t.domain)].map((s) => s.toLowerCase()),
    path: toolPath(t.domain),
    plans: Object.fromEntries(COMPARE_PLANS.map((p) => [p.context, cell(t, p.context)])) as PickerTool["plans"],
  })),
  pages: COMPARISONS.map((c) => ({ slug: c.slug, a: c.a.domain, b: c.b.domain })),
};

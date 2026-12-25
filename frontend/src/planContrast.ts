// Consumer Free against Business & Team and API & SDK, for /benchmarks/.
//
// Only like is compared with like: each group holds the tools whose terms for
// that plan were checked separately, and shows the same tools' consumer verdict
// next to it. Setting a handful of checked business plans against the whole
// catalog would mostly measure which tools were checked.
import type { ToolRecordV2, UsageContext } from "../../packages/core/src/index.ts";
import { planRows } from "./planMatrix.ts";
import type { Status } from "./verdicts.ts";

export interface Split {
  noOptOut: number;
  optOut: number;
  doesNotTrain: number;
  /** Unclear or company-wide policy. */
  unclear: number;
}

export interface PlanContrast {
  context: UsageContext;
  label: string;
  /** Tools with a separate check of this plan. */
  total: number;
  consumer: Split;
  plan: Split;
  /** Tools whose policy trains by default on Consumer Free but not on this plan. */
  stopsTraining: { name: string; domain: string }[];
}

export function splitOf(statuses: readonly Status[]): Split {
  const n = (...s: Status[]) => statuses.filter((x) => s.includes(x)).length;
  return {
    noOptOut: n("not_compliant"),
    optOut: n("compliant_with_caveats"),
    doesNotTrain: n("compliant"),
    unclear: n("unrated", "shared_domain_unverified"),
  };
}

const trains = (s: Status) => s === "not_compliant" || s === "compliant_with_caveats";

export function computePlanContrast(records: readonly ToolRecordV2[]): PlanContrast[] {
  const tools = records
    .filter((t) => t.compliance_status !== "not_ai_tool")
    .map((t) => ({ name: t.name, domain: t.domain, rows: new Map(planRows(t).map((r) => [r.context, r])) }));
  return (["business_team", "api_sdk"] as const).map((context) => {
    const pairs = tools.flatMap((t) => {
      const consumer = t.rows.get("consumer_free")?.verdict?.status;
      const plan = t.rows.get(context)?.verdict?.status;
      return consumer && plan ? [{ name: t.name, domain: t.domain, consumer, plan }] : [];
    });
    return {
      context,
      label: tools[0]?.rows.get(context)?.label ?? context,
      total: pairs.length,
      consumer: splitOf(pairs.map((p) => p.consumer)),
      plan: splitOf(pairs.map((p) => p.plan)),
      stopsTraining: pairs
        .filter((p) => trains(p.consumer) && p.plan === "compliant")
        .map(({ name, domain }) => ({ name, domain }))
        .sort((a, b) => a.name.localeCompare(b.name)),
    };
  });
}

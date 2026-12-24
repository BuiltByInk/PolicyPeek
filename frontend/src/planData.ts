// Catalog records with their plan facts, for "Verdict by Plan" and
// /stack/evaluations.json. Verdicts come from tools.json, so they always match
// the badges. Plan facts come from the release snapshot, which only ever holds
// approved ones.
import type { ToolRecordV2 } from "../../packages/core/src/index.ts";
import { snapshotTools } from "../../packages/cli/src/catalog.ts";
import toolsData from "../data/tools.json";
import evidenceData from "../data/policy-facts-evidence.json";
import { hasPlanChecks, planRows, type PlanRow } from "./planMatrix";

const evidence = evidenceData as Record<string, object>;
const tiers = new Map(snapshotTools().map((t) => [t.domain, t.tier_facts]));

export const PLAN_RECORDS = (toolsData as unknown as ToolRecordV2[])
  .filter((t) => t.compliance_status !== "not_ai_tool")
  .map((t) => ({
    ...t,
    policy_facts: t.policy_facts ? { ...t.policy_facts, evidence: evidence[t.domain] ?? {} } : null,
    tier_facts: tiers.get(t.domain) ?? {},
  })) as ToolRecordV2[];

const byDomain = new Map(PLAN_RECORDS.map((t) => [t.domain, t]));

/** All four plans, whether or not any was checked separately. */
export const planRowsFor = (domain: string): PlanRow[] => planRows(byDomain.get(domain)!);

export function hasPlanChecksFor(domain: string): boolean {
  const t = byDomain.get(domain);
  return t ? hasPlanChecks(t) : false;
}

import type { APIRoute } from "astro";
import { evaluateContext, type ToolRecordV2, type UsageContext } from "../../../../packages/core/src/index.ts";
import { snapshotTools } from "../../../../packages/cli/src/catalog.ts";
import toolsData from "../../../data/tools.json";
import evidenceData from "../../../data/policy-facts-evidence.json";

const CONTEXTS: UsageContext[] = ["consumer_free", "business_team", "api_sdk"];

// Every tool judged on each plan, worked out at build time by the shared
// evaluator. /stack/ fetches it only when a visitor needs it. Verdicts come from
// tools.json, so they always match the badges. Plan facts come from the release
// snapshot, which only ever holds approved ones.
export const GET: APIRoute = () => {
  const evidence = evidenceData as Record<string, object>;
  const tiers = new Map(snapshotTools().map((t) => [t.domain, t.tier_facts]));
  const records = (toolsData as unknown as ToolRecordV2[])
    .filter((t) => t.compliance_status !== "not_ai_tool")
    .map((t) => ({
      ...t,
      policy_facts: t.policy_facts ? { ...t.policy_facts, evidence: evidence[t.domain] ?? {} } : null,
      tier_facts: tiers.get(t.domain) ?? {},
    })) as ToolRecordV2[];
  return Response.json({
    snapshot_date: records.map((r) => (r.last_checked_at ?? "").slice(0, 10)).sort().at(-1) || null,
    contexts: Object.fromEntries(CONTEXTS.map((c) => [c, records.map((r) => evaluateContext(r, c))])),
  });
};

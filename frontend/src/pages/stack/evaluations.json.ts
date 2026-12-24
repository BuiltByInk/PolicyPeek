import type { APIRoute } from "astro";
import { evaluateContext, type UsageContext } from "../../../../packages/core/src/index.ts";
import { PLAN_RECORDS } from "../../planData";

const CONTEXTS: UsageContext[] = ["consumer_free", "business_team", "api_sdk"];

// Every tool judged on each plan, worked out at build time by the shared
// evaluator. /stack/ fetches it only when a visitor needs it.
export const GET: APIRoute = () =>
  Response.json({
    snapshot_date: PLAN_RECORDS.map((r) => (r.last_checked_at ?? "").slice(0, 10)).sort().at(-1) || null,
    contexts: Object.fromEntries(CONTEXTS.map((c) => [c, PLAN_RECORDS.map((r) => evaluateContext(r, c))])),
  });

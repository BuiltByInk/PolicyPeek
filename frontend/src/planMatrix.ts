// "Verdict by Plan": one row per plan, for tool pages and /compare/.
//
// No verdict is made here. Each one comes from the shared evaluateContext(),
// the same evaluator /stack/ uses. The Consumer Free row is the card's own
// verdict (that is what every card rates). A plan whose terms were not checked
// separately has no verdict, no source and no date: the evaluator's fallback to
// the consumer verdict is never shown as if it were a finding about that plan.
import { evaluateContext, type ToolRecordV2, type UsageContext } from "../../packages/core/src/index.ts";
import { safeHttpUrl, type Status } from "./verdicts.ts";

export const PLANS: { context: UsageContext; label: string }[] = [
  { context: "consumer_free", label: "Consumer Free" },
  { context: "paid_personal", label: "Paid Personal" },
  { context: "business_team", label: "Business & Team" },
  { context: "api_sdk", label: "API & SDK" },
];

export const NOT_CHECKED = "Not checked separately";

export interface PlanVerdict {
  status: Status;
  /** http(s) only; null when none is recorded. */
  source: { href: string; host: string } | null;
  /** YYYY-MM-DD */
  verified: string | null;
  /** Word-for-word vendor text. Untrusted: render it as text only. */
  quote: string | null;
}

export interface PlanRow {
  context: UsageContext;
  label: string;
  /** null = this plan's terms were not checked separately. */
  verdict: PlanVerdict | null;
}

function link(raw: string | null | undefined): PlanVerdict["source"] {
  const href = raw ? safeHttpUrl(raw) : null;
  return href ? { href, host: new URL(href).hostname.replace(/^www\./, "") } : null;
}

export function planRows(tool: ToolRecordV2): PlanRow[] {
  return PLANS.map(({ context, label }) => {
    const ev = evaluateContext(tool, context);
    if (!ev.tier_verified && context !== "consumer_free") return { context, label, verdict: null };
    const facts = tool.tier_facts?.[context] ?? tool.policy_facts;
    const day = ev.last_verified_at?.slice(0, 10) ?? "";
    return {
      context,
      label,
      verdict: {
        status: ev.effective_status,
        source: link(facts?.source_url) ?? link(ev.source_urls[0]),
        verified: /^\d{4}-\d{2}-\d{2}$/.test(day) ? day : null,
        // A company-wide policy has no wording about this product.
        quote: ev.effective_status === "shared_domain_unverified" ? null : facts?.evidence?.trains_by_default?.quote?.trim() || null,
      },
    };
  });
}

/** True when the tool has an approved check of at least one plan beyond its card. */
export function hasPlanChecks(tool: ToolRecordV2): boolean {
  // A shared-domain card gets no plan verdicts, so it has no table even if plan facts exist.
  if (tool.compliance_status === "not_ai_tool" || tool.compliance_status === "shared_domain_unverified") return false;
  return Object.keys(tool.tier_facts ?? {}).length > 0 && planRows(tool).some((r) => r.verdict && tool.tier_facts[r.context]);
}

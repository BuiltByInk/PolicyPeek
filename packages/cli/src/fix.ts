import {
  evaluateContext,
  evaluatePolicyRules,
  type ContextEvaluation,
  type EvidenceEntry,
  type PolicyConfig,
  type PolicyViolation,
  type ToolRecordV2,
  type UsageContext,
  type ViolationSeverity,
} from "../../core/src/index.ts";
import { CATALOG_REGISTRY } from "../../core/src/registry/index.ts";
import type { AuditOutput } from "./audit.ts";
import { snapshotTools } from "./catalog.ts";
import { place, toolUrl } from "./labels.ts";

const MAX_ALTERNATIVES = 3;

/** Plans someone on each plan could move up to, nearest first. */
const HIGHER_PLANS: Record<UsageContext, readonly UsageContext[]> = {
  consumer_free: ["paid_personal", "business_team", "api_sdk"],
  paid_personal: ["business_team", "api_sdk"],
  api_sdk: ["business_team"],
  business_team: [],
};

export interface UpgradePlan {
  tier: UsageContext;
  quote: string;
  source_url: string;
  checked: string;
}
export interface OptOut {
  url: string;
  method: string | null;
  /** False when the opt-out comes from the vendor's general terms, not from the plan being judged. */
  verified_for_context: boolean;
}
export interface Alternative {
  domain: string;
  name: string;
  /** The terms for the plan being judged were checked, not only the consumer terms. */
  tier_verified: boolean;
  /** Has no failure under this project's policy. */
  passes_policy: boolean;
  policypeek_url: string;
}
export interface VendorFix {
  domain: string;
  name: string;
  severity: ViolationSeverity;
  violations: PolicyViolation[];
  found_in: string[];
  policypeek_url: string | null;
  options: {
    upgrade_plans: UpgradePlan[];
    opt_out: OptOut | null;
    alternatives: Alternative[];
    /** Merge into policypeek.json. Null for a vendor in deny_domains, which an exception cannot override. */
    exception: { rules: { allow_domains: string[] } } | null;
  };
}

const CATEGORY = new Map(CATALOG_REGISTRY.entries.map((e) => [e.domain, e.category]));
const byText = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);

export function httpsUrl(value: string | null | undefined): string | null {
  if (!value) return null;
  try {
    const url = new URL(value);
    return url.protocol === "https:" && !url.username && !url.password ? value : null;
  } catch {
    return null;
  }
}

function upgradePlans(tool: ToolRecordV2, ev: ContextEvaluation): UpgradePlan[] {
  // Nothing to gain when this plan is already not trained on.
  if (ev.trains_by_default === "no") return [];
  return HIGHER_PLANS[ev.context].flatMap((tier) => {
    // evaluateContext refuses tier facts for a policy shared by unrelated products.
    const higher = evaluateContext(tool, tier);
    const evidence: EvidenceEntry | undefined = tool.tier_facts[tier]?.evidence.trains_by_default;
    const source_url = httpsUrl(evidence?.url[0]);
    if (!higher.tier_verified || higher.trains_by_default !== "no" || !evidence?.quote || !source_url) return [];
    return [{ tier, quote: evidence.quote, source_url, checked: evidence.checked }];
  });
}

function optOut(tool: ToolRecordV2, ev: ContextEvaluation): OptOut | null {
  // Some vendors have a link that only explains there is no opt-out, such as InVideo.
  if (ev.trains_by_default === "no" || ev.opt_out_available === "no" || tool.opt_out_available === false) return null;
  const own = ev.tier_verified ? httpsUrl(ev.opt_out_url) : null;
  if (own) return { url: own, method: ev.opt_out_method, verified_for_context: true };
  const general = httpsUrl(tool.policy_facts?.opt_out_url);
  return general ? { url: general, method: tool.policy_facts?.opt_out_method ?? null, verified_for_context: false } : null;
}

function alternatives(domain: string, config: PolicyConfig): Alternative[] {
  const category = CATEGORY.get(domain);
  if (!category) return [];
  const denied = new Set(config.rules?.deny_domains?.map((d) => d.toLowerCase()));
  return snapshotTools()
    .filter((t) => t.domain !== domain && t.compliance_status === "compliant" && CATEGORY.get(t.domain) === category && !denied.has(t.domain))
    .map((t) => ({ tool: t, ev: evaluateContext(t, config.context) }))
    .filter(({ ev }) => ev.effective_status === "compliant")
    .map(({ tool, ev }) => ({
      domain: tool.domain,
      name: tool.name,
      tier_verified: ev.tier_verified,
      passes_policy: evaluatePolicyRules([ev], [], config).passed,
      policypeek_url: toolUrl(tool.domain),
    }))
    .sort((a, b) => Number(b.passes_policy) - Number(a.passes_policy) || Number(b.tier_verified) - Number(a.tier_verified) || byText(a.domain, b.domain))
    .slice(0, MAX_ALTERNATIVES);
}

/** Options for every vendor that fails or warns, failures first. Only catalog facts, no advice of its own. */
export function planFixes({ result, vendors }: AuditOutput, config: PolicyConfig): VendorFix[] {
  const grouped = new Map<string, PolicyViolation[]>();
  for (const v of result.violations) grouped.set(v.domain, [...(grouped.get(v.domain) ?? []), v]);
  const allowed = config.rules?.allow_domains ?? [];

  return [...grouped]
    .map(([domain, violations]): VendorFix => {
      const ev = result.evaluations.find((e) => e.domain === domain);
      const tool = snapshotTools().find((t) => t.domain === domain);
      const denied = violations.some((v) => v.rule_id === "policypeek/deny-domain");
      return {
        domain,
        name: violations[0]!.tool_name,
        severity: violations.some((v) => v.severity === "error") ? "error" : "warning",
        violations,
        found_in: [...new Set(vendors.find((v) => v.domain === domain)?.sources.map(place))],
        policypeek_url: tool ? toolUrl(domain) : null,
        options: {
          // Changing plan or settings does not lift a ban.
          upgrade_plans: tool && ev && !denied ? upgradePlans(tool, ev) : [],
          opt_out: tool && ev && !denied ? optOut(tool, ev) : null,
          alternatives: alternatives(domain, config),
          exception: denied ? null : { rules: { allow_domains: [...new Set([...allowed, domain])] } },
        },
      };
    })
    .sort((a, b) => byText(a.severity, b.severity) || byText(a.domain, b.domain));
}

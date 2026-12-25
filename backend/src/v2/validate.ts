import type {
  ComplianceStatus,
  PolicyRulePreset,
  PolicyRules,
  UsageContext,
} from "../../../packages/core/src/types.ts";
import { normalizeHost } from "./tierFactsDb";

export const CONTEXTS: readonly UsageContext[] = ["consumer_free", "paid_personal", "business_team", "api_sdk"];
export const PRESETS: readonly PolicyRulePreset[] = [
  "strict-gdpr",
  "api-zero-training",
  "startup-default",
  "dpa-required",
  "enterprise-audit",
];
export const STATUSES: readonly ComplianceStatus[] = [
  "not_compliant",
  "compliant",
  "compliant_with_caveats",
  "unrated",
  "shared_domain_unverified",
  "not_ai_tool",
];

export const isContext = (v: unknown): v is UsageContext => CONTEXTS.includes(v as UsageContext);
export const isPreset = (v: unknown): v is PolicyRulePreset => PRESETS.includes(v as PolicyRulePreset);
export const isObject = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" && v !== null && !Array.isArray(v);

export function badRequest(error: string, message: string): Response {
  return Response.json({ error, message }, { status: 400 });
}

const isStatusList = (v: unknown) => Array.isArray(v) && v.length <= 6 && v.every((s) => STATUSES.includes(s));
const isBool = (v: unknown) => typeof v === "boolean";
const isDomainList = (v: unknown) =>
  Array.isArray(v) && v.length <= 200 && v.every((d) => typeof d === "string" && normalizeHost(d) !== null);

const RULE_CHECKS: Record<keyof PolicyRules, (v: unknown) => boolean> = {
  fail_on_status: isStatusList,
  warn_on_status: isStatusList,
  fail_on_unknown: isBool,
  fail_on_unverified_tier: isBool,
  require_zero_data_retention: isBool,
  allow_enterprise_only_zdr: isBool,
  require_dpa: isBool,
  allow_enterprise_only_dpa: isBool,
  require_eu_data_residency: isBool,
  allow_enterprise_only_eu_residency: isBool,
  max_retention_days: (v) => v === null || (Number.isInteger(v) && (v as number) >= 0 && (v as number) <= 36500),
  allow_domains: isDomainList,
  deny_domains: isDomainList,
};

/** A misspelled rule would silently weaken a policy, so unknown keys are refused. */
export function parseRules(raw: unknown): { rules: Partial<PolicyRules> } | { message: string } {
  if (raw === undefined) return { rules: {} };
  if (!isObject(raw)) return { message: "rules must be an object" };
  const rules: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(raw)) {
    if (!Object.hasOwn(RULE_CHECKS, key)) return { message: `unknown rule: ${key.slice(0, 60)}` };
    if (!RULE_CHECKS[key as keyof PolicyRules](value)) return { message: `invalid value for rule: ${key}` };
    rules[key] = key.endsWith("_domains") ? (value as string[]).map((d) => normalizeHost(d)!) : value;
  }
  return { rules: rules as Partial<PolicyRules> };
}

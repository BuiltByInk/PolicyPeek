import type { ComplianceStatus, DetectionSource, PolicyViolation, TierFeatureState, UsageContext } from "../../core/src/index.ts";

/** The website's badge wording (frontend/src/verdicts.ts). */
export const STATUS_LABEL: Record<ComplianceStatus | "unknown", string> = {
  not_compliant: "Trains on your data, no opt-out",
  compliant_with_caveats: "Trains by default, you can opt out",
  unrated: "Policy unclear",
  shared_domain_unverified: "Company-wide policy",
  compliant: "Doesn't train on your data",
  not_ai_tool: "Not an AI tool",
  unknown: "Not rated yet",
};
export const CONTEXT_LABEL: Record<UsageContext, string> = {
  consumer_free: "Consumer / free",
  paid_personal: "Paid personal",
  business_team: "Business / team",
  api_sdk: "API / SDK",
};
export const FEATURE_LABEL: Record<TierFeatureState, string> = {
  yes: "yes",
  no: "no",
  enterprise_only: "enterprise plans only",
  not_applicable: "not applicable",
  unclear: "not verified",
};
export const DISCLAIMER = "Based on what vendors publish. Informational only, not legal advice.";
/** On the HTML report, which is written for people outside the team. */
export const REPORT_DISCLAIMER = "Based on PolicyPeek's verified vendor policy facts; not legal advice";
export const toolUrl = (domain: string) => `https://getpolicypeek.com/tools/${encodeURIComponent(domain)}/`;
export const place = (s: DetectionSource) => (s.line ? `${s.file_path}:${s.line}` : s.file_path);

/** The core message names raw status values. People get the badge wording instead. */
export function violationText(v: PolicyViolation, context: UsageContext): string {
  const status = v.rule_id.replace("policypeek/status-", "");
  return Object.hasOwn(STATUS_LABEL, status)
    ? `${v.tool_name} (${v.domain}): ${STATUS_LABEL[status as ComplianceStatus]}, on ${CONTEXT_LABEL[context]} terms.`
    : v.message;
}

import {
  evaluateContext,
  type ComplianceStatus,
  type ContextEvaluation,
  type TierFeatureState,
  type ToolRecordV2,
  type UsageContext,
} from "../../core/src/index.ts";
import { cell, code, link } from "../../cli/src/formatters/markdown.ts";
import { CONTEXT_LABEL, DISCLAIMER, STATUS_LABEL, toolUrl } from "../../cli/src/labels.ts";

/** VS Code's own icons: a badge image from the website would tell it which vendors you use. */
export const ICON: Record<ComplianceStatus, string> = {
  compliant: "$(pass-filled)",
  compliant_with_caveats: "$(info)",
  not_compliant: "$(error)",
  unrated: "$(question)",
  shared_domain_unverified: "$(warning)",
  not_ai_tool: "$(circle-slash)",
};
export const NONE = "Not on file";
export const TRAINS = { yes: "Yes", no: "No", not_applicable: "Not applicable", unclear: NONE };
export const FEATURE: Record<TierFeatureState, string> = { ...TRAINS, enterprise_only: "Enterprise plans only" };

/** `context` is the plan the workspace is judged on. */
export function hoverMarkdown(tool: ToolRecordV2, context: UsageContext): string {
  const other = context === "consumer_free" ? "api_sdk" : context;
  const plans = [evaluateContext(tool, "consumer_free"), evaluateContext(tool, other)];
  const judged = evaluateContext(tool, context);
  // Facts for an unverified plan are the consumer ones, so they aren't repeated as if they were its own.
  const checked = (ev: ContextEvaluation) => ev.context === "consumer_free" || ev.tier_verified;
  const row = (label: string, value: (ev: ContextEvaluation) => string) =>
    `| ${label} | ${plans.map((ev) => (checked(ev) ? value(ev) : NONE)).join(" | ")} |`;
  const retention = (ev: ContextEvaluation) => {
    if (ev.retention_days !== null) return `${ev.retention_days} days`;
    const period = ev.context === "consumer_free" ? tool.policy_facts?.retention_period : null;
    return period ? cell(period.length > 90 ? `${period.slice(0, 90).trimEnd()}...` : period) : NONE;
  };
  const optOut = judged.opt_out_url ?? plans[0]!.opt_out_url;
  const links = [
    link("Evidence card", toolUrl(tool.domain)),
    link("Source", judged.source_urls[0] ?? null),
    link("Opt-out page", optOut),
    link("DPA", judged.dpa_url),
  ].filter(Boolean);
  return [
    `**${cell(tool.name)}** ${code(tool.domain)}`,
    `${ICON[judged.effective_status]} **${STATUS_LABEL[judged.effective_status]}** on ${CONTEXT_LABEL[context]} terms`,
    links.join(" · "),
    [
      `| | ${plans.map((ev) => CONTEXT_LABEL[ev.context]).join(" | ")} |`,
      "|---|---|---|",
      `| Verdict | ${plans.map((ev) => (checked(ev) || tool.shared_domain ? STATUS_LABEL[ev.effective_status] : "Not verified, consumer verdict used")).join(" | ")} |`,
      row("Trains by default", (ev) => TRAINS[ev.trains_by_default]),
      row("DPA offered", (ev) => FEATURE[ev.dpa_available]),
      row("Retention", retention),
      row("Zero retention", (ev) => FEATURE[ev.zero_data_retention]),
      row("Last checked", (ev) => ev.last_verified_at?.slice(0, 10) ?? NONE),
    ].join("\n"),
    `*${DISCLAIMER}*`,
  ].join("\n\n");
}

export const unknownHover = (domain: string) =>
  `**${cell(domain)}**\n\n$(question) **${STATUS_LABEL.unknown}**\n\nThis vendor isn't in the PolicyPeek catalog, so we can't say what it does with your data.`;

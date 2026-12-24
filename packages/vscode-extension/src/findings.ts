import type { ContextEvaluation, PolicyConfig, PolicyEvaluationResult, ViolationSeverity } from "../../core/src/index.ts";
import { resolvePolicyRules } from "../../core/src/index.ts";
import type { AuditOutput } from "../../cli/src/audit.ts";
import { CONTEXT_LABEL, STATUS_LABEL, toolUrl, violationText } from "../../cli/src/labels.ts";

/** Used when the folder has no policypeek.json. The same as the command-line tool, so the two agree. */
export const DEFAULT_CONFIG: PolicyConfig = { version: "1", context: "api_sdk", preset: "startup-default" };

/** One vendor on one line of one file. */
export interface Finding {
  file: string;
  line: number;
  identifier: string;
  domain: string;
  severity: ViolationSeverity | "info";
  rule: string;
  message: string;
  /** Null when the vendor isn't in the catalog. */
  evaluation: ContextEvaluation | null;
  evidenceUrl: string | null;
  optOutUrl: string | null;
  canAllow: boolean;
}

export function findingsOf({ result, vendors }: AuditOutput, config: PolicyConfig): Finding[] {
  const rules = resolvePolicyRules(config);
  const evaluations = new Map(result.evaluations.map((e) => [e.domain, e]));
  return vendors.flatMap((vendor) => {
    const { domain } = vendor;
    const ev = evaluations.get(domain) ?? null;
    const violations = result.violations.filter((v) => v.domain === domain);
    const terms = CONTEXT_LABEL[result.context];
    const parts = violations.map((v) => violationText(v, result.context));
    if (!parts.length) parts.push(ev ? `${ev.name} (${domain}): ${STATUS_LABEL[ev.effective_status]}, on ${terms} terms.` : `${domain}: ${STATUS_LABEL.unknown}.`);
    if (ev && !ev.tier_verified && ev.effective_status !== "shared_domain_unverified") {
      parts.push(`We haven't verified its ${terms} terms, so this is the consumer verdict.`);
    }
    if (rules.allow_domains?.includes(domain) && !violations.length) parts.push("Allowed in policypeek.json.");
    const shared = {
      domain,
      severity: violations.some((v) => v.severity === "error") ? "error" : violations.length ? "warning" : "info",
      rule: violations[0]?.rule_id ?? "policypeek/vendor",
      message: parts.join(" "),
      evaluation: ev,
      evidenceUrl: ev ? toolUrl(domain) : null,
      optOutUrl: ev?.opt_out_url ?? null,
      // deny_domains wins over allow_domains, so allowing would do nothing.
      canAllow: violations.length > 0 && !rules.deny_domains?.includes(domain),
    } as const;
    // One MCP argument can match as a server and as a package.
    const seen = new Set<string>();
    return vendor.sources.flatMap((s) => {
      const line = s.line ?? 1;
      const key = `${s.file_path}:${line}:${s.identifier}`;
      if (seen.has(key)) return [];
      seen.add(key);
      return [{ file: s.file_path, line, identifier: s.identifier, ...shared }];
    });
  });
}

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

export function statusText(results: PolicyEvaluationResult[], configErrors: number): string {
  if (configErrors) return "PolicyPeek: policypeek.json needs fixing";
  const vendors = new Set(results.flatMap((r) => [...r.evaluations.map((e) => e.domain), ...r.unknown_domains]));
  if (!vendors.size) return "PolicyPeek: no AI vendors found";
  const errors = results.reduce((n, r) => n + r.summary.error_count, 0);
  const warnings = results.reduce((n, r) => n + r.summary.warning_count, 0);
  const verdict = errors ? `Fail, ${plural(errors, "error")}` : warnings ? `Pass, ${plural(warnings, "warning")}` : "Pass";
  return `PolicyPeek: ${plural(vendors.size, "AI vendor")} · ${verdict}`;
}

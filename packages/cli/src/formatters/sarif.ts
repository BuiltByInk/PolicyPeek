import type { PolicyViolation } from "../../../core/src/index.ts";
import type { AuditOutput } from "../audit.ts";
import { DISCLAIMER, STATUS_LABEL, toolUrl, violationText } from "../labels.ts";
import { cell } from "./markdown.ts";

const RULE_TEXT: Record<string, string> = {
  "policypeek/deny-domain": "On your deny list",
  "policypeek/unverified-tier": "No separately verified terms for this plan",
  "policypeek/require-zdr": "Zero data retention required",
  "policypeek/require-dpa": "Data processing addendum required",
  "policypeek/require-eu-residency": "EU data residency required",
  "policypeek/max-retention-days": "Retention is longer than allowed",
  "policypeek/unknown-vendor": STATUS_LABEL.unknown,
};

/** These say that PolicyPeek has no answer, not that the vendor does something. */
const NO_ANSWER = new Set(["policypeek/unknown-vendor", "policypeek/status-unrated", "policypeek/status-shared_domain_unverified"]);

/** error: fails your policy. warning: a stated practice it warns about. note: a warning only because there is no answer. */
export const sarifLevel = (v: PolicyViolation): "error" | "warning" | "note" =>
  v.severity === "error" ? "error" : NO_ANSWER.has(v.rule_id) ? "note" : "warning";

/** One rule per check and vendor, because a rule has one help link and it goes to the vendor's page. */
const ruleId = (v: PolicyViolation) => `${v.rule_id}/${v.domain}`;

/** SARIF 2.1.0 for GitHub code scanning. `prefix` is the scanned directory relative to the repo root. */
export function formatSarif({ result, vendors }: AuditOutput, version: string, prefix = ""): string {
  const sources = new Map(vendors.map((v) => [v.domain, v.sources]));
  const base = prefix.replace(/^\.\/?|\/+$/g, "");
  const uri = (path: string) => (base ? `${base}/${path}` : path).split("/").map(encodeURIComponent).join("/");
  const unlisted = new Set(result.unknown_domains.map((d) => d.toLowerCase()));
  const rules = new Map(result.violations.map((v) => [ruleId(v), v]));
  const ruleIds = [...rules.keys()].sort();

  const rule = (id: string) => {
    const v = rules.get(id)!;
    const status = v.rule_id.replace("policypeek/status-", "") as keyof typeof STATUS_LABEL;
    const what = RULE_TEXT[v.rule_id] ?? STATUS_LABEL[status] ?? "Published data terms do not meet your policy";
    // A vendor that isn't in the catalog has no page of its own.
    const listed = !unlisted.has(v.domain.toLowerCase());
    const helpUri = listed ? toolUrl(v.domain) : "https://getpolicypeek.com/tools/";
    const text = violationText(v, result.context);
    const advice = v.remediation ? ` ${v.remediation}` : "";
    return {
      id,
      name: v.rule_id.replace(/^policypeek\//, "").replace(/(^|[-_])([a-z])/g, (_, __, c: string) => c.toUpperCase()),
      shortDescription: { text: `${v.tool_name}: ${what}` },
      fullDescription: { text },
      help: {
        text: `${text}${advice} ${listed ? "Evidence" : "Catalog"}: ${helpUri} ${DISCLAIMER}`,
        markdown: `${cell(text + advice)}\n\n[${listed ? "See the evidence on PolicyPeek" : "Browse the PolicyPeek catalog"}](${helpUri})\n\n${DISCLAIMER}`,
      },
      helpUri,
      defaultConfiguration: { level: sarifLevel(v) },
      properties: { tags: ["privacy", "ai-vendor"] },
    };
  };
  const sarif = {
    $schema: "https://json.schemastore.org/sarif-2.1.0.json",
    version: "2.1.0",
    runs: [
      {
        tool: { driver: { name: "PolicyPeek", version, informationUri: "https://getpolicypeek.com/developers/", rules: ruleIds.map(rule) } },
        results: result.violations.map((v) => {
          const text = violationText(v, result.context);
          const places = sources.get(v.domain) ?? [];
          return {
            ruleId: ruleId(v),
            ruleIndex: ruleIds.indexOf(ruleId(v)),
            level: sarifLevel(v),
            message: { text: v.remediation ? `${text} ${v.remediation}` : text },
            locations: (places.length ? places : [{ file_path: "policypeek.json", line: 1 }]).slice(0, 10).map((s) => ({
              physicalLocation: {
                artifactLocation: { uri: uri(s.file_path), uriBaseId: "%SRCROOT%" },
                region: { startLine: s.line ?? 1 },
              },
            })),
            partialFingerprints: { "policypeek/v1": `${v.rule_id}:${v.domain}` },
          };
        }),
      },
    ],
  };
  return `${JSON.stringify(sarif, null, 2)}\n`;
}

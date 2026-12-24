import type { AuditOutput } from "../audit.ts";
import { violationText } from "../labels.ts";

const RULE_TEXT: Record<string, string> = {
  "policypeek/deny-domain": "Vendor is on your deny list",
  "policypeek/unverified-tier": "No separately verified terms for this plan",
  "policypeek/require-zdr": "Zero data retention required",
  "policypeek/require-dpa": "Data processing addendum required",
  "policypeek/require-eu-residency": "EU data residency required",
  "policypeek/max-retention-days": "Retention is longer than allowed",
  "policypeek/unknown-vendor": "Vendor is not rated yet",
};

/** SARIF 2.1.0 for GitHub code scanning. `prefix` is the scanned directory relative to the repo root. */
export function formatSarif({ result, vendors }: AuditOutput, version: string, prefix = ""): string {
  const sources = new Map(vendors.map((v) => [v.domain, v.sources]));
  const base = prefix.replace(/^\.\/?|\/+$/g, "");
  const uri = (path: string) => (base ? `${base}/${path}` : path).split("/").map(encodeURIComponent).join("/");
  const ruleIds = [...new Set(result.violations.map((v) => v.rule_id))].sort();
  const sarif = {
    $schema: "https://json.schemastore.org/sarif-2.1.0.json",
    version: "2.1.0",
    runs: [
      {
        tool: {
          driver: {
            name: "PolicyPeek",
            version,
            informationUri: "https://getpolicypeek.com/developers/",
            rules: ruleIds.map((id) => ({
              id,
              name: id.replace(/^policypeek\//, "").replace(/(^|[-_])([a-z])/g, (_, __, c: string) => c.toUpperCase()),
              shortDescription: { text: RULE_TEXT[id] ?? "Vendor's published data terms do not meet your policy" },
              helpUri: "https://getpolicypeek.com/methodology/",
              properties: { tags: ["privacy", "ai-vendor"] },
            })),
          },
        },
        results: result.violations.map((v) => {
          const text = violationText(v, result.context);
          const places = sources.get(v.domain) ?? [];
          return {
            ruleId: v.rule_id,
            ruleIndex: ruleIds.indexOf(v.rule_id),
            level: v.severity,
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

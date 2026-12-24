import type { ContextEvaluation } from "../../../core/src/index.ts";
import type { AuditOutput } from "../audit.ts";
import { CONTEXT_LABEL, DISCLAIMER, place, STATUS_LABEL, toolUrl, violationText } from "../labels.ts";

export type Paint = (style: keyof typeof CODES, text: string) => string;
const CODES = { red: 31, green: 32, yellow: 33, cyan: 36, gray: 90, bold: 1 };

export const painter = (enabled: boolean): Paint => (style, text) => (enabled ? `\u001b[${CODES[style]}m${text}\u001b[0m` : text);

/** Text from the API or a repo file must not be able to drive the terminal. */
export const plain = (s: string) => s.replace(/[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/g, " ");

const COLOR: Record<string, keyof typeof CODES> = {
  compliant: "green",
  compliant_with_caveats: "cyan",
  not_compliant: "red",
  unrated: "yellow",
  shared_domain_unverified: "yellow",
};

export function verdictText(ev: ContextEvaluation, paint: Paint): string {
  return paint(COLOR[ev.effective_status] ?? "gray", STATUS_LABEL[ev.effective_status]);
}

export function formatPretty({ result, vendors, snapshotDate }: AuditOutput, paint: Paint): string {
  const lines: string[] = ["", paint("bold", `PolicyPeek: ${result.summary.total_vendors} AI vendor(s), judged on ${CONTEXT_LABEL[result.context]} terms`), ""];
  const sources = new Map(vendors.map((v) => [v.domain, v.sources]));
  const found = (domain: string) => {
    const list = (sources.get(domain) ?? []).map((s) => `${plain(place(s))} (${plain(s.identifier)})`);
    if (list.length) lines.push(paint("gray", `    found in ${list.slice(0, 3).join(", ")}${list.length > 3 ? ` and ${list.length - 3} more` : ""}`));
  };
  for (const ev of result.evaluations) {
    lines.push(`  ${paint("bold", plain(ev.name))} ${paint("gray", plain(ev.domain))}  ${verdictText(ev, paint)}`);
    if (ev.differs_from_baseline) lines.push(`    differs from the consumer plan: ${STATUS_LABEL[ev.baseline_status]}`);
    if (!ev.tier_verified && ev.effective_status !== "shared_domain_unverified") {
      lines.push(paint("yellow", `    ${CONTEXT_LABEL[ev.context]} terms not separately verified, showing the consumer verdict`));
    }
    if (ev.opt_out_url) lines.push(`    opt out: ${plain(ev.opt_out_url)}`);
    found(ev.domain);
    lines.push(paint("gray", `    ${toolUrl(ev.domain)}`));
  }
  for (const domain of result.unknown_domains) {
    lines.push(`  ${paint("bold", plain(domain))}  ${paint("yellow", STATUS_LABEL.unknown)}`);
    found(domain);
  }
  if (result.summary.total_vendors === 0) lines.push("  No known AI vendors found.");
  if (result.violations.length) {
    lines.push("");
    for (const v of result.violations) {
      const mark = v.severity === "error" ? paint("red", "FAIL") : paint("yellow", "WARN");
      lines.push(`  ${mark}  ${plain(violationText(v, result.context))}`);
      if (v.remediation) lines.push(paint("gray", `        ${plain(v.remediation)}`));
    }
  }
  lines.push(
    "",
    `  ${result.passed ? paint("green", "PASSED") : paint("red", "FAILED")}  ${result.summary.error_count} error(s), ${result.summary.warning_count} warning(s)`,
    paint("gray", `  Catalog last checked ${snapshotDate ?? "date unavailable"}. ${DISCLAIMER}`),
    "",
  );
  return lines.join("\n");
}

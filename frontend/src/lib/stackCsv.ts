// "Download Security Questionnaire CSV" on /stack/. Works entirely in the browser.
import type { EvaluationData } from "./stackImport";
import { NOT_ON_FILE, PLAN_NAMES, reportRows } from "./trustReport.ts";

export const CSV_FILE = "ai-security-questionnaire.csv";
export const NOT_CHECKED = "Not checked for this plan";
export const CSV_COLUMNS = [
  "Tool Name",
  "Domain",
  "Selected Plan",
  "Verdict",
  "Trains by Default",
  "Opt-Out Available",
  "DPA Available",
  "Source URL",
  "Last Verified Date",
];

/** One RFC 4180 field. A leading ' stops spreadsheets from running a cell as a formula. */
export function csvCell(value: unknown): string {
  const raw = String(value ?? "");
  const text = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

const TRAINING: Record<string, string> = { yes: "Yes", no: "No", not_applicable: "Not applicable" };
export const training = (v: string) => TRAINING[v] ?? "Unclear";

/**
 * One row per picked tool, judged on the chosen plan. When that plan's terms were
 * not checked separately, the training columns say so instead of repeating the
 * consumer answers: a cell copied into a questionnaire loses any footnote.
 */
export function questionnaireCsv(domains: readonly string[], plan: string, data: EvaluationData, labels: Record<string, string>): string {
  const picked = new Set(domains);
  const rows = (data.contexts[plan] ?? [])
    .filter((e) => picked.has(e.domain))
    .map((e) => {
      const [r] = reportRows([{ ...e, tier_verified: true }], labels);
      // A company-wide policy is never plan-specific, so its own verdict says it all.
      const checked = e.tier_verified || e.effective_status === "shared_domain_unverified";
      return [
        e.name,
        e.domain,
        PLAN_NAMES[plan] ?? plan,
        checked ? r.verdict : `${NOT_CHECKED}. Consumer verdict: ${r.verdict}`,
        checked ? training(e.trains_by_default) : NOT_CHECKED,
        checked ? training(e.opt_out_available) : NOT_CHECKED,
        r.dpa,
        r.sourceUrl ?? NOT_ON_FILE,
        e.last_verified_at?.slice(0, 10) ?? NOT_ON_FILE,
      ];
    });
  return [CSV_COLUMNS, ...rows].map((row) => `${row.map(csvCell).join(",")}\r\n`).join("");
}

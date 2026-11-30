// Structured policy facts (Phase 1, 30 Nov 2026): display rows for the
// "Policy facts" block on each tool page. Values come straight from
// tools.json `policy_facts` (D1 tool_policy_facts); this file only turns
// them into words. It never derives a value.

export type YNU = "yes" | "no" | "unclear";
export type AvailableOn = "free" | "paid" | "business" | "none" | "not_applicable" | "unclear";

export interface FactEvidence {
  quote: string | null; // word-for-word vendor text; null when the value is a reviewed card fact
  url: string[]; // vendor page(s) the quote is from
  checked: string; // YYYY-MM-DD the text was read
  origin: string;
}

export interface PolicyFacts {
  trains_by_default: YNU;
  opt_out_method: string | null;
  opt_out_url: string | null;
  opt_out_available_on: AvailableOn;
  retention_period: string | null;
  retention_days: number | null;
  zero_data_retention_offered: YNU;
  business_plan_differs: YNU;
  business_plan_note: string | null;
  source_url: string;
  last_verified_at: string; // YYYY-MM-DD
}

/** Per-field evidence, from data/policy-facts-evidence.json (kept out of tools.json to keep it small). */
export type FactEvidenceMap = Partial<Record<string, FactEvidence>>;

export const UNCLEAR = "Unclear from policy";

const YNU_TEXT: Record<YNU, string> = { yes: "Yes", no: "No", unclear: UNCLEAR };
const AVAILABLE_TEXT: Record<AvailableOn, string> = {
  free: "All plans, including free",
  paid: "Paid plans",
  business: "Business plans only",
  none: "No opt-out found",
  not_applicable: "Not applicable",
  unclear: UNCLEAR,
};

export interface FactRow {
  key: string;
  label: string;
  value: string;
  evidence: FactEvidence | null;
  link?: string | null; // e.g. the opt-out page
}

export function factRows(f: PolicyFacts, evidence: FactEvidenceMap): FactRow[] {
  const ev = (k: string) => evidence[k] ?? null;
  const days = f.retention_days != null ? ` (${f.retention_days} ${f.retention_days === 1 ? "day" : "days"})` : "";
  return [
    { key: "trains_by_default", label: "Trains on your data by default", value: YNU_TEXT[f.trains_by_default], evidence: ev("trains_by_default") },
    { key: "opt_out_method", label: "How to opt out", value: f.opt_out_method ?? UNCLEAR, evidence: ev("opt_out_method"), link: f.opt_out_url },
    { key: "opt_out_available_on", label: "Opt-out available on", value: AVAILABLE_TEXT[f.opt_out_available_on], evidence: ev("opt_out_available_on") },
    { key: "retention_period", label: "Retention period", value: f.retention_period ? `${f.retention_period}${days}` : UNCLEAR, evidence: ev("retention_period") },
    { key: "zero_data_retention_offered", label: "Zero data retention offered", value: YNU_TEXT[f.zero_data_retention_offered], evidence: ev("zero_data_retention_offered") },
    {
      key: "business_plan_differs",
      label: "Business plans treated differently",
      value: f.business_plan_differs === "unclear" ? UNCLEAR : `${YNU_TEXT[f.business_plan_differs]}${f.business_plan_note ? `. ${f.business_plan_note}` : ""}`,
      evidence: ev("business_plan_differs"),
    },
  ];
}

export function fmtDay(d: string): string {
  return new Date(`${d}T00:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
}

/** Only http(s) links are rendered. */
export function safeUrl(u: string | null | undefined): string | null {
  if (!u) return null;
  try { const p = new URL(u); return p.protocol === "https:" || p.protocol === "http:" ? p.href : null; } catch { return null; }
}

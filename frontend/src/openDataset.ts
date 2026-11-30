// Open dataset (Phase 3, 30 Nov 2026): /data/policypeek.json and
// /data/policypeek.csv, licensed CC BY 4.0. Built from tools.json at build
// time, so it always matches the tool pages.
//
// Deliberately NOT included: vendor quotes. They are the vendors' own words,
// not ours to license. Each row carries the vendor URL and the date
// PolicyPeek checked it instead; the quotes are on the tool page.
import toolsData from "../data/tools.json";
import type { Tool } from "./types";
import { VERDICTS } from "./verdicts";
import { toolUrl } from "./toolPaths.mjs";

export const SITE = "https://getpolicypeek.com";
export const LICENSE_NAME = "CC BY 4.0";
export const LICENSE_URL = "https://creativecommons.org/licenses/by/4.0/";
export const CITATION = "Cite PolicyPeek (getpolicypeek.com)";
export const JSON_PATH = "/data/policypeek.json";
export const CSV_PATH = "/data/policypeek.csv";

/** Column order and plain descriptions. Shared by the CSV header, the JSON `fields` block, the /data/ page and schema.org variableMeasured. */
export const FIELDS: { name: string; description: string }[] = [
  { name: "name", description: "Tool name." },
  { name: "domain", description: "Domain the catalog entry is keyed on." },
  { name: "tool_page", description: "PolicyPeek page for the tool, with the vendor wording behind each fact." },
  { name: "verdict", description: "PolicyPeek's internal verdict code. verdict_label holds the badge wording; every code and its label is listed under verdict_codes in the JSON file." },
  { name: "verdict_label", description: "The verdict as shown on the badge." },
  { name: "trains_by_default", description: "yes / no / unclear. Whether the vendor's policy says it trains on your data by default (for the plan the card is rated on)." },
  { name: "opt_out_method", description: "How to opt out, in PolicyPeek's short words; 'None found' or 'Not applicable' where that applies; empty when the policy doesn't say." },
  { name: "opt_out_url", description: "Vendor page describing the opt-out, when one page states it." },
  { name: "opt_out_available_on", description: "free (all plans incl. free) / paid / business / none (no opt-out found) / not_applicable (doesn't train by default) / unclear." },
  { name: "retention_period", description: "Retention period the vendor states, in short words; empty when no fixed period is stated." },
  { name: "retention_days", description: "Retention in days, only when the vendor states a number of days." },
  { name: "zero_data_retention_offered", description: "yes / no / unclear. Whether the vendor states zero data retention (hedged wording counts as unclear)." },
  { name: "business_plan_differs", description: "yes / no / unclear. Whether the vendor says business or enterprise plans are treated differently." },
  { name: "business_plan_note", description: "What differs, in short words." },
  { name: "source_url", description: "Vendor's own policy page the facts come from." },
  { name: "last_verified_at", description: "Date (YYYY-MM-DD) PolicyPeek last read the vendor text behind these facts." },
];

export type DatasetRow = Record<string, string | number | null>;

export function datasetRows(tools: Tool[] = toolsData as Tool[]): DatasetRow[] {
  return tools
    .filter((t) => t.compliance_status !== "not_ai_tool" && t.policy_facts)
    .map((t) => {
      const f = t.policy_facts!;
      return {
        name: t.name,
        domain: t.domain,
        tool_page: toolUrl(t.domain),
        verdict: t.compliance_status,
        verdict_label: VERDICTS.find((v) => v.status === t.compliance_status)?.label ?? t.compliance_status,
        trains_by_default: f.trains_by_default,
        opt_out_method: f.opt_out_method,
        opt_out_url: f.opt_out_url,
        opt_out_available_on: f.opt_out_available_on,
        retention_period: f.retention_period,
        retention_days: f.retention_days,
        zero_data_retention_offered: f.zero_data_retention_offered,
        business_plan_differs: f.business_plan_differs,
        business_plan_note: f.business_plan_note,
        source_url: f.source_url,
        last_verified_at: f.last_verified_at,
      };
    })
    .sort((a, b) => String(a.domain).localeCompare(String(b.domain)));
}

/** Latest last_verified_at: the dataset's "modified" date. Stable across rebuilds when nothing changed. */
export function datasetModified(rows: DatasetRow[]): string {
  return rows.map((r) => String(r.last_verified_at)).sort().at(-1) ?? "2026-11-30";
}

const csvCell = (v: unknown) => {
  const s = v == null ? "" : String(v);
  // Quote fields with separators, and neutralise spreadsheet formula prefixes.
  const safe = /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
  return /[",\n\r]/.test(safe) || safe !== s ? `"${safe.replace(/"/g, '""')}"` : safe;
};

export function datasetCsv(rows: DatasetRow[]): string {
  return [FIELDS.map((f) => f.name).join(","), ...rows.map((r) => FIELDS.map((f) => csvCell(r[f.name])).join(","))].join("\r\n") + "\r\n";
}

export function datasetJson(rows: DatasetRow[]) {
  return {
    name: "PolicyPeek AI tool data-use dataset",
    description: "Whether AI tools train on your data, how to opt out, retention, zero data retention and business-plan differences, each from the vendor's own published policy, with the source URL and the date checked.",
    url: `${SITE}/data/`,
    license: LICENSE_NAME,
    license_url: LICENSE_URL,
    citation: CITATION,
    publisher: { name: "PolicyPeek", url: SITE },
    date_modified: datasetModified(rows),
    record_count: rows.length,
    notes: "\"unclear\" means the vendor text PolicyPeek holds doesn't say; it is never a guess. Vendor quotes are not included (they are the vendors' words); see each tool_page.",
    fields: FIELDS,
    verdict_codes: Object.fromEntries(VERDICTS.filter((v) => v.status !== "not_ai_tool").map((v) => [v.status, v.label])),
    tools: rows,
  };
}

export function datasetJsonLd(rows: DatasetRow[]) {
  return {
    "@context": "https://schema.org",
    "@type": "Dataset",
    name: "PolicyPeek AI tool data-use dataset",
    description: "Structured, sourced facts on whether AI tools train on your data, opt-outs, retention, zero data retention and business-plan differences, from each vendor's own published policy.",
    url: `${SITE}/data/`,
    license: LICENSE_URL,
    isAccessibleForFree: true,
    creator: { "@type": "Organization", name: "PolicyPeek", url: SITE },
    publisher: { "@type": "Organization", name: "PolicyPeek", url: SITE },
    dateModified: datasetModified(rows),
    keywords: ["AI training", "data privacy", "opt-out", "data retention", "AI tools", "UK GDPR"],
    citation: CITATION,
    creditText: CITATION,
    inLanguage: "en-GB",
    variableMeasured: FIELDS.map((f) => ({ "@type": "PropertyValue", name: f.name, description: f.description })),
    distribution: [
      { "@type": "DataDownload", encodingFormat: "application/json", contentUrl: `${SITE}${JSON_PATH}` },
      { "@type": "DataDownload", encodingFormat: "text/csv", contentUrl: `${SITE}${CSV_PATH}` },
    ],
  };
}

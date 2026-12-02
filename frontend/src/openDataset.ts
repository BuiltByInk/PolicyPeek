// Open dataset (Phase 3, 30 Nov 2026): /data/policypeek.json and
// /data/policypeek.csv, licensed CC BY 4.0. Built from tools.json at build
// time, so it always matches the tool pages.
//
// Deliberately NOT included: vendor quotes. They are the vendors' own words,
// not ours to license. Each row carries the vendor URL and the date
// PolicyPeek checked it instead; the quotes are on the tool page.
import toolsData from "../data/tools.json";
import firstPublished from "../data/first-published.json";
import changelogData from "../data/dataset-changelog.json";
import type { Tool } from "./types";
import { VERDICTS } from "./verdicts";
import { toolUrl } from "./toolPaths.mjs";

export const SITE = "https://getpolicypeek.com";
export const LICENSE_NAME = "CC BY 4.0";
export const LICENSE_URL = "https://creativecommons.org/licenses/by/4.0/";
export const CITATION = "Cite PolicyPeek (getpolicypeek.com)";
export const DATASET_NAME = "PolicyPeek AI tool data-use dataset";
export const JSON_PATH = "/data/policypeek.json";
export const CSV_PATH = "/data/policypeek.csv";
export const DICTIONARY_PATH = "/data/policypeek-data-dictionary.csv";
/** Dated, never-changing copies: /data/policypeek-YYYY-MM-DD.json and .csv (committed under public/data/ by scripts/snapshot-dataset.mjs). */
export const snapshotPath = (version: string, ext: "json" | "csv") => `/data/policypeek-${version}.${ext}`;

export interface Field {
  name: string;
  description: string;
  /** Allowed values in plain words, as shown on the /data/ page. */
  allowed: string;
  /** Exact machine codes, when the column holds codes the site doesn't show as words (the dictionary CSV and JSON list these). */
  codes?: string[];
}

/** Allowed values for the dictionary CSV / JSON: the exact codes when there are any. */
export const allowedValues = (f: Field) => (f.codes ? f.codes.join(", ") : f.allowed);

/** Column order, allowed values and plain descriptions. Shared by the CSV header, the JSON `fields` block, the data dictionary, the /data/ page and schema.org variableMeasured. */
export const FIELDS: Field[] = [
  { name: "name", description: "Tool name.", allowed: "Text." },
  { name: "domain", description: "Domain the catalog entry is keyed on.", allowed: "A domain name, lower case (e.g. example.com). Unique per row." },
  { name: "tool_page", description: "PolicyPeek page for the tool, with the vendor wording behind each fact.", allowed: "The https URL of the tool's PolicyPeek page (one per domain)." },
  { name: "verdict", description: "PolicyPeek's internal verdict code. verdict_label holds the badge wording; every code and its label is listed under verdict_codes in the JSON file.", allowed: "One of five internal verdict codes. The exact codes, each with its badge label, are under verdict_codes in the JSON file and in the data dictionary CSV.", codes: ["compliant", "compliant_with_caveats", "not_compliant", "unrated", "shared_domain_unverified"] },
  { name: "verdict_label", description: "The verdict as shown on the badge.", allowed: "Doesn't train on your data; Trains by default, you can opt out; Trains on your data, no opt-out; Policy unclear; Company-wide policy." },
  { name: "trains_by_default", description: "yes / no / unclear. Whether the vendor's policy says it trains on your data by default (for the plan the card is rated on).", allowed: "yes, no, unclear." },
  { name: "opt_out_method", description: "How to opt out, in PolicyPeek's short words; 'None found' or 'Not applicable' where that applies; empty when the policy doesn't say.", allowed: "Short text, 'None found', 'Not applicable (does not train by default)', or empty." },
  { name: "opt_out_url", description: "Vendor page describing the opt-out, when one page states it.", allowed: "An https URL on the vendor's site, or empty." },
  { name: "opt_out_available_on", description: "free (all plans incl. free) / paid / business / none (no opt-out found) / not_applicable (doesn't train by default) / unclear.", allowed: "free, paid, business, none, not_applicable, unclear." },
  { name: "retention_period", description: "Retention period the vendor states, in short words; empty when no fixed period is stated.", allowed: "Short text, or empty." },
  { name: "retention_days", description: "Retention in days, only when the vendor states a number of days.", allowed: "A whole number of days, or empty." },
  { name: "zero_data_retention_offered", description: "yes / no / unclear. Whether the vendor states zero data retention (hedged wording counts as unclear).", allowed: "yes, no, unclear." },
  { name: "business_plan_differs", description: "yes / no / unclear. Whether the vendor says business or enterprise plans are treated differently.", allowed: "yes, no, unclear." },
  { name: "business_plan_note", description: "What differs, in short words.", allowed: "Short text, or empty." },
  { name: "source_url", description: "Vendor's own policy page the facts come from.", allowed: "An https URL on the vendor's own site." },
  { name: "last_verified_at", description: "Date (YYYY-MM-DD) PolicyPeek last read the vendor text behind these facts.", allowed: "A date, YYYY-MM-DD." },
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

/**
 * The dataset's version and "modified" date: the latest date any row was
 * verified or first published. Taken from the data, never the build date, so a
 * rebuild with no data change keeps the same version (and snapshot URL).
 */
export function datasetModified(rows: DatasetRow[], published: Record<string, string> = firstPublished as Record<string, string>): string {
  const dates = rows
    .flatMap((r) => [String(r.last_verified_at), published[String(r.domain)] ?? ""])
    .filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d));
  return dates.sort().at(-1) ?? "2026-11-30";
}
export const datasetVersion = datasetModified;

/** Headline figures for /data/, computed from the rows. Each is shown with its denominator (total). */
export interface DatasetStats {
  total: number;
  trains_by_default: { yes: number; no: number; unclear: number };
  opt_out_on_free_plan: number;
  no_opt_out_found: number;
  zero_data_retention_yes: number;
  states_retention_days: number;
  business_plan_differs_yes: number;
  by_verdict: Record<string, number>;
}

const joinAnd = (xs: string[]) => (xs.length <= 1 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}`);

/**
 * Why the catalogue and the dataset have different row counts (2 Dec 2026),
 * in one sentence for /data/ and llms.txt. Computed from the data: today it
 * says the catalogue lists 73 entries and the dataset 72 because hancocyber.com
 * is rated "Not an AI tool". Rows left out for missing structured facts are
 * named too, so the sentence can't go quietly wrong if that ever happens.
 */
export function catalogueVsDatasetNote(tools: Tool[] = toolsData as Tool[], rows: DatasetRow[] = datasetRows(tools)): string {
  const inDataset = new Set(rows.map((r) => r.domain));
  const left = tools.filter((t) => !inDataset.has(t.domain));
  if (left.length === 0) return `The catalogue and the dataset both list ${tools.length} entries.`;
  const notAi = left.filter((t) => t.compliance_status === "not_ai_tool").map((t) => t.domain).sort();
  const noFacts = left.filter((t) => t.compliance_status !== "not_ai_tool").map((t) => t.domain).sort();
  const notAiLabel = VERDICTS.find((v) => v.status === "not_ai_tool")?.label ?? "not an AI tool";
  const reasons: string[] = [];
  if (notAi.length) reasons.push(`${joinAnd(notAi)} ${notAi.length === 1 ? "is" : "are"} rated "${notAiLabel}" and ${notAi.length === 1 ? "is" : "are"} excluded by design`);
  if (noFacts.length) reasons.push(`${joinAnd(noFacts)} ${noFacts.length === 1 ? "has" : "have"} no structured facts yet`);
  return `The catalogue lists ${tools.length} entries; the dataset has ${rows.length} because ${reasons.join(", and ")}.`;
}

export function datasetStats(rows: DatasetRow[]): DatasetStats {
  const n = (k: string, v: unknown) => rows.filter((r) => r[k] === v).length;
  const by_verdict: Record<string, number> = {};
  for (const r of rows) by_verdict[String(r.verdict)] = (by_verdict[String(r.verdict)] ?? 0) + 1;
  return {
    total: rows.length,
    trains_by_default: { yes: n("trains_by_default", "yes"), no: n("trains_by_default", "no"), unclear: n("trains_by_default", "unclear") },
    opt_out_on_free_plan: n("opt_out_available_on", "free"),
    no_opt_out_found: n("opt_out_available_on", "none"),
    zero_data_retention_yes: n("zero_data_retention_offered", "yes"),
    states_retention_days: rows.filter((r) => typeof r.retention_days === "number").length,
    business_plan_differs_yes: n("business_plan_differs", "yes"),
    by_verdict,
  };
}

/** Suggested citation, pinned to a version so the figures can be checked later. */
export function suggestedCitation(version: string): string {
  return `PolicyPeek (${version.slice(0, 4)}). ${DATASET_NAME}, version ${version}. ${SITE}${snapshotPath(version, "csv")}. Licensed under ${LICENSE_NAME}.`;
}

export interface ChangelogEntry {
  date: string;
  commit: string;
  added: string[];
  removed: string[];
  /** Same tool, new catalogue key (e.g. v0: vercel.com -> v0.app). Not counted as added or removed. */
  moved: { tool: string; from: string; to: string }[];
  verdict_changes: { tool: string; from: string; to: string }[];
  facts_added: number;
  facts_updated: number;
  counts: { rated_tools: number; by_verdict: Record<string, number> };
}
/** From scripts/build-dataset-changelog.mjs (git history of tools.json). Newest first. */
export const CHANGELOG = changelogData as ChangelogEntry[];

const csvCell = (v: unknown) => {
  const s = v == null ? "" : String(v);
  // Quote fields with separators, and neutralise spreadsheet formula prefixes.
  const safe = /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
  return /[",\n\r]/.test(safe) || safe !== s ? `"${safe.replace(/"/g, '""')}"` : safe;
};

export function dictionaryCsv(): string {
  return [["field", "allowed_values", "meaning"].join(","), ...FIELDS.map((f) => [f.name, allowedValues(f), f.description].map(csvCell).join(","))].join("\r\n") + "\r\n";
}

export function datasetCsv(rows: DatasetRow[]): string {
  return [FIELDS.map((f) => f.name).join(","), ...rows.map((r) => FIELDS.map((f) => csvCell(r[f.name])).join(","))].join("\r\n") + "\r\n";
}

export function datasetJson(rows: DatasetRow[]) {
  const version = datasetVersion(rows);
  return {
    name: DATASET_NAME,
    description: "Whether AI tools train on your data, how to opt out, retention, zero data retention and business-plan differences, each from the vendor's own published policy, with the source URL and the date checked.",
    url: `${SITE}/data/`,
    license: LICENSE_NAME,
    license_url: LICENSE_URL,
    citation: CITATION,
    suggested_citation: suggestedCitation(version),
    publisher: { name: "PolicyPeek", url: SITE },
    version,
    date_modified: version,
    snapshot_json: `${SITE}${snapshotPath(version, "json")}`,
    snapshot_csv: `${SITE}${snapshotPath(version, "csv")}`,
    data_dictionary: `${SITE}${DICTIONARY_PATH}`,
    record_count: rows.length,
    notes: "\"unclear\" means the vendor text PolicyPeek holds doesn't say; it is never a guess. Vendor quotes are not included (they are the vendors' words); see each tool_page.",
    fields: FIELDS,
    verdict_codes: Object.fromEntries(VERDICTS.filter((v) => v.status !== "not_ai_tool").map((v) => [v.status, v.label])),
    tools: rows,
  };
}

export function datasetJsonLd(rows: DatasetRow[]) {
  const version = datasetVersion(rows);
  return {
    "@context": "https://schema.org",
    "@type": "Dataset",
    name: DATASET_NAME,
    description: "Structured, sourced facts on whether AI tools train on your data, opt-outs, retention, zero data retention and business-plan differences, from each vendor's own published policy.",
    url: `${SITE}/data/`,
    license: LICENSE_URL,
    isAccessibleForFree: true,
    creator: { "@type": "Organization", name: "PolicyPeek", url: SITE },
    publisher: { "@type": "Organization", name: "PolicyPeek", url: SITE },
    version,
    dateModified: version,
    datePublished: "2026-11-30",
    keywords: ["AI training", "data privacy", "opt-out", "data retention", "AI tools", "UK GDPR"],
    citation: suggestedCitation(version),
    creditText: CITATION,
    inLanguage: "en-GB",
    variableMeasured: FIELDS.map((f) => ({ "@type": "PropertyValue", name: f.name, description: f.description })),
    distribution: [
      { "@type": "DataDownload", name: "policypeek.json (latest)", encodingFormat: "application/json", contentUrl: `${SITE}${JSON_PATH}` },
      { "@type": "DataDownload", name: "policypeek.csv (latest)", encodingFormat: "text/csv", contentUrl: `${SITE}${CSV_PATH}` },
    ],
  };
}

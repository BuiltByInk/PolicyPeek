// The "Trust Report" view on /stack/. Works entirely in the browser.
//
// A report is "Verified" only when it shows the content of a document whose
// signature was checked against PolicyPeek's published keys. Anything else uses
// today's public catalog and says it is not signed.
import type { AiPbomDocument, AiPbomVendorEntry, ContextEvaluation, TierFeatureState } from "../../../packages/core/src/index.ts";

export const REPORT_TITLE = "AI Privacy Trust Report";
export const VERIFIED_TITLE = `Verified ${REPORT_TITLE}`;
export const NOT_ON_FILE = "Not on file";
/** Longer links break in email and chat, so a big document is shared as a file. */
export const MAX_REPORT_HASH = 12_000;
const MAX_DOC_BYTES = 200_000;

export const PLAN_NAMES: Record<string, string> = {
  consumer_free: "Consumer / free",
  paid_personal: "Paid personal",
  business_team: "Business / team",
  api_sdk: "API / SDK",
};

type Entry = Pick<
  ContextEvaluation & AiPbomVendorEntry,
  "domain" | "name" | "tier_verified" | "zero_data_retention" | "retention_days" | "dpa_available" | "dpa_url" | "eu_data_residency" | "source_urls" | "last_verified_at"
> & { effective_status: string };

export interface ReportRow {
  domain: string;
  name: string;
  verdict: string;
  status: string;
  dpa: string;
  dpaUrl: string | null;
  retention: string;
  eu: string;
  sourceUrl: string | null;
  checked: string;
}

const FEATURE: Record<TierFeatureState, string> = {
  yes: "Yes",
  no: "No",
  enterprise_only: "Enterprise plans only",
  not_applicable: "Not applicable",
  unclear: NOT_ON_FILE,
};
const feature = (v: TierFeatureState) => FEATURE[v] ?? NOT_ON_FILE;
const https = (u: string | null | undefined) => (typeof u === "string" && /^https:\/\//.test(u) ? u : null);

function retentionText(e: Entry): string {
  const parts: string[] = [];
  if (e.retention_days !== null) parts.push(e.retention_days === 1 ? "1 day" : `${e.retention_days} days`);
  if (e.zero_data_retention === "yes") parts.push("Zero retention offered");
  if (e.zero_data_retention === "enterprise_only") parts.push("Zero retention on enterprise plans");
  return parts.join(". ") || NOT_ON_FILE;
}

export function reportRows(entries: readonly Entry[], labels: Record<string, string>): ReportRow[] {
  return entries.map((e) => ({
    domain: e.domain,
    name: e.name,
    verdict: `${labels[e.effective_status] ?? "Not in our catalog"}${e.tier_verified || e.effective_status === "unknown" ? "" : " *"}`,
    status: e.effective_status,
    dpa: feature(e.dpa_available),
    dpaUrl: https(e.dpa_url),
    retention: retentionText(e),
    eu: feature(e.eu_data_residency),
    sourceUrl: e.source_urls.map(https).find(Boolean) ?? null,
    checked: e.last_verified_at?.slice(0, 10) ?? "—",
  }));
}

/** Says how much of the matrix is really filled in, so a gap can't pass for a clean result. */
export function coverageText(rows: readonly ReportRow[]): string {
  const n = rows.length;
  const known = (k: "dpa" | "retention") => rows.filter((r) => r[k] !== NOT_ON_FILE).length;
  return `On file: DPA status for ${known("dpa")} of ${n} and retention for ${known("retention")} of ${n} ${n === 1 ? "tool" : "tools"}. "${NOT_ON_FILE}" means we have no sourced answer, not that the vendor has none. Ask the vendor.`;
}

async function pipe(bytes: Uint8Array, stream: { readable: ReadableStream; writable: WritableStream }, max: number): Promise<Uint8Array | null> {
  const reader = (new Blob([bytes as BlobPart]).stream().pipeThrough(stream as ReadableWritablePair) as ReadableStream<Uint8Array>).getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.length;
    if (size > max) {
      await reader.cancel().catch(() => {});
      return null;
    }
    chunks.push(value);
  }
  return new Uint8Array(await new Blob(chunks as BlobPart[]).arrayBuffer());
}

/** The document packed for a link's #fragment, which browsers never send to a server. Null when it is too long. */
export async function packDocument(doc: AiPbomDocument): Promise<string | null> {
  const packed = await pipe(new TextEncoder().encode(JSON.stringify(doc)), new CompressionStream("deflate-raw"), MAX_DOC_BYTES);
  if (!packed) return null;
  let binary = "";
  for (const b of packed) binary += String.fromCharCode(b);
  const text = btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  return text.length > MAX_REPORT_HASH ? null : text;
}

/** The JSON text of a packed document. Null when it is damaged or unpacks to too much. */
export async function unpackDocument(text: string): Promise<string | null> {
  if (!/^[A-Za-z0-9_-]+$/.test(text) || text.length > MAX_REPORT_HASH) return null;
  try {
    const bytes = Uint8Array.from(atob(text.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
    const out = await pipe(bytes, new DecompressionStream("deflate-raw"), MAX_DOC_BYTES);
    return out && new TextDecoder().decode(out);
  } catch {
    return null;
  }
}

import { evaluateContext, type ComplianceStatus, type ToolRecordV2, type TriState } from "../../core/src/index.ts";
import type { Catalog } from "../../cli/src/catalog.ts";
import snapshot from "../../cli/src/data/catalog-snapshot.json" with { type: "json" };

export interface CatalogData {
  date: string;
  tools: ReadonlyMap<string, ToolRecordV2>;
}
const byDomain = (tools: ToolRecordV2[]) => new Map(tools.map((t) => [t.domain, t]));
export const BUNDLED: CatalogData = {
  date: snapshot.snapshot_date,
  tools: byDomain(snapshot.tools as unknown as ToolRecordV2[]),
};

/** Lets the CLI's audit code run against this data. No network. */
export function catalogOf(data: CatalogData): Catalog {
  return {
    async evaluate(domains, context) {
      const known = domains.flatMap((d) => data.tools.get(d) ?? []);
      return {
        evaluations: known.map((t) => evaluateContext(t, context)),
        unknownDomains: domains.filter((d) => !data.tools.has(d)),
        snapshotDate: data.date,
      };
    },
    lookup: async (domain) => data.tools.get(domain) ?? null,
  };
}

/** The one address this extension can contact, and only with "catalogRefresh": "daily". */
export const DATASET_URL = "https://getpolicypeek.com/data/policypeek.json";
const MAX_DATASET = 5_000_000;

export async function fetchDataset(get: typeof fetch = fetch): Promise<unknown> {
  const res = await get(DATASET_URL, { redirect: "error", credentials: "omit", signal: AbortSignal.timeout(15_000) });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const body = await res.text();
  if (body.length > MAX_DATASET) throw new Error("Too large");
  return JSON.parse(body);
}

const VERDICTS: readonly ComplianceStatus[] = ["compliant", "compliant_with_caveats", "not_compliant", "unrated", "shared_domain_unverified"];
const DAY = /^\d{4}-\d{2}-\d{2}$/;
const tri = (v: unknown): TriState => (v === "yes" || v === "no" ? v : "unclear");
const text = (v: unknown) => (typeof v === "string" && v ? v.slice(0, 500) : null);
const https = (v: unknown) => (typeof v === "string" && v.length < 2000 && /^https:\/\/[^\s<>"]+$/.test(v) ? v : null);

/**
 * Bundled data plus newer consumer-plan facts from the public dataset. That file
 * has no per-plan facts, so business and API facts stay as bundled, with their
 * own dates. Returns the bundled data for anything malformed.
 */
export function mergeDataset(base: CatalogData, dataset: unknown): CatalogData {
  const { version, tools: rows } = (dataset ?? {}) as { version?: unknown; tools?: unknown };
  if (typeof version !== "string" || !DAY.test(version) || version <= base.date || !Array.isArray(rows)) return base;
  const tools = new Map(base.tools);
  for (const row of rows) {
    const old = tools.get(row?.domain);
    const verdict = row?.verdict as ComplianceStatus;
    const checked = row?.last_verified_at;
    const source = https(row?.source_url);
    if (!old || !source || !VERDICTS.includes(verdict) || typeof checked !== "string" || !DAY.test(checked)) continue;
    const oldDate = (old.policy_facts?.last_verified_at ?? old.last_checked_at ?? "").slice(0, 10);
    if (checked < oldDate || (checked === oldDate && verdict === old.compliance_status)) continue;
    const trains = tri(row.trains_by_default);
    tools.set(old.domain, {
      ...old,
      compliance_status: verdict,
      shared_domain: verdict === "shared_domain_unverified",
      summary: null,
      last_checked_at: checked,
      source_urls: [source],
      trains_on_user_data: trains === "unclear" ? null : trains === "yes",
      opt_out_available: verdict === "compliant_with_caveats" ? true : verdict === "not_compliant" ? false : null,
      data_retention: null,
      policy_facts: {
        trains_by_default: trains,
        opt_out_method: text(row.opt_out_method),
        opt_out_url: https(row.opt_out_url),
        opt_out_available_on: "unclear",
        retention_period: text(row.retention_period),
        retention_days: Number.isInteger(row.retention_days) && row.retention_days >= 0 ? row.retention_days : null,
        zero_data_retention_offered: tri(row.zero_data_retention_offered),
        business_plan_differs: tri(row.business_plan_differs),
        business_plan_note: text(row.business_plan_note),
        source_url: source,
        last_verified_at: checked,
      },
    });
  }
  return { date: version, tools };
}

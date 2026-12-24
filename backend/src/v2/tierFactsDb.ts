import type {
  ComplianceStatus,
  EvidenceEntry,
  ToolPolicyFacts,
  ToolRecordV2,
  ToolTierFacts,
  UsageContext,
} from "../../../packages/core/src/types.ts";
import type { Env } from "../index";
import { isValidDomain, suffixCandidates } from "../lookup";

// Read-only D1 access for the v2 API. Only SELECTs are issued here.

export const MAX_BATCH_DOMAINS = 100;
// No catalog domain is deeper than this. It bounds the work a caller can cause
// with a.a.a.a....example.com, where every label is another candidate.
const MAX_LABELS = 6;

interface ToolRow {
  id: number;
  name: string;
  domain: string;
  compliance_status: ComplianceStatus;
  summary: string | null;
  data_retention: string | null;
  trains_on_user_data: number | null;
  gdpr_mentioned: number | null;
  opt_out_available: number | null;
  source_urls: string;
  auto_published: number;
  shared_domain: number;
  last_checked_at: string | null;
}
type PolicyFactsRow = Omit<ToolPolicyFacts, "evidence"> & { tool_id: number; evidence: string };
type TierFactsRow = Omit<ToolTierFacts, "evidence"> & { tool_id: number; evidence: string };

/** Accepts a bare host or a full URL. Null when it isn't a usable domain. */
export function normalizeHost(raw: string): string | null {
  let host = raw.trim();
  if (host.includes("://")) {
    try {
      host = new URL(host).hostname;
    } catch {
      return null;
    }
  }
  host = host.toLowerCase().replace(/\.$/, "");
  return isValidDomain(host) ? host : null;
}

function candidatesFor(host: string): string[] {
  return suffixCandidates(host.split(".").slice(-MAX_LABELS).join("."));
}

const bool = (v: number | null): boolean | null => (v === null || v === undefined ? null : Boolean(v));

function parseJson<T>(raw: string | null | undefined, fallback: T): T {
  if (!raw) return fallback;
  try {
    return (JSON.parse(raw) as T) ?? fallback;
  } catch {
    return fallback;
  }
}

// Every statement here is static. A list goes in as one JSON parameter, which also
// keeps it clear of D1's limit of 100 bound parameters.
const TOOLS_SQL = `
  SELECT id, name, domain, compliance_status, summary, data_retention, trains_on_user_data, gdpr_mentioned,
         opt_out_available, source_urls, auto_published, shared_domain, last_checked_at
    FROM tools WHERE domain IN (SELECT value FROM json_each(?1))`;
const POLICY_FACTS_SQL = "SELECT * FROM tool_policy_facts WHERE tool_id IN (SELECT value FROM json_each(?1))";
const TIER_FACTS_SQL = "SELECT * FROM tool_tier_facts WHERE tool_id IN (SELECT value FROM json_each(?1))";

async function selectList<T>(env: Env, sql: string, values: (string | number)[]): Promise<T[]> {
  if (!values.length) return [];
  const { results } = await env.DB.prepare(sql).bind(JSON.stringify(values)).all<T>();
  return results ?? [];
}

/** Same, but a database that predates the table answers with no rows. */
async function selectOptional<T>(env: Env, sql: string, ids: number[]): Promise<T[]> {
  try {
    return await selectList<T>(env, sql, ids);
  } catch (err) {
    if (/no such table: tool_(policy|tier)_facts/.test(String(err))) return [];
    throw err;
  }
}

function toRecord(row: ToolRow, facts: PolicyFactsRow | undefined, tiers: TierFactsRow[]): ToolRecordV2 {
  const tier_facts: Partial<Record<UsageContext, ToolTierFacts>> = {};
  for (const t of tiers) {
    tier_facts[t.tier] = {
      tier: t.tier,
      trains_by_default: t.trains_by_default,
      opt_out_available: t.opt_out_available,
      opt_out_method: t.opt_out_method,
      opt_out_url: t.opt_out_url,
      zero_data_retention: t.zero_data_retention,
      retention_days: t.retention_days,
      retention_note: t.retention_note,
      dpa_available: t.dpa_available,
      dpa_url: t.dpa_url,
      eu_data_residency: t.eu_data_residency,
      source_url: t.source_url,
      last_verified_at: t.last_verified_at,
      evidence: parseJson<Record<string, EvidenceEntry>>(t.evidence, {}),
    };
  }
  return {
    domain: row.domain,
    name: row.name,
    compliance_status: row.compliance_status,
    summary: row.summary,
    shared_domain: Boolean(row.shared_domain),
    last_checked_at: row.last_checked_at ?? null,
    auto_published: Boolean(row.auto_published),
    source_urls: parseJson<string[]>(row.source_urls, []),
    trains_on_user_data: bool(row.trains_on_user_data),
    opt_out_available: bool(row.opt_out_available),
    gdpr_mentioned: bool(row.gdpr_mentioned),
    data_retention: row.data_retention,
    policy_facts: facts
      ? {
          trains_by_default: facts.trains_by_default,
          opt_out_method: facts.opt_out_method,
          opt_out_url: facts.opt_out_url,
          opt_out_available_on: facts.opt_out_available_on,
          retention_period: facts.retention_period,
          retention_days: facts.retention_days,
          zero_data_retention_offered: facts.zero_data_retention_offered,
          business_plan_differs: facts.business_plan_differs,
          business_plan_note: facts.business_plan_note,
          source_url: facts.source_url,
          last_verified_at: facts.last_verified_at,
          evidence: parseJson<Record<string, EvidenceEntry>>(facts.evidence, {}),
        }
      : null,
    tier_facts,
  };
}

/**
 * Loads the catalog entry for each host (most specific parent domain wins, as in
 * /v1/lookup). Hosts must already be normalized. A host missing from the
 * returned map has no catalog entry.
 */
export async function loadTools(env: Env, hosts: string[]): Promise<Map<string, ToolRecordV2>> {
  const unique = [...new Set(hosts)];
  if (unique.length > MAX_BATCH_DOMAINS) throw new RangeError(`at most ${MAX_BATCH_DOMAINS} domains`);

  const candidates = new Map(unique.map((h) => [h, candidatesFor(h)]));
  const rows = await selectList<ToolRow>(env, TOOLS_SQL, [...new Set([...candidates.values()].flat())]);
  const byDomain = new Map(rows.map((r) => [r.domain, r]));

  const matched = new Map<string, ToolRow>();
  for (const [host, list] of candidates) {
    const hit = list.find((c) => byDomain.has(c));
    if (hit) matched.set(host, byDomain.get(hit)!);
  }

  const ids = [...new Set([...matched.values()].map((r) => r.id))];
  const [facts, tiers] = await Promise.all([
    selectOptional<PolicyFactsRow>(env, POLICY_FACTS_SQL, ids),
    selectOptional<TierFactsRow>(env, TIER_FACTS_SQL, ids),
  ]);

  const out = new Map<string, ToolRecordV2>();
  for (const [host, row] of matched) {
    out.set(
      host,
      toRecord(
        row,
        facts.find((f) => f.tool_id === row.id),
        tiers.filter((t) => t.tool_id === row.id),
      ),
    );
  }
  return out;
}

/** Date the catalog was last confirmed against a vendor page, YYYY-MM-DD. */
export async function catalogSnapshotDate(env: Env): Promise<string | null> {
  const row = await env.DB.prepare("SELECT MAX(last_checked_at) AS latest FROM tools").first<{ latest: string | null }>();
  return row?.latest ? row.latest.slice(0, 10) : null;
}

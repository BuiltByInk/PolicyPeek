import type { ChangesV2Response, ComplianceStatus, PolicyChangeV2Item } from "../../../packages/core/src/types.ts";
import type { Env } from "../index";
import { normalizeHost } from "./tierFactsDb";
import { badRequest } from "./validate";

// Published changes only, from two sources:
// - compliance_changelog: verdict changes that went live in `tools`.
// - v_public_change_history in the policy-watcher D1: wording changes Elliot
//   approved for publishing. The view is the only watcher object read here, never
//   proposed_publishes, elliot_queue or change_log itself.

// Same mapping as scripts/policy-changes-lib.mjs.
const DIRECTION_TO_STATUS: Record<string, ComplianceStatus> = {
  doesnt_train: "compliant",
  trains_opt_out: "compliant_with_caveats",
  trains_no_opt_out: "not_compliant",
  policy_unclear: "unrated",
  company_wide: "shared_domain_unverified",
  not_ai_tool: "not_ai_tool",
};

interface ChangelogRow {
  id: number;
  domain: string;
  tool_name: string;
  changed_at: string;
  old_status: ComplianceStatus | null;
  new_status: ComplianceStatus;
}
interface WatcherRow {
  id: number;
  approved_at: string;
  tool_slug: string;
  tool_name: string | null;
  policy_url: string;
  summary: string | null;
  verdict_direction_changed: number;
  old_excerpt: string | null;
  new_excerpt: string | null;
  verdict_before: string | null;
  verdict_after: string | null;
}

// One verdict change writes two rows (the table's trigger and admin.ts), moments
// apart, so only the first is counted. `note` holds internal text (admin demotion
// reasons, queue ids) and is deliberately not selected.
const CHANGELOG_WHERE = `
  FROM compliance_changelog c JOIN tools t ON t.id = c.tool_id
 WHERE c.old_status IS NOT c.new_status
   AND c.new_status <> 'not_ai_tool' AND coalesce(c.old_status, '') <> 'not_ai_tool'
   AND NOT EXISTS (
     SELECT 1 FROM compliance_changelog p
      WHERE p.tool_id = c.tool_id AND p.id < c.id
        AND p.old_status IS c.old_status AND p.new_status = c.new_status
        AND julianday(c.changed_at) - julianday(p.changed_at) BETWEEN 0 AND 10.0 / 86400
   )
   AND (?1 IS NULL OR t.domain = ?1)
   AND (?2 IS NULL OR c.changed_at >= ?2)`;

async function fromChangelog(env: Env, domain: string | null, since: string | null, limit: number) {
  const { results } = await env.DB.prepare(
    `SELECT c.id, t.domain, t.name AS tool_name, c.changed_at, c.old_status, c.new_status
     ${CHANGELOG_WHERE} ORDER BY c.changed_at DESC, c.id DESC LIMIT ?3`,
  )
    .bind(domain, since, limit)
    .all<ChangelogRow>();
  const count = await env.DB.prepare(`SELECT COUNT(*) AS n ${CHANGELOG_WHERE}`).bind(domain, since).first<{ n: number }>();
  const items = (results ?? []).map(
    (r): PolicyChangeV2Item => ({
      id: `catalog-${r.id}`,
      domain: r.domain,
      tool_name: r.tool_name,
      changed_at: r.changed_at,
      old_status: r.old_status,
      new_status: r.new_status,
      note: null,
      source: "compliance_changelog",
    }),
  );
  return { items, total: count?.n ?? 0 };
}

const WATCHER_WHERE = `
  FROM v_public_change_history
 WHERE approved_at IS NOT NULL AND (?1 IS NULL OR tool_slug = ?1) AND (?2 IS NULL OR approved_at >= ?2)`;

async function fromWatcher(env: Env, domain: string | null, since: string | null, limit: number) {
  if (!env.WATCHER_DB) return { items: [], total: 0 };
  try {
    const { results } = await env.WATCHER_DB.prepare(
      `SELECT id, approved_at, tool_slug, tool_name, policy_url, summary, verdict_direction_changed,
              old_excerpt, new_excerpt, verdict_before, verdict_after
       ${WATCHER_WHERE} ORDER BY approved_at DESC, id DESC LIMIT ?3`,
    )
      .bind(domain, since, limit)
      .all<WatcherRow>();
    const rows = results ?? [];
    const count = await env.WATCHER_DB.prepare(`SELECT COUNT(*) AS n ${WATCHER_WHERE}`).bind(domain, since).first<{ n: number }>();
    // A wording change that left the verdict alone may carry no verdict of its
    // own. The current published one is then the true one.
    const status = await currentStatuses(env, rows.map((r) => r.tool_slug));
    const items: PolicyChangeV2Item[] = [];
    for (const r of rows) {
      const after = (r.verdict_after && DIRECTION_TO_STATUS[r.verdict_after]) || status.get(r.tool_slug);
      if (!after) continue; // not a catalog tool
      items.push({
        id: `watcher-change-${r.id}`,
        domain: r.tool_slug,
        tool_name: r.tool_name ?? r.tool_slug,
        changed_at: r.approved_at,
        old_status: (r.verdict_before && DIRECTION_TO_STATUS[r.verdict_before]) || (r.verdict_direction_changed ? null : after),
        new_status: after,
        note: r.summary,
        source: "watcher_approved",
        old_excerpt: r.old_excerpt,
        new_excerpt: r.new_excerpt,
        source_url: r.policy_url,
      });
    }
    return { items, total: (count?.n ?? 0) - (rows.length - items.length) };
  } catch (err) {
    // The view may not exist yet. The catalog's own history is still good.
    console.warn(`v2/changes: watcher history unavailable: ${String(err).slice(0, 200)}`);
    return { items: [], total: 0 };
  }
}

async function currentStatuses(env: Env, domains: string[]): Promise<Map<string, ComplianceStatus>> {
  const unique = [...new Set(domains)];
  const out = new Map<string, ComplianceStatus>();
  for (let i = 0; i < unique.length; i += 90) {
    const part = unique.slice(i, i + 90);
    const { results } = await env.DB.prepare(
      `SELECT domain, compliance_status FROM tools WHERE domain IN (${part.map(() => "?").join(",")})`,
    )
      .bind(...part)
      .all<{ domain: string; compliance_status: ComplianceStatus }>();
    for (const r of results ?? []) out.set(r.domain, r.compliance_status);
  }
  return out;
}

/** GET /v2/changes?limit=<1..100>&domain=<optional>&since=<optional ISO date>. */
export async function handleChangesV2(request: Request, env: Env): Promise<Response> {
  const params = new URL(request.url).searchParams;

  const rawLimit = params.get("limit") ?? "50";
  const limit = /^\d{1,3}$/.test(rawLimit) ? Number(rawLimit) : 0;
  if (limit < 1 || limit > 100) return badRequest("invalid_limit", "limit must be a whole number from 1 to 100");

  let domain: string | null = null;
  if (params.has("domain")) {
    domain = normalizeHost(params.get("domain")!);
    if (!domain) return badRequest("invalid_domain", "domain must be a host name such as example.com");
  }

  let since: string | null = null;
  if (params.has("since")) {
    const raw = params.get("since")!;
    const time = /^\d{4}-\d{2}-\d{2}(T[\d:.]+(Z|[+-]\d{2}:\d{2})?)?$/.test(raw) ? Date.parse(raw) : NaN;
    if (Number.isNaN(time)) return badRequest("invalid_since", "since must be an ISO date such as 2026-12-01");
    since = new Date(time).toISOString();
  }

  const [catalog, watcher] = await Promise.all([
    fromChangelog(env, domain, since, limit),
    fromWatcher(env, domain, since, limit),
  ]);
  const body: ChangesV2Response = {
    changes: [...catalog.items, ...watcher.items]
      .sort((a, b) => Date.parse(b.changed_at) - Date.parse(a.changed_at) || (a.id < b.id ? 1 : -1))
      .slice(0, limit),
    total: catalog.total + watcher.total,
  };
  return Response.json(body, { headers: { "Cache-Control": "public, max-age=300" } });
}

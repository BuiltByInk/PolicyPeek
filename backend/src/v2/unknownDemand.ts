import { parse } from "tldts";
import type { Env } from "../index";
import { badRequest } from "./validate";

// Counts which domains people ask /v2 about that the catalog doesn't have.
// Only a registrable domain, a count and dates are stored. Nothing about who
// asked may be added here: no IP, user, key, full host, URL or query string.

export const MAX_DEMAND_ROWS = 2_000;
/** One audit can name 100 domains. This bounds what a single call can write. */
export const MAX_DEMAND_WRITES_PER_REQUEST = 25;
const MAX_HOST_LENGTH = 100;
const DAY_MS = 86_400_000;

const LABEL = /^[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?$/;
// On the Public Suffix List, but never a public website. Other internal names
// (.local, .internal, .test, .example ...) aren't on the list at all.
const NON_PUBLIC_TLDS = new Set(["arpa", "onion"]);

/**
 * The domain to count for a normalized host, or null when it isn't a public one.
 * jira.acme.com becomes acme.com: a subdomain can name a customer or an internal
 * system, and the vendor is what triage needs.
 */
export function demandDomain(host: string): string | null {
  if (host.length > MAX_HOST_LENGTH || !host.split(".").every((l) => LABEL.test(l))) return null;
  const { domain, isIp, isIcann, isPrivate, publicSuffix } = parse(host, { allowPrivateDomains: true });
  if (!domain || isIp || !(isIcann || isPrivate)) return null;
  return NON_PUBLIC_TLDS.has(publicSuffix!.split(".").pop()!) ? null : domain;
}

const today = (now: number) => new Date(now).toISOString().slice(0, 10);

// One statement, so concurrent calls can't lose a count or pass the row cap.
// A full table still counts the domains it has; the COUNT only runs for new ones.
const UPSERT_SQL = `
  INSERT INTO unknown_tool_demand (domain, hit_count, first_seen_at, last_seen_at)
  SELECT j.value, 1, ?2, ?2 FROM json_each(?1) AS j
   WHERE EXISTS (SELECT 1 FROM unknown_tool_demand AS d WHERE d.domain = j.value)
      OR (SELECT COUNT(*) FROM unknown_tool_demand) + j.key < ?3
  ON CONFLICT (domain) DO UPDATE SET hit_count = hit_count + 1, last_seen_at = excluded.last_seen_at`;

/** Counts each domain once per request. Never throws: run it with ctx.waitUntil. */
export async function recordUnknownDemand(env: Env, hosts: string[], now = Date.now()): Promise<void> {
  try {
    const domains = [...new Set(hosts.map(demandDomain).filter((d) => d !== null))].slice(0, MAX_DEMAND_WRITES_PER_REQUEST);
    if (!domains.length) return;
    await env.DB.prepare(UPSERT_SQL).bind(JSON.stringify(domains), today(now), MAX_DEMAND_ROWS).run();
  } catch {
    console.warn("[unknown-demand] could not record demand");
  }
}

/** Daily: frees room under the cap. One-off lookups go after 14 days, the rest after 90 quiet days. */
export async function pruneUnknownDemand(env: Env, now = Date.now()): Promise<void> {
  try {
    await env.DB.prepare("DELETE FROM unknown_tool_demand WHERE last_seen_at < ?1 OR (hit_count = 1 AND last_seen_at < ?2)")
      .bind(today(now - 90 * DAY_MS), today(now - 14 * DAY_MS))
      .run();
  } catch {
    console.warn("[unknown-demand] could not prune");
  }
}

interface DemandRow {
  domain: string;
  hit_count: number;
  first_seen_at: string;
  last_seen_at: string;
}

/** GET /v1/admin/unknown-demand?limit=<1..100>. The caller checks the admin token. */
export async function handleUnknownDemand(request: Request, env: Env): Promise<Response> {
  const raw = new URL(request.url).searchParams.get("limit") ?? "50";
  const limit = /^\d{1,3}$/.test(raw) ? Number(raw) : 0;
  if (limit < 1 || limit > 100) return badRequest("invalid_limit", "limit must be a whole number from 1 to 100");
  // A domain added to the catalog since it was counted is no longer unknown.
  const { results } = await env.DB.prepare(
    `SELECT domain, hit_count, first_seen_at, last_seen_at FROM unknown_tool_demand
      WHERE domain NOT IN (SELECT domain FROM tools)
      ORDER BY hit_count DESC, last_seen_at DESC, domain LIMIT ?1`,
  )
    .bind(limit)
    .all<DemandRow>();
  return Response.json({ domains: results ?? [] }, { headers: { "Cache-Control": "no-store" } });
}

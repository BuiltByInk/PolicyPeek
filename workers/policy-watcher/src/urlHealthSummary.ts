// Read-only summary of watched-URL health, for scripts/url-health.ts or a future
// admin route. SELECT only. Imports nothing, so plain `node` can load it.

export const OPEN_ALERTS_SQL = `SELECT a.id, a.tool_slug, a.policy_url, a.alert_type, a.candidate_url, a.http_status, a.candidate_http_status, a.consecutive_runs, a.created_at, a.updated_at
FROM url_health_alert a
JOIN watch_targets t ON t.tool_slug = a.tool_slug AND t.policy_url = a.policy_url AND t.active = 1
WHERE a.status = 'open'
ORDER BY a.alert_type, a.tool_slug, a.policy_url`;

export const TROUBLED_URLS_SQL = `SELECT h.tool_slug, h.policy_url, h.kind, h.consecutive_runs, h.http_status, h.candidate_url, h.first_seen_at, h.last_seen_at
FROM url_health h
JOIN watch_targets t ON t.tool_slug = h.tool_slug AND t.policy_url = h.policy_url AND t.active = 1
ORDER BY h.kind, h.consecutive_runs DESC, h.tool_slug, h.policy_url`;

export interface OpenAlert { id: number; tool_slug: string; policy_url: string; alert_type: "permanent_redirect" | "gone"; candidate_url: string | null; http_status: number; candidate_http_status: number | null; consecutive_runs: number; created_at: string; updated_at: string }
export interface TroubledUrl { tool_slug: string; policy_url: string; kind: "not_found" | "dns_tls" | "permanent_redirect"; consecutive_runs: number; http_status: number | null; candidate_url: string | null; first_seen_at: string; last_seen_at: string }
export interface UrlHealthSummary { open_alerts: OpenAlert[]; troubled_urls: TroubledUrl[] }

export async function urlHealthSummary(env: { DB: D1Database }): Promise<UrlHealthSummary> {
  return {
    open_alerts: (await env.DB.prepare(OPEN_ALERTS_SQL).all<OpenAlert>()).results,
    troubled_urls: (await env.DB.prepare(TROUBLED_URLS_SQL).all<TroubledUrl>()).results,
  };
}

const runs = (n: number) => `${n} run${n === 1 ? "" : "s"}`;

export function formatUrlHealth(s: UrlHealthSummary): string {
  const alerts = s.open_alerts.flatMap((a) => [
    `- #${a.id} ${a.tool_slug}: ${a.policy_url}`,
    a.candidate_url
      ? `  moved (${a.http_status}) to ${a.candidate_url} [${a.candidate_http_status === null ? "not fetched: host is not pinned" : `answered ${a.candidate_http_status}`}], seen on ${runs(a.consecutive_runs)}`
      : `  gone (${a.http_status}) for ${runs(a.consecutive_runs)}, no suggested URL`,
  ]);
  const urls = s.troubled_urls.map((u) => `- ${u.tool_slug}: ${u.policy_url} (${u.kind}${u.http_status ? ` ${u.http_status}` : ""}, ${runs(u.consecutive_runs)} in a row)`);
  return [`Open URL alerts: ${s.open_alerts.length}`, ...alerts, "", `URLs with a problem at their last check: ${s.troubled_urls.length}`, ...urls].join("\n");
}

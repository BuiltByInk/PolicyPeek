// Watched-URL health: notices when a vendor moves or removes a policy page and
// records a url_health_alert for a person to act on. It only ever writes
// url_health and url_health_alert. It never edits watch_targets, so a suggested
// URL is not fetched as a target until someone approves it by hand.
import { getDomain } from "tldts";
import { errorText } from "./alert";
import { isFetchSuccess } from "./health";
import type { Result } from "./watch";

export const GONE_ALERT_THRESHOLD = 3;
const MAX_URL_LENGTH = 2_000;

export interface RedirectReply { status: number; location: string | null }

/** What one check learned about the URL, beyond its Result. */
export interface UrlObservation {
  /** End of the unbroken run of 301/308 hops, if it is a safe candidate. */
  redirect?: { candidate: string; status: number };
  /** The URL redirects, but we could not tell whether permanently. */
  redirectUnknown?: boolean;
  dnsOrTls?: boolean;
}

// allowPrivateDomains: x.github.io and y.github.io are different owners. Null for
// IP literals and bare public suffixes, which are then never "same domain".
const registrable = (host: string) => getDomain(host.toLowerCase(), { allowPrivateDomains: true });

export function sameRegistrableDomain(a: string, b: string): boolean {
  const d = registrable(a);
  return d !== null && d === registrable(b);
}

/**
 * The URL to suggest, or null if it must not be suggested: not plain https on the
 * default port, credentials in it, a different registrable domain, or the same
 * page. The caller only passes hops that already passed safeFetch's SSRF checks
 * (including DNS); this is a second, independent gate.
 */
export function redirectCandidate(watched: URL, next: URL): string | null {
  if (next.protocol !== "https:" || next.port || next.username || next.password) return null;
  if (!sameRegistrableDomain(watched.hostname, next.hostname)) return null;
  const bare = (u: URL) => { const c = new URL(u); c.hash = ""; return c.href; };
  const candidate = bare(next);
  return candidate === bare(watched) || candidate.length > MAX_URL_LENGTH ? null : candidate;
}

/**
 * safeFetch doesn't report which 3xx a hop used, so ask the redirecting URL again
 * without following it. Call ONLY from safeFetch's beforeRedirect hook with its
 * `from` URL: that URL has just passed the SSRF checks and been requested.
 */
export async function askRedirect(from: string, userAgent: string, timeoutMs: number): Promise<RedirectReply | null> {
  try {
    const r = await fetch(from, { redirect: "manual", headers: { "user-agent": userAgent }, signal: AbortSignal.timeout(timeoutMs) });
    await r.body?.cancel().catch(() => {});
    return { status: r.status, location: r.headers.get("location") };
  } catch {
    return null;
  }
}

/** Follows one URL's redirect chain, hop by hop, to find where it has permanently moved. */
export class RedirectTrail {
  private permanent = true;
  private leftDomain = false;
  private unknown = false;
  private found: { candidate: string; status: number } | undefined;

  constructor(private readonly watched: URL, private readonly ask: (from: string) => Promise<RedirectReply | null>) {}

  async hop(next: URL, from: URL): Promise<void> {
    if (!sameRegistrableDomain(this.watched.hostname, next.hostname)) this.leftDomain = true;
    // A temporary hop ends the permanent part; nothing after it is canonical.
    if (this.leftDomain || !this.permanent) return;
    const reply = await this.ask(from.toString());
    const sameHop = reply?.location != null && URL.canParse(reply.location, from.href) && new URL(reply.location, from.href).href === next.href;
    if (!reply || !sameHop) this.unknown = true;
    if (!reply || !sameHop || (reply.status !== 301 && reply.status !== 308)) {
      this.permanent = false;
      return;
    }
    const candidate = redirectCandidate(this.watched, next);
    this.found = candidate ? { candidate, status: reply.status } : undefined;
  }

  observation(): UrlObservation {
    if (this.leftDomain) return {};
    return { redirect: this.unknown ? undefined : this.found, redirectUnknown: this.unknown };
  }
}

// Node reports DNS/TLS failures as error codes. Workers only gives a message, and
// often answers with a Cloudflare 52x/530 instead of throwing (see isDnsTlsStatus).
const DNS_TLS = /\b(ENOTFOUND|EAI_AGAIN|ERR_TLS_\w+|ERR_SSL_\w+|CERT_\w+|\w*SELF_SIGNED_CERT\w*|UNABLE_TO_\w*(?:CERT|ISSUER)\w*)\b|\bDNS\b|\bTLS\b|\bSSL\b|certificate/i;
export function isDnsOrTlsError(e: unknown): boolean {
  const cause = (e as { cause?: { code?: unknown; message?: unknown } } | null)?.cause;
  return DNS_TLS.test([(e as Error | null)?.message, (e as { code?: unknown } | null)?.code, cause?.code, cause?.message].filter(Boolean).join(" "));
}
// 525 TLS handshake failed, 526 invalid certificate, 530 origin DNS error (1016).
export const isDnsTlsStatus = (s: number | undefined) => s === 525 || s === 526 || s === 530;

type Finding =
  | { kind: "not_found" | "dns_tls"; http_status?: number; candidate?: undefined }
  | { kind: "permanent_redirect"; http_status: number; candidate: string }
  | { kind: "healthy" } // page served from the watched URL itself
  | { kind: "other" } // some other failure: ends a streak, proves nothing about open alerts
  | null; // the page was not requested, or we can't tell: leave everything alone

export function classify(r: Result, obs: UrlObservation = {}): Finding {
  // First, because a dead hostname already fails on robots.txt (blocked_robots).
  if (obs.dnsOrTls || isDnsTlsStatus(r.http_status)) return { kind: "dns_tls", http_status: r.http_status };
  if (r.status === "blocked_robots" || r.status === "skipped") return null;
  if (r.http_status === 404 || r.http_status === 410) return { kind: "not_found", http_status: r.http_status };
  // Only suggest a move when the chain led to a page, or stopped at the host pin.
  const landed = r.status === "flagged_redirect" || (r.http_status !== undefined && r.http_status >= 200 && r.http_status < 300);
  if (landed && obs.redirectUnknown) return null;
  if (landed && obs.redirect) return { kind: "permanent_redirect", http_status: obs.redirect.status, candidate: obs.redirect.candidate };
  return { kind: isFetchSuccess(r.status) ? "healthy" : "other" };
}

/** Never throws: this is a side record and must not stop the policy check itself. */
export async function recordUrlHealth(env: { DB: D1Database }, runId: string, r: Result, obs: UrlObservation | undefined, now: Date): Promise<void> {
  try {
    await write(env.DB, runId, r, classify(r, obs), now.toISOString());
  } catch (e) {
    console.warn(JSON.stringify({ event: "url_health_failed", tool_slug: r.tool_slug, error: errorText(e).slice(0, 120) }));
  }
}

async function write(db: D1Database, runId: string, r: Result, f: Finding, at: string): Promise<void> {
  if (!f) return;
  const key = [r.tool_slug, r.policy_url] as const;
  if (f.kind === "healthy" || f.kind === "other") {
    const clear = db.prepare("DELETE FROM url_health WHERE tool_slug = ? AND policy_url = ?").bind(...key);
    const resolve = db.prepare("UPDATE url_health_alert SET status = 'resolved', updated_at = ? WHERE tool_slug = ? AND policy_url = ? AND status = 'open'").bind(at, ...key);
    await db.batch(f.kind === "healthy" ? [clear, resolve] : [clear]);
    return;
  }

  const candidate = f.candidate ?? null;
  const row = await db.prepare(
    `INSERT INTO url_health (tool_slug, policy_url, kind, consecutive_runs, http_status, candidate_url, first_seen_at, last_seen_at, last_run_id)
     VALUES (?, ?, ?, 1, ?, ?, ?, ?, ?)
     ON CONFLICT (tool_slug, policy_url) DO UPDATE SET
       consecutive_runs = CASE WHEN kind = excluded.kind AND candidate_url IS excluded.candidate_url THEN consecutive_runs + 1 ELSE 1 END,
       first_seen_at = CASE WHEN kind = excluded.kind AND candidate_url IS excluded.candidate_url THEN first_seen_at ELSE excluded.first_seen_at END,
       kind = excluded.kind, http_status = excluded.http_status, candidate_url = excluded.candidate_url,
       last_seen_at = excluded.last_seen_at, last_run_id = excluded.last_run_id
     RETURNING consecutive_runs, first_seen_at`
  ).bind(...key, f.kind, f.http_status ?? null, candidate, at, at, runId).first<{ consecutive_runs: number; first_seen_at: string }>();
  const runs = row?.consecutive_runs ?? 1;

  if (f.kind === "dns_tls" || (f.kind === "not_found" && runs < GONE_ALERT_THRESHOLD)) return;
  const type = f.kind === "not_found" ? "gone" : "permanent_redirect";
  const candidateStatus = type === "permanent_redirect" && r.status !== "flagged_redirect" ? (r.http_status ?? null) : null;
  // A redirect alert outlives a later 404: its candidate is the best lead we have.
  // The reverse isn't true, and a new candidate replaces the old one.
  const supersede = db.prepare("UPDATE url_health_alert SET status = 'resolved', updated_at = ? WHERE tool_slug = ? AND policy_url = ? AND status = 'open' AND candidate_url IS NOT ? AND ? = 'permanent_redirect'").bind(at, ...key, candidate, type);
  const refresh = db.prepare("UPDATE url_health_alert SET updated_at = ?, run_id = ?, http_status = ?, candidate_http_status = ?, consecutive_runs = ? WHERE tool_slug = ? AND policy_url = ? AND alert_type = ? AND status = 'open'").bind(at, runId, f.http_status, candidateStatus, runs, ...key, type);
  // Not raised again if it is already open, or a person has already ruled on this
  // candidate (redirect) or on this same streak of 404s (gone).
  const raise = db.prepare(
    `INSERT INTO url_health_alert (created_at, updated_at, run_id, tool_slug, policy_url, alert_type, candidate_url, http_status, candidate_http_status, consecutive_runs)
     SELECT ?, ?, ?, ?, ?, ?, ?, ?, ?, ?
     WHERE NOT EXISTS (
       SELECT 1 FROM url_health_alert WHERE tool_slug = ? AND policy_url = ? AND alert_type = ? AND candidate_url IS ?
         AND (status = 'open' OR (status IN ('approved', 'dismissed') AND (alert_type = 'permanent_redirect' OR created_at >= ?))))`
  ).bind(at, at, runId, ...key, type, candidate, f.http_status, candidateStatus, runs, ...key, type, candidate, row?.first_seen_at ?? at);
  await db.batch([supersede, refresh, raise]);
}

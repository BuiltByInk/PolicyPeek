// Policy watcher core (F1-F7). Fetches ONLY D1 watch_targets URLs, https only,
// honours robots.txt, paces requests per host, accepts html/plain/markdown/pdf only,
// normalises + hashes, keeps EVERY snapshot (never pruned) plus the raw fetched
// page for each one, and capped diffs.
// This file never sends email, never calls an LLM, never writes a verdict or
// any policypeek-db table. Alerts go to the run summary / D1 / R2 report here;
// the failure email is sent by index.ts via alert.ts.
// (Verdict calls for a detected change live in evaluatePending.ts/model.ts.)
import { safeFetch, SsrfBlockedError, type SafeFetchOptions, type SafeFetchResult } from "../../../backend/src/ssrf";
import { NORMALISER_VERSION, normaliseHtml, normaliseText, onlyLinkLinesChanged, sameLinesReordered, sha256Hex, unifiedDiff } from "./normalise";
import { isAllowed } from "./robots";
import { recordHealth } from "./health";
import { askRedirect, isDnsOrTlsError, isDnsTlsStatus, recordUrlHealth, RedirectTrail, type RedirectReply, type UrlObservation } from "./urlHealth";

export const USER_AGENT = "PolicyPeek-PolicyWatch/1.0 (+https://getpolicypeek.com/about; privacy@getpolicypeek.com)";
export const MAX_CONCURRENT_HOSTS = 6;
export const PER_HOST_GAP_MS = 3_000;
export const TIMEOUT_MS = 10_000;
// Raw download cap. Was 500 KB: DeepL, Anthropic and docs.devin.ai serve
// pages over that (mostly inline JS/JSON), so the policy text was cut and the
// cut point moved between runs (false "changes"). Scripts are stripped before
// anything is kept, and the NORMALISED text has its own cap below. A body that
// still hits this cap is NOT snapshotted or diffed (failed: body_over_cap), so a
// truncated page can never produce a change.
export const MAX_BODY_BYTES = 5_000_000;
export const MAX_TEXT_BYTES = 500_000;
export const ROBOTS_TTL_MS = 24 * 3_600_000;
// text/markdown (e.g. GitBook/Mintlify docs pages ending .md) is plain text for
// our purposes: same https/host-pin/robots/size/time limits, normaliseText only.
export const ACCEPTED_TYPES = ["text/html", "application/xhtml+xml", "text/plain", "text/markdown", "application/pdf"];

export interface WatchEnv { DB: D1Database; SNAPSHOTS: R2Bucket }
export interface Target { id: number; tool_slug: string; policy_url: string; pinned_host: string; extra_hosts?: string | null }
export const TARGET_COLUMNS = "id, tool_slug, policy_url, pinned_host, extra_hosts";
export interface Deps { fetch: (url: string, opts: SafeFetchOptions) => Promise<SafeFetchResult>; sleep: (ms: number) => Promise<void>; now: () => Date; /** Asks a redirecting URL which 3xx it uses. See askRedirect. */ askRedirect?: (from: string) => Promise<RedirectReply | null> }
export const defaultDeps: Deps = { fetch: safeFetch, sleep: (ms) => new Promise((r) => setTimeout(r, ms)), now: () => new Date(), askRedirect: (from) => askRedirect(from, USER_AGENT, TIMEOUT_MS) };

export type Status = "ok_unchanged" | "ok_first" | "ok_changed" | "failed" | "blocked_robots" | "flagged_redirect" | "skipped";
export interface Result { tool_slug: string; policy_url: string; status: Status; reason?: string; http_status?: number; final_host?: string; content_kind?: string; sha256?: string; replayed?: boolean }

const FETCH_OPTS: SafeFetchOptions = { httpsOnly: true, userAgent: USER_AGENT, timeoutMs: TIMEOUT_MS, maxBodyBytes: MAX_BODY_BYTES };

// F1 host pin: EXACT match only (Security review 2026-11-30). No wildcard
// subdomains and no implicit www. variant: on a shared host (x.notion.site,
// y.github.io) a subdomain is someone else's site. A target that really does
// redirect to another host lists it in watch_targets.extra_hosts.
const canonHost = (h: string) => h.trim().toLowerCase().replace(/\.+$/, "");
export function parseExtraHosts(raw: string | null | undefined): string[] {
  if (!raw) return [];
  try {
    const v = JSON.parse(raw);
    return Array.isArray(v) ? v.filter((h): h is string => typeof h === "string" && h.trim() !== "").map(canonHost) : [];
  } catch {
    return [];
  }
}
export function onPinnedHost(finalHost: string, pinned: string, extraHosts: string[] = []): boolean {
  const f = canonHost(finalHost);
  return f === canonHost(pinned) || extraHosts.map(canonHost).includes(f);
}

// Thrown from the safeFetch beforeRedirect hook: the next hop is never requested.
export class RedirectRefused extends Error {
  constructor(readonly kind: "off_host" | "robots", readonly host: string, readonly detail: string) {
    super(`${kind}:${host}`);
  }
}

export function contentKind(ct: string): "html" | "text" | "pdf" | null {
  const t = ct.split(";")[0].trim().toLowerCase();
  if (!ACCEPTED_TYPES.includes(t)) return null;
  return t === "application/pdf" ? "pdf" : t === "text/plain" || t === "text/markdown" ? "text" : "html";
}

async function robotsFor(env: WatchEnv, host: string, deps: Deps): Promise<{ txt: string | null; fetched: boolean; unavailable?: string; dnsOrTls?: boolean }> {
  const cached = await env.DB.prepare("SELECT fetched_at, status, body FROM robots_cache WHERE host = ?").bind(host).first<{ fetched_at: string; status: number; body: string }>();
  if (cached && deps.now().getTime() - Date.parse(cached.fetched_at) < ROBOTS_TTL_MS) return { txt: cached.status >= 200 && cached.status < 300 ? cached.body : "", fetched: false };
  let res: SafeFetchResult;
  try {
    res = await deps.fetch(`https://${host}/robots.txt`, { ...FETCH_OPTS, maxBodyBytes: 100_000 });
  } catch (e) {
    return { txt: null, fetched: true, unavailable: e instanceof SsrfBlockedError ? `robots_${e.message}` : "robots_fetch_error", dnsOrTls: !(e instanceof SsrfBlockedError) && isDnsOrTlsError(e) };
  }
  if (res.status >= 500) return { txt: null, fetched: true, unavailable: `robots_http_${res.status}`, dnsOrTls: isDnsTlsStatus(res.status) };
  // 4xx => no robots file => allow all (RFC 9309). Cache 24 h either way.
  const body = res.status >= 200 && res.status < 300 ? new TextDecoder().decode(res.bytes) : "";
  await env.DB.prepare("INSERT INTO robots_cache (host, fetched_at, status, body) VALUES (?, ?, ?, ?) ON CONFLICT (host) DO UPDATE SET fetched_at = excluded.fetched_at, status = excluded.status, body = excluded.body").bind(host, deps.now().toISOString(), res.status, body.slice(0, 100_000)).run();
  return { txt: body, fetched: true };
}

async function record(env: WatchEnv, runId: string, r: Result, now: Date, obs?: UrlObservation): Promise<Result> {
  // Unique (run_id, tool_slug, policy_url): a retried message can't write twice.
  const ins = await env.DB.prepare("INSERT INTO results (run_id, tool_slug, policy_url, status, reason, http_status, final_host, content_kind, sha256, checked_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT (run_id, tool_slug, policy_url) DO NOTHING")
    .bind(runId, r.tool_slug, r.policy_url, r.status, r.reason ?? null, r.http_status ?? null, r.final_host ?? null, r.content_kind ?? null, r.sha256 ?? null, now.toISOString()).run();
  if (!ins.meta?.changes) return { ...r, replayed: true }; // already recorded: don't count health twice
  await recordHealth(env, r, now);
  await recordUrlHealth(env, runId, r, obs, now);
  // Logs: slug, host, status, hash prefix only. Never page text.
  console.log(JSON.stringify({ event: "watch", tool_slug: r.tool_slug, host: r.final_host ?? null, status: r.status, reason: r.reason ?? null, sha: r.sha256?.slice(0, 12) ?? null }));
  return r;
}

export async function checkTarget(env: WatchEnv, runId: string, t: Target, deps: Deps): Promise<Result> {
  const base = { tool_slug: t.tool_slug, policy_url: t.policy_url };
  const now = deps.now();
  // Queue retry: this target already finished in this run. Do nothing again
  // (no fetch, no second snapshot, no second failure count).
  const done = await env.DB.prepare("SELECT status, reason, http_status, final_host, content_kind, sha256 FROM results WHERE run_id = ? AND tool_slug = ? AND policy_url = ?")
    .bind(runId, t.tool_slug, t.policy_url)
    .first<{ status: Status; reason: string | null; http_status: number | null; final_host: string | null; content_kind: string | null; sha256: string | null }>();
  if (done) return { ...base, status: done.status, reason: done.reason ?? undefined, http_status: done.http_status ?? undefined, final_host: done.final_host ?? undefined, content_kind: done.content_kind ?? undefined, sha256: done.sha256 ?? undefined, replayed: true };
  const extraHosts = parseExtraHosts(t.extra_hosts);
  let url: URL;
  try { url = new URL(t.policy_url); } catch { return record(env, runId, { ...base, status: "skipped", reason: "invalid_url" }, now); }
  if (url.protocol !== "https:") return record(env, runId, { ...base, status: "skipped", reason: "not_https" }, now);
  if (url.hostname.toLowerCase() !== t.pinned_host.toLowerCase()) return record(env, runId, { ...base, status: "skipped", reason: "url_not_on_pinned_host" }, now);

  const robots = await robotsFor(env, url.hostname, deps);
  if (robots.fetched) await deps.sleep(PER_HOST_GAP_MS);
  if (robots.txt === null) return record(env, runId, { ...base, status: "blocked_robots", reason: `${robots.unavailable} (treated as disallow this run)` }, now, { dnsOrTls: robots.dnsOrTls });
  if (!isAllowed(robots.txt, url.pathname + url.search)) return record(env, runId, { ...base, status: "blocked_robots", reason: "disallowed_for_our_ua" }, now);

  // Every redirect hop: must be on the pinned host (or an explicitly listed
  // extra host) AND allowed by that host's robots.txt, checked before the hop
  // is requested, so nothing is downloaded from a host we would refuse.
  const trail = new RedirectTrail(url, async (from) => {
    if (!deps.askRedirect) return null;
    await deps.sleep(PER_HOST_GAP_MS);
    return deps.askRedirect(from);
  });
  const beforeRedirect = async (next: URL, from: URL): Promise<void> => {
    const host = next.hostname.toLowerCase();
    // Asks only `from`, which was just requested; `next` is not contacted here.
    await trail.hop(next, from);
    if (!onPinnedHost(host, t.pinned_host, extraHosts)) throw new RedirectRefused("off_host", host, `redirected off pinned host to ${host}`);
    const rb = await robotsFor(env, host, deps);
    if (rb.fetched) await deps.sleep(PER_HOST_GAP_MS);
    if (rb.txt === null) throw new RedirectRefused("robots", host, `redirect hop ${host}: ${rb.unavailable} (treated as disallow this run)`);
    if (!isAllowed(rb.txt, next.pathname + next.search)) throw new RedirectRefused("robots", host, `redirect hop ${host}: disallowed_for_our_ua`);
  };

  let res: SafeFetchResult;
  try {
    res = await deps.fetch(t.policy_url, { ...FETCH_OPTS, beforeRedirect });
  } catch (e) {
    if (e instanceof RedirectRefused)
      return record(env, runId, e.kind === "off_host" ? { ...base, status: "flagged_redirect", reason: e.detail, final_host: e.host } : { ...base, status: "blocked_robots", reason: e.detail, final_host: e.host }, now, trail.observation());
    const reason = e instanceof SsrfBlockedError ? `ssrf_${e.message}` : (e as Error)?.name === "AbortError" ? "timeout" : "network_error";
    return record(env, runId, { ...base, status: "failed", reason }, now, { dnsOrTls: reason === "network_error" && isDnsOrTlsError(e) });
  }
  const obs = trail.observation();
  const finalHost = new URL(res.finalUrl).hostname.toLowerCase();
  // Defence in depth: the hook above should already have refused this.
  if (!onPinnedHost(finalHost, t.pinned_host, extraHosts)) return record(env, runId, { ...base, status: "flagged_redirect", reason: `redirected off pinned host to ${finalHost}`, http_status: res.status, final_host: finalHost }, now, obs);
  if (res.status < 200 || res.status >= 300) return record(env, runId, { ...base, status: "failed", reason: `http_${res.status}`, http_status: res.status, final_host: finalHost }, now, obs);
  const kind = contentKind(res.contentType);
  if (!kind) return record(env, runId, { ...base, status: "failed", reason: `unsupported_content_type ${res.contentType.split(";")[0].slice(0, 60)}`, http_status: res.status, final_host: finalHost }, now, obs);

  let normalised: string | null = null;
  let sha: string;
  if (res.truncated) return record(env, runId, { ...base, status: "failed", reason: `body_over_cap (> ${MAX_BODY_BYTES / 1_000_000} MB raw; not snapshotted, so no diff)`, http_status: res.status, final_host: finalHost, content_kind: kind }, now, obs);
  if (kind === "pdf") sha = await sha256Hex(res.bytes);
  else {
    const raw = new TextDecoder().decode(res.bytes);
    normalised = kind === "html" ? normaliseHtml(raw) : normaliseText(raw);
    if (normalised.length < 200) return record(env, runId, { ...base, status: "failed", reason: "thin_content_after_normalise (likely JS-rendered)", http_status: res.status, final_host: finalHost, content_kind: kind }, now, obs);
    if (new TextEncoder().encode(normalised).byteLength > MAX_TEXT_BYTES) return record(env, runId, { ...base, status: "failed", reason: `text_over_cap (> ${MAX_TEXT_BYTES / 1000} KB after normalise; not snapshotted)`, http_status: res.status, final_host: finalHost, content_kind: kind }, now, obs);
    sha = await sha256Hex(normalised);
  }
  const urlHash = (await sha256Hex(t.policy_url)).slice(0, 16);
  const prev = await env.DB.prepare("SELECT sha256, r2_key, content_kind FROM snapshots WHERE url_hash = ? AND tool_slug = ? ORDER BY fetched_at DESC, id DESC LIMIT 1").bind(urlHash, t.tool_slug).first<{ sha256: string; r2_key: string; content_kind: string }>();
  const unchanged = { ...base, status: "ok_unchanged" as const, http_status: res.status, final_host: finalHost, content_kind: kind, sha256: sha };
  if (prev && prev.sha256 === sha) {
    // Same normalised text under a newer normaliser: the stored snapshot is
    // already valid for this version, so stamp it (otherwise the next REAL
    // change would be swallowed as a re-baseline).
    if (kind !== "pdf" && prev.content_kind !== "pdf") {
      const head = await env.SNAPSHOTS.head(prev.r2_key);
      if (head && (head.customMetadata?.normaliser ?? "1") !== NORMALISER_VERSION && head.customMetadata?.truncated !== "true") {
        await env.SNAPSHOTS.put(prev.r2_key, normalised!, { customMetadata: { ...head.customMetadata, normaliser: NORMALISER_VERSION } });
        return record(env, runId, { ...unchanged, reason: `normaliser_stamped (v${head.customMetadata?.normaliser ?? "1"} -> v${NORMALISER_VERSION}, text identical)` }, now, obs);
      }
    }
    return record(env, runId, unchanged, now, obs);
  }

  // Read the previous snapshot before writing anything new.
  const prevObj = prev && kind !== "pdf" && prev.content_kind !== "pdf" ? await env.SNAPSHOTS.get(prev.r2_key) : null;
  const oldText = prevObj ? await prevObj.text() : undefined;
  // A previous snapshot made by an older normaliser (or from a body that was cut
  // at the old 500 KB cap) is not comparable: re-baseline once, no change row.
  const prevMeta = prevObj?.customMetadata ?? {};
  const rebaseline = !!prevObj && ((prevMeta.normaliser ?? "1") !== NORMALISER_VERSION || prevMeta.truncated === "true");
  // Same lines, different order (reordered boilerplate): not a wording change.
  if (oldText !== undefined && !rebaseline && sameLinesReordered(oldText, normalised!)) return record(env, runId, { ...unchanged, reason: "reordered_lines_only" }, now, obs);
  // Only link-only lines differ (related-post titles swapped, a related or promo
  // link dropped): not a wording change. Like reordering, the baseline is kept.
  if (oldText !== undefined && !rebaseline && onlyLinkLinesChanged(oldText, normalised!)) return record(env, runId, { ...unchanged, reason: "link_only_lines" }, now, obs);

  const ts = now.toISOString().replace(/[:.]/g, "-");
  const key = `snapshots/${t.tool_slug}/${urlHash}/${ts}-${sha.slice(0, 12)}.${kind === "pdf" ? "pdf" : "txt"}`;
  // The cleaned text changed (or this is the first/re-baseline snapshot): keep
  // the raw page exactly as fetched (HTML/text/PDF bytes, unmodified) next to it,
  // so a snapshot can be re-checked later or re-normalised by a future normaliser.
  // Written before the snapshots row, so a row never points at a missing object.
  const rawSha = await sha256Hex(res.bytes);
  const rawKey = rawSnapshotKey(t, urlHash, ts, kind, rawSha);
  await env.SNAPSHOTS.put(rawKey, res.bytes, { httpMetadata: { contentType: res.contentType }, customMetadata: { tool_slug: t.tool_slug, policy_url: t.policy_url, target_id: String(t.id), final_url: res.finalUrl, content_type: res.contentType.slice(0, 200), raw_sha256: rawSha, normalised_sha256: sha, fetched_at: now.toISOString() } });
  await env.SNAPSHOTS.put(key, kind === "pdf" ? res.bytes : normalised!, { customMetadata: { tool_slug: t.tool_slug, policy_url: t.policy_url, sha256: sha, truncated: "false", normaliser: NORMALISER_VERSION } });
  await env.DB.prepare("INSERT INTO snapshots (tool_slug, policy_url, url_hash, sha256, content_kind, r2_key, bytes, fetched_at, raw_r2_key) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)").bind(t.tool_slug, t.policy_url, urlHash, sha, kind, key, kind === "pdf" ? res.bytes.byteLength : normalised!.length, now.toISOString(), rawKey).run();

  let status: Status = "ok_first";
  let reason: string | undefined;
  if (rebaseline) reason = `rebaselined (previous snapshot: normaliser v${prevMeta.normaliser ?? "1"}${prevMeta.truncated === "true" ? ", body cut at 500 KB" : ""}; now v${NORMALISER_VERSION}); no change recorded`;
  else if (prev) {
    status = "ok_changed";
    let diffKey: string | null = null, truncated = false, added = 0, removed = 0;
    if (kind !== "pdf" && prev.content_kind !== "pdf") {
      if (oldText !== undefined) {
        const d = unifiedDiff(oldText, normalised!, prev.r2_key, key);
        diffKey = `diffs/${now.toISOString().slice(0, 10)}/${t.tool_slug}-${urlHash}-${sha.slice(0, 12)}.diff`;
        await env.SNAPSHOTS.put(diffKey, d.diff);
        ({ truncated, added, removed } = d);
      }
    } else reason = "pdf changed (bytes hash only, no text diff)";
    await env.DB.prepare("INSERT INTO changes (run_id, tool_slug, policy_url, detected_at, old_sha256, new_sha256, diff_r2_key, diff_truncated, lines_added, lines_removed) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)").bind(runId, t.tool_slug, t.policy_url, now.toISOString(), prev.sha256, sha, diffKey, truncated ? 1 : 0, added, removed).run();
  }
  // No pruning: every snapshot (R2 object + snapshots row) is kept, so the full
  // policy history survives. (Until 2 Dec 2026 only the latest 10 were kept.)
  return record(env, runId, { ...base, status, reason, http_status: res.status, final_host: finalHost, content_kind: kind, sha256: sha }, now, obs);
}

// Raw page key: target id + ISO timestamp (":" and "." made key-safe, same form
// as the cleaned snapshot it sits next to) + sha256 of the raw bytes.
export function rawSnapshotKey(t: Target, urlHash: string, ts: string, kind: "html" | "text" | "pdf", rawSha: string): string {
  return `snapshots/${t.tool_slug}/${urlHash}/raw/${t.id}-${ts}-${rawSha}.${kind === "pdf" ? "pdf" : kind === "html" ? "html" : "txt"}`;
}

// One host's targets, strictly sequential, with a gap between requests.
export async function processHost(env: WatchEnv, runId: string, targets: Target[], deps: Deps = defaultDeps): Promise<Result[]> {
  const out: Result[] = [];
  for (let i = 0; i < targets.length; i++) {
    if (i > 0) await deps.sleep(PER_HOST_GAP_MS);
    out.push(await checkTarget(env, runId, targets[i], deps));
  }
  return out;
}

export function groupByHost(targets: Target[]): Map<string, Target[]> {
  const m = new Map<string, Target[]>();
  for (const t of targets) m.set(t.pinned_host, [...(m.get(t.pinned_host) ?? []), t]);
  return m;
}

// In-process runner (manual dry run / tests): <= 6 hosts at once.
export async function runAll(env: WatchEnv, runId: string, deps: Deps = defaultDeps): Promise<Result[]> {
  const targets = (await env.DB.prepare(`SELECT ${TARGET_COLUMNS} FROM watch_targets WHERE active = 1 ORDER BY id`).all<Target>()).results;
  await env.DB.prepare("INSERT OR IGNORE INTO runs (run_id, started_at, targets) VALUES (?, ?, ?)").bind(runId, deps.now().toISOString(), targets.length).run();
  const hosts = [...groupByHost(targets).values()];
  const results: Result[] = [];
  let next = 0;
  const worker = async () => {
    while (next < hosts.length) {
      const h = hosts[next++];
      results.push(...(await processHost(env, runId, h, deps)));
    }
  };
  await Promise.all(Array.from({ length: Math.min(MAX_CONCURRENT_HOSTS, hosts.length) }, worker));
  await finishRun(env, runId, deps.now());
  return results;
}

export interface RunSummary { run_id: string; targets: number; counts: Record<Status, number>; alerts: string[]; changed: string[]; flagged: string[] }

export async function finishRun(env: WatchEnv, runId: string, now: Date): Promise<RunSummary> {
  await env.DB.prepare("UPDATE runs SET finished_at = ? WHERE run_id = ?").bind(now.toISOString(), runId).run();
  const rows = (await env.DB.prepare("SELECT tool_slug, policy_url, status, reason FROM results WHERE run_id = ?").bind(runId).all<{ tool_slug: string; policy_url: string; status: Status; reason: string | null }>()).results;
  const counts = { ok_unchanged: 0, ok_first: 0, ok_changed: 0, failed: 0, blocked_robots: 0, flagged_redirect: 0, skipped: 0 } as Record<Status, number>;
  for (const r of rows) counts[r.status]++;
  const alerts: string[] = [];
  if (rows.length && counts.failed / rows.length > 0.2) alerts.push(`failure spike: ${counts.failed}/${rows.length}`);
  if (counts.ok_changed > 10) alerts.push(`many changes: ${counts.ok_changed}`);
  if (counts.flagged_redirect > 0) alerts.push(`cross-host redirects: ${counts.flagged_redirect}`);
  // A verdict evaluation claimed but never finished (crash mid-call): Elliot should look.
  const stuck = await env.DB.prepare("SELECT COUNT(*) AS n FROM verdict_evals WHERE run_id = ? AND outcome = 'pending'").bind(runId).first<{ n: number }>();
  if (stuck?.n) alerts.push(`verdict evals left pending: ${stuck.n}`);
  const summary: RunSummary = { run_id: runId, targets: rows.length, counts, alerts, changed: rows.filter((r) => r.status === "ok_changed").map((r) => `${r.tool_slug} ${r.policy_url}`), flagged: rows.filter((r) => r.status === "flagged_redirect").map((r) => `${r.tool_slug} ${r.policy_url}: ${r.reason}`) };
  // Daily list for Research (R2 JSON + markdown). No email from here (failure
  // emails: alert.ts, called from index.ts once the whole run has finished).
  const day = now.toISOString().slice(0, 10);
  await env.SNAPSHOTS.put(`reports/${day}/changed-tools.json`, JSON.stringify(summary, null, 2));
  const md = [`# Policy watcher, ${day} (run ${runId})`, "", `Counts: ${Object.entries(counts).map(([k, v]) => `${k} ${v}`).join(", ")}`, "", alerts.length ? `Alerts: ${alerts.join("; ")}` : "Alerts: none", "", "## Changed", ...(summary.changed.length ? summary.changed.map((c) => `- ${c}`) : ["- none"]), "", "## Cross-host redirects (not diffed; review)", ...(summary.flagged.length ? summary.flagged.map((c) => `- ${c}`) : ["- none"]), ""].join("\n");
  await env.SNAPSHOTS.put(`reports/${day}/changed-tools.md`, md);
  return summary;
}

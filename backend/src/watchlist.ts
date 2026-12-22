/**
 * Watchlist CRUD, domain normalization, Slack webhook validation, and plan limits.
 *
 * Security invariants:
 *  - All D1 queries are parameterized via `.bind(...)`.
 *  - Slack webhook URLs are strictly restricted to `https://hooks.slack.com/services/...`
 *    to prevent SSRF against internal or arbitrary external hosts.
 *  - Paid plan limits apply only when `subscription_status` is `active` or `trialing`;
 *    inactive/past_due/canceled accounts fall back to the free tier limit (3 tools).
 */

import { registrableDomain } from "./domainUtil";
import { normalizeEmail, type UserRecord } from "./userAuth";

export const PLAN_TOOL_LIMITS = {
  free: 3,
  starter: 15,
  pro: 75,
} as const;

export const DEFAULT_WATCHLIST_NAME = "My AI Stack";

export interface WatchlistRecord {
  id: string;
  user_id: string;
  name: string;
  alert_email: string | null;
  slack_webhook_url: string | null;
  created_at: string;
  updated_at: string;
}

export interface WatchlistItemRecord {
  watchlist_id: string;
  tool_domain: string;
  added_at: string;
}

export interface WatchlistWithItems {
  watchlist: WatchlistRecord;
  items: WatchlistItemRecord[];
}

export type AddWatchlistToolResult =
  | { ok: true; domain: string; count: number; limit: number }
  | { ok: false; error: "limit_reached" | "invalid_domain"; count: number; limit: number };

export type UpdateWatchlistAlertsResult =
  | { ok: true; watchlist: WatchlistRecord }
  | { ok: false; error: "invalid_email" | "invalid_slack_webhook" };

const SLACK_WEBHOOK_PATH_RE = /^\/services\/[A-Za-z0-9_-]+\/[A-Za-z0-9_-]+\/[A-Za-z0-9_-]+$/;
const HOST_LABEL_RE = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/;
const IPV4_RE = /^\d{1,3}(?:\.\d{1,3}){3}$/;

/**
 * Returns the maximum number of tools a user may watch based on their plan and
 * subscription status. Inactive, past_due, or canceled paid plans fall back to `free` (3).
 */
export function effectiveToolLimit(user: Pick<UserRecord, "plan" | "subscription_status">): number {
  const active = user.subscription_status === "active" || user.subscription_status === "trialing";
  if (!active) return PLAN_TOOL_LIMITS.free;
  if (user.plan === "starter") return PLAN_TOOL_LIMITS.starter;
  if (user.plan === "pro") return PLAN_TOOL_LIMITS.pro;
  return PLAN_TOOL_LIMITS.free;
}

/**
 * Strictly validates a Slack Incoming Webhook URL.
 * Only `https://hooks.slack.com/services/<T>/<B>/<secret>` is allowed (no custom ports,
 * credentials, query strings, fragments, or non-Slack hosts) to prevent SSRF.
 */
export function validateSlackWebhookUrl(url: string): string | null {
  if (typeof url !== "string") return null;
  const trimmed = url.trim();
  if (trimmed.length === 0 || trimmed.length > 512) return null;

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return null;
  }

  if (parsed.protocol !== "https:") return null;
  if (parsed.hostname.toLowerCase() !== "hooks.slack.com") return null;
  if (parsed.port !== "") return null;
  if (parsed.username !== "" || parsed.password !== "") return null;
  if (parsed.search !== "" || parsed.hash !== "") return null;
  if (!SLACK_WEBHOOK_PATH_RE.test(parsed.pathname)) return null;

  return parsed.toString();
}

/**
 * Normalizes a raw domain or URL into a canonical registrable domain (eTLD+1),
 * rejecting IP literals, localhost, public suffixes, and malformed hostnames.
 */
export function normalizeWatchlistDomain(rawDomain: string): string | null {
  if (typeof rawDomain !== "string") return null;
  const trimmed = rawDomain.trim().toLowerCase();
  if (trimmed.length === 0 || trimmed.length > 2048) return null;
  if (/[\s\x00-\x1f\x7f]/.test(trimmed)) return null;

  let host: string;
  if (trimmed.includes("://")) {
    try {
      const parsed = new URL(trimmed);
      if (parsed.protocol !== "http:" && parsed.protocol !== "https:") return null;
      host = parsed.hostname.toLowerCase();
    } catch {
      return null;
    }
  } else if (/[/?#:]/.test(trimmed)) {
    try {
      const parsed = new URL(`https://${trimmed}`);
      host = parsed.hostname.toLowerCase();
    } catch {
      return null;
    }
  } else {
    host = trimmed;
  }

  host = host.replace(/\.+$/, "");
  if (host.length < 3 || host.length > 253) return null;
  if (host === "localhost" || host.includes(":") || IPV4_RE.test(host)) return null;

  const labels = host.split(".");
  if (labels.length < 2) return null;
  for (const label of labels) {
    if (!HOST_LABEL_RE.test(label)) return null;
  }

  const domain = registrableDomain(host);
  if (!domain || domain.length < 3 || domain.length > 253) return null;
  return domain;
}

/**
 * Returns the user's default watchlist, creating one atomically if it does not yet exist.
 * Uses a deterministic ID (`default:${userId}`) with `INSERT OR IGNORE` so concurrent
 * first-time requests can never create duplicate default watchlists.
 */
export async function getOrCreateDefaultWatchlist(
  db: D1Database,
  userId: string,
  now: Date = new Date(),
): Promise<WatchlistRecord> {
  const existing = await db
    .prepare(
      `SELECT id, user_id, name, alert_email, slack_webhook_url, created_at, updated_at
       FROM watchlists
       WHERE user_id = ?
       ORDER BY created_at ASC
       LIMIT 1`,
    )
    .bind(userId)
    .first<WatchlistRecord>();

  if (existing) return existing;

  const id = `default:${userId}`;
  const nowIso = now.toISOString();

  await db
    .prepare(
      `INSERT OR IGNORE INTO watchlists (id, user_id, name, alert_email, slack_webhook_url, created_at, updated_at)
       VALUES (?, ?, ?, NULL, NULL, ?, ?)`,
    )
    .bind(id, userId, DEFAULT_WATCHLIST_NAME, nowIso, nowIso)
    .run();

  const created = await db
    .prepare(
      `SELECT id, user_id, name, alert_email, slack_webhook_url, created_at, updated_at
       FROM watchlists
       WHERE id = ?`,
    )
    .bind(id)
    .first<WatchlistRecord>();

  if (!created) {
    throw new Error("Failed to load default watchlist after creation");
  }
  return created;
}

/**
 * Fetches a user's default watchlist together with its watched tool domains,
 * or null if the user has no watchlist yet.
 */
export async function getWatchlistWithItems(
  db: D1Database,
  userId: string,
): Promise<WatchlistWithItems | null> {
  const watchlist = await db
    .prepare(
      `SELECT id, user_id, name, alert_email, slack_webhook_url, created_at, updated_at
       FROM watchlists
       WHERE user_id = ?
       ORDER BY created_at ASC
       LIMIT 1`,
    )
    .bind(userId)
    .first<WatchlistRecord>();

  if (!watchlist) return null;

  const itemsRes = await db
    .prepare(
      `SELECT watchlist_id, tool_domain, added_at
       FROM watchlist_items
       WHERE watchlist_id = ?
       ORDER BY added_at ASC, tool_domain ASC`,
    )
    .bind(watchlist.id)
    .all<WatchlistItemRecord>();

  return {
    watchlist,
    items: itemsRes.results ?? [],
  };
}

/**
 * Adds a tool domain to the user's default watchlist, enforcing plan limits atomically.
 * Uses a single conditional `INSERT OR IGNORE ... SELECT ... WHERE COUNT(*) < limit`
 * to prevent TOCTOU plan-limit bypasses under concurrent requests.
 * Idempotent: re-adding an already-watched domain succeeds without consuming an extra slot.
 */
export async function addWatchlistTool(
  db: D1Database,
  user: Pick<UserRecord, "id" | "plan" | "subscription_status">,
  rawDomain: string,
  now: Date = new Date(),
): Promise<AddWatchlistToolResult> {
  const limit = effectiveToolLimit(user);
  const watchlist = await getOrCreateDefaultWatchlist(db, user.id, now);

  const readCount = async (): Promise<number> => {
    const row = await db
      .prepare("SELECT COUNT(*) AS cnt FROM watchlist_items WHERE watchlist_id = ?")
      .bind(watchlist.id)
      .first<{ cnt: number }>();
    return Number(row?.cnt ?? 0);
  };

  const domain = normalizeWatchlistDomain(rawDomain);
  if (!domain) {
    return { ok: false, error: "invalid_domain", count: await readCount(), limit };
  }

  const nowIso = now.toISOString();
  const insertRes = await db
    .prepare(
      `INSERT OR IGNORE INTO watchlist_items (watchlist_id, tool_domain, added_at)
       SELECT ?, ?, ?
       WHERE (SELECT COUNT(*) FROM watchlist_items WHERE watchlist_id = ?) < ?`,
    )
    .bind(watchlist.id, domain, nowIso, watchlist.id, limit)
    .run();

  const freshCount = await readCount();
  if ((insertRes.meta?.changes ?? 0) === 1) {
    return { ok: true, domain, count: freshCount, limit };
  }

  const existingItem = await db
    .prepare("SELECT tool_domain FROM watchlist_items WHERE watchlist_id = ? AND tool_domain = ?")
    .bind(watchlist.id, domain)
    .first<{ tool_domain: string }>();

  if (existingItem) {
    return { ok: true, domain, count: freshCount, limit };
  }

  return { ok: false, error: "limit_reached", count: freshCount, limit };
}

/**
 * Removes a tool domain from the user's default watchlist.
 */
export async function removeWatchlistTool(
  db: D1Database,
  userId: string,
  rawDomain: string,
): Promise<{ removed: boolean; domain: string | null }> {
  const domain = normalizeWatchlistDomain(rawDomain);
  if (!domain) return { removed: false, domain: null };

  const watchlist = await db
    .prepare("SELECT id FROM watchlists WHERE user_id = ? ORDER BY created_at ASC LIMIT 1")
    .bind(userId)
    .first<{ id: string }>();

  if (!watchlist) return { removed: false, domain };

  const res = await db
    .prepare("DELETE FROM watchlist_items WHERE watchlist_id = ? AND tool_domain = ?")
    .bind(watchlist.id, domain)
    .run();

  return { removed: (res.meta?.changes ?? 0) > 0, domain };
}

/**
 * Updates alert destinations (alert_email and/or slack_webhook_url) on the user's default watchlist.
 * Passing `null` or `""` clears a destination; omitting a field leaves it unchanged.
 */
export async function updateWatchlistAlerts(
  db: D1Database,
  userId: string,
  alerts: { alertEmail?: string | null; slackWebhookUrl?: string | null },
  now: Date = new Date(),
): Promise<UpdateWatchlistAlertsResult> {
  let nextEmail: string | null | undefined;
  if (alerts.alertEmail !== undefined) {
    if (alerts.alertEmail === null || alerts.alertEmail.trim() === "") {
      nextEmail = null;
    } else {
      const normalized = normalizeEmail(alerts.alertEmail);
      if (!normalized) return { ok: false, error: "invalid_email" };
      nextEmail = normalized;
    }
  }

  let nextSlack: string | null | undefined;
  if (alerts.slackWebhookUrl !== undefined) {
    if (alerts.slackWebhookUrl === null || alerts.slackWebhookUrl.trim() === "") {
      nextSlack = null;
    } else {
      const validated = validateSlackWebhookUrl(alerts.slackWebhookUrl);
      if (!validated) return { ok: false, error: "invalid_slack_webhook" };
      nextSlack = validated;
    }
  }

  const watchlist = await getOrCreateDefaultWatchlist(db, userId, now);
  const finalEmail = nextEmail !== undefined ? nextEmail : watchlist.alert_email;
  const finalSlack = nextSlack !== undefined ? nextSlack : watchlist.slack_webhook_url;
  const nowIso = now.toISOString();

  await db
    .prepare("UPDATE watchlists SET alert_email = ?, slack_webhook_url = ?, updated_at = ? WHERE id = ?")
    .bind(finalEmail, finalSlack, nowIso, watchlist.id)
    .run();

  return {
    ok: true,
    watchlist: {
      ...watchlist,
      alert_email: finalEmail,
      slack_webhook_url: finalSlack,
      updated_at: nowIso,
    },
  };
}

import type { Env } from "./index";
import { normalizeEmail, planLimits, requireCustomerSession } from "./customerAuth";
import { sanitizeDomain } from "./billing";

interface WatchlistRow {
  id: number;
  name: string;
  alert_email: string | null;
  slack_webhook_url: string | null;
  created_at: string;
  updated_at: string;
}

interface WatchlistItemRow {
  id: number;
  watchlist_id: number;
  domain: string;
  custom_policy_url: string | null;
  added_at: string;
  tool_name: string | null;
  compliance_status: string | null;
  last_checked_at: string | null;
}

const SLACK_WEBHOOK_PATH_RE = /^\/services\/[A-Za-z0-9_-]{8,}\/[A-Za-z0-9_-]{8,}\/[A-Za-z0-9_-]{16,}$/;

export function validateSlackWebhookUrl(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const trimmed = raw.trim();
  if (trimmed.length === 0 || trimmed.length > 500) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "https:") return null;
    if (parsed.hostname !== "hooks.slack.com") return null;
    if (parsed.port !== "") return null;
    if (parsed.username || parsed.password) return null;
    if (parsed.search || parsed.hash) return null;
    if (!SLACK_WEBHOOK_PATH_RE.test(parsed.pathname)) return null;
    return parsed.href;
  } catch {
    return null;
  }
}

function validateHttpsUrl(raw: unknown, prefix = "https://"): string | null {
  if (typeof raw !== "string") return null;
  const trimmed = raw.trim();
  if (!trimmed.startsWith(prefix) || trimmed.length > 500) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "https:") return null;
    return parsed.href;
  } catch {
    return null;
  }
}

export async function handleListWatchlists(request: Request, env: Env): Promise<Response> {
  const session = await requireCustomerSession(request, env);
  if (!session) return Response.json({ error: "unauthorized" }, { status: 401 });

  const { user } = session;
  const limits = planLimits(user.plan, user.subscription_status);

  const wlRes = await env.DB.prepare(
    `SELECT id, name, alert_email, slack_webhook_url, created_at, updated_at
       FROM watchlists
      WHERE user_id = ?
      ORDER BY id ASC`,
  )
    .bind(user.id)
    .all<WatchlistRow>();

  const itemsRes = await env.DB.prepare(
    `SELECT wi.id, wi.watchlist_id, wi.domain, wi.custom_policy_url, wi.added_at,
            t.name AS tool_name, t.compliance_status, t.last_checked_at
       FROM watchlist_items wi
       JOIN watchlists w ON w.id = wi.watchlist_id
       LEFT JOIN tools t ON t.domain = wi.domain
      WHERE w.user_id = ?
      ORDER BY wi.added_at DESC`,
  )
    .bind(user.id)
    .all<WatchlistItemRow>();

  const itemsByList = new Map<number, WatchlistItemRow[]>();
  for (const item of itemsRes.results) {
    const arr = itemsByList.get(item.watchlist_id) ?? [];
    arr.push(item);
    itemsByList.set(item.watchlist_id, arr);
  }

  return Response.json({
    ok: true,
    plan: user.plan,
    subscription_status: user.subscription_status,
    limits,
    total_tools: itemsRes.results.length,
    watchlists: wlRes.results.map((w) => ({
      ...w,
      items: itemsByList.get(w.id) ?? [],
    })),
  });
}

export async function handleCreateWatchlist(request: Request, env: Env): Promise<Response> {
  const session = await requireCustomerSession(request, env);
  if (!session) return Response.json({ error: "unauthorized" }, { status: 401 });

  const { user } = session;
  const limits = planLimits(user.plan, user.subscription_status);
  if (!limits.monitoringActive) {
    return Response.json({ error: "subscription_required" }, { status: 403 });
  }

  let body: { name?: unknown; alert_email?: unknown; slack_webhook_url?: unknown };
  try {
    body = (await request.json()) as { name?: unknown; alert_email?: unknown; slack_webhook_url?: unknown };
  } catch {
    return Response.json({ error: "invalid_json" }, { status: 400 });
  }

  const name = typeof body.name === "string" ? body.name.trim() : "";
  if (name.length < 1 || name.length > 120) {
    return Response.json({ error: "invalid_name" }, { status: 400 });
  }

  const alertEmail = body.alert_email === undefined || body.alert_email === null
    ? user.email
    : normalizeEmail(body.alert_email);
  if (!alertEmail) {
    return Response.json({ error: "invalid_alert_email" }, { status: 400 });
  }

  let slackWebhookUrl: string | null = null;
  if (body.slack_webhook_url !== undefined && body.slack_webhook_url !== null && body.slack_webhook_url !== "") {
    if (!limits.slackAlerts) {
      return Response.json({ error: "slack_alerts_not_in_plan" }, { status: 403 });
    }
    slackWebhookUrl = validateSlackWebhookUrl(body.slack_webhook_url);
    if (!slackWebhookUrl) {
      return Response.json({ error: "invalid_slack_webhook_url" }, { status: 400 });
    }
  }

  const created = await env.DB.prepare(
    `INSERT INTO watchlists (user_id, name, alert_email, slack_webhook_url)
     SELECT ?, ?, ?, ?
      WHERE (SELECT COUNT(*) FROM watchlists WHERE user_id = ?) < ?
     RETURNING id, name, alert_email, slack_webhook_url, created_at, updated_at`,
  )
    .bind(user.id, name, alertEmail, slackWebhookUrl, user.id, limits.maxWatchlists)
    .first<WatchlistRow>();

  if (!created) {
    return Response.json(
      { error: "watchlist_limit_reached", max_watchlists: limits.maxWatchlists },
      { status: 403 },
    );
  }

  return Response.json({ ok: true, watchlist: created }, { status: 201 });
}

export async function handleUpdateWatchlist(
  request: Request,
  env: Env,
  watchlistId: number,
): Promise<Response> {
  const session = await requireCustomerSession(request, env);
  if (!session) return Response.json({ error: "unauthorized" }, { status: 401 });

  const { user } = session;
  const limits = planLimits(user.plan, user.subscription_status);

  const owned = await env.DB.prepare(
    "SELECT id, name, alert_email, slack_webhook_url FROM watchlists WHERE id = ? AND user_id = ?",
  )
    .bind(watchlistId, user.id)
    .first<WatchlistRow>();
  if (!owned) return Response.json({ error: "not_found" }, { status: 404 });

  let body: { name?: unknown; alert_email?: unknown; slack_webhook_url?: unknown };
  try {
    body = (await request.json()) as { name?: unknown; alert_email?: unknown; slack_webhook_url?: unknown };
  } catch {
    return Response.json({ error: "invalid_json" }, { status: 400 });
  }

  let nextName = owned.name;
  if (body.name !== undefined) {
    const trimmed = typeof body.name === "string" ? body.name.trim() : "";
    if (trimmed.length < 1 || trimmed.length > 120) {
      return Response.json({ error: "invalid_name" }, { status: 400 });
    }
    nextName = trimmed;
  }

  let nextEmail = owned.alert_email;
  if (body.alert_email !== undefined) {
    if (body.alert_email === null || body.alert_email === "") {
      nextEmail = null;
    } else {
      const normalized = normalizeEmail(body.alert_email);
      if (!normalized) return Response.json({ error: "invalid_alert_email" }, { status: 400 });
      nextEmail = normalized;
    }
  }

  let nextSlack = owned.slack_webhook_url;
  if (body.slack_webhook_url !== undefined) {
    if (body.slack_webhook_url === null || body.slack_webhook_url === "") {
      nextSlack = null;
    } else {
      if (!limits.slackAlerts) {
        return Response.json({ error: "slack_alerts_not_in_plan" }, { status: 403 });
      }
      const validUrl = validateSlackWebhookUrl(body.slack_webhook_url);
      if (!validUrl) return Response.json({ error: "invalid_slack_webhook_url" }, { status: 400 });
      nextSlack = validUrl;
    }
  }

  const updated = await env.DB.prepare(
    `UPDATE watchlists
        SET name = ?, alert_email = ?, slack_webhook_url = ?, updated_at = ?
      WHERE id = ? AND user_id = ?
      RETURNING id, name, alert_email, slack_webhook_url, created_at, updated_at`,
  )
    .bind(nextName, nextEmail, nextSlack, new Date().toISOString(), watchlistId, user.id)
    .first<WatchlistRow>();

  return Response.json({ ok: true, watchlist: updated });
}

export async function handleAddWatchlistItem(
  request: Request,
  env: Env,
  watchlistId: number,
): Promise<Response> {
  const session = await requireCustomerSession(request, env);
  if (!session) return Response.json({ error: "unauthorized" }, { status: 401 });

  const { user } = session;
  const limits = planLimits(user.plan, user.subscription_status);
  if (!limits.monitoringActive) {
    return Response.json({ error: "subscription_required" }, { status: 403 });
  }

  const owned = await env.DB.prepare("SELECT id FROM watchlists WHERE id = ? AND user_id = ?")
    .bind(watchlistId, user.id)
    .first<{ id: number }>();
  if (!owned) return Response.json({ error: "not_found" }, { status: 404 });

  let body: { domain?: unknown; custom_policy_url?: unknown };
  try {
    body = (await request.json()) as { domain?: unknown; custom_policy_url?: unknown };
  } catch {
    return Response.json({ error: "invalid_json" }, { status: 400 });
  }

  const domain = sanitizeDomain(body.domain);
  if (!domain) {
    return Response.json({ error: "invalid_domain" }, { status: 400 });
  }

  let customPolicyUrl: string | null = null;
  if (body.custom_policy_url !== undefined && body.custom_policy_url !== null && body.custom_policy_url !== "") {
    if (!limits.customPolicyUrls) {
      return Response.json({ error: "pro_plan_required" }, { status: 403 });
    }
    customPolicyUrl = validateHttpsUrl(body.custom_policy_url, "https://");
    if (!customPolicyUrl) {
      return Response.json({ error: "invalid_custom_policy_url" }, { status: 400 });
    }
  }

  // Atomically enforce the user's maxTools cap and ignore concurrent duplicates.
  const inserted = await env.DB.prepare(
    `INSERT OR IGNORE INTO watchlist_items (watchlist_id, domain, custom_policy_url)
     SELECT ?, ?, ?
      WHERE (
        SELECT COUNT(*)
          FROM watchlist_items wi
          JOIN watchlists w ON w.id = wi.watchlist_id
         WHERE w.user_id = ?
      ) < ?
     RETURNING id, watchlist_id, domain, custom_policy_url, added_at`,
  )
    .bind(watchlistId, domain, customPolicyUrl, user.id, limits.maxTools)
    .first<{ id: number; watchlist_id: number; domain: string; custom_policy_url: string | null; added_at: string }>();

  if (inserted) {
    return Response.json({ ok: true, item: inserted }, { status: 201 });
  }

  const existingItem = await env.DB.prepare(
    "SELECT id, watchlist_id, domain, custom_policy_url, added_at FROM watchlist_items WHERE watchlist_id = ? AND domain = ?",
  )
    .bind(watchlistId, domain)
    .first<{ id: number; watchlist_id: number; domain: string; custom_policy_url: string | null; added_at: string }>();

  if (existingItem) {
    return Response.json({ ok: true, item: existingItem, already_exists: true });
  }

  return Response.json(
    { error: "plan_limit_reached", max_tools: limits.maxTools },
    { status: 403 },
  );
}

export async function handleRemoveWatchlistItem(
  request: Request,
  env: Env,
  watchlistId: number,
  rawDomain: string,
): Promise<Response> {
  const session = await requireCustomerSession(request, env);
  if (!session) return Response.json({ error: "unauthorized" }, { status: 401 });

  const owned = await env.DB.prepare("SELECT id FROM watchlists WHERE id = ? AND user_id = ?")
    .bind(watchlistId, session.user.id)
    .first<{ id: number }>();
  if (!owned) return Response.json({ error: "not_found" }, { status: 404 });

  const domain = sanitizeDomain(decodeURIComponent(rawDomain));
  if (!domain) return Response.json({ error: "invalid_domain" }, { status: 400 });

  const del = await env.DB.prepare(
    "DELETE FROM watchlist_items WHERE watchlist_id = ? AND domain = ?",
  )
    .bind(watchlistId, domain)
    .run();

  if ((del.meta?.changes ?? 0) === 0) {
    return Response.json({ error: "not_found" }, { status: 404 });
  }

  return Response.json({ ok: true, removed: domain });
}

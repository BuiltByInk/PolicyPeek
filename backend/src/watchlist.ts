import type { Env } from "./index";
import { generateRandomToken, normalizeEmail, planLimits, requireCustomerSession, type PlanLimits } from "./customerAuth";
import { sanitizeDomain } from "./billing";
import {
  TEST_SUBJECT,
  WEBHOOK_NAMES,
  WEBHOOK_TYPES,
  isPublicWebhookUrl,
  sendWebhook,
  validateWebhookUrl,
  webhookTarget,
  type WebhookColumns,
} from "./webhooks";

interface WatchlistRow extends WebhookColumns {
  id: number;
  name: string;
  alert_email: string | null;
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

/** What the owner sees. The signing secret is never included, only whether there is one. */
function toPublic(w: WatchlistRow) {
  const target = webhookTarget(w);
  return {
    id: w.id,
    name: w.name,
    alert_email: w.alert_email,
    slack_webhook_url: w.slack_webhook_url,
    webhook_type: target?.type ?? null,
    webhook_url: target?.url ?? null,
    webhook_has_secret: Boolean(target?.secret),
    created_at: w.created_at,
    updated_at: w.updated_at,
  };
}

const SECRET_START = "ppwh_";
/** At most one test alert per account in this time, whichever watchlist it is for. */
const TEST_INTERVAL_SECONDS = 30;
const NO_WEBHOOK: WebhookColumns = { slack_webhook_url: null, webhook_type: null, webhook_url: null, webhook_secret: null };

interface WebhookInput {
  slack_webhook_url?: unknown;
  webhook_type?: unknown;
  webhook_url?: unknown;
  /** "generate" makes a new signing secret (generic webhooks only), "remove" stops signing. */
  webhook_secret_action?: unknown;
}

const URL_HELP: Record<(typeof WEBHOOK_TYPES)[number], string> = {
  slack: "Paste the Slack Incoming Webhook address. It starts with https://hooks.slack.com/services/.",
  teams: "Paste the address from a Teams Workflow. Old Office 365 connector addresses (webhook.office.com) no longer work.",
  discord: "Paste the Discord webhook address. It starts with https://discord.com/api/webhooks/.",
  generic: "Use an https:// address on a public server, without a port number, username or #.",
};

/**
 * The webhook settings after this request, or an error response. `slack_webhook_url` on its
 * own is the older form: it still works, and clearing it leaves another channel alone.
 */
async function nextWebhook(
  body: WebhookInput,
  current: WebhookColumns,
  limits: PlanLimits,
): Promise<{ next: WebhookColumns; newSecret: string | null } | Response> {
  let next: WebhookColumns = { ...current };

  if (body.webhook_type !== undefined || body.webhook_url !== undefined) {
    if (body.webhook_type === null || body.webhook_url === null || body.webhook_url === "") {
      next = NO_WEBHOOK;
    } else {
      const type = WEBHOOK_TYPES.find((t) => t === body.webhook_type);
      if (!type) return Response.json({ error: "invalid_webhook_type", message: `Use one of: ${WEBHOOK_TYPES.join(", ")}.` }, { status: 400 });
      const url = validateWebhookUrl(type, body.webhook_url);
      const saved = webhookTarget(current);
      // An unchanged webhook isn't checked again here, so other settings can always be saved.
      if (!url || saved?.type !== type || saved.url !== url) {
        if (!limits.slackAlerts) return Response.json({ error: "webhook_alerts_not_in_plan" }, { status: 403 });
        if (!url || !(await isPublicWebhookUrl(url))) {
          return Response.json({ error: "invalid_webhook_url", message: URL_HELP[type] }, { status: 400 });
        }
        next = type === "slack"
          ? { ...NO_WEBHOOK, webhook_type: type, slack_webhook_url: url }
          : { ...NO_WEBHOOK, webhook_type: type, webhook_url: url, webhook_secret: type === "generic" ? current.webhook_secret : null };
      }
    }
  } else if (body.slack_webhook_url === null || body.slack_webhook_url === "") {
    next = { ...current, slack_webhook_url: null };
  } else if (body.slack_webhook_url !== undefined) {
    if (!limits.slackAlerts) return Response.json({ error: "slack_alerts_not_in_plan" }, { status: 403 });
    const url = validateWebhookUrl("slack", body.slack_webhook_url);
    if (!url) return Response.json({ error: "invalid_slack_webhook_url" }, { status: 400 });
    next = { ...NO_WEBHOOK, webhook_type: "slack", slack_webhook_url: url };
  }

  let newSecret: string | null = null;
  if (body.webhook_secret_action === "remove") {
    next = { ...next, webhook_secret: null };
  } else if (body.webhook_secret_action === "generate") {
    if (!limits.slackAlerts) return Response.json({ error: "webhook_alerts_not_in_plan" }, { status: 403 });
    if (webhookTarget(next)?.type !== "generic") {
      return Response.json({ error: "signing_needs_generic_webhook", message: "Only a generic webhook can have a signing secret." }, { status: 400 });
    }
    newSecret = SECRET_START + generateRandomToken(32);
    next = { ...next, webhook_secret: newSecret };
  } else if (body.webhook_secret_action !== undefined && body.webhook_secret_action !== null) {
    return Response.json({ error: "invalid_webhook_secret_action" }, { status: 400 });
  }
  return { next, newSecret };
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
    `SELECT id, name, alert_email, slack_webhook_url, webhook_type, webhook_url, webhook_secret, created_at, updated_at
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
      ...toPublic(w),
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

  let body: { name?: unknown; alert_email?: unknown } & WebhookInput;
  try {
    body = (await request.json()) as typeof body;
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

  const webhook = await nextWebhook(body, NO_WEBHOOK, limits);
  if (webhook instanceof Response) return webhook;
  const { next, newSecret } = webhook;

  const created = await env.DB.prepare(
    `INSERT INTO watchlists (user_id, name, alert_email, slack_webhook_url, webhook_type, webhook_url, webhook_secret)
     SELECT ?, ?, ?, ?, ?, ?, ?
      WHERE (SELECT COUNT(*) FROM watchlists WHERE user_id = ?) < ?
     RETURNING id, name, alert_email, slack_webhook_url, webhook_type, webhook_url, webhook_secret, created_at, updated_at`,
  )
    .bind(user.id, name, alertEmail, next.slack_webhook_url, next.webhook_type, next.webhook_url, next.webhook_secret, user.id, limits.maxWatchlists)
    .first<WatchlistRow>();

  if (!created) {
    return Response.json(
      { error: "watchlist_limit_reached", max_watchlists: limits.maxWatchlists },
      { status: 403 },
    );
  }

  return Response.json({ ok: true, watchlist: toPublic(created), ...(newSecret ? { webhook_secret: newSecret } : {}) }, { status: 201 });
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
    "SELECT id, name, alert_email, slack_webhook_url, webhook_type, webhook_url, webhook_secret FROM watchlists WHERE id = ? AND user_id = ?",
  )
    .bind(watchlistId, user.id)
    .first<WatchlistRow>();
  if (!owned) return Response.json({ error: "not_found" }, { status: 404 });

  let body: { name?: unknown; alert_email?: unknown } & WebhookInput;
  try {
    body = (await request.json()) as typeof body;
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

  const webhook = await nextWebhook(body, owned, limits);
  if (webhook instanceof Response) return webhook;
  const { next, newSecret } = webhook;

  const updated = await env.DB.prepare(
    `UPDATE watchlists
        SET name = ?, alert_email = ?, slack_webhook_url = ?, webhook_type = ?, webhook_url = ?, webhook_secret = ?, updated_at = ?
      WHERE id = ? AND user_id = ?
      RETURNING id, name, alert_email, slack_webhook_url, webhook_type, webhook_url, webhook_secret, created_at, updated_at`,
  )
    .bind(nextName, nextEmail, next.slack_webhook_url, next.webhook_type, next.webhook_url, next.webhook_secret, new Date().toISOString(), watchlistId, user.id)
    .first<WatchlistRow>();

  if (!updated) return Response.json({ error: "not_found" }, { status: 404 });
  // The only time the secret is shown.
  return Response.json({ ok: true, watchlist: toPublic(updated), ...(newSecret ? { webhook_secret: newSecret } : {}) });
}

/** Sends a fixed test message to the saved webhook. Nothing in the request is used except the watchlist id. */
export async function handleTestWebhook(request: Request, env: Env, watchlistId: number): Promise<Response> {
  const session = await requireCustomerSession(request, env);
  if (!session) return Response.json({ error: "unauthorized" }, { status: 401 });
  const { user } = session;

  const owned = await env.DB.prepare(
    "SELECT id, name, slack_webhook_url, webhook_type, webhook_url, webhook_secret FROM watchlists WHERE id = ? AND user_id = ?",
  )
    .bind(watchlistId, user.id)
    .first<WatchlistRow>();
  if (!owned) return Response.json({ error: "not_found" }, { status: 404 });
  if (!planLimits(user.plan, user.subscription_status).slackAlerts) {
    return Response.json({ error: "webhook_alerts_not_in_plan", message: "Webhook alerts need an active plan." }, { status: 403 });
  }
  const target = webhookTarget(owned);
  if (!target) return Response.json({ error: "no_webhook", message: "Save a webhook first." }, { status: 400 });

  // The check and the update are one statement, so parallel requests can't both pass.
  const now = new Date();
  const claimed = await env.DB.prepare(
    `UPDATE watchlists
        SET webhook_tested_at = ?
      WHERE id = ? AND user_id = ?
        AND NOT EXISTS (SELECT 1 FROM watchlists w WHERE w.user_id = ? AND w.webhook_tested_at > ?)`,
  )
    .bind(now.toISOString(), watchlistId, user.id, user.id, new Date(now.getTime() - TEST_INTERVAL_SECONDS * 1000).toISOString())
    .run();
  if ((claimed.meta?.changes ?? 0) !== 1) {
    return Response.json(
      { error: "rate_limited", message: `You can send one test every ${TEST_INTERVAL_SECONDS} seconds. Wait a moment and try again.` },
      { status: 429, headers: { "Retry-After": String(TEST_INTERVAL_SECONDS) } },
    );
  }

  const res = await sendWebhook(target, {
    event: "test",
    id: `${owned.id}:test:${now.getTime()}`,
    subject: TEST_SUBJECT,
    watchlist: { id: owned.id, name: owned.name },
    baseUrl: (env.APP_BASE_URL || "https://getpolicypeek.com").replace(/\/+$/, ""),
  });
  if (!res.ok) return Response.json({ error: "webhook_test_failed", message: `The test was not accepted. ${res.error}.` }, { status: 502 });
  return Response.json({ ok: true, message: `Test sent. Check ${target.type === "generic" ? "your server" : WEBHOOK_NAMES[target.type]}.` });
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

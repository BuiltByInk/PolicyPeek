import type { Env } from "./index";
import { getClientIp, isActivePro, sha256Hex } from "./auth";

export type PlanTier = "free" | "starter" | "pro";
export type SubscriptionStatus =
  | "none"
  | "trialing"
  | "active"
  | "past_due"
  | "canceled"
  | "unpaid"
  | "incomplete"
  | "incomplete_expired"
  | "paused";

export interface CustomerUser {
  id: number;
  email: string;
  stripe_customer_id: string | null;
  plan: PlanTier;
  subscription_status: SubscriptionStatus;
  stripe_subscription_id: string | null;
  current_period_end: string | null;
}

export interface PlanLimits {
  monitoringActive: boolean;
  maxTools: number;
  maxWatchlists: number;
  customPolicyUrls: boolean;
  slackAlerts: boolean;
  apiKeys: boolean;
}

const MAGIC_LINK_TTL_MS = 15 * 60 * 1000; // 15 minutes
const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000; // 30 days
const SESSION_COOKIE_NAME = "pp_session";
const MAX_ACTIVE_MAGIC_LINKS_PER_EMAIL = 3;
const MAGIC_LINK_IP_WINDOW_MS = 15 * 60 * 1000; // 15 minutes
const MAX_MAGIC_LINKS_PER_IP = 10;
const MAX_IP_BUCKETS = 5000;
const magicLinkIpBuckets = new Map<string, number[]>();
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function resetMagicLinkIpRateLimitForTests(): void {
  magicLinkIpBuckets.clear();
}

function checkAndRecordMagicLinkIp(ip: string, nowMs = Date.now()): boolean {
  const cutoff = nowMs - MAGIC_LINK_IP_WINDOW_MS;
  if (magicLinkIpBuckets.size >= MAX_IP_BUCKETS) {
    for (const [key, timestamps] of magicLinkIpBuckets) {
      const fresh = timestamps.filter((ts) => ts > cutoff);
      if (fresh.length === 0) {
        magicLinkIpBuckets.delete(key);
      } else {
        magicLinkIpBuckets.set(key, fresh);
      }
    }
  }
  const existing = magicLinkIpBuckets.get(ip) ?? [];
  const recent = existing.filter((ts) => ts > cutoff);
  if (recent.length >= MAX_MAGIC_LINKS_PER_IP) {
    magicLinkIpBuckets.set(ip, recent);
    return false;
  }
  recent.push(nowMs);
  magicLinkIpBuckets.set(ip, recent);
  return true;
}

export function normalizeEmail(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const email = raw.trim().toLowerCase();
  if (email.length < 5 || email.length > 254) return null;
  if (!EMAIL_RE.test(email)) return null;
  return email;
}

export function planLimits(plan: PlanTier, status: SubscriptionStatus): PlanLimits {
  const active = status === "active" || status === "trialing";
  if (isActivePro(plan, status)) {
    return {
      monitoringActive: true,
      maxTools: 75,
      maxWatchlists: 25,
      customPolicyUrls: true,
      slackAlerts: true,
      apiKeys: true,
    };
  }
  if (active && plan === "starter") {
    return {
      monitoringActive: true,
      maxTools: 15,
      maxWatchlists: 1,
      customPolicyUrls: false,
      slackAlerts: true,
      apiKeys: false,
    };
  }
  return {
    monitoringActive: false,
    maxTools: 0,
    maxWatchlists: 1,
    customPolicyUrls: false,
    slackAlerts: false,
    apiKeys: false,
  };
}

export function generateRandomToken(byteLength = 32): string {
  const bytes = new Uint8Array(byteLength);
  crypto.getRandomValues(bytes);
  let binary = "";
  for (const b of bytes) binary += String.fromCharCode(b);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function parseSessionToken(request: Request): string | null {
  const authHeader = request.headers.get("Authorization");
  if (authHeader) {
    const m = /^Bearer\s+([A-Za-z0-9_-]{20,200})$/.exec(authHeader.trim());
    if (m) return m[1];
  }
  const cookieHeader = request.headers.get("Cookie");
  if (cookieHeader) {
    for (const part of cookieHeader.split(";")) {
      const idx = part.indexOf("=");
      if (idx < 0) continue;
      const name = part.slice(0, idx).trim();
      const val = part.slice(idx + 1).trim();
      if (name === SESSION_COOKIE_NAME && /^[A-Za-z0-9_-]{20,200}$/.test(val)) {
        return val;
      }
    }
  }
  return null;
}

function buildSessionCookie(token: string, maxAgeSeconds: number): string {
  return `${SESSION_COOKIE_NAME}=${token}; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=${maxAgeSeconds}`;
}

export async function requireCustomerSession(
  request: Request,
  env: Env,
): Promise<{ user: CustomerUser; sessionTokenHash: string } | null> {
  const rawToken = parseSessionToken(request);
  if (!rawToken) return null;
  const tokenHash = await sha256Hex(rawToken);
  const nowIso = new Date().toISOString();

  const row = await env.DB.prepare(
    `SELECT u.id, u.email, u.stripe_customer_id, u.plan, u.subscription_status,
            u.stripe_subscription_id, u.current_period_end
       FROM sessions s
       JOIN users u ON u.id = s.user_id
      WHERE s.token_hash = ?
        AND s.revoked_at IS NULL
        AND s.expires_at > ?`,
  )
    .bind(tokenHash, nowIso)
    .first<CustomerUser>();

  if (!row) return null;
  return { user: row, sessionTokenHash: tokenHash };
}

export async function ensureUserAndDefaultWatchlist(env: Env, email: string): Promise<CustomerUser> {
  await env.DB.prepare("INSERT OR IGNORE INTO users (email) VALUES (?)").bind(email).run();
  const user = await env.DB.prepare(
    `SELECT id, email, stripe_customer_id, plan, subscription_status,
            stripe_subscription_id, current_period_end
       FROM users
      WHERE email = ?`,
  )
    .bind(email)
    .first<CustomerUser>();
  if (!user) throw new Error("Failed to load user after upsert");

  const existing = await env.DB.prepare("SELECT id FROM watchlists WHERE user_id = ? LIMIT 1")
    .bind(user.id)
    .first<{ id: number }>();
  if (!existing) {
    await env.DB.prepare("INSERT INTO watchlists (user_id, name, alert_email) VALUES (?, ?, ?)")
      .bind(user.id, "Primary AI Stack", email)
      .run();
  }
  return user;
}

async function sendMagicLinkEmail(env: Env, email: string, verifyUrl: string): Promise<boolean> {
  if (!env.RESEND_API_KEY) return false;
  const from = env.EMAIL_FROM || "PolicyPeek <privacy@mail.getpolicypeek.com>";
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${env.RESEND_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from,
      to: [email],
      subject: "Your PolicyPeek sign-in link",
      text: [
        "Sign in to your PolicyPeek Watchlist:",
        "",
        verifyUrl,
        "",
        "This link expires in 15 minutes and can only be used once.",
        "If you did not request this email, you can safely ignore it.",
      ].join("\n"),
    }),
  });
  return res.ok;
}

export async function handleRequestMagicLink(request: Request, env: Env): Promise<Response> {
  if (!checkAndRecordMagicLinkIp(getClientIp(request))) {
    return Response.json(
      { error: "rate_limited", message: "Too many sign-in requests from this network. Please wait 15 minutes." },
      { status: 429 },
    );
  }

  let body: { email?: unknown; next?: unknown };
  try {
    body = (await request.json()) as { email?: unknown; next?: unknown };
  } catch {
    return Response.json({ error: "invalid_json" }, { status: 400 });
  }

  const email = normalizeEmail(body.email);
  if (!email) {
    return Response.json({ error: "invalid_email" }, { status: 400 });
  }

  if (!env.RESEND_API_KEY) {
    return Response.json({ error: "email_not_configured" }, { status: 503 });
  }

  const nowIso = new Date().toISOString();
  const activeCountRow = await env.DB.prepare(
    `SELECT COUNT(*) AS cnt
       FROM magic_link_tokens
      WHERE email = ?
        AND used_at IS NULL
        AND expires_at > ?`,
  )
    .bind(email, nowIso)
    .first<{ cnt: number }>();

  if ((activeCountRow?.cnt ?? 0) >= MAX_ACTIVE_MAGIC_LINKS_PER_EMAIL) {
    return Response.json(
      { error: "rate_limited", message: "Too many sign-in links requested. Please check your inbox or wait 15 minutes." },
      { status: 429 },
    );
  }

  const rawToken = generateRandomToken(32);
  const tokenHash = await sha256Hex(rawToken);
  const expiresAt = new Date(Date.now() + MAGIC_LINK_TTL_MS).toISOString();

  await env.DB.prepare(
    `INSERT INTO magic_link_tokens (email, token_hash, expires_at)
     VALUES (?, ?, ?)`,
  )
    .bind(email, tokenHash, expiresAt)
    .run();

  const appBase = (env.APP_BASE_URL || "https://getpolicypeek.com").replace(/\/+$/, "");
  const safeNext =
    typeof body.next === "string" && /^\/[A-Za-z0-9/_-]*$/.test(body.next) ? body.next : "/pricing/";
  const verifyUrl = `${appBase}${safeNext}?token=${encodeURIComponent(rawToken)}`;

  const sent = await sendMagicLinkEmail(env, email, verifyUrl);
  if (!sent) {
    return Response.json({ error: "email_delivery_failed" }, { status: 502 });
  }

  return Response.json({
    ok: true,
    message: "Sign-in link sent. Check your inbox — it expires in 15 minutes.",
  });
}

export async function handleVerifyMagicLink(request: Request, env: Env): Promise<Response> {
  let body: { token?: unknown };
  try {
    body = (await request.json()) as { token?: unknown };
  } catch {
    return Response.json({ error: "invalid_json" }, { status: 400 });
  }

  if (typeof body.token !== "string" || body.token.length < 20 || body.token.length > 200) {
    return Response.json({ error: "invalid_token" }, { status: 400 });
  }

  const tokenHash = await sha256Hex(body.token);
  const nowIso = new Date().toISOString();

  // Atomically consume the single-use token so concurrent replays fail.
  const consumed = await env.DB.prepare(
    `UPDATE magic_link_tokens
        SET used_at = ?
      WHERE token_hash = ?
        AND used_at IS NULL
        AND expires_at > ?
      RETURNING email`,
  )
    .bind(nowIso, tokenHash, nowIso)
    .first<{ email: string }>();

  if (!consumed) {
    return Response.json({ error: "token_invalid_or_expired" }, { status: 401 });
  }

  const user = await ensureUserAndDefaultWatchlist(env, consumed.email);
  const sessionToken = generateRandomToken(32);
  const sessionHash = await sha256Hex(sessionToken);
  const sessionExpiresAt = new Date(Date.now() + SESSION_TTL_MS).toISOString();

  await env.DB.prepare(
    `INSERT INTO sessions (user_id, token_hash, expires_at)
     VALUES (?, ?, ?)`,
  )
    .bind(user.id, sessionHash, sessionExpiresAt)
    .run();

  const headers = new Headers({
    "Content-Type": "application/json",
    "Set-Cookie": buildSessionCookie(sessionToken, Math.floor(SESSION_TTL_MS / 1000)),
  });

  return new Response(
    JSON.stringify({
      ok: true,
      session_token: sessionToken,
      expires_at: sessionExpiresAt,
      user: {
        id: user.id,
        email: user.email,
        plan: user.plan,
        subscription_status: user.subscription_status,
        current_period_end: user.current_period_end,
        limits: planLimits(user.plan, user.subscription_status),
      },
    }),
    { status: 200, headers },
  );
}

export async function handleGetMe(request: Request, env: Env): Promise<Response> {
  const session = await requireCustomerSession(request, env);
  if (!session) {
    return Response.json({ error: "unauthorized" }, { status: 401 });
  }
  const { user } = session;
  return Response.json({
    ok: true,
    user: {
      id: user.id,
      email: user.email,
      plan: user.plan,
      subscription_status: user.subscription_status,
      current_period_end: user.current_period_end,
      limits: planLimits(user.plan, user.subscription_status),
    },
  });
}

export async function handleLogout(request: Request, env: Env): Promise<Response> {
  const session = await requireCustomerSession(request, env);
  if (session) {
    await env.DB.prepare("UPDATE sessions SET revoked_at = ? WHERE token_hash = ?")
      .bind(new Date().toISOString(), session.sessionTokenHash)
      .run();
  }
  const headers = new Headers({
    "Content-Type": "application/json",
    "Set-Cookie": buildSessionCookie("", 0),
  });
  return new Response(JSON.stringify({ ok: true }), { status: 200, headers });
}

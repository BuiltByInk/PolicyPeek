/**
 * HTTP route handlers for passwordless auth, saved watchlists, and Stripe billing.
 *
 * Security invariants:
 *  - Credentialed CORS is pinned strictly to `appOrigin(env)` (never `*`), with
 *    `Access-Control-Allow-Credentials: true`, `Vary: Origin`, `Cache-Control: no-store`.
 *  - State-changing browser routes (`POST`, `PUT`, `DELETE`) enforce an exact `Origin`
 *    match against `appOrigin(env)` (CSRF protection).
 *  - `POST /v1/auth/magic-link` never returns the raw magic-link token in HTTP responses.
 *  - `POST /v1/billing/webhook` has NO CORS and NO cookie auth; it verifies Stripe's
 *    HMAC-SHA256 `Stripe-Signature` header over the raw request body.
 */

import {
  buildClearSessionCookie,
  buildSessionCookie,
  createMagicLink,
  getSessionUser,
  normalizeEmail,
  readSessionCookie,
  redeemMagicLink,
  revokeSession,
  type UserRecord,
} from "./userAuth";
import {
  addWatchlistTool,
  effectiveToolLimit,
  getOrCreateDefaultWatchlist,
  getWatchlistWithItems,
  removeWatchlistTool,
  updateWatchlistAlerts,
} from "./watchlist";
import {
  createCheckoutSession,
  createCustomerPortalSession,
  handleStripeWebhookEvent,
  resolvePriceId,
  verifyStripeWebhookSignature,
  type BillingInterval,
  type PaidPlan,
  type StripeEnv,
  type StripeWebhookEvent,
} from "./stripe";

export interface MonetizationEnv extends StripeEnv {
  DB: D1Database;
  RESEND_API_KEY?: string;
  APP_ORIGIN?: string;
}

const DEFAULT_APP_ORIGIN = "https://getpolicypeek.com";
const RESEND_API_URL = "https://api.resend.com/emails";

/**
 * Resolves and validates the pinned application origin for credentialed CORS and CSRF checks.
 * Allows `https:` origins, or `http://localhost` / `http://127.0.0.1` for local development.
 */
export function appOrigin(env: Pick<MonetizationEnv, "APP_ORIGIN">): string {
  const raw = env.APP_ORIGIN?.trim();
  if (!raw) return DEFAULT_APP_ORIGIN;
  try {
    const parsed = new URL(raw);
    if (parsed.protocol === "https:") return parsed.origin;
    if (
      parsed.protocol === "http:" &&
      (parsed.hostname === "localhost" || parsed.hostname === "127.0.0.1")
    ) {
      return parsed.origin;
    }
  } catch {
    // Fall through to default origin.
  }
  return DEFAULT_APP_ORIGIN;
}

function isCredentialedBrowserPath(pathname: string): boolean {
  return (
    pathname.startsWith("/v1/auth/") ||
    pathname === "/v1/watchlist" ||
    pathname.startsWith("/v1/watchlist/") ||
    pathname === "/v1/billing/checkout" ||
    pathname === "/v1/billing/portal"
  );
}

function withCredentialedCors(response: Response, origin: string): Response {
  const headers = new Headers(response.headers);
  headers.set("Access-Control-Allow-Origin", origin);
  headers.set("Access-Control-Allow-Credentials", "true");
  headers.set("Vary", "Origin");
  headers.set("Cache-Control", "no-store");
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

function preflightResponse(origin: string): Response {
  return new Response(null, {
    status: 204,
    headers: {
      "Access-Control-Allow-Origin": origin,
      "Access-Control-Allow-Credentials": "true",
      "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
      "Access-Control-Max-Age": "86400",
      Vary: "Origin",
      "Cache-Control": "no-store",
    },
  });
}

function jsonWithCors(
  body: unknown,
  origin: string,
  status: number = 200,
  extraHeaders?: Record<string, string>,
): Response {
  const resp = Response.json(body, { status, headers: extraHeaders });
  return withCredentialedCors(resp, origin);
}

function hasValidCsrfOrigin(request: Request, origin: string): boolean {
  return request.headers.get("Origin") === origin;
}

async function readJsonObject(request: Request): Promise<Record<string, unknown> | null> {
  try {
    const parsed: unknown = await request.json();
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
      return parsed as Record<string, unknown>;
    }
    return null;
  } catch {
    return null;
  }
}

function formatPublicUser(user: UserRecord) {
  return {
    id: user.id,
    email: user.email,
    plan: user.plan,
    subscription_status: user.subscription_status,
    tool_limit: effectiveToolLimit(user),
    has_billing_portal: Boolean(user.stripe_customer_id),
  };
}

async function authenticateRequest(request: Request, env: MonetizationEnv): Promise<UserRecord | null> {
  const token = readSessionCookie(request.headers.get("Cookie"));
  if (!token) return null;
  return getSessionUser(env.DB, token);
}

async function dispatchMagicLinkEmail(
  resendApiKey: string,
  toEmail: string,
  verifyUrl: string,
  fetchImpl: typeof fetch,
): Promise<void> {
  const response = await fetchImpl(RESEND_API_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${resendApiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: "PolicyPeek <login@getpolicypeek.com>",
      to: [toEmail],
      subject: "Your PolicyPeek sign-in link",
      text: `Sign in to PolicyPeek (link expires in 15 minutes):\n\n${verifyUrl}\n\nIf you did not request this email, you can safely ignore it.`,
    }),
  });
  if (!response.ok) {
    throw new Error(`Resend email dispatch failed (${response.status})`);
  }
}

/**
 * Handles all `/v1/auth/*`, `/v1/watchlist/*`, and `/v1/billing/*` routes.
 * Returns `null` when the request path does not belong to monetization routes.
 */
export async function handleMonetizationRoute(
  request: Request,
  env: MonetizationEnv,
  url: URL,
  fetchImpl: typeof fetch = fetch,
): Promise<Response | null> {
  const { pathname } = url;

  // 1. Server-to-server Stripe webhook (NO CORS, NO cookie auth, NO CSRF Origin check).
  if (pathname === "/v1/billing/webhook") {
    if (request.method !== "POST") {
      return Response.json({ error: "method_not_allowed" }, { status: 405 });
    }
    if (!env.STRIPE_WEBHOOK_SECRET) {
      return Response.json({ error: "webhook_not_configured" }, { status: 503 });
    }

    const rawBody = await request.text();
    const signature = request.headers.get("Stripe-Signature");
    const valid = await verifyStripeWebhookSignature(rawBody, signature, env.STRIPE_WEBHOOK_SECRET);
    if (!valid) {
      return Response.json({ error: "invalid_signature" }, { status: 400 });
    }

    let event: StripeWebhookEvent;
    try {
      event = JSON.parse(rawBody) as StripeWebhookEvent;
    } catch {
      return Response.json({ error: "invalid_payload" }, { status: 400 });
    }

    const result = await handleStripeWebhookEvent(env.DB, event, env);
    return Response.json({
      received: true,
      handled: result.handled,
      duplicate: Boolean(result.duplicate),
    });
  }

  if (!isCredentialedBrowserPath(pathname)) {
    return null;
  }

  const origin = appOrigin(env);

  // 2. Credentialed CORS preflight.
  if (request.method === "OPTIONS") {
    return preflightResponse(origin);
  }

  // 3. CSRF guard on all state-changing browser requests.
  if (request.method === "POST" || request.method === "PUT" || request.method === "DELETE") {
    if (!hasValidCsrfOrigin(request, origin)) {
      return jsonWithCors({ error: "forbidden_origin" }, origin, 403);
    }
  }

  // 4. Auth routes.
  if (pathname === "/v1/auth/magic-link" && request.method === "POST") {
    const body = await readJsonObject(request);
    const rawEmail = typeof body?.email === "string" ? body.email : "";
    const email = normalizeEmail(rawEmail);
    if (!email) {
      return jsonWithCors({ error: "invalid_email" }, origin, 400);
    }

    const link = await createMagicLink(env.DB, email);
    if (env.RESEND_API_KEY) {
      const verifyUrl = `${origin}/auth/verify#token=${encodeURIComponent(link.token)}`;
      try {
        await dispatchMagicLinkEmail(env.RESEND_API_KEY, email, verifyUrl, fetchImpl);
      } catch {
        return jsonWithCors({ error: "email_delivery_failed" }, origin, 502);
      }
    }
    // Never return raw token in HTTP response.
    return jsonWithCors({ ok: true }, origin, 200);
  }

  if (pathname === "/v1/auth/verify" && request.method === "POST") {
    const body = await readJsonObject(request);
    const token = typeof body?.token === "string" ? body.token : "";
    if (!token.trim()) {
      return jsonWithCors({ error: "invalid_token" }, origin, 400);
    }

    const redeemed = await redeemMagicLink(env.DB, token);
    if (!redeemed) {
      return jsonWithCors({ error: "invalid_or_expired_token" }, origin, 401);
    }

    return jsonWithCors(
      { ok: true, user: formatPublicUser(redeemed.user) },
      origin,
      200,
      { "Set-Cookie": buildSessionCookie(redeemed.sessionToken) },
    );
  }

  if (pathname === "/v1/auth/logout" && request.method === "POST") {
    const token = readSessionCookie(request.headers.get("Cookie"));
    if (token) {
      await revokeSession(env.DB, token);
    }
    return jsonWithCors({ ok: true }, origin, 200, {
      "Set-Cookie": buildClearSessionCookie(),
    });
  }

  if (pathname === "/v1/auth/me" && request.method === "GET") {
    const user = await authenticateRequest(request, env);
    if (!user) {
      return jsonWithCors({ error: "unauthorized" }, origin, 401);
    }
    return jsonWithCors({ user: formatPublicUser(user) }, origin, 200);
  }

  // 5. Watchlist routes (all require authenticated session).
  if (pathname === "/v1/watchlist" && request.method === "GET") {
    const user = await authenticateRequest(request, env);
    if (!user) {
      return jsonWithCors({ error: "unauthorized" }, origin, 401);
    }
    await getOrCreateDefaultWatchlist(env.DB, user.id);
    const data = await getWatchlistWithItems(env.DB, user.id);
    return jsonWithCors(
      {
        watchlist: data?.watchlist ?? null,
        items: data?.items ?? [],
        limit: effectiveToolLimit(user),
      },
      origin,
      200,
    );
  }

  if (pathname === "/v1/watchlist/tools" && request.method === "POST") {
    const user = await authenticateRequest(request, env);
    if (!user) {
      return jsonWithCors({ error: "unauthorized" }, origin, 401);
    }
    const body = await readJsonObject(request);
    const domain = typeof body?.domain === "string" ? body.domain : "";
    const result = await addWatchlistTool(env.DB, user, domain);
    if (!result.ok) {
      const status = result.error === "limit_reached" ? 403 : 400;
      return jsonWithCors(
        { error: result.error, count: result.count, limit: result.limit },
        origin,
        status,
      );
    }
    return jsonWithCors(result, origin, 200);
  }

  const removeMatch = pathname.match(/^\/v1\/watchlist\/tools\/([^/]+)$/);
  if (removeMatch && request.method === "DELETE") {
    const user = await authenticateRequest(request, env);
    if (!user) {
      return jsonWithCors({ error: "unauthorized" }, origin, 401);
    }
    let decodedDomain: string;
    try {
      decodedDomain = decodeURIComponent(removeMatch[1]);
    } catch {
      return jsonWithCors({ error: "invalid_domain" }, origin, 400);
    }
    const result = await removeWatchlistTool(env.DB, user.id, decodedDomain);
    if (!result.domain) {
      return jsonWithCors({ error: "invalid_domain" }, origin, 400);
    }
    return jsonWithCors({ ok: true, removed: result.removed, domain: result.domain }, origin, 200);
  }

  if (pathname === "/v1/watchlist/alerts" && request.method === "PUT") {
    const user = await authenticateRequest(request, env);
    if (!user) {
      return jsonWithCors({ error: "unauthorized" }, origin, 401);
    }
    const body = await readJsonObject(request);
    if (!body) {
      return jsonWithCors({ error: "invalid_payload" }, origin, 400);
    }
    const rawEmail = body.alert_email !== undefined ? body.alert_email : body.alertEmail;
    const rawSlack =
      body.slack_webhook_url !== undefined ? body.slack_webhook_url : body.slackWebhookUrl;

    const alertEmail =
      rawEmail === undefined || rawEmail === null || typeof rawEmail === "string"
        ? (rawEmail as string | null | undefined)
        : "invalid";
    const slackWebhookUrl =
      rawSlack === undefined || rawSlack === null || typeof rawSlack === "string"
        ? (rawSlack as string | null | undefined)
        : "invalid";

    const result = await updateWatchlistAlerts(env.DB, user.id, { alertEmail, slackWebhookUrl });
    if (!result.ok) {
      return jsonWithCors({ error: result.error }, origin, 400);
    }
    return jsonWithCors({ ok: true, watchlist: result.watchlist }, origin, 200);
  }

  // 6. Billing Checkout & Customer Portal routes (authenticated).
  if (pathname === "/v1/billing/checkout" && request.method === "POST") {
    const user = await authenticateRequest(request, env);
    if (!user) {
      return jsonWithCors({ error: "unauthorized" }, origin, 401);
    }
    const body = await readJsonObject(request);
    const plan = body?.plan === "starter" || body?.plan === "pro" ? (body.plan as PaidPlan) : null;
    const interval =
      body?.interval === "monthly" || body?.interval === "annual"
        ? (body.interval as BillingInterval)
        : null;

    if (!plan || !interval) {
      return jsonWithCors({ error: "invalid_plan_or_interval" }, origin, 400);
    }
    if (!env.STRIPE_SECRET_KEY || !resolvePriceId(env, plan, interval)) {
      return jsonWithCors({ error: "billing_not_configured" }, origin, 503);
    }

    try {
      const session = await createCheckoutSession(
        env,
        {
          userId: user.id,
          email: user.email,
          stripeCustomerId: user.stripe_customer_id,
          plan,
          interval,
          successUrl: `${origin}/account?checkout=success`,
          cancelUrl: `${origin}/pricing?checkout=canceled`,
        },
        fetchImpl,
      );
      return jsonWithCors({ url: session.url, session_id: session.id }, origin, 200);
    } catch {
      return jsonWithCors({ error: "billing_provider_error" }, origin, 502);
    }
  }

  if (pathname === "/v1/billing/portal" && request.method === "POST") {
    const user = await authenticateRequest(request, env);
    if (!user) {
      return jsonWithCors({ error: "unauthorized" }, origin, 401);
    }
    if (!user.stripe_customer_id) {
      return jsonWithCors({ error: "no_billing_account" }, origin, 400);
    }
    if (!env.STRIPE_SECRET_KEY) {
      return jsonWithCors({ error: "billing_not_configured" }, origin, 503);
    }

    try {
      const session = await createCustomerPortalSession(
        env,
        {
          customerId: user.stripe_customer_id,
          returnUrl: `${origin}/account`,
        },
        fetchImpl,
      );
      return jsonWithCors({ url: session.url }, origin, 200);
    } catch {
      return jsonWithCors({ error: "billing_provider_error" }, origin, 502);
    }
  }

  return jsonWithCors({ error: "not_found" }, origin, 404);
}

import type { Env } from "./index";
import {
  ensureUserAndDefaultWatchlist,
  normalizeEmail,
  planLimits,
  requireCustomerSession,
  type PlanTier,
  type SubscriptionStatus,
} from "./customerAuth";

const STRIPE_API_BASE = "https://api.stripe.com/v1";
const WEBHOOK_TOLERANCE_SECONDS = 300;
const DOMAIN_RE = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)+$/;

const VALID_SUBSCRIPTION_STATUSES = new Set<SubscriptionStatus>([
  "none",
  "trialing",
  "active",
  "past_due",
  "canceled",
  "unpaid",
  "incomplete",
  "incomplete_expired",
  "paused",
]);

export function sanitizeDomain(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  let d = raw.trim().toLowerCase();
  d = d.replace(/^https?:\/\//, "").split(/[/?#]/)[0].replace(/^www\./, "");
  if (d.length < 3 || d.length > 253) return null;
  if (!DOMAIN_RE.test(d)) return null;
  return d;
}

function resolvePriceId(env: Env, plan: "starter" | "pro", interval: "monthly" | "annual"): string | null {
  if (plan === "starter" && interval === "monthly") return env.STRIPE_PRICE_STARTER_MONTHLY || null;
  if (plan === "starter" && interval === "annual") return env.STRIPE_PRICE_STARTER_ANNUAL || null;
  if (plan === "pro" && interval === "monthly") return env.STRIPE_PRICE_PRO_MONTHLY || null;
  if (plan === "pro" && interval === "annual") return env.STRIPE_PRICE_PRO_ANNUAL || null;
  return null;
}

function planFromPriceId(env: Env, priceId: string | undefined): PlanTier | null {
  if (!priceId) return null;
  if (priceId === env.STRIPE_PRICE_PRO_MONTHLY || priceId === env.STRIPE_PRICE_PRO_ANNUAL) return "pro";
  if (priceId === env.STRIPE_PRICE_STARTER_MONTHLY || priceId === env.STRIPE_PRICE_STARTER_ANNUAL) return "starter";
  return null;
}

function planFromMetadata(raw: string | undefined): PlanTier | null {
  if (raw === "starter" || raw === "pro") return raw;
  return null;
}

function hexFromBytes(bytes: Uint8Array): string {
  return [...bytes].map((b) => b.toString(16).padStart(2, "0")).join("");
}

function constantTimeHexEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

export async function verifyStripeSignature(
  payload: string,
  signatureHeader: string | null,
  webhookSecret: string,
  nowSeconds = Math.floor(Date.now() / 1000),
): Promise<boolean> {
  if (!signatureHeader || !webhookSecret) return false;
  let timestamp: number | null = null;
  const signatures: string[] = [];

  for (const part of signatureHeader.split(",")) {
    const idx = part.indexOf("=");
    if (idx < 0) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    if (key === "t") {
      const parsed = Number(val);
      if (Number.isInteger(parsed)) timestamp = parsed;
    } else if (key === "v1" && /^[0-9a-f]{64}$/i.test(val)) {
      signatures.push(val.toLowerCase());
    }
  }

  if (timestamp === null || signatures.length === 0) return false;
  if (Math.abs(nowSeconds - timestamp) > WEBHOOK_TOLERANCE_SECONDS) return false;

  const signedPayload = `${timestamp}.${payload}`;
  const cryptoKey = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(webhookSecret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const sigBuf = await crypto.subtle.sign("HMAC", cryptoKey, new TextEncoder().encode(signedPayload));
  const expected = hexFromBytes(new Uint8Array(sigBuf));

  return signatures.some((sig) => constantTimeHexEqual(sig, expected));
}

async function stripePostForm<T>(
  secretKey: string,
  path: string,
  params: Record<string, string>,
): Promise<{ ok: boolean; status: number; data: T | { error?: { message?: string } } }> {
  const form = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    form.set(k, v);
  }
  const res = await fetch(`${STRIPE_API_BASE}${path}`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${secretKey}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: form.toString(),
  });
  let data: unknown = {};
  try {
    data = await res.json();
  } catch {
    data = {};
  }
  return { ok: res.ok, status: res.status, data: data as T };
}

export async function handleCreateCheckoutSession(request: Request, env: Env): Promise<Response> {
  if (!env.STRIPE_SECRET_KEY) {
    return Response.json({ error: "stripe_not_configured" }, { status: 503 });
  }

  let body: { plan?: unknown; interval?: unknown; email?: unknown; domains?: unknown };
  try {
    body = (await request.json()) as { plan?: unknown; interval?: unknown; email?: unknown; domains?: unknown };
  } catch {
    return Response.json({ error: "invalid_json" }, { status: 400 });
  }

  const plan = body.plan === "pro" ? "pro" : body.plan === "starter" ? "starter" : null;
  const interval = body.interval === "annual" ? "annual" : body.interval === "monthly" ? "monthly" : null;
  if (!plan || !interval) {
    return Response.json({ error: "invalid_plan_or_interval" }, { status: 400 });
  }

  const priceId = resolvePriceId(env, plan, interval);
  if (!priceId) {
    return Response.json({ error: "price_not_configured" }, { status: 503 });
  }

  const session = await requireCustomerSession(request, env);
  const email = session ? session.user.email : normalizeEmail(body.email);

  const sanitizedDomains: string[] = [];
  if (Array.isArray(body.domains)) {
    const seen = new Set<string>();
    for (const raw of body.domains.slice(0, 75)) {
      const d = sanitizeDomain(raw);
      if (d && !seen.has(d)) {
        seen.add(d);
        sanitizedDomains.push(d);
      }
    }
  }
  // Stripe metadata values are capped at 500 characters.
  let initialDomainsMeta = "";
  for (const d of sanitizedDomains) {
    const candidate = initialDomainsMeta ? `${initialDomainsMeta},${d}` : d;
    if (candidate.length > 480) break;
    initialDomainsMeta = candidate;
  }

  const appBase = (env.APP_BASE_URL || "https://getpolicypeek.com").replace(/\/+$/, "");
  const params: Record<string, string> = {
    mode: "subscription",
    "line_items[0][price]": priceId,
    "line_items[0][quantity]": "1",
    "automatic_tax[enabled]": "true",
    allow_promotion_codes: "true",
    success_url: `${appBase}/pricing/?checkout=success&session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${appBase}/pricing/?checkout=canceled`,
    "metadata[plan]": plan,
    "metadata[interval]": interval,
    "subscription_data[metadata][plan]": plan,
    "subscription_data[metadata][interval]": interval,
  };

  if (initialDomainsMeta) {
    params["metadata[initial_domains]"] = initialDomainsMeta;
  }
  if (session?.user.stripe_customer_id) {
    params.customer = session.user.stripe_customer_id;
  } else if (email) {
    params.customer_email = email;
  }

  const res = await stripePostForm<{ id?: string; url?: string }>(
    env.STRIPE_SECRET_KEY,
    "/checkout/sessions",
    params,
  );
  if (!res.ok || !res.data || typeof (res.data as { url?: unknown }).url !== "string") {
    return Response.json({ error: "stripe_checkout_failed" }, { status: 502 });
  }

  const created = res.data as { id: string; url: string };
  return Response.json({
    ok: true,
    session_id: created.id,
    checkout_url: created.url,
  });
}

export async function handleCreatePortalSession(request: Request, env: Env): Promise<Response> {
  if (!env.STRIPE_SECRET_KEY) {
    return Response.json({ error: "stripe_not_configured" }, { status: 503 });
  }

  const session = await requireCustomerSession(request, env);
  if (!session) {
    return Response.json({ error: "unauthorized" }, { status: 401 });
  }
  if (!session.user.stripe_customer_id) {
    return Response.json({ error: "no_billing_profile" }, { status: 400 });
  }

  const appBase = (env.APP_BASE_URL || "https://getpolicypeek.com").replace(/\/+$/, "");
  const res = await stripePostForm<{ url?: string }>(
    env.STRIPE_SECRET_KEY,
    "/billing_portal/sessions",
    {
      customer: session.user.stripe_customer_id,
      return_url: `${appBase}/pricing/`,
    },
  );
  if (!res.ok || !res.data || typeof (res.data as { url?: unknown }).url !== "string") {
    return Response.json({ error: "stripe_portal_failed" }, { status: 502 });
  }

  return Response.json({
    ok: true,
    portal_url: (res.data as { url: string }).url,
  });
}

interface StripeWebhookEvent {
  id?: string;
  type?: string;
  data?: {
    object?: Record<string, unknown>;
  };
}

function toIsoFromUnix(unixSeconds: unknown): string | null {
  if (typeof unixSeconds !== "number" || !Number.isFinite(unixSeconds) || unixSeconds <= 0) {
    return null;
  }
  return new Date(unixSeconds * 1000).toISOString();
}

export async function handleStripeWebhook(request: Request, env: Env): Promise<Response> {
  if (!env.STRIPE_WEBHOOK_SECRET) {
    return Response.json({ error: "webhook_not_configured" }, { status: 503 });
  }

  const rawBody = await request.text();
  const sigHeader = request.headers.get("Stripe-Signature");
  const valid = await verifyStripeSignature(rawBody, sigHeader, env.STRIPE_WEBHOOK_SECRET);
  if (!valid) {
    return Response.json({ error: "invalid_signature" }, { status: 400 });
  }

  let event: StripeWebhookEvent;
  try {
    event = JSON.parse(rawBody) as StripeWebhookEvent;
  } catch {
    return Response.json({ error: "invalid_json" }, { status: 400 });
  }

  if (typeof event.id !== "string" || typeof event.type !== "string" || !event.data?.object) {
    return Response.json({ error: "invalid_event" }, { status: 400 });
  }

  // Idempotency guard: ignore already-processed Stripe event IDs.
  const inserted = await env.DB.prepare(
    `INSERT OR IGNORE INTO stripe_webhook_events (event_id, event_type) VALUES (?, ?)`,
  )
    .bind(event.id, event.type)
    .run();
  if ((inserted.meta?.changes ?? 0) === 0) {
    return Response.json({ ok: true, duplicate: true });
  }

  const obj = event.data.object;
  const nowIso = new Date().toISOString();

  if (event.type === "checkout.session.completed") {
    if (
      obj.mode !== "subscription" ||
      (obj.payment_status !== "paid" && obj.payment_status !== "no_payment_required")
    ) {
      return Response.json({ ok: true, ignored: true });
    }

    const customerDetails = obj.customer_details as { email?: unknown } | undefined;
    const rawEmail = customerDetails?.email ?? obj.customer_email;
    const email = normalizeEmail(rawEmail);
    const stripeCustomerId = typeof obj.customer === "string" ? obj.customer : null;
    const stripeSubscriptionId = typeof obj.subscription === "string" ? obj.subscription : null;
    const metadata = (obj.metadata as Record<string, string> | undefined) ?? {};
    const plan: PlanTier = planFromMetadata(metadata.plan) ?? "starter";

    if (email) {
      const user = await ensureUserAndDefaultWatchlist(env, email);
      if (user.stripe_customer_id && stripeCustomerId && user.stripe_customer_id !== stripeCustomerId) {
        console.warn(
          `[billing] Ignoring checkout.session.completed customer conflict for user ${user.id}: existing=${user.stripe_customer_id}, incoming=${stripeCustomerId}`,
        );
        return Response.json({ ok: true, ignored: true });
      }
      await env.DB.prepare(
        `UPDATE users
            SET stripe_customer_id = COALESCE(stripe_customer_id, ?),
                stripe_subscription_id = COALESCE(?, stripe_subscription_id),
                plan = ?,
                subscription_status = 'active',
                updated_at = ?
          WHERE id = ?
            AND (stripe_customer_id IS NULL OR ? IS NULL OR stripe_customer_id = ?)`,
      )
        .bind(stripeCustomerId, stripeSubscriptionId, plan, nowIso, user.id, stripeCustomerId, stripeCustomerId)
        .run();

      // Seed any stack domains carried over from /pricing/ into the user's primary watchlist.
      if (typeof metadata.initial_domains === "string" && metadata.initial_domains.length > 0) {
        const wl = await env.DB.prepare(
          "SELECT id FROM watchlists WHERE user_id = ? ORDER BY id ASC LIMIT 1",
        )
          .bind(user.id)
          .first<{ id: number }>();
        if (wl) {
          const maxTools = planLimits(plan, "active").maxTools;
          const domains = metadata.initial_domains
            .split(",")
            .map((d) => sanitizeDomain(d))
            .filter((d): d is string => d !== null)
            .slice(0, maxTools);
          for (const domain of domains) {
            await env.DB.prepare(
              "INSERT OR IGNORE INTO watchlist_items (watchlist_id, domain) VALUES (?, ?)",
            )
              .bind(wl.id, domain)
              .run();
          }
        }
      }
    }
    return Response.json({ ok: true });
  }

  if (
    event.type === "customer.subscription.created" ||
    event.type === "customer.subscription.updated"
  ) {
    const stripeCustomerId = typeof obj.customer === "string" ? obj.customer : null;
    const stripeSubscriptionId = typeof obj.id === "string" ? obj.id : null;
    const rawStatus = typeof obj.status === "string" ? (obj.status as SubscriptionStatus) : "none";
    const status: SubscriptionStatus = VALID_SUBSCRIPTION_STATUSES.has(rawStatus) ? rawStatus : "none";
    const periodEnd = toIsoFromUnix(obj.current_period_end);
    const items = obj.items as { data?: Array<{ price?: { id?: string } }> } | undefined;
    const priceId = items?.data?.[0]?.price?.id;
    const metadata = (obj.metadata as Record<string, string> | undefined) ?? {};
    const mappedPlan = planFromPriceId(env, priceId) ?? planFromMetadata(metadata.plan);

    if (stripeCustomerId) {
      if (mappedPlan) {
        await env.DB.prepare(
          `UPDATE users
              SET plan = ?,
                  subscription_status = ?,
                  stripe_subscription_id = COALESCE(?, stripe_subscription_id),
                  current_period_end = COALESCE(?, current_period_end),
                  updated_at = ?
            WHERE stripe_customer_id = ?`,
        )
          .bind(mappedPlan, status, stripeSubscriptionId, periodEnd, nowIso, stripeCustomerId)
          .run();
      } else {
        await env.DB.prepare(
          `UPDATE users
              SET subscription_status = ?,
                  stripe_subscription_id = COALESCE(?, stripe_subscription_id),
                  current_period_end = COALESCE(?, current_period_end),
                  updated_at = ?
            WHERE stripe_customer_id = ?`,
        )
          .bind(status, stripeSubscriptionId, periodEnd, nowIso, stripeCustomerId)
          .run();
      }
    }
    return Response.json({ ok: true });
  }

  if (event.type === "customer.subscription.deleted") {
    const stripeCustomerId = typeof obj.customer === "string" ? obj.customer : null;
    if (stripeCustomerId) {
      await env.DB.prepare(
        `UPDATE users
            SET plan = 'free',
                subscription_status = 'canceled',
                updated_at = ?
          WHERE stripe_customer_id = ?`,
      )
        .bind(nowIso, stripeCustomerId)
        .run();
    }
    return Response.json({ ok: true });
  }

  if (event.type === "invoice.payment_failed") {
    const stripeCustomerId = typeof obj.customer === "string" ? obj.customer : null;
    if (stripeCustomerId) {
      await env.DB.prepare(
        `UPDATE users
            SET subscription_status = 'past_due',
                updated_at = ?
          WHERE stripe_customer_id = ?`,
      )
        .bind(nowIso, stripeCustomerId)
        .run();
    }
    return Response.json({ ok: true });
  }

  return Response.json({ ok: true, ignored: true });
}

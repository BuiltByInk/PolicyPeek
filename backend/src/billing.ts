import type { Env } from "./index";
import {
  ensureUserAndDefaultWatchlist,
  normalizeEmail,
  planLimits,
  requireCustomerSession,
  type CustomerUser,
  type PlanTier,
  type SubscriptionStatus,
} from "./customerAuth";
import { readBodyLimited } from "./check";
import { readJsonBody } from "./jsonBody";

const STRIPE_API_BASE = "https://api.stripe.com/v1";
const WEBHOOK_TOLERANCE_SECONDS = 300;
// Stripe's events are a few KB. The signature can only be checked after reading the body, so anyone can send one.
const MAX_WEBHOOK_BYTES = 1_048_576;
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

/**
 * True when Stripe is already billing this customer, so a second checkout would charge
 * them twice. `past_due` counts: Stripe is still retrying that subscription's invoice.
 * Without a Stripe customer there is nothing for the Billing Portal to manage.
 */
export function hasBilledSubscription(user: Pick<CustomerUser, "stripe_customer_id" | "subscription_status">): boolean {
  return user.stripe_customer_id !== null && ["active", "trialing", "past_due"].includes(user.subscription_status);
}

export async function handleCreateCheckoutSession(request: Request, env: Env): Promise<Response> {
  if (!env.STRIPE_SECRET_KEY) {
    return Response.json({ error: "stripe_not_configured" }, { status: 503 });
  }

  const body = await readJsonBody<{ plan?: unknown; interval?: unknown; email?: unknown; domains?: unknown }>(request);
  if (body instanceof Response) return body;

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
  // Checkout always starts a new subscription, even for the same Stripe customer. Plan
  // changes happen in the Billing Portal, and customer.subscription.updated brings them back.
  if (session && hasBilledSubscription(session.user)) {
    return Response.json(
      {
        error: "existing_subscription",
        message: "You already have a subscription. Change your plan or payment details in the billing portal.",
        plan: session.user.plan,
        subscription_status: session.user.subscription_status,
        portal_endpoint: "/v1/billing/portal",
      },
      { status: 409 },
    );
  }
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
    // /watchlist/ opens the set-up checklist for ?checkout=success.
    success_url: `${appBase}/watchlist/?checkout=success`,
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

  const rawBody = await readBodyLimited(request, MAX_WEBHOOK_BYTES);
  if (rawBody === null) {
    return Response.json({ error: "payload_too_large" }, { status: 413 });
  }
  const sigHeader = request.headers.get("Stripe-Signature");
  const valid = await verifyStripeSignature(rawBody, sigHeader, env.STRIPE_WEBHOOK_SECRET);
  if (!valid) {
    return Response.json({ error: "invalid_signature" }, { status: 400 });
  }

  let event: StripeWebhookEvent | null;
  try {
    event = JSON.parse(rawBody) as StripeWebhookEvent | null;
  } catch {
    return Response.json({ error: "invalid_json" }, { status: 400 });
  }

  const obj = event?.data?.object;
  if (typeof event?.id !== "string" || typeof event.type !== "string" || !obj) {
    return Response.json({ error: "invalid_event" }, { status: 400 });
  }

  const done = await env.DB.prepare("SELECT 1 AS done FROM stripe_webhook_events WHERE event_id = ?").bind(event.id).first();
  if (done) {
    return Response.json({ ok: true, duplicate: true });
  }

  // The event is recorded only after it has been applied. If anything here fails, Stripe
  // gets an error and sends the event again. Recorded first, that retry would be dismissed
  // as a duplicate, and a payment or a cancellation would be lost for good. Two copies at
  // the same moment may both be applied, which gives the same result as one.
  const ignored = !(await applyStripeEvent(env, event.type, obj));
  await env.DB.prepare("INSERT OR IGNORE INTO stripe_webhook_events (event_id, event_type) VALUES (?, ?)")
    .bind(event.id, event.type)
    .run();
  return Response.json(ignored ? { ok: true, ignored: true } : { ok: true });
}

const str = (v: unknown): string | null => (typeof v === "string" ? v : null);

/** Stripe never brings a subscription back from these. */
const ENDED: readonly SubscriptionStatus[] = ["canceled", "incomplete_expired"];
/** No working subscription, so a new purchase may replace the billing profile on file. */
const LAPSED: readonly SubscriptionStatus[] = ["none", "incomplete", "unpaid", ...ENDED];

/**
 * Applies one verified event. False when it is of no use to us. Stripe doesn't promise
 * to deliver events in order, and retries failed ones for days, so an event about a
 * subscription that has ended, or that isn't the one on file, must not change the plan.
 */
async function applyStripeEvent(env: Env, type: string, obj: Record<string, unknown>): Promise<boolean> {
  const customerId = str(obj.customer);
  const nowIso = new Date().toISOString();

  if (type === "checkout.session.completed") return applyCheckout(env, obj, customerId, nowIso);
  if (!customerId) return false;

  if (type === "customer.subscription.created" || type === "customer.subscription.updated") {
    const rawStatus = str(obj.status) as SubscriptionStatus | null;
    const status: SubscriptionStatus = rawStatus && VALID_SUBSCRIPTION_STATUSES.has(rawStatus) ? rawStatus : "none";
    const items = obj.items as { data?: Array<{ price?: { id?: string } }> } | undefined;
    const metadata = (obj.metadata as Record<string, string> | undefined) ?? {};
    const plan = planFromPriceId(env, items?.data?.[0]?.price?.id) ?? planFromMetadata(metadata.plan);
    // A different subscription takes over only when it is new and working, and the one on file isn't.
    const mayReplace = type === "customer.subscription.created" && (status === "active" || status === "trialing");
    await env.DB.prepare(
      `UPDATE users
          SET plan = COALESCE(?1, plan),
              subscription_status = ?2,
              stripe_subscription_id = COALESCE(?3, stripe_subscription_id),
              current_period_end = COALESCE(?4, current_period_end),
              updated_at = ?5
        WHERE stripe_customer_id = ?6
          AND CASE
                WHEN ?3 IS NULL OR stripe_subscription_id IS NULL THEN 1
                WHEN stripe_subscription_id = ?3 THEN subscription_status NOT IN ('canceled', 'incomplete_expired')
                ELSE ?7 = 1 AND subscription_status IN ('none', 'incomplete', 'unpaid', 'canceled', 'incomplete_expired')
              END`,
    )
      .bind(plan, status, str(obj.id), toIsoFromUnix(obj.current_period_end), nowIso, customerId, Number(mayReplace))
      .run();
    return true;
  }

  if (type === "customer.subscription.deleted") {
    await env.DB.prepare(
      `UPDATE users
          SET plan = 'free',
              subscription_status = 'canceled',
              stripe_subscription_id = COALESCE(stripe_subscription_id, ?1),
              updated_at = ?2
        WHERE stripe_customer_id = ?3
          AND (?1 IS NULL OR stripe_subscription_id IS NULL OR stripe_subscription_id = ?1)`,
    )
      .bind(str(obj.id), nowIso, customerId)
      .run();
    return true;
  }

  if (type === "invoice.payment_failed") {
    // Newer Stripe API versions moved the subscription id under `parent`.
    const parent = obj.parent as { subscription_details?: { subscription?: unknown } } | null | undefined;
    const subscriptionId = str(obj.subscription) ?? str(parent?.subscription_details?.subscription);
    await env.DB.prepare(
      `UPDATE users
          SET subscription_status = 'past_due',
              updated_at = ?1
        WHERE stripe_customer_id = ?2
          AND subscription_status NOT IN ('canceled', 'incomplete_expired')
          AND (?3 IS NULL OR stripe_subscription_id IS NULL OR stripe_subscription_id = ?3)`,
    )
      .bind(nowIso, customerId, subscriptionId)
      .run();
    return true;
  }

  return false;
}

async function applyCheckout(env: Env, obj: Record<string, unknown>, customerId: string | null, nowIso: string): Promise<boolean> {
  if (obj.mode !== "subscription" || (obj.payment_status !== "paid" && obj.payment_status !== "no_payment_required")) {
    return false;
  }
  const customerDetails = obj.customer_details as { email?: unknown } | undefined;
  const email = normalizeEmail(customerDetails?.email ?? obj.customer_email);
  const subscriptionId = str(obj.subscription);
  const metadata = (obj.metadata as Record<string, string> | undefined) ?? {};
  const plan: PlanTier = planFromMetadata(metadata.plan) ?? "starter";

  // A Stripe customer already on file stays with that account, whatever email it has now.
  const owner = customerId
    ? await env.DB.prepare("SELECT email FROM users WHERE stripe_customer_id = ?").bind(customerId).first<{ email: string }>()
    : null;
  const accountEmail = owner?.email ?? email;
  if (!accountEmail) {
    console.warn("[billing] checkout.session.completed without a usable email: nothing was activated");
    return false;
  }
  const user = await ensureUserAndDefaultWatchlist(env, accountEmail);

  if (subscriptionId && user.stripe_subscription_id === subscriptionId && ENDED.includes(user.subscription_status)) {
    return false; // This purchase has already been canceled.
  }
  // Checkout doesn't prove who owns the email, so it can't replace the billing profile of a
  // subscription that is in use. Once that has lapsed, the buyer has to get what they paid for.
  const conflict = user.stripe_customer_id !== null && customerId !== null && user.stripe_customer_id !== customerId;
  if (conflict && !LAPSED.includes(user.subscription_status)) {
    console.warn(
      `[billing] PAID CHECKOUT NOT APPLIED, refund or merge by hand: user ${user.id} is ${user.subscription_status} on ${user.stripe_customer_id}, checkout was for ${customerId}`,
    );
    return false;
  }

  const updated = await env.DB.prepare(
    `UPDATE users
        SET stripe_customer_id = COALESCE(?1, stripe_customer_id),
            stripe_subscription_id = COALESCE(?2, stripe_subscription_id),
            plan = ?3,
            subscription_status = 'active',
            updated_at = ?4
      WHERE id = ?5
        AND stripe_customer_id IS ?6`,
  )
    .bind(customerId, subscriptionId, plan, nowIso, user.id, user.stripe_customer_id)
    .run();
  // Another checkout got in between. Failing makes Stripe send this one again.
  if ((updated.meta?.changes ?? 0) !== 1) throw new Error("checkout raced with another billing change");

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
  return true;
}

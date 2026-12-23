/**
 * Stripe Checkout, Customer Portal, and HMAC-SHA256 verified webhook processing.
 *
 * Security & Architecture invariants:
 *  - Zero external npm dependencies: uses native `fetch` + Web Crypto `crypto.subtle`.
 *  - Never trusts client-supplied Stripe price IDs: strictly maps `(plan, interval)` to
 *    server-configured environment variables.
 *  - Verifies `Stripe-Signature` with HMAC-SHA256, timestamp replay tolerance (default 300s),
 *    and constant-time byte comparison.
 *  - Webhook processing is atomically idempotent via `INSERT OR IGNORE INTO stripe_events`
 *    checking `meta.changes === 0`.
 *  - All D1 queries are parameterized via `.bind(...)`.
 */

import type { SubscriptionStatus } from "./userAuth";

export type PaidPlan = "starter" | "pro";
export type BillingInterval = "monthly" | "annual";

export interface StripeEnv {
  STRIPE_SECRET_KEY?: string;
  STRIPE_WEBHOOK_SECRET?: string;
  STRIPE_PRICE_STARTER_MONTHLY?: string;
  STRIPE_PRICE_STARTER_ANNUAL?: string;
  STRIPE_PRICE_PRO_MONTHLY?: string;
  STRIPE_PRICE_PRO_ANNUAL?: string;
}

export interface CreateCheckoutSessionParams {
  userId: string;
  email: string;
  stripeCustomerId?: string | null;
  plan: PaidPlan;
  interval: BillingInterval;
  successUrl: string;
  cancelUrl: string;
}

export interface CreateCustomerPortalParams {
  customerId: string;
  returnUrl: string;
}

export interface StripeWebhookEvent {
  id: string;
  type: string;
  data: {
    object: Record<string, unknown>;
  };
}

export interface WebhookHandleResult {
  handled: boolean;
  duplicate?: boolean;
}

const STRIPE_API_BASE = "https://api.stripe.com/v1";

function hexToBytes(hex: string): Uint8Array | null {
  if (!/^[a-f0-9]+$/i.test(hex) || hex.length % 2 !== 0) return null;
  const out = new Uint8Array(hex.length / 2);
  for (let i = 0; i < out.length; i++) {
    out[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

function constantTimeEqualBytes(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a[i] ^ b[i];
  }
  return diff === 0;
}

/**
 * Verifies a Stripe webhook `Stripe-Signature` header using Web Crypto HMAC-SHA256,
 * replay-window enforcement, and constant-time byte comparison.
 */
export async function verifyStripeWebhookSignature(
  rawBody: string,
  signatureHeader: string | null,
  webhookSecret: string,
  nowSeconds: number = Math.floor(Date.now() / 1000),
  toleranceSeconds: number = 300,
): Promise<boolean> {
  if (!signatureHeader || !webhookSecret) return false;

  let timestampStr: string | null = null;
  const v1Signatures: string[] = [];

  for (const part of signatureHeader.split(",")) {
    const eqIdx = part.indexOf("=");
    if (eqIdx <= 0) continue;
    const key = part.slice(0, eqIdx).trim();
    const val = part.slice(eqIdx + 1).trim();
    if (key === "t" && timestampStr === null) {
      timestampStr = val;
    } else if (key === "v1" && val.length > 0) {
      v1Signatures.push(val);
    }
  }

  if (!timestampStr || !/^\d+$/.test(timestampStr) || v1Signatures.length === 0) {
    return false;
  }

  const timestamp = Number(timestampStr);
  if (!Number.isSafeInteger(timestamp) || Math.abs(nowSeconds - timestamp) > toleranceSeconds) {
    return false;
  }

  const encoder = new TextEncoder();
  const cryptoKey = await crypto.subtle.importKey(
    "raw",
    encoder.encode(webhookSecret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const signedPayload = `${timestampStr}.${rawBody}`;
  const macBuffer = await crypto.subtle.sign("HMAC", cryptoKey, encoder.encode(signedPayload));
  const expectedBytes = new Uint8Array(macBuffer);

  let matched = false;
  for (const sigHex of v1Signatures) {
    const sigBytes = hexToBytes(sigHex);
    if (!sigBytes) continue;
    if (constantTimeEqualBytes(expectedBytes, sigBytes)) {
      matched = true;
    }
  }

  return matched;
}

/**
 * Strictly maps a `(plan, interval)` pair to the server-configured Stripe Price ID.
 * Never accepts client-supplied price IDs.
 */
export function resolvePriceId(
  env: StripeEnv,
  plan: PaidPlan,
  interval: BillingInterval,
): string | null {
  let raw: string | undefined;
  if (plan === "starter" && interval === "monthly") raw = env.STRIPE_PRICE_STARTER_MONTHLY;
  else if (plan === "starter" && interval === "annual") raw = env.STRIPE_PRICE_STARTER_ANNUAL;
  else if (plan === "pro" && interval === "monthly") raw = env.STRIPE_PRICE_PRO_MONTHLY;
  else if (plan === "pro" && interval === "annual") raw = env.STRIPE_PRICE_PRO_ANNUAL;

  const trimmed = raw?.trim();
  return trimmed && trimmed.length > 0 ? trimmed : null;
}

/**
 * Reverse-maps a Stripe Price ID back to a PolicyPeek paid plan, or null if unrecognized.
 */
export function planFromPriceId(
  env: StripeEnv,
  priceId: string | null | undefined,
): PaidPlan | null {
  if (!priceId) return null;
  const trimmed = priceId.trim();
  if (!trimmed) return null;

  if (
    trimmed === env.STRIPE_PRICE_STARTER_MONTHLY?.trim() ||
    trimmed === env.STRIPE_PRICE_STARTER_ANNUAL?.trim()
  ) {
    return "starter";
  }
  if (
    trimmed === env.STRIPE_PRICE_PRO_MONTHLY?.trim() ||
    trimmed === env.STRIPE_PRICE_PRO_ANNUAL?.trim()
  ) {
    return "pro";
  }
  return null;
}

/**
 * Creates a Stripe Checkout Session for a subscription plan.
 */
export async function createCheckoutSession(
  env: StripeEnv,
  params: CreateCheckoutSessionParams,
  fetchImpl: typeof fetch = fetch,
): Promise<{ id: string; url: string }> {
  if (!env.STRIPE_SECRET_KEY) {
    throw new Error("Stripe secret key is not configured");
  }
  const priceId = resolvePriceId(env, params.plan, params.interval);
  if (!priceId) {
    throw new Error(`Stripe price ID is not configured for ${params.plan}/${params.interval}`);
  }

  const form = new URLSearchParams();
  form.set("mode", "subscription");
  form.set("line_items[0][price]", priceId);
  form.set("line_items[0][quantity]", "1");
  form.set("automatic_tax[enabled]", "true");
  form.set("client_reference_id", params.userId);
  form.set("metadata[user_id]", params.userId);
  form.set("metadata[plan]", params.plan);
  form.set("subscription_data[metadata][user_id]", params.userId);
  form.set("subscription_data[metadata][plan]", params.plan);
  form.set("success_url", params.successUrl);
  form.set("cancel_url", params.cancelUrl);

  if (params.stripeCustomerId) {
    form.set("customer", params.stripeCustomerId);
    form.set("customer_update[address]", "auto");
  } else {
    form.set("customer_email", params.email);
  }

  const response = await fetchImpl(`${STRIPE_API_BASE}/checkout/sessions`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${env.STRIPE_SECRET_KEY}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: form.toString(),
  });

  if (!response.ok) {
    throw new Error(`Stripe checkout session failed (${response.status})`);
  }

  const data = (await response.json()) as { id?: unknown; url?: unknown };
  if (typeof data.id !== "string" || typeof data.url !== "string") {
    throw new Error("Stripe checkout session response missing id or url");
  }
  return { id: data.id, url: data.url };
}

/**
 * Creates a Stripe Billing Portal session for an existing customer.
 */
export async function createCustomerPortalSession(
  env: StripeEnv,
  params: CreateCustomerPortalParams,
  fetchImpl: typeof fetch = fetch,
): Promise<{ url: string }> {
  if (!env.STRIPE_SECRET_KEY) {
    throw new Error("Stripe secret key is not configured");
  }

  const form = new URLSearchParams();
  form.set("customer", params.customerId);
  form.set("return_url", params.returnUrl);

  const response = await fetchImpl(`${STRIPE_API_BASE}/billing_portal/sessions`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${env.STRIPE_SECRET_KEY}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: form.toString(),
  });

  if (!response.ok) {
    throw new Error(`Stripe portal session failed (${response.status})`);
  }

  const data = (await response.json()) as { url?: unknown };
  if (typeof data.url !== "string") {
    throw new Error("Stripe portal session response missing url");
  }
  return { url: data.url };
}

function asNonEmptyString(val: unknown): string | null {
  return typeof val === "string" && val.trim().length > 0 ? val.trim() : null;
}

function asMetadata(val: unknown): Record<string, unknown> | null {
  return val && typeof val === "object" ? (val as Record<string, unknown>) : null;
}

function parsePaidPlan(val: unknown): PaidPlan | null {
  return val === "starter" || val === "pro" ? val : null;
}

function mapStripeSubscriptionStatus(raw: unknown): SubscriptionStatus {
  if (raw === "active") return "active";
  if (raw === "trialing") return "trialing";
  if (raw === "past_due" || raw === "unpaid") return "past_due";
  if (raw === "canceled") return "canceled";
  return "inactive";
}

function unixSecondsToIso(val: unknown): string | null {
  if (typeof val !== "number" || !Number.isFinite(val) || val <= 0) return null;
  return new Date(val * 1000).toISOString();
}

function extractSubscriptionPriceId(obj: Record<string, unknown>): string | null {
  const items = obj.items as { data?: Array<{ price?: { id?: unknown } }> } | undefined;
  const priceId = items?.data?.[0]?.price?.id;
  return asNonEmptyString(priceId);
}

/**
 * Atomically records and processes a verified Stripe webhook event.
 * Duplicate event IDs are ignored via `INSERT OR IGNORE INTO stripe_events`
 * without mutating the `users` table.
 */
export async function handleStripeWebhookEvent(
  db: D1Database,
  event: StripeWebhookEvent,
  env: StripeEnv,
  now: Date = new Date(),
): Promise<WebhookHandleResult> {
  const eventId = asNonEmptyString(event.id);
  const eventType = asNonEmptyString(event.type);
  if (!eventId || !eventType) {
    return { handled: false };
  }

  const nowIso = now.toISOString();
  const dedup = await db
    .prepare(
      `INSERT OR IGNORE INTO stripe_events (event_id, event_type, processed_at)
       VALUES (?, ?, ?)`,
    )
    .bind(eventId, eventType, nowIso)
    .run();

  if ((dedup.meta?.changes ?? 0) === 0) {
    return { handled: true, duplicate: true };
  }

  const obj = event.data?.object ?? {};

  switch (eventType) {
    case "checkout.session.completed": {
      const metadata = asMetadata(obj.metadata);
      const userId = asNonEmptyString(obj.client_reference_id) ?? asNonEmptyString(metadata?.user_id);
      const customerId = asNonEmptyString(obj.customer);
      const subscriptionId = asNonEmptyString(obj.subscription);
      const plan = parsePaidPlan(metadata?.plan);

      if (userId) {
        await db
          .prepare(
            `UPDATE users
             SET stripe_customer_id = COALESCE(?, stripe_customer_id),
                 stripe_subscription_id = COALESCE(?, stripe_subscription_id),
                 plan = COALESCE(?, plan),
                 subscription_status = 'active',
                 updated_at = ?
             WHERE id = ?`,
          )
          .bind(customerId, subscriptionId, plan, nowIso, userId)
          .run();
      }
      return { handled: true };
    }

    case "customer.subscription.updated": {
      const metadata = asMetadata(obj.metadata);
      const subscriptionId = asNonEmptyString(obj.id);
      const customerId = asNonEmptyString(obj.customer);
      const userId = asNonEmptyString(metadata?.user_id);
      const status = mapStripeSubscriptionStatus(obj.status);
      const currentPeriodEnd = unixSecondsToIso(obj.current_period_end);
      const priceId = extractSubscriptionPriceId(obj);
      const plan = planFromPriceId(env, priceId) ?? parsePaidPlan(metadata?.plan);

      if (subscriptionId || customerId || userId) {
        await db
          .prepare(
            `UPDATE users
             SET stripe_customer_id = COALESCE(?, stripe_customer_id),
                 stripe_subscription_id = COALESCE(?, stripe_subscription_id),
                 plan = COALESCE(?, plan),
                 subscription_status = ?,
                 current_period_end = COALESCE(?, current_period_end),
                 updated_at = ?
             WHERE (? IS NOT NULL AND stripe_subscription_id = ?)
                OR (? IS NOT NULL AND stripe_customer_id = ?)
                OR (? IS NOT NULL AND id = ?)`,
          )
          .bind(
            customerId,
            subscriptionId,
            plan,
            status,
            currentPeriodEnd,
            nowIso,
            subscriptionId,
            subscriptionId,
            customerId,
            customerId,
            userId,
            userId,
          )
          .run();
      }
      return { handled: true };
    }

    case "customer.subscription.deleted": {
      const metadata = asMetadata(obj.metadata);
      const subscriptionId = asNonEmptyString(obj.id);
      const customerId = asNonEmptyString(obj.customer);
      const userId = asNonEmptyString(metadata?.user_id);

      if (subscriptionId || customerId || userId) {
        await db
          .prepare(
            `UPDATE users
             SET plan = 'free',
                 subscription_status = 'canceled',
                 current_period_end = NULL,
                 updated_at = ?
             WHERE (? IS NOT NULL AND stripe_subscription_id = ?)
                OR (? IS NOT NULL AND stripe_customer_id = ?)
                OR (? IS NOT NULL AND id = ?)`,
          )
          .bind(
            nowIso,
            subscriptionId,
            subscriptionId,
            customerId,
            customerId,
            userId,
            userId,
          )
          .run();
      }
      return { handled: true };
    }

    case "invoice.payment_failed": {
      const subscriptionId = asNonEmptyString(obj.subscription);
      const customerId = asNonEmptyString(obj.customer);

      if (subscriptionId || customerId) {
        await db
          .prepare(
            `UPDATE users
             SET subscription_status = 'past_due',
                 updated_at = ?
             WHERE (? IS NOT NULL AND stripe_subscription_id = ?)
                OR (? IS NOT NULL AND stripe_customer_id = ?)`,
          )
          .bind(nowIso, subscriptionId, subscriptionId, customerId, customerId)
          .run();
      }
      return { handled: true };
    }

    default:
      return { handled: false };
  }
}

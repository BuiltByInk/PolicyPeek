import { describe, it, expect } from "vitest";
import { createMagicLink, redeemMagicLink, type UserRecord } from "./userAuth";
import {
  createCheckoutSession,
  createCustomerPortalSession,
  handleStripeWebhookEvent,
  planFromPriceId,
  resolvePriceId,
  verifyStripeWebhookSignature,
  type StripeEnv,
  type StripeWebhookEvent,
} from "./stripe";

const HERE = (import.meta as unknown as { url: string }).url;
const NODE_FS: string = "node:fs";
const NODE_SQLITE: string = "node:sqlite";
const { readFileSync } = (await import(NODE_FS)) as {
  readFileSync: (path: URL | string, enc: "utf8") => string;
};

interface SqliteStmt {
  get(...a: unknown[]): unknown;
  all(...a: unknown[]): unknown[];
  run(...a: unknown[]): { changes: number | bigint };
}
interface SqliteDb {
  exec(sql: string): void;
  prepare(sql: string): SqliteStmt;
}

let DatabaseSync: (new (path: string) => SqliteDb) | null = null;
try {
  ({ DatabaseSync } = (await import(NODE_SQLITE)) as {
    DatabaseSync: new (path: string) => SqliteDb;
  });
} catch {
  // Node < 22.5: skip SQLite-backed tests.
}

function d1Over(db: SqliteDb): D1Database {
  const stmt = (sql: string) => {
    let args: unknown[] = [];
    const st = {
      bind(...a: unknown[]) {
        args = a;
        return st;
      },
      async first<T>() {
        return ((db.prepare(sql).get(...args) as T | undefined) ?? null) as T | null;
      },
      async all<T>() {
        return { results: db.prepare(sql).all(...args) as T[], success: true, meta: {} };
      },
      async run() {
        const r = db.prepare(sql).run(...args);
        return { success: true, meta: { changes: Number(r.changes) } };
      },
    };
    return st;
  };
  return { prepare: stmt } as unknown as D1Database;
}

const MIGRATION_SQL = readFileSync(
  new URL("../migrations/2026-12-22-add-monetization-watchlists.sql", HERE),
  "utf8",
);

const TEST_STRIPE_ENV: StripeEnv = {
  STRIPE_SECRET_KEY: "test_stripe_key_fixture",
  STRIPE_WEBHOOK_SECRET: "test_webhook_secret_fixture",
  STRIPE_PRICE_STARTER_MONTHLY: "price_starter_m_fixture",
  STRIPE_PRICE_STARTER_ANNUAL: "price_starter_y_fixture",
  STRIPE_PRICE_PRO_MONTHLY: "price_pro_m_fixture",
  STRIPE_PRICE_PRO_ANNUAL: "price_pro_y_fixture",
};

async function signPayload(payload: string, secret: string, timestamp: number): Promise<string> {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    enc.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const sig = await crypto.subtle.sign("HMAC", key, enc.encode(`${timestamp}.${payload}`));
  const hex = [...new Uint8Array(sig)].map((b) => b.toString(16).padStart(2, "0")).join("");
  return `t=${timestamp},v1=${hex}`;
}

function setupDb() {
  const sqlite = new DatabaseSync!(":memory:");
  sqlite.exec("PRAGMA foreign_keys = ON;");
  sqlite.exec(MIGRATION_SQL);
  return { sqlite, db: d1Over(sqlite) };
}

async function createUser(db: D1Database, email: string): Promise<UserRecord> {
  const now = new Date("2026-12-23T08:00:00.000Z");
  const link = await createMagicLink(db, email, now);
  const res = await redeemMagicLink(db, link.token, now);
  return res!.user;
}

describe("verifyStripeWebhookSignature", () => {
  it("accepts a valid HMAC-SHA256 signature within tolerance", async () => {
    const body = JSON.stringify({ id: "evt_1", type: "checkout.session.completed" });
    const ts = 1798000000;
    const header = await signPayload(body, "test_webhook_secret_fixture", ts);

    expect(await verifyStripeWebhookSignature(body, header, "test_webhook_secret_fixture", ts + 60)).toBe(true);
    // Multiple v1 signatures (key rotation) where second matches
    const multiHeader = `t=${ts},v1=${"0".repeat(64)},${header.split(",")[1]}`;
    expect(await verifyStripeWebhookSignature(body, multiHeader, "test_webhook_secret_fixture", ts)).toBe(true);
  });

  it("rejects tampered body, wrong secret, expired timestamp, and malformed header", async () => {
    const body = JSON.stringify({ id: "evt_1", type: "checkout.session.completed" });
    const ts = 1798000000;
    const header = await signPayload(body, "test_webhook_secret_fixture", ts);

    expect(await verifyStripeWebhookSignature(`${body} `, header, "test_webhook_secret_fixture", ts)).toBe(false);
    expect(await verifyStripeWebhookSignature(body, header, "wrong_webhook_secret_fixture", ts)).toBe(false);
    expect(await verifyStripeWebhookSignature(body, header, "test_webhook_secret_fixture", ts + 301)).toBe(false);
    expect(await verifyStripeWebhookSignature(body, header, "test_webhook_secret_fixture", ts - 301)).toBe(false);
    expect(await verifyStripeWebhookSignature(body, null, "test_webhook_secret_fixture", ts)).toBe(false);
    expect(await verifyStripeWebhookSignature(body, "t=notanumber,v1=abcd", "test_webhook_secret_fixture", ts)).toBe(
      false,
    );
    expect(await verifyStripeWebhookSignature(body, `t=${ts}`, "test_webhook_secret_fixture", ts)).toBe(false);
  });
});

describe("price resolution & Stripe API payload encoding", () => {
  it("maps (plan, interval) to configured price IDs and reverse-maps back to plan", () => {
    expect(resolvePriceId(TEST_STRIPE_ENV, "starter", "monthly")).toBe("price_starter_m_fixture");
    expect(resolvePriceId(TEST_STRIPE_ENV, "starter", "annual")).toBe("price_starter_y_fixture");
    expect(resolvePriceId(TEST_STRIPE_ENV, "pro", "monthly")).toBe("price_pro_m_fixture");
    expect(resolvePriceId(TEST_STRIPE_ENV, "pro", "annual")).toBe("price_pro_y_fixture");
    expect(resolvePriceId({}, "pro", "monthly")).toBeNull();

    expect(planFromPriceId(TEST_STRIPE_ENV, "price_starter_m_fixture")).toBe("starter");
    expect(planFromPriceId(TEST_STRIPE_ENV, "price_starter_y_fixture")).toBe("starter");
    expect(planFromPriceId(TEST_STRIPE_ENV, "price_pro_m_fixture")).toBe("pro");
    expect(planFromPriceId(TEST_STRIPE_ENV, "price_pro_y_fixture")).toBe("pro");
    expect(planFromPriceId(TEST_STRIPE_ENV, "price_unknown")).toBeNull();
  });

  it("encodes Checkout Session form parameters cleanly for new and existing customers", async () => {
    const calls: { url: string; init: RequestInit }[] = [];
    const fakeFetch: typeof fetch = async (input, init) => {
      calls.push({ url: String(input), init: init ?? {} });
      return Response.json({ id: "cs_test_123", url: "https://checkout.stripe.com/c/pay/cs_test_123" });
    };

    const s1 = await createCheckoutSession(
      TEST_STRIPE_ENV,
      {
        userId: "user_1",
        email: "alice@example.com",
        plan: "starter",
        interval: "monthly",
        successUrl: "https://getpolicypeek.com/account?checkout=success",
        cancelUrl: "https://getpolicypeek.com/pricing?checkout=canceled",
      },
      fakeFetch,
    );
    expect(s1).toEqual({ id: "cs_test_123", url: "https://checkout.stripe.com/c/pay/cs_test_123" });
    expect(calls[0].url).toBe("https://api.stripe.com/v1/checkout/sessions");
    const params1 = new URLSearchParams(String(calls[0].init.body));
    expect(params1.get("mode")).toBe("subscription");
    expect(params1.get("line_items[0][price]")).toBe("price_starter_m_fixture");
    expect(params1.get("automatic_tax[enabled]")).toBe("true");
    expect(params1.get("client_reference_id")).toBe("user_1");
    expect(params1.get("metadata[user_id]")).toBe("user_1");
    expect(params1.get("metadata[plan]")).toBe("starter");
    expect(params1.get("customer_email")).toBe("alice@example.com");
    expect(params1.get("customer")).toBeNull();

    // Existing customer passes `customer` instead of `customer_email`
    await createCheckoutSession(
      TEST_STRIPE_ENV,
      {
        userId: "user_1",
        email: "alice@example.com",
        stripeCustomerId: "cus_existing_1",
        plan: "pro",
        interval: "annual",
        successUrl: "https://getpolicypeek.com/account?checkout=success",
        cancelUrl: "https://getpolicypeek.com/pricing?checkout=canceled",
      },
      fakeFetch,
    );
    const params2 = new URLSearchParams(String(calls[1].init.body));
    expect(params2.get("customer")).toBe("cus_existing_1");
    expect(params2.get("customer_email")).toBeNull();
    expect(params2.get("line_items[0][price]")).toBe("price_pro_y_fixture");
  });

  it("encodes Customer Portal Session form parameters cleanly", async () => {
    let capturedBody = "";
    let capturedUrl = "";
    const fakeFetch: typeof fetch = async (input, init) => {
      capturedUrl = String(input);
      capturedBody = String(init?.body ?? "");
      return Response.json({ url: "https://billing.stripe.com/p/session/bps_123" });
    };

    const res = await createCustomerPortalSession(
      TEST_STRIPE_ENV,
      { customerId: "cus_123", returnUrl: "https://getpolicypeek.com/account" },
      fakeFetch,
    );
    expect(res).toEqual({ url: "https://billing.stripe.com/p/session/bps_123" });
    expect(capturedUrl).toBe("https://api.stripe.com/v1/billing_portal/sessions");
    const params = new URLSearchParams(capturedBody);
    expect(params.get("customer")).toBe("cus_123");
    expect(params.get("return_url")).toBe("https://getpolicypeek.com/account");
  });
});

describe.skipIf(!DatabaseSync)("handleStripeWebhookEvent (D1/SQLite)", () => {
  it("transitions user state across checkout, upgrade, payment_failed, deleted, and deduplicates replays", async () => {
    const { sqlite, db } = setupDb();
    const user = await createUser(db, "billing@example.com");

    // 1. checkout.session.completed -> starter active
    const checkoutEvt: StripeWebhookEvent = {
      id: "evt_checkout_1",
      type: "checkout.session.completed",
      data: {
        object: {
          client_reference_id: user.id,
          customer: "cus_abc",
          subscription: "sub_abc",
          metadata: { user_id: user.id, plan: "starter" },
        },
      },
    };
    expect(await handleStripeWebhookEvent(db, checkoutEvt, TEST_STRIPE_ENV)).toEqual({ handled: true });

    let row = sqlite.prepare("SELECT * FROM users WHERE id = ?").get(user.id) as Record<string, unknown>;
    expect(row.plan).toBe("starter");
    expect(row.subscription_status).toBe("active");
    expect(row.stripe_customer_id).toBe("cus_abc");
    expect(row.stripe_subscription_id).toBe("sub_abc");

    // 2. Duplicate replay of same event ID -> ignored without mutating user
    sqlite.prepare("UPDATE users SET plan = 'pro' WHERE id = ?").run(user.id);
    expect(await handleStripeWebhookEvent(db, checkoutEvt, TEST_STRIPE_ENV)).toEqual({
      handled: true,
      duplicate: true,
    });
    row = sqlite.prepare("SELECT * FROM users WHERE id = ?").get(user.id) as Record<string, unknown>;
    expect(row.plan).toBe("pro"); // untouched by duplicate replay

    // 3. customer.subscription.updated -> pro active with period end
    const updatedEvt: StripeWebhookEvent = {
      id: "evt_sub_updated_2",
      type: "customer.subscription.updated",
      data: {
        object: {
          id: "sub_abc",
          customer: "cus_abc",
          status: "active",
          current_period_end: 1800000000,
          items: { data: [{ price: { id: "price_pro_y_fixture" } }] },
        },
      },
    };
    expect(await handleStripeWebhookEvent(db, updatedEvt, TEST_STRIPE_ENV)).toEqual({ handled: true });
    row = sqlite.prepare("SELECT * FROM users WHERE id = ?").get(user.id) as Record<string, unknown>;
    expect(row.plan).toBe("pro");
    expect(row.subscription_status).toBe("active");
    expect(row.current_period_end).toBe(new Date(1800000000 * 1000).toISOString());

    // 4. invoice.payment_failed -> past_due
    const failedEvt: StripeWebhookEvent = {
      id: "evt_inv_failed_3",
      type: "invoice.payment_failed",
      data: { object: { customer: "cus_abc", subscription: "sub_abc" } },
    };
    expect(await handleStripeWebhookEvent(db, failedEvt, TEST_STRIPE_ENV)).toEqual({ handled: true });
    row = sqlite.prepare("SELECT * FROM users WHERE id = ?").get(user.id) as Record<string, unknown>;
    expect(row.subscription_status).toBe("past_due");

    // 5. customer.subscription.deleted -> free + canceled
    const deletedEvt: StripeWebhookEvent = {
      id: "evt_sub_deleted_4",
      type: "customer.subscription.deleted",
      data: { object: { id: "sub_abc", customer: "cus_abc" } },
    };
    expect(await handleStripeWebhookEvent(db, deletedEvt, TEST_STRIPE_ENV)).toEqual({ handled: true });
    row = sqlite.prepare("SELECT * FROM users WHERE id = ?").get(user.id) as Record<string, unknown>;
    expect(row.plan).toBe("free");
    expect(row.subscription_status).toBe("canceled");
    expect(row.current_period_end).toBeNull();
  });
});

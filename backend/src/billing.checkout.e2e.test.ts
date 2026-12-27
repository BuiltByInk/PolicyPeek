// POST /v1/billing/checkout: no second subscription for a customer Stripe already bills,
// and where Stripe sends a buyer afterwards. The router and schema are real, Stripe is faked.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { sha256Hex } from "./auth";
import { hasBilledSubscription } from "./billing";
import type { SubscriptionStatus } from "./customerAuth";
import type { Env } from "./index";
import { json, setup } from "./v2/testDb";

const SECRET = "whsec_test_secret_0123456789abcdef";
const TOKEN = "test-session-token-0123456789";
const ORIGIN = { Origin: "https://getpolicypeek.com" };

const BILLED: SubscriptionStatus[] = ["active", "trialing", "past_due"];
const NOT_BILLED: SubscriptionStatus[] = ["none", "canceled", "unpaid", "incomplete", "incomplete_expired", "paused"];

let stripe: { path: string; form: Record<string, string> }[];
beforeEach(() => {
  stripe = [];
  vi.stubGlobal("fetch", async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = new URL(String(input));
    if (url.origin !== "https://api.stripe.com") throw new Error(`Unexpected fetch: ${url}`);
    stripe.push({ path: url.pathname, form: Object.fromEntries(new URLSearchParams(String(init?.body))) });
    return url.pathname === "/v1/billing_portal/sessions"
      ? Response.json({ url: "https://billing.stripe.com/p/session/test_1" })
      : Response.json({ id: "cs_test_1", url: "https://checkout.stripe.com/c/pay/cs_test_1" });
  });
});
afterEach(() => vi.unstubAllGlobals());

async function start(over: Partial<Env> = {}) {
  const s = await setup({
    env: {
      STRIPE_SECRET_KEY: "test", STRIPE_WEBHOOK_SECRET: SECRET, STRIPE_PRICE_STARTER_MONTHLY: "price_starter", STRIPE_PRICE_STARTER_ANNUAL: "price_starter_yr",
      STRIPE_PRICE_PRO_MONTHLY: "price_pro", STRIPE_PRICE_PRO_ANNUAL: "price_pro_yr", ...over,
    },
  });
  s.db.prepare("INSERT INTO users (id, email) VALUES (1, 'buyer@example.com')").run();
  s.db.prepare("INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, 1, '2999-01-01T00:00:00.000Z')").run(await sha256Hex(TOKEN));
  const auth = { ...ORIGIN, Authorization: `Bearer ${TOKEN}` };
  const buy = (plan = "pro", interval = "monthly", headers: Record<string, string> = auth, more: object = {}) => s.post("/v1/billing/checkout", { plan, interval, ...more }, headers);
  const bill = (status: SubscriptionStatus, plan = "starter", customer: string | null = "cus_1") =>
    s.db.prepare("UPDATE users SET plan = ?, subscription_status = ?, stripe_customer_id = ?, stripe_subscription_id = 'sub_1'").run(plan, status, customer);
  let n = 0;
  const event = async (type: string, object: object) => {
    const body = JSON.stringify({ id: `evt_${++n}`, type, data: { object } });
    const t = Math.floor(Date.now() / 1000);
    const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(SECRET), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
    const mac = new Uint8Array(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(`${t}.${body}`)));
    const res = await s.call("/v1/billing/webhook", { method: "POST", headers: { "Stripe-Signature": `t=${t},v1=${[...mac].map((b) => b.toString(16).padStart(2, "0")).join("")}` }, body });
    expect(res.status).toBe(200);
  };
  return { ...s, auth, buy, bill, event };
}

describe("hasBilledSubscription", () => {
  it("is true only for a Stripe customer whose subscription is being billed", () => {
    const check = (subscription_status: SubscriptionStatus, stripe_customer_id: string | null = "cus_1") => hasBilledSubscription({ subscription_status, stripe_customer_id });
    for (const status of BILLED) expect([status, check(status)]).toEqual([status, true]);
    for (const status of NOT_BILLED) expect([status, check(status)]).toEqual([status, false]);
    for (const status of BILLED) expect([status, check(status, null)]).toEqual([status, false]);
  });
});

describe("a customer with a subscription", () => {
  it("can't start a second one, on any plan or interval, and Stripe is never called", async () => {
    const s = await start();
    for (const status of BILLED) {
      s.bill(status);
      for (const plan of ["starter", "pro"]) {
        for (const interval of ["monthly", "annual"]) {
          const res = await s.buy(plan, interval);
          expect(res.status).toBe(409);
          expect(res.headers.get("Access-Control-Allow-Origin")).toBe(ORIGIN.Origin);
          expect(await json(res)).toEqual({
            error: "existing_subscription",
            message: "You already have a subscription. Change your plan or payment details in the billing portal.",
            plan: "starter",
            subscription_status: status,
            portal_endpoint: "/v1/billing/portal",
          });
        }
      }
    }
    expect(stripe).toEqual([]);
  });

  it("is recognised by the session cookie too, whatever email the request names", async () => {
    const s = await start();
    s.bill("active");
    expect((await s.buy("pro", "monthly", { ...ORIGIN, Cookie: `pp_session=${TOKEN}` }, { email: "other@example.com" })).status).toBe(409);
    expect(stripe).toEqual([]);
  });

  it("still gets the ordinary error for a bad plan", async () => {
    const s = await start();
    s.bill("active");
    expect((await s.buy("enterprise")).status).toBe(400);
  });
});

describe("everyone else can still buy", () => {
  it("a customer whose subscription has lapsed keeps their Stripe customer", async () => {
    const s = await start();
    for (const status of NOT_BILLED) {
      s.bill(status, "free");
      expect([status, (await s.buy()).status]).toEqual([status, 200]);
    }
    expect(stripe.map((r) => r.form.customer)).toEqual(NOT_BILLED.map(() => "cus_1"));
  });

  it("an account given a plan by hand, with no Stripe customer", async () => {
    const s = await start();
    s.bill("active", "pro", null);
    expect((await s.buy()).status).toBe(200);
    expect(stripe[0].form.customer_email).toBe("buyer@example.com");
  });

  it("a visitor without a valid session, who isn't told whether an email has a subscription", async () => {
    const s = await start();
    s.bill("active");
    const known = await s.buy("pro", "monthly", ORIGIN, { email: "buyer@example.com" });
    const unknown = await s.buy("pro", "monthly", ORIGIN, { email: "new@example.com" });
    expect([known.status, unknown.status]).toEqual([200, 200]);
    expect(await json(known)).toEqual(await json(unknown));

    s.db.exec("UPDATE sessions SET revoked_at = '2026-12-27T00:00:00.000Z'");
    expect((await s.buy()).status).toBe(200);
  });
});

describe("after paying", () => {
  it("the buyer lands on the watchlist, and a canceled checkout goes back to pricing", async () => {
    const s = await start();
    await s.buy();
    expect(stripe[0].form.success_url).toBe("https://getpolicypeek.com/watchlist/?checkout=success");
    expect(stripe[0].form.cancel_url).toBe("https://getpolicypeek.com/pricing/?checkout=canceled");
  });

  it("the address follows APP_BASE_URL, with or without a trailing slash", async () => {
    for (const APP_BASE_URL of ["https://staging.example.com", "https://staging.example.com/"]) {
      const s = await start({ APP_BASE_URL });
      await s.buy();
      expect(stripe.at(-1)!.form.success_url).toBe("https://staging.example.com/watchlist/?checkout=success");
    }
  });
});

it("buy Starter, get refused a second checkout, upgrade in the portal, cancel, buy again", async () => {
  const s = await start();
  const plan = async () => (await json<{ user: { plan: string } }>(await s.call("/v1/auth/me", { headers: s.auth }))).user.plan;
  const paid = (subscription: string, bought: string) =>
    s.event("checkout.session.completed", { mode: "subscription", payment_status: "paid", customer: "cus_1", subscription, customer_details: { email: "buyer@example.com" }, metadata: { plan: bought } });

  expect((await s.buy("starter")).status).toBe(200);
  await paid("sub_1", "starter");
  expect(await plan()).toBe("starter");

  const refused = await s.buy("pro");
  expect(refused.status).toBe(409);
  const { portal_endpoint } = await json<{ portal_endpoint: string }>(refused);
  const portal = await s.post(portal_endpoint, {}, s.auth);
  expect(await json(portal)).toEqual({ ok: true, portal_url: "https://billing.stripe.com/p/session/test_1" });
  expect(stripe.at(-1)).toMatchObject({ path: "/v1/billing_portal/sessions", form: { customer: "cus_1" } });

  await s.event("customer.subscription.updated", { id: "sub_1", customer: "cus_1", status: "active", items: { data: [{ price: { id: "price_pro" } }] } });
  expect(await plan()).toBe("pro");
  expect((await s.buy("starter")).status).toBe(409);

  await s.event("customer.subscription.deleted", { id: "sub_1", customer: "cus_1", status: "canceled" });
  expect((await s.buy("pro")).status).toBe(200);
  await paid("sub_2", "pro");
  expect(await plan()).toBe("pro");
  expect(stripe.filter((r) => r.path === "/v1/checkout/sessions")).toHaveLength(2);
});

import { afterEach, describe, expect, it, vi } from "vitest";
import { json, setup } from "./v2/testDb";

const SECRET = "whsec_test_secret_0123456789abcdef";

async function stripeSignature(payload: string): Promise<string> {
  const t = Math.floor(Date.now() / 1000);
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(SECRET), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const mac = new Uint8Array(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(`${t}.${payload}`)));
  return `t=${t},v1=${[...mac].map((b) => b.toString(16).padStart(2, "0")).join("")}`;
}

async function start() {
  const s = await setup({
    env: { STRIPE_WEBHOOK_SECRET: SECRET, STRIPE_SECRET_KEY: "test", RESEND_API_KEY: "test", STRIPE_PRICE_PRO_MONTHLY: "price_pro", STRIPE_PRICE_STARTER_MONTHLY: "price_starter" },
  });
  let n = 0;
  const event = async (type: string, object: object, id = `evt_${++n}`) => {
    const body = JSON.stringify({ id, type, data: { object } });
    return s.call("/v1/billing/webhook", { method: "POST", headers: { "Stripe-Signature": await stripeSignature(body) }, body });
  };
  const checkout = (customer: string, subscription: string, plan = "pro", email = "buyer@example.com", id?: string) =>
    event("checkout.session.completed", { mode: "subscription", payment_status: "paid", customer, subscription, customer_details: { email }, metadata: { plan } }, id);
  const subscription = (what: "created" | "updated" | "deleted", id: string, status: string, over: object = {}) =>
    event(`customer.subscription.${what}`, { id, customer: "cus_1", status, items: { data: [{ price: { id: "price_pro" } }] }, ...over });
  const account = (email = "buyer@example.com") => {
    const u = s.db.prepare("SELECT plan, subscription_status, stripe_customer_id, stripe_subscription_id FROM users WHERE email = ?").get(email) as Record<string, string>;
    return [u.plan, u.subscription_status, u.stripe_customer_id, u.stripe_subscription_id];
  };
  return { ...s, event, checkout, subscription, account };
}
afterEach(() => vi.restoreAllMocks());

describe("a Stripe event that could not be applied", () => {
  it("is not marked as handled, so Stripe's retry still activates or cancels the plan", async () => {
    const s = await start();
    const failing = "CREATE TRIGGER d1_down BEFORE UPDATE ON users BEGIN SELECT RAISE(ABORT, 'D1 is down'); END";

    s.db.exec(failing);
    await expect(s.checkout("cus_1", "sub_1", "pro", undefined, "evt_pay")).rejects.toThrow();
    s.db.exec("DROP TRIGGER d1_down");
    expect(await json(await s.checkout("cus_1", "sub_1", "pro", undefined, "evt_pay"))).toEqual({ ok: true });
    expect(s.account()).toEqual(["pro", "active", "cus_1", "sub_1"]);

    s.db.exec(failing);
    await expect(s.event("customer.subscription.deleted", { id: "sub_1", customer: "cus_1" }, "evt_cancel")).rejects.toThrow();
    s.db.exec("DROP TRIGGER d1_down");
    expect(await json(await s.event("customer.subscription.deleted", { id: "sub_1", customer: "cus_1" }, "evt_cancel"))).toEqual({ ok: true });
    expect(s.account()).toEqual(["free", "canceled", "cus_1", "sub_1"]);
  });

  it("is applied once when it was handled", async () => {
    const s = await start();
    await s.checkout("cus_1", "sub_1", "pro", undefined, "evt_pay");
    s.db.exec("UPDATE users SET plan = 'starter'");
    expect(await json(await s.checkout("cus_1", "sub_1", "pro", undefined, "evt_pay"))).toEqual({ ok: true, duplicate: true });
    expect(s.account()[0]).toBe("starter");
  });
});

describe("Stripe events that arrive late or out of order", () => {
  it("never bring a canceled subscription back", async () => {
    const s = await start();
    await s.checkout("cus_1", "sub_1");
    await s.subscription("deleted", "sub_1", "canceled");
    const ended = ["free", "canceled", "cus_1", "sub_1"];
    await s.subscription("updated", "sub_1", "active");
    await s.subscription("created", "sub_1", "active");
    await s.event("invoice.payment_failed", { customer: "cus_1", subscription: "sub_1" });
    expect(await json(await s.checkout("cus_1", "sub_1"))).toEqual({ ok: true, ignored: true });
    expect(s.account()).toEqual(ended);
  });

  it("about an old subscription don't touch the one in use", async () => {
    const s = await start();
    await s.checkout("cus_1", "sub_1");
    await s.checkout("cus_1", "sub_2");
    const inUse = ["pro", "active", "cus_1", "sub_2"];
    await s.subscription("updated", "sub_1", "past_due", { items: { data: [{ price: { id: "price_starter" } }] } });
    await s.subscription("deleted", "sub_1", "canceled");
    await s.event("invoice.payment_failed", { customer: "cus_1", subscription: "sub_1" });
    await s.event("invoice.payment_failed", { customer: "cus_1", parent: { subscription_details: { subscription: "sub_1" } } });
    await s.subscription("created", "sub_3", "incomplete");
    expect(s.account()).toEqual(inUse);
  });

  it("still apply normal changes: a failed payment, recovery, a plan change and a cancellation", async () => {
    const s = await start();
    await s.checkout("cus_1", "sub_1");
    await s.event("invoice.payment_failed", { customer: "cus_1", parent: { subscription_details: { subscription: "sub_1" } } });
    expect(s.account()[1]).toBe("past_due");
    await s.subscription("updated", "sub_1", "active", { items: { data: [{ price: { id: "price_starter" } }] } });
    expect(s.account()).toEqual(["starter", "active", "cus_1", "sub_1"]);
    await s.subscription("deleted", "sub_1", "canceled");
    expect(s.account()).toEqual(["free", "canceled", "cus_1", "sub_1"]);
    // A subscription added in the Stripe dashboard afterwards.
    await s.subscription("created", "sub_2", "active");
    expect(s.account()).toEqual(["pro", "active", "cus_1", "sub_2"]);
  });
});

describe("a checkout under another Stripe customer", () => {
  it("activates a returning customer whose old subscription has ended", async () => {
    const s = await start();
    await s.checkout("cus_1", "sub_1", "starter");
    await s.subscription("deleted", "sub_1", "canceled");
    expect(await json(await s.checkout("cus_2", "sub_2"))).toEqual({ ok: true });
    expect(s.account()).toEqual(["pro", "active", "cus_2", "sub_2"]);
    await s.subscription("deleted", "sub_1", "canceled"); // cus_1 is no longer on file
    expect(s.account()[1]).toBe("active");
  });

  it("changes nothing while a subscription is in use, even a past-due one, and says so in the log", async () => {
    const s = await start();
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    await s.checkout("cus_1", "sub_1");
    for (const status of ["active", "past_due"]) {
      s.db.prepare("UPDATE users SET subscription_status = ?").run(status);
      expect(await json(await s.checkout("cus_2", "sub_2", "starter"))).toEqual({ ok: true, ignored: true });
      expect(s.account()).toEqual(["pro", status, "cus_1", "sub_1"]);
    }
    expect(String(warn.mock.calls[0])).toContain("PAID CHECKOUT NOT APPLIED");
    expect(JSON.stringify(warn.mock.calls)).not.toContain("buyer@example.com");
  });

  it("stays with the account that has the Stripe customer when its email there has changed", async () => {
    const s = await start();
    await s.checkout("cus_1", "sub_1", "starter");
    await s.checkout("cus_1", "sub_2", "pro", "new-address@example.com");
    expect(s.account()).toEqual(["pro", "active", "cus_1", "sub_2"]);
    expect(s.db.prepare("SELECT COUNT(*) AS n FROM users").get()).toEqual({ n: 1 });
  });
});

describe("request bodies on the public account and billing routes", () => {
  const ROUTES = ["/v1/auth/magic-link", "/v1/auth/verify", "/v1/billing/checkout", "/v1/billing/webhook"];

  it("are read only up to the cap, whatever Content-Length says", async () => {
    const s = await start();
    for (const path of ROUTES) {
      let sent = 0;
      const body = new ReadableStream({
        pull(c) {
          sent += 65_536;
          if (sent > 20_000_000) c.close();
          else c.enqueue(new Uint8Array(65_536).fill(32));
        },
      });
      const res = await s.call(path, { method: "POST", body, duplex: "half" } as RequestInit);
      expect([path, res.status, sent < 1_500_000]).toEqual([path, 413, true]);
    }
  });

  it("must be a JSON object", async () => {
    const s = await start();
    for (const path of ROUTES.slice(0, 3)) {
      for (const body of ["null", "[]", "5", '"x"', "{", ""]) {
        expect([path, body, (await s.call(path, { method: "POST", body })).status]).toEqual([path, body, 400]);
      }
    }
  });
});

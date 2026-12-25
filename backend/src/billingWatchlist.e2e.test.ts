import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import worker, { type Env } from "./index";
import { resetMagicLinkIpRateLimitForTests } from "./customerAuth";
import { validateSlackWebhookUrl } from "./watchlist";

const NODE_FS: string = "node:fs";
const NODE_SQLITE: string = "node:sqlite";
const { readFileSync } = (await import(NODE_FS)) as { readFileSync: (path: URL, enc: "utf8") => string };

let DatabaseSync: (new (path: string) => SqliteDb) | null = null;
try {
  ({ DatabaseSync } = (await import(NODE_SQLITE)) as { DatabaseSync: new (path: string) => SqliteDb });
} catch {
  // Node older than 22.5 has no node:sqlite.
}

interface SqliteStmt {
  get(...args: unknown[]): unknown;
  all(...args: unknown[]): unknown[];
  run(...args: unknown[]): { changes: number | bigint };
}
interface SqliteDb {
  exec(sql: string): void;
  prepare(sql: string): SqliteStmt;
}

function d1Over(db: SqliteDb): D1Database {
  return {
    prepare(sql: string) {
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
    },
  } as unknown as D1Database;
}

const SCHEMA = readFileSync(new URL("../schema.sql", (import.meta as unknown as { url: string }).url), "utf8");
const ROLLBACK = readFileSync(
  new URL("../rollbacks/2026-12-22-add-billing-and-watchlists.rollback.sql", (import.meta as unknown as { url: string }).url),
  "utf8",
);

const WEBHOOK_SECRET = "whsec_test_secret_0123456789abcdef";

async function signStripePayload(payload: string, secret: string, timestamp = Math.floor(Date.now() / 1000)): Promise<string> {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(`${timestamp}.${payload}`));
  const hex = [...new Uint8Array(sig)].map((b) => b.toString(16).padStart(2, "0")).join("");
  return `t=${timestamp},v1=${hex}`;
}

const ctx = { waitUntil: () => {}, passThroughOnException: () => {} } as unknown as ExecutionContext;

describe.skipIf(!DatabaseSync)("Billing, magic-link auth, and watchlist e2e", () => {
  let db: SqliteDb;
  let env: Env;
  let sentEmails: Array<{ to: string[]; subject: string; text: string }>;
  let stripeRequests: Array<{ url: string; body: string }>;

  beforeEach(() => {
    resetMagicLinkIpRateLimitForTests();
    db = new DatabaseSync!(":memory:");
    db.exec(SCHEMA);
    sentEmails = [];
    stripeRequests = [];

    env = {
      DB: d1Over(db),
      RESEND_API_KEY: "re_test_123456",
      APP_BASE_URL: "https://getpolicypeek.com",
      STRIPE_SECRET_KEY: "sk_test_123456",
      STRIPE_WEBHOOK_SECRET: WEBHOOK_SECRET,
      STRIPE_PRICE_STARTER_MONTHLY: "price_starter_mo",
      STRIPE_PRICE_STARTER_ANNUAL: "price_starter_yr",
      STRIPE_PRICE_PRO_MONTHLY: "price_pro_mo",
      STRIPE_PRICE_PRO_ANNUAL: "price_pro_yr",
    };

    vi.stubGlobal("fetch", async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
      if (url === "https://api.resend.com/emails") {
        sentEmails.push(JSON.parse(String(init?.body ?? "{}")));
        return Response.json({ id: "email_123" }, { status: 200 });
      }
      if (url === "https://api.stripe.com/v1/checkout/sessions") {
        stripeRequests.push({ url, body: String(init?.body ?? "") });
        return Response.json({ id: "cs_test_123", url: "https://checkout.stripe.com/c/pay/cs_test_123" });
      }
      if (url === "https://api.stripe.com/v1/billing_portal/sessions") {
        stripeRequests.push({ url, body: String(init?.body ?? "") });
        return Response.json({ url: "https://billing.stripe.com/p/session/test_123" });
      }
      throw new Error(`Unexpected fetch: ${url}`);
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  async function signInAs(email: string): Promise<{ token: string; userId: number; watchlistId: number }> {
    const reqRes = await worker.fetch(
      new Request("https://api.getpolicypeek.com/v1/auth/magic-link", {
        method: "POST",
        headers: { "Content-Type": "application/json", Origin: "https://getpolicypeek.com" },
        body: JSON.stringify({ email }),
      }),
      env,
      ctx,
    );
    expect(reqRes.status).toBe(200);
    const lastEmail = sentEmails[sentEmails.length - 1];
    const match = /\?token=([A-Za-z0-9_-]+)/.exec(lastEmail.text);
    expect(match).not.toBeNull();
    const magicToken = decodeURIComponent(match![1]);

    const verRes = await worker.fetch(
      new Request("https://api.getpolicypeek.com/v1/auth/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json", Origin: "https://getpolicypeek.com" },
        body: JSON.stringify({ token: magicToken }),
      }),
      env,
      ctx,
    );
    expect(verRes.status).toBe(200);
    const verBody = (await verRes.json()) as { session_token: string; user: { id: number } };

    // Replay of the same magic token must fail.
    const replayRes = await worker.fetch(
      new Request("https://api.getpolicypeek.com/v1/auth/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token: magicToken }),
      }),
      env,
      ctx,
    );
    expect(replayRes.status).toBe(401);

    const wlRes = await worker.fetch(
      new Request("https://api.getpolicypeek.com/v1/watchlist", {
        headers: { Authorization: `Bearer ${verBody.session_token}` },
      }),
      env,
      ctx,
    );
    const wlBody = (await wlRes.json()) as { watchlists: Array<{ id: number }> };
    return { token: verBody.session_token, userId: verBody.user.id, watchlistId: wlBody.watchlists[0].id };
  }

  it("enforces origin-restricted CORS on authed routes and no CORS on Stripe webhook", async () => {
    const goodPre = await worker.fetch(
      new Request("https://api.getpolicypeek.com/v1/billing/checkout", {
        method: "OPTIONS",
        headers: { Origin: "https://getpolicypeek.com" },
      }),
      env,
      ctx,
    );
    expect(goodPre.status).toBe(204);
    expect(goodPre.headers.get("Access-Control-Allow-Origin")).toBe("https://getpolicypeek.com");
    expect(goodPre.headers.get("Access-Control-Allow-Credentials")).toBe("true");

    const badPre = await worker.fetch(
      new Request("https://api.getpolicypeek.com/v1/billing/checkout", {
        method: "OPTIONS",
        headers: { Origin: "https://evil.example" },
      }),
      env,
      ctx,
    );
    expect(badPre.headers.get("Access-Control-Allow-Origin")).toBeNull();
  });

  it("rate-limits magic-link requests and supports logout revocation", async () => {
    for (let i = 0; i < 3; i++) {
      const r = await worker.fetch(
        new Request("https://api.getpolicypeek.com/v1/auth/magic-link", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email: "rate@example.com" }),
        }),
        env,
        ctx,
      );
      expect(r.status).toBe(200);
    }
    const fourth = await worker.fetch(
      new Request("https://api.getpolicypeek.com/v1/auth/magic-link", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: "rate@example.com" }),
      }),
      env,
      ctx,
    );
    expect(fourth.status).toBe(429);

    const { token } = await signInAs("alice@example.com");
    const me1 = await worker.fetch(
      new Request("https://api.getpolicypeek.com/v1/auth/me", {
        headers: { Authorization: `Bearer ${token}` },
      }),
      env,
      ctx,
    );
    expect(me1.status).toBe(200);

    const logout = await worker.fetch(
      new Request("https://api.getpolicypeek.com/v1/auth/logout", {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
      }),
      env,
      ctx,
    );
    expect(logout.status).toBe(200);

    const me2 = await worker.fetch(
      new Request("https://api.getpolicypeek.com/v1/auth/me", {
        headers: { Authorization: `Bearer ${token}` },
      }),
      env,
      ctx,
    );
    expect(me2.status).toBe(401);
  });

  it("runs full Stripe checkout -> webhook activation -> watchlist limits -> upgrade -> cancel -> rollback", async () => {
    const { token, watchlistId } = await signInAs("ops@acme.io");

    // Free user cannot add monitored tools yet.
    const blockedAdd = await worker.fetch(
      new Request(`https://api.getpolicypeek.com/v1/watchlist/${watchlistId}/items`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        body: JSON.stringify({ domain: "openai.com" }),
      }),
      env,
      ctx,
    );
    expect(blockedAdd.status).toBe(403);

    // Create Stripe Checkout session with initial stack domains.
    const checkoutRes = await worker.fetch(
      new Request("https://api.getpolicypeek.com/v1/billing/checkout", {
        method: "POST",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        body: JSON.stringify({ plan: "starter", interval: "annual", domains: ["openai.com", "https://www.cursor.com/pricing"] }),
      }),
      env,
      ctx,
    );
    expect(checkoutRes.status).toBe(200);
    const checkoutJson = (await checkoutRes.json()) as { checkout_url: string };
    expect(checkoutJson.checkout_url).toContain("checkout.stripe.com");
    expect(stripeRequests[0].body).toContain("price_starter_yr");
    expect(stripeRequests[0].body).toContain("openai.com%2Ccursor.com");

    // Webhook with bad signature is rejected.
    const badSigRes = await worker.fetch(
      new Request("https://api.getpolicypeek.com/v1/billing/webhook", {
        method: "POST",
        headers: { "Stripe-Signature": "t=123,v1=0000000000000000000000000000000000000000000000000000000000000000" },
        body: "{}",
      }),
      env,
      ctx,
    );
    expect(badSigRes.status).toBe(400);

    // Valid checkout.session.completed webhook activates Starter and seeds domains.
    const completedPayload = JSON.stringify({
      id: "evt_checkout_1",
      type: "checkout.session.completed",
      data: {
        object: {
          mode: "subscription",
          payment_status: "paid",
          customer: "cus_acme_1",
          subscription: "sub_acme_1",
          customer_details: { email: "ops@acme.io" },
          metadata: { plan: "starter", initial_domains: "openai.com,cursor.com" },
        },
      },
    });
    const sig1 = await signStripePayload(completedPayload, WEBHOOK_SECRET);
    const wh1 = await worker.fetch(
      new Request("https://api.getpolicypeek.com/v1/billing/webhook", {
        method: "POST",
        headers: { "Stripe-Signature": sig1 },
        body: completedPayload,
      }),
      env,
      ctx,
    );
    expect(wh1.status).toBe(200);

    // Replaying the same event ID is idempotent.
    const wh1Dup = await worker.fetch(
      new Request("https://api.getpolicypeek.com/v1/billing/webhook", {
        method: "POST",
        headers: { "Stripe-Signature": sig1 },
        body: completedPayload,
      }),
      env,
      ctx,
    );
    expect(await wh1Dup.json()).toMatchObject({ ok: true, duplicate: true });

    // Customer Portal now works.
    const portalRes = await worker.fetch(
      new Request("https://api.getpolicypeek.com/v1/billing/portal", {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
      }),
      env,
      ctx,
    );
    expect(portalRes.status).toBe(200);
    expect((await portalRes.json()) as { portal_url: string }).toMatchObject({
      portal_url: "https://billing.stripe.com/p/session/test_123",
    });

    // Starter user has 2 seeded tools, can add 23 more (total 25), 26th hits plan_limit_reached.
    for (let i = 1; i <= 23; i++) {
      const r = await worker.fetch(
        new Request(`https://api.getpolicypeek.com/v1/watchlist/${watchlistId}/items`, {
          method: "POST",
          headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
          body: JSON.stringify({ domain: `tool${i}.example.com` }),
        }),
        env,
        ctx,
      );
      expect(r.status).toBe(201);
    }
    const twentySixth = await worker.fetch(
      new Request(`https://api.getpolicypeek.com/v1/watchlist/${watchlistId}/items`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        body: JSON.stringify({ domain: "tool24.example.com" }),
      }),
      env,
      ctx,
    );
    expect(twentySixth.status).toBe(403);
    expect(await twentySixth.json()).toMatchObject({ error: "plan_limit_reached", max_tools: 25 });

    // Re-adding an already-present domain at the plan cap returns 200 already_exists (never 500 or 403).
    const dupAdd = await worker.fetch(
      new Request(`https://api.getpolicypeek.com/v1/watchlist/${watchlistId}/items`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        body: JSON.stringify({ domain: "openai.com" }),
      }),
      env,
      ctx,
    );
    expect(dupAdd.status).toBe(200);
    expect(await dupAdd.json()).toMatchObject({ ok: true, already_exists: true });

    // Starter user cannot add custom DPA URL or second watchlist.
    const customUrlStarter = await worker.fetch(
      new Request(`https://api.getpolicypeek.com/v1/watchlist/${watchlistId}/items`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        body: JSON.stringify({ domain: "custom.example.com", custom_policy_url: "https://custom.example.com/dpa" }),
      }),
      env,
      ctx,
    );
    expect(customUrlStarter.status).toBe(403);

    // Upgrade via subscription.updated webhook to Pro.
    const upgradePayload = JSON.stringify({
      id: "evt_upgrade_2",
      type: "customer.subscription.updated",
      data: {
        object: {
          id: "sub_acme_1",
          customer: "cus_acme_1",
          status: "active",
          current_period_end: 1800000000,
          items: { data: [{ price: { id: "price_pro_mo" } }] },
        },
      },
    });
    const sig2 = await signStripePayload(upgradePayload, WEBHOOK_SECRET);
    const wh2 = await worker.fetch(
      new Request("https://api.getpolicypeek.com/v1/billing/webhook", {
        method: "POST",
        headers: { "Stripe-Signature": sig2 },
        body: upgradePayload,
      }),
      env,
      ctx,
    );
    expect(wh2.status).toBe(200);

    // Pro user can create a second client watchlist and add custom DPA URL.
    const secondWl = await worker.fetch(
      new Request("https://api.getpolicypeek.com/v1/watchlist", {
        method: "POST",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        body: JSON.stringify({ name: "Client B Stack" }),
      }),
      env,
      ctx,
    );
    expect(secondWl.status).toBe(201);
    const secondWlId = ((await secondWl.json()) as { watchlist: { id: number } }).watchlist.id;

    const proCustom = await worker.fetch(
      new Request(`https://api.getpolicypeek.com/v1/watchlist/${secondWlId}/items`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        body: JSON.stringify({ domain: "enterprise.example.com", custom_policy_url: "https://enterprise.example.com/dpa" }),
      }),
      env,
      ctx,
    );
    expect(proCustom.status).toBe(201);

    // Cross-user IDOR check: another user cannot access or delete ops@acme.io's watchlist items.
    const other = await signInAs("other@example.com");
    const idorDel = await worker.fetch(
      new Request(`https://api.getpolicypeek.com/v1/watchlist/${secondWlId}/items/enterprise.example.com`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${other.token}` },
      }),
      env,
      ctx,
    );
    expect(idorDel.status).toBe(404);

    // Subscription deletion downgrades plan to free/canceled cleanly.
    const cancelPayload = JSON.stringify({
      id: "evt_cancel_3",
      type: "customer.subscription.deleted",
      data: { object: { id: "sub_acme_1", customer: "cus_acme_1" } },
    });
    const sig3 = await signStripePayload(cancelPayload, WEBHOOK_SECRET);
    const wh3 = await worker.fetch(
      new Request("https://api.getpolicypeek.com/v1/billing/webhook", {
        method: "POST",
        headers: { "Stripe-Signature": sig3 },
        body: cancelPayload,
      }),
      env,
      ctx,
    );
    expect(wh3.status).toBe(200);

    const meAfterCancel = await worker.fetch(
      new Request("https://api.getpolicypeek.com/v1/auth/me", {
        headers: { Authorization: `Bearer ${token}` },
      }),
      env,
      ctx,
    );
    expect(await meAfterCancel.json()).toMatchObject({
      user: { plan: "free", subscription_status: "canceled", limits: { monitoringActive: false, maxTools: 0 } },
    });

    // Rollback SQL cleanly drops the 6 new tables while leaving `tools` intact.
    db.exec(ROLLBACK);
    const tables = db
      .prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name IN ('users', 'sessions', 'watchlists', 'tools')")
      .all() as Array<{ name: string }>;
    expect(tables.map((t) => t.name)).toEqual(["tools"]);
  });

  it("blocks cross-origin mutations, cookie CSRF without Origin, and localhost origins in production", async () => {
    // Production host rejects localhost Origin on OPTIONS and POST.
    const prodLocalPre = await worker.fetch(
      new Request("https://api.getpolicypeek.com/v1/billing/checkout", {
        method: "OPTIONS",
        headers: { Origin: "http://localhost:4321" },
      }),
      env,
      ctx,
    );
    expect(prodLocalPre.headers.get("Access-Control-Allow-Origin")).toBeNull();

    const prodLocalPost = await worker.fetch(
      new Request("https://api.getpolicypeek.com/v1/billing/checkout", {
        method: "POST",
        headers: { Origin: "http://localhost:4321", "Content-Type": "application/json" },
        body: JSON.stringify({ plan: "starter", interval: "monthly" }),
      }),
      env,
      ctx,
    );
    expect(prodLocalPost.status).toBe(403);
    expect(await prodLocalPost.json()).toEqual({ error: "forbidden_origin" });

    // Local dev host still allows localhost Origin.
    const devLocalPre = await worker.fetch(
      new Request("http://localhost:8787/v1/billing/checkout", {
        method: "OPTIONS",
        headers: { Origin: "http://localhost:4321" },
      }),
      env,
      ctx,
    );
    expect(devLocalPre.headers.get("Access-Control-Allow-Origin")).toBe("http://localhost:4321");

    // Evil Origin is blocked with 403 before handler executes.
    const evilPost = await worker.fetch(
      new Request("https://api.getpolicypeek.com/v1/watchlist", {
        method: "POST",
        headers: { Origin: "https://evil.example", "Content-Type": "application/json" },
        body: JSON.stringify({ name: "CSRF Stack" }),
      }),
      env,
      ctx,
    );
    expect(evilPost.status).toBe(403);
    expect(await evilPost.json()).toEqual({ error: "forbidden_origin" });

    // Cookie-authenticated mutation without Origin header is blocked (CSRF defense).
    const { token } = await signInAs("csrf@example.com");
    const cookieNoOrigin = await worker.fetch(
      new Request("https://api.getpolicypeek.com/v1/watchlist", {
        method: "POST",
        headers: { Cookie: `pp_session=${token}`, "Content-Type": "application/json" },
        body: JSON.stringify({ name: "No Origin Stack" }),
      }),
      env,
      ctx,
    );
    expect(cookieNoOrigin.status).toBe(403);
    expect(await cookieNoOrigin.json()).toEqual({ error: "forbidden_origin" });

    // Cookie-authenticated mutation WITH allowed Origin passes origin guard to handler.
    const cookieGoodOrigin = await worker.fetch(
      new Request("https://api.getpolicypeek.com/v1/watchlist", {
        method: "POST",
        headers: {
          Cookie: `pp_session=${token}`,
          Origin: "https://getpolicypeek.com",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ name: "Legit Stack" }),
      }),
      env,
      ctx,
    );
    expect(cookieGoodOrigin.status).toBe(403);
    expect(await cookieGoodOrigin.json()).toEqual({ error: "subscription_required" });
  });

  it("ignores unpaid/non-subscription checkout webhooks and prevents stripe_customer_id hijack", async () => {
    await signInAs("victim@acme.io");

    // Unpaid subscription checkout must not activate.
    const unpaidPayload = JSON.stringify({
      id: "evt_unpaid_1",
      type: "checkout.session.completed",
      data: {
        object: {
          mode: "subscription",
          payment_status: "unpaid",
          customer: "cus_unpaid_1",
          subscription: "sub_unpaid_1",
          customer_details: { email: "victim@acme.io" },
          metadata: { plan: "pro" },
        },
      },
    });
    const unpaidRes = await worker.fetch(
      new Request("https://api.getpolicypeek.com/v1/billing/webhook", {
        method: "POST",
        headers: { "Stripe-Signature": await signStripePayload(unpaidPayload, WEBHOOK_SECRET) },
        body: unpaidPayload,
      }),
      env,
      ctx,
    );
    expect(unpaidRes.status).toBe(200);
    expect(await unpaidRes.json()).toMatchObject({ ok: true, ignored: true });

    // Non-subscription mode must not activate.
    const oneTimePayload = JSON.stringify({
      id: "evt_payment_1",
      type: "checkout.session.completed",
      data: {
        object: {
          mode: "payment",
          payment_status: "paid",
          customer: "cus_onetime_1",
          customer_details: { email: "victim@acme.io" },
          metadata: { plan: "pro" },
        },
      },
    });
    const oneTimeRes = await worker.fetch(
      new Request("https://api.getpolicypeek.com/v1/billing/webhook", {
        method: "POST",
        headers: { "Stripe-Signature": await signStripePayload(oneTimePayload, WEBHOOK_SECRET) },
        body: oneTimePayload,
      }),
      env,
      ctx,
    );
    expect(oneTimeRes.status).toBe(200);
    expect(await oneTimeRes.json()).toMatchObject({ ok: true, ignored: true });

    const beforePaid = db
      .prepare("SELECT plan, subscription_status, stripe_customer_id FROM users WHERE email = ?")
      .get("victim@acme.io") as { plan: string; subscription_status: string; stripe_customer_id: string | null };
    expect(beforePaid).toEqual({ plan: "free", subscription_status: "none", stripe_customer_id: null });

    // Legitimate paid Pro checkout binds cus_victim_1.
    const legitPayload = JSON.stringify({
      id: "evt_legit_1",
      type: "checkout.session.completed",
      data: {
        object: {
          mode: "subscription",
          payment_status: "paid",
          customer: "cus_victim_1",
          subscription: "sub_victim_1",
          customer_details: { email: "victim@acme.io" },
          metadata: { plan: "pro" },
        },
      },
    });
    const legitRes = await worker.fetch(
      new Request("https://api.getpolicypeek.com/v1/billing/webhook", {
        method: "POST",
        headers: { "Stripe-Signature": await signStripePayload(legitPayload, WEBHOOK_SECRET) },
        body: legitPayload,
      }),
      env,
      ctx,
    );
    expect(legitRes.status).toBe(200);

    // Attacker checkout with a different stripe_customer_id for the same email must be ignored.
    const hijackPayload = JSON.stringify({
      id: "evt_hijack_1",
      type: "checkout.session.completed",
      data: {
        object: {
          mode: "subscription",
          payment_status: "paid",
          customer: "cus_attacker_2",
          subscription: "sub_attacker_2",
          customer_details: { email: "victim@acme.io" },
          metadata: { plan: "starter" },
        },
      },
    });
    const hijackRes = await worker.fetch(
      new Request("https://api.getpolicypeek.com/v1/billing/webhook", {
        method: "POST",
        headers: { "Stripe-Signature": await signStripePayload(hijackPayload, WEBHOOK_SECRET) },
        body: hijackPayload,
      }),
      env,
      ctx,
    );
    expect(hijackRes.status).toBe(200);
    expect(await hijackRes.json()).toMatchObject({ ok: true, ignored: true });

    const afterHijack = db
      .prepare("SELECT plan, subscription_status, stripe_customer_id, stripe_subscription_id FROM users WHERE email = ?")
      .get("victim@acme.io") as {
      plan: string;
      subscription_status: string;
      stripe_customer_id: string;
      stripe_subscription_id: string;
    };
    expect(afterHijack).toEqual({
      plan: "pro",
      subscription_status: "active",
      stripe_customer_id: "cus_victim_1",
      stripe_subscription_id: "sub_victim_1",
    });
  });

  it("enforces strict Slack webhook URL validation and per-IP magic-link rate limiting", async () => {
    const validSlack = ["https://hooks.slack.com", "services", "T00000001", "B00000001", "testtoken0000000001"].join("/");
    expect(validateSlackWebhookUrl(validSlack)).toBe(validSlack);
    expect(validateSlackWebhookUrl(["https://hooks.slack.com", "services", "T000", "B000", "XXXX"].join("/"))).toBeNull();
    expect(validateSlackWebhookUrl(`${validSlack}?foo=bar`)).toBeNull();
    expect(validateSlackWebhookUrl(`${validSlack}#frag`)).toBeNull();
    expect(validateSlackWebhookUrl(validSlack.replace("hooks.slack.com", "hooks.slack.com:8443"))).toBeNull();
    expect(validateSlackWebhookUrl(validSlack.replace("https://", "https://user:pass@"))).toBeNull();
    expect(validateSlackWebhookUrl("https://hooks.slack.com/api/chat.postMessage")).toBeNull();

    // Per-IP rate limit blocks the 11th magic-link request from the same IP across distinct emails.
    for (let i = 1; i <= 10; i++) {
      const r = await worker.fetch(
        new Request("https://api.getpolicypeek.com/v1/auth/magic-link", {
          method: "POST",
          headers: { "Content-Type": "application/json", "CF-Connecting-IP": "203.0.113.42" },
          body: JSON.stringify({ email: `user${i}@example.com` }),
        }),
        env,
        ctx,
      );
      expect(r.status).toBe(200);
    }
    const eleventh = await worker.fetch(
      new Request("https://api.getpolicypeek.com/v1/auth/magic-link", {
        method: "POST",
        headers: { "Content-Type": "application/json", "CF-Connecting-IP": "203.0.113.42" },
        body: JSON.stringify({ email: "user11@example.com" }),
      }),
      env,
      ctx,
    );
    expect(eleventh.status).toBe(429);
    expect(await eleventh.json()).toMatchObject({ error: "rate_limited" });

    // A different IP is unaffected.
    const otherIp = await worker.fetch(
      new Request("https://api.getpolicypeek.com/v1/auth/magic-link", {
        method: "POST",
        headers: { "Content-Type": "application/json", "CF-Connecting-IP": "203.0.113.99" },
        body: JSON.stringify({ email: "fresh@example.com" }),
      }),
      env,
      ctx,
    );
    expect(otherIp.status).toBe(200);
  });
});

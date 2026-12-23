import { describe, it, expect } from "vitest";
import { createMagicLink, SESSION_COOKIE_NAME } from "./userAuth";
import { appOrigin, handleMonetizationRoute, type MonetizationEnv } from "./monetizationRoutes";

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

const ORIGIN = "https://getpolicypeek.com";
const API_BASE = "https://api.getpolicypeek.com";

function setupEnv(overrides: Partial<MonetizationEnv> = {}) {
  const sqlite = new DatabaseSync!(":memory:");
  sqlite.exec("PRAGMA foreign_keys = ON;");
  sqlite.exec(MIGRATION_SQL);
  const env: MonetizationEnv = {
    DB: d1Over(sqlite),
    APP_ORIGIN: ORIGIN,
    STRIPE_SECRET_KEY: "test_stripe_key_fixture",
    STRIPE_WEBHOOK_SECRET: "test_webhook_secret_fixture",
    STRIPE_PRICE_STARTER_MONTHLY: "price_starter_m_fixture",
    STRIPE_PRICE_STARTER_ANNUAL: "price_starter_y_fixture",
    STRIPE_PRICE_PRO_MONTHLY: "price_pro_m_fixture",
    STRIPE_PRICE_PRO_ANNUAL: "price_pro_y_fixture",
    ...overrides,
  };
  return { sqlite, env };
}

async function callRoute(
  env: MonetizationEnv,
  path: string,
  init: RequestInit = {},
  fetchImpl?: typeof fetch,
): Promise<Response> {
  const url = new URL(`${API_BASE}${path}`);
  const resp = await handleMonetizationRoute(new Request(url, init), env, url, fetchImpl);
  if (!resp) throw new Error(`Expected monetization route to handle ${path}`);
  return resp;
}

async function signWebhook(body: string, secret: string, ts: number): Promise<string> {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    enc.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const sig = await crypto.subtle.sign("HMAC", key, enc.encode(`${ts}.${body}`));
  const hex = [...new Uint8Array(sig)].map((b) => b.toString(16).padStart(2, "0")).join("");
  return `t=${ts},v1=${hex}`;
}

function extractCookiePair(setCookie: string | null): string {
  if (!setCookie) throw new Error("Missing Set-Cookie header");
  return setCookie.split(";")[0];
}

describe("appOrigin validation", () => {
  it("defaults to https://getpolicypeek.com and allows https or http://localhost only", () => {
    expect(appOrigin({})).toBe("https://getpolicypeek.com");
    expect(appOrigin({ APP_ORIGIN: "https://staging.getpolicypeek.com/path" })).toBe(
      "https://staging.getpolicypeek.com",
    );
    expect(appOrigin({ APP_ORIGIN: "http://localhost:4321" })).toBe("http://localhost:4321");
    expect(appOrigin({ APP_ORIGIN: "http://127.0.0.1:4321" })).toBe("http://127.0.0.1:4321");
    // Insecure non-localhost HTTP or invalid URLs fall back to production origin
    expect(appOrigin({ APP_ORIGIN: "http://evil.example.com" })).toBe("https://getpolicypeek.com");
    expect(appOrigin({ APP_ORIGIN: "not-a-url" })).toBe("https://getpolicypeek.com");
  });
});

describe.skipIf(!DatabaseSync)("monetizationRoutes HTTP integration", () => {
  it("returns null for non-monetization paths", async () => {
    const { env } = setupEnv();
    const url = new URL(`${API_BASE}/v1/lookup?domain=openai.com`);
    expect(await handleMonetizationRoute(new Request(url), env, url)).toBeNull();
  });

  it("pins credentialed CORS strictly to appOrigin and enforces CSRF Origin on mutations", async () => {
    const { env } = setupEnv();

    const preflight = await callRoute(env, "/v1/watchlist", { method: "OPTIONS" });
    expect(preflight.status).toBe(204);
    expect(preflight.headers.get("Access-Control-Allow-Origin")).toBe(ORIGIN);
    expect(preflight.headers.get("Access-Control-Allow-Origin")).not.toBe("*");
    expect(preflight.headers.get("Access-Control-Allow-Credentials")).toBe("true");
    expect(preflight.headers.get("Vary")).toBe("Origin");

    // Cross-origin POST rejected with 403
    const evilPost = await callRoute(env, "/v1/auth/magic-link", {
      method: "POST",
      headers: { Origin: "https://evil.example", "Content-Type": "application/json" },
      body: JSON.stringify({ email: "alice@example.com" }),
    });
    expect(evilPost.status).toBe(403);
    expect(await evilPost.json()).toEqual({ error: "forbidden_origin" });

    // Missing Origin header on POST also rejected with 403
    const noOriginPost = await callRoute(env, "/v1/auth/magic-link", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: "alice@example.com" }),
    });
    expect(noOriginPost.status).toBe(403);
  });

  it("handles magic-link request without leaking token, verifies session, and logs out", async () => {
    const { env } = setupEnv({ RESEND_API_KEY: "test_resend_key_fixture" });

    let emailedText = "";
    const fakeResendFetch: typeof fetch = async (_input, init) => {
      const payload = JSON.parse(String(init?.body ?? "{}")) as { text?: string };
      emailedText = payload.text ?? "";
      return Response.json({ id: "email_1" });
    };

    const reqLink = await callRoute(
      env,
      "/v1/auth/magic-link",
      {
        method: "POST",
        headers: { Origin: ORIGIN, "Content-Type": "application/json" },
        body: JSON.stringify({ email: "founder@acme.io" }),
      },
      fakeResendFetch,
    );
    expect(reqLink.status).toBe(200);
    expect(reqLink.headers.get("Cache-Control")).toBe("no-store");
    const linkRespJson = (await reqLink.json()) as Record<string, unknown>;
    expect(linkRespJson).toEqual({ ok: true });
    expect(linkRespJson).not.toHaveProperty("token");

    // Extract token from the simulated email
    const tokenMatch = emailedText.match(/#token=([A-Za-z0-9_-]+)/);
    expect(tokenMatch).not.toBeNull();
    const rawToken = decodeURIComponent(tokenMatch![1]);

    // Verify token -> sets HttpOnly Secure cookie
    const verifyResp = await callRoute(env, "/v1/auth/verify", {
      method: "POST",
      headers: { Origin: ORIGIN, "Content-Type": "application/json" },
      body: JSON.stringify({ token: rawToken }),
    });
    expect(verifyResp.status).toBe(200);
    const setCookie = verifyResp.headers.get("Set-Cookie");
    expect(setCookie).toContain(`${SESSION_COOKIE_NAME}=`);
    expect(setCookie).toContain("HttpOnly");
    expect(setCookie).toContain("Secure");
    expect(setCookie).toContain("SameSite=Lax");
    const cookieHeader = extractCookiePair(setCookie);

    // GET /v1/auth/me returns user summary
    const meResp = await callRoute(env, "/v1/auth/me", {
      method: "GET",
      headers: { Cookie: cookieHeader },
    });
    expect(meResp.status).toBe(200);
    const meJson = (await meResp.json()) as { user: Record<string, unknown> };
    expect(meJson.user).toMatchObject({
      email: "founder@acme.io",
      plan: "free",
      subscription_status: "inactive",
      tool_limit: 3,
      has_billing_portal: false,
    });

    // POST /v1/auth/logout clears cookie and revokes session
    const logoutResp = await callRoute(env, "/v1/auth/logout", {
      method: "POST",
      headers: { Origin: ORIGIN, Cookie: cookieHeader },
    });
    expect(logoutResp.status).toBe(200);
    expect(logoutResp.headers.get("Set-Cookie")).toContain("Max-Age=0");

    // Subsequent /v1/auth/me is now 401
    const meAfterLogout = await callRoute(env, "/v1/auth/me", {
      method: "GET",
      headers: { Cookie: cookieHeader },
    });
    expect(meAfterLogout.status).toBe(401);
  });

  it("supports authenticated watchlist CRUD and alert updates", async () => {
    const { env } = setupEnv();
    // Unauthenticated watchlist call is 401
    expect((await callRoute(env, "/v1/watchlist", { method: "GET" })).status).toBe(401);

    // Log in via magic link
    const link = await createMagicLink(env.DB, "ops@acme.io");
    const verify = await callRoute(env, "/v1/auth/verify", {
      method: "POST",
      headers: { Origin: ORIGIN, "Content-Type": "application/json" },
      body: JSON.stringify({ token: link.token }),
    });
    const cookie = extractCookiePair(verify.headers.get("Set-Cookie"));

    // Add tool
    const addResp = await callRoute(env, "/v1/watchlist/tools", {
      method: "POST",
      headers: { Origin: ORIGIN, Cookie: cookie, "Content-Type": "application/json" },
      body: JSON.stringify({ domain: "https://www.openai.com/policies" }),
    });
    expect(addResp.status).toBe(200);
    expect(await addResp.json()).toEqual({ ok: true, domain: "openai.com", count: 1, limit: 3 });

    // Update alerts (accepts Slack webhook, rejects SSRF)
    const badAlert = await callRoute(env, "/v1/watchlist/alerts", {
      method: "PUT",
      headers: { Origin: ORIGIN, Cookie: cookie, "Content-Type": "application/json" },
      body: JSON.stringify({ slack_webhook_url: "https://127.0.0.1/services/T1/B1/S1" }),
    });
    expect(badAlert.status).toBe(400);

    const goodAlert = await callRoute(env, "/v1/watchlist/alerts", {
      method: "PUT",
      headers: { Origin: ORIGIN, Cookie: cookie, "Content-Type": "application/json" },
      body: JSON.stringify({
        alert_email: "sec@acme.io",
        slack_webhook_url: "https://hooks.slack.com/services/T1/B2/secret3",
      }),
    });
    expect(goodAlert.status).toBe(200);

    // List watchlist
    const listResp = await callRoute(env, "/v1/watchlist", {
      method: "GET",
      headers: { Cookie: cookie },
    });
    expect(listResp.status).toBe(200);
    const listJson = (await listResp.json()) as {
      watchlist: { alert_email: string; slack_webhook_url: string };
      items: { tool_domain: string }[];
      limit: number;
    };
    expect(listJson.limit).toBe(3);
    expect(listJson.items.map((i) => i.tool_domain)).toEqual(["openai.com"]);
    expect(listJson.watchlist.alert_email).toBe("sec@acme.io");

    // Delete tool
    const delResp = await callRoute(env, "/v1/watchlist/tools/openai.com", {
      method: "DELETE",
      headers: { Origin: ORIGIN, Cookie: cookie },
    });
    expect(delResp.status).toBe(200);
    expect(await delResp.json()).toEqual({ ok: true, removed: true, domain: "openai.com" });
  });

  it("handles authenticated billing checkout/portal and HMAC-verified Stripe webhooks", async () => {
    const { sqlite, env } = setupEnv();

    // Unauthenticated checkout & portal rejected
    expect(
      (
        await callRoute(env, "/v1/billing/checkout", {
          method: "POST",
          headers: { Origin: ORIGIN, "Content-Type": "application/json" },
          body: JSON.stringify({ plan: "starter", interval: "monthly" }),
        })
      ).status,
    ).toBe(401);

    const link = await createMagicLink(env.DB, "buyer@acme.io");
    const verify = await callRoute(env, "/v1/auth/verify", {
      method: "POST",
      headers: { Origin: ORIGIN, "Content-Type": "application/json" },
      body: JSON.stringify({ token: link.token }),
    });
    const cookie = extractCookiePair(verify.headers.get("Set-Cookie"));
    const verifyBody = (await verify.json()) as { user: { id: string } };
    const userId = verifyBody.user.id;

    // Portal before having stripe_customer_id -> 400
    const noPortal = await callRoute(env, "/v1/billing/portal", {
      method: "POST",
      headers: { Origin: ORIGIN, Cookie: cookie },
    });
    expect(noPortal.status).toBe(400);

    // Checkout session succeeds with mocked Stripe fetch
    const fakeStripeFetch: typeof fetch = async (input) => {
      if (String(input).includes("/checkout/sessions")) {
        return Response.json({ id: "cs_999", url: "https://checkout.stripe.com/c/pay/cs_999" });
      }
      return Response.json({ url: "https://billing.stripe.com/p/session/bps_999" });
    };

    const checkoutResp = await callRoute(
      env,
      "/v1/billing/checkout",
      {
        method: "POST",
        headers: { Origin: ORIGIN, Cookie: cookie, "Content-Type": "application/json" },
        body: JSON.stringify({ plan: "pro", interval: "annual" }),
      },
      fakeStripeFetch,
    );
    expect(checkoutResp.status).toBe(200);
    expect(await checkoutResp.json()).toEqual({
      url: "https://checkout.stripe.com/c/pay/cs_999",
      session_id: "cs_999",
    });

    // Webhook with bad signature -> 400 (NO CORS header)
    const webhookBody = JSON.stringify({
      id: "evt_route_1",
      type: "checkout.session.completed",
      data: {
        object: {
          client_reference_id: userId,
          customer: "cus_live_route_1",
          subscription: "sub_live_route_1",
          metadata: { user_id: userId, plan: "pro" },
        },
      },
    });
    const badWebhook = await callRoute(env, "/v1/billing/webhook", {
      method: "POST",
      headers: { "Stripe-Signature": "t=123,v1=deadbeef" },
      body: webhookBody,
    });
    expect(badWebhook.status).toBe(400);
    expect(badWebhook.headers.get("Access-Control-Allow-Origin")).toBeNull();

    // Webhook with valid signature -> 200 and upgrades user
    const nowSec = Math.floor(Date.now() / 1000);
    const validSig = await signWebhook(webhookBody, env.STRIPE_WEBHOOK_SECRET!, nowSec);
    const goodWebhook = await callRoute(env, "/v1/billing/webhook", {
      method: "POST",
      headers: { "Stripe-Signature": validSig },
      body: webhookBody,
    });
    expect(goodWebhook.status).toBe(200);
    expect(await goodWebhook.json()).toEqual({ received: true, handled: true, duplicate: false });

    const row = sqlite.prepare("SELECT plan, subscription_status, stripe_customer_id FROM users WHERE id = ?").get(
      userId,
    ) as Record<string, unknown>;
    expect(row).toEqual({
      plan: "pro",
      subscription_status: "active",
      stripe_customer_id: "cus_live_route_1",
    });

    // Now Portal succeeds for the upgraded user
    const portalResp = await callRoute(
      env,
      "/v1/billing/portal",
      {
        method: "POST",
        headers: { Origin: ORIGIN, Cookie: cookie },
      },
      fakeStripeFetch,
    );
    expect(portalResp.status).toBe(200);
    expect(await portalResp.json()).toEqual({ url: "https://billing.stripe.com/p/session/bps_999" });
  });

  it("returns generic 502 with CORS + no-store and never echoes upstream Resend/Stripe error bodies", async () => {
    const { sqlite, env } = setupEnv({ RESEND_API_KEY: "test_resend_key_fixture" });
    const sensitiveUpstreamBody = "INTERNAL_UPSTREAM_SECRET_DETAIL_DO_NOT_LEAK";
    const failingFetch: typeof fetch = async () => new Response(sensitiveUpstreamBody, { status: 500 });

    // Resend failure -> 502 email_delivery_failed
    const resendFail = await callRoute(
      env,
      "/v1/auth/magic-link",
      {
        method: "POST",
        headers: { Origin: ORIGIN, "Content-Type": "application/json" },
        body: JSON.stringify({ email: "fail@acme.io" }),
      },
      failingFetch,
    );
    expect(resendFail.status).toBe(502);
    expect(resendFail.headers.get("Access-Control-Allow-Origin")).toBe(ORIGIN);
    expect(resendFail.headers.get("Cache-Control")).toBe("no-store");
    const resendText = await resendFail.text();
    expect(JSON.parse(resendText)).toEqual({ error: "email_delivery_failed" });
    expect(resendText).not.toContain(sensitiveUpstreamBody);

    // Authenticated user for Stripe Checkout & Portal failure tests
    const link = await createMagicLink(env.DB, "stripefail@acme.io");
    const verify = await callRoute(env, "/v1/auth/verify", {
      method: "POST",
      headers: { Origin: ORIGIN, "Content-Type": "application/json" },
      body: JSON.stringify({ token: link.token }),
    });
    const cookie = extractCookiePair(verify.headers.get("Set-Cookie"));
    const verifyJson = (await verify.json()) as { user: { id: string } };
    sqlite.prepare("UPDATE users SET stripe_customer_id = 'cus_fail_1' WHERE id = ?").run(verifyJson.user.id);

    // Stripe Checkout failure -> 502 billing_provider_error
    const checkoutFail = await callRoute(
      env,
      "/v1/billing/checkout",
      {
        method: "POST",
        headers: { Origin: ORIGIN, Cookie: cookie, "Content-Type": "application/json" },
        body: JSON.stringify({ plan: "starter", interval: "monthly" }),
      },
      failingFetch,
    );
    expect(checkoutFail.status).toBe(502);
    expect(checkoutFail.headers.get("Access-Control-Allow-Origin")).toBe(ORIGIN);
    expect(checkoutFail.headers.get("Cache-Control")).toBe("no-store");
    const checkoutText = await checkoutFail.text();
    expect(JSON.parse(checkoutText)).toEqual({ error: "billing_provider_error" });
    expect(checkoutText).not.toContain(sensitiveUpstreamBody);

    // Stripe Portal failure -> 502 billing_provider_error
    const portalFail = await callRoute(
      env,
      "/v1/billing/portal",
      {
        method: "POST",
        headers: { Origin: ORIGIN, Cookie: cookie },
      },
      failingFetch,
    );
    expect(portalFail.status).toBe(502);
    expect(portalFail.headers.get("Access-Control-Allow-Origin")).toBe(ORIGIN);
    expect(portalFail.headers.get("Cache-Control")).toBe("no-store");
    const portalText = await portalFail.text();
    expect(JSON.parse(portalText)).toEqual({ error: "billing_provider_error" });
    expect(portalText).not.toContain(sensitiveUpstreamBody);
  });
});

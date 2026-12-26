import { afterEach, describe, expect, it, vi } from "vitest";
import { buildAiPbomV1, generateEd25519KeyPair, type AuditV2Response } from "../../packages/core/src/index.ts";
import { handleListApiKeys } from "./apiKeys";
import { sha256Hex } from "./auth";
import { json, readRepo, setup, type SqliteDb } from "./v2/testDb";

vi.mock("./extraction", () => ({
  extractFacts: vi.fn(async () => ({
    trains_on_user_data: false,
    opt_out_available: null,
    gdpr_mentioned: true,
    data_retention: "30 days",
    relevant_clauses: ["We never use customer content to train models."],
  })),
}));

const ORIGIN = "https://getpolicypeek.com";
const PATH = "/v1/account/api-keys";
const MIGRATION = readRepo("backend/migrations/2026-12-24-link-api-keys-to-users.sql");
const ROLLBACK = readRepo("backend/rollbacks/2026-12-24-link-api-keys-to-users.rollback.sql");

interface PublicKey {
  id: number;
  label: string;
  masked_key: string;
  last_used_at: string | null;
  revoked_at: string | null;
}
interface Created {
  api_key: string;
  key: PublicKey;
}

async function start() {
  const pair = await generateEd25519KeyPair("k1");
  const s = await setup({
    env: {
      PBOM_SIGNING_PRIVATE_JWK: JSON.stringify(pair.privateJwk),
      PBOM_SIGNING_KID: "k1",
      PBOM_SIGNING_PUBLIC_JWKS: JSON.stringify([pair.publicJwk]),
    },
  });
  s.db.exec("PRAGMA foreign_keys = ON"); // as on D1
  const signIn = async (email: string, plan: string, status: string) => {
    s.db.prepare("INSERT INTO users (email, plan, subscription_status) VALUES (?, ?, ?)").run(email, plan, status);
    const token = `session-token-for-${email.replace(/\W/g, "-")}`;
    s.db
      .prepare("INSERT INTO sessions (user_id, token_hash, expires_at) SELECT id, ?, '2099-01-01T00:00:00.000Z' FROM users WHERE email = ?")
      .run(await sha256Hex(token), email);
    const as = (method: string, path = PATH, body?: unknown, headers: Record<string, string> = {}) =>
      s.call(path, { method, headers: { Origin: ORIGIN, Authorization: `Bearer ${token}`, ...headers }, body: body === undefined ? undefined : JSON.stringify(body) });
    const mint = async (label = "CI") => json<Created>(await as("POST", PATH, { label }));
    const setPlan = (p: string, st: string) => s.db.prepare("UPDATE users SET plan = ?, subscription_status = ? WHERE email = ?").run(p, st, email);
    return { as, mint, setPlan, token };
  };
  const sign = async (key: string) => {
    const audit = await json<AuditV2Response>(await s.post("/v2/audit", { domains: ["claude.com"], context: "api_sdk", preset: "startup-default" }));
    const { payload } = buildAiPbomV1({
      projectName: "demo",
      policyPreset: "startup-default",
      catalogSnapshotDate: audit.catalog_snapshot_date,
      evaluationResult: audit.result,
    });
    return s.post("/v2/attestations/sign", { payload }, { "X-Api-Key": key });
  };
  /** 403 = refused as not Pro. 400 = past the Pro gate (the domain is invalid on purpose). */
  const proCheck = (key: string) =>
    s.post("/v1/check", { domain: "co.uk", source_url: "https://co.uk/privacy" }, { "X-Require-Pro": "1", "X-Api-Key": key });
  return { ...s, signIn, sign, proCheck };
}

afterEach(() => vi.unstubAllGlobals());

describe("who may manage keys", () => {
  it("refuses signed-out, free, Starter, canceled and past-due customers on every method", async () => {
    const s = await start();
    for (const [method, path] of [["GET", PATH], ["POST", PATH], ["DELETE", `${PATH}/1`]]) {
      expect((await s.call(path, { method, headers: { Origin: ORIGIN } })).status).toBe(401);
    }
    for (const [plan, status] of [["free", "none"], ["starter", "active"], ["free", "canceled"], ["pro", "canceled"], ["pro", "past_due"], ["pro", "unpaid"]]) {
      const u = await s.signIn(`${plan}-${status}@example.com`, plan, status);
      for (const res of [await u.as("GET"), await u.as("POST", PATH, { label: "x" }), await u.as("DELETE", `${PATH}/1`)]) {
        expect([plan, status, res.status, (await json<{ error: string }>(res)).error]).toEqual([plan, status, 403, "pro_plan_required"]);
      }
    }
    expect(s.db.prepare("SELECT COUNT(*) AS n FROM api_keys WHERE user_id IS NOT NULL").get()).toEqual({ n: 0 });
  });

  it("only answers our own site, and never uses a wildcard origin", async () => {
    const s = await start();
    const u = await s.signIn("pro@example.com", "pro", "active");
    const evil = { Origin: "https://evil.example" };
    expect((await u.as("POST", PATH, { label: "x" }, evil)).status).toBe(403);
    expect((await u.as("DELETE", `${PATH}/1`, undefined, evil)).status).toBe(403);
    expect((await u.as("GET", PATH, undefined, evil)).headers.get("Access-Control-Allow-Origin")).toBeNull();
    // A session cookie without an Origin header is a cross-site form or script.
    expect((await s.call(PATH, { method: "POST", headers: { Cookie: `pp_session=${u.token}` }, body: '{"label":"x"}' })).status).toBe(403);
    const ok = await u.as("GET");
    expect([ok.headers.get("Access-Control-Allow-Origin"), ok.headers.get("Cache-Control")]).toEqual([ORIGIN, "no-store"]);
    const preflight = await s.call(`${PATH}/1`, { method: "OPTIONS", headers: { Origin: ORIGIN } });
    expect([preflight.status, preflight.headers.get("Access-Control-Allow-Origin")]).toEqual([204, ORIGIN]);
  });

  it("does not accept an API key as a sign-in", async () => {
    const s = await start();
    const { api_key } = await (await s.signIn("pro@example.com", "pro", "active")).mint();
    for (const headers of [{ Authorization: `Bearer ${api_key}` }, { "X-Api-Key": api_key }] as Record<string, string>[]) {
      expect((await s.call(PATH, { headers })).status).toBe(401);
    }
  });
});

describe("making and listing keys", () => {
  it("returns the key once and stores only its hash", async () => {
    const s = await start();
    const u = await s.signIn("pro@example.com", "pro", "active");
    const res = await u.as("POST", PATH, { label: "  Build server " });
    expect([res.status, res.headers.get("Cache-Control")]).toEqual([201, "no-store"]);
    const { api_key, key } = await json<Created>(res);
    expect(api_key).toMatch(/^pp_live_[A-Za-z0-9_-]{43}$/);
    expect(key).toMatchObject({ label: "Build server", masked_key: `${api_key.slice(0, 12)}...`, last_used_at: null, revoked_at: null });

    const stored = s.db.prepare("SELECT * FROM api_keys WHERE id = ?").get(key.id) as Record<string, unknown>;
    expect(stored).toMatchObject({ key_hash: await sha256Hex(api_key), tier: "free", key_prefix: api_key.slice(0, 12) });
    expect(JSON.stringify(stored)).not.toContain(api_key.slice(12));

    const list = await u.as("GET");
    expect([list.status, list.headers.get("Cache-Control")]).toEqual([200, "no-store"]);
    // Set by the handler itself, not only by the CORS wrapper around it.
    const direct = await handleListApiKeys(new Request(`https://api.getpolicypeek.com${PATH}`, { headers: { Authorization: `Bearer ${u.token}` } }), s.env);
    expect([direct.status, direct.headers.get("Cache-Control")]).toEqual([200, "no-store"]);
    const listed = await list.text();
    expect(listed).toContain(key.masked_key);
    expect(listed).not.toContain(api_key.slice(12));
    expect(listed).not.toContain(stored.key_hash);
    expect(listed).not.toMatch(/hash/);
    expect((await u.mint()).api_key).not.toBe(api_key);
  });

  it("allows five active keys, also when requests arrive together", async () => {
    const s = await start();
    const u = await s.signIn("pro@example.com", "pro", "active");
    const statuses = (await Promise.all(Array.from({ length: 8 }, () => u.as("POST", PATH, { label: "x" })))).map((r) => r.status);
    expect(statuses.sort()).toEqual([201, 201, 201, 201, 201, 409, 409, 409]);
    const { keys } = await json<{ keys: PublicKey[] }>(await u.as("GET"));
    expect((await u.as("DELETE", `${PATH}/${keys[0].id}`)).status).toBe(200);
    expect((await u.as("POST", PATH, { label: "x" })).status).toBe(201);
    const other = await s.signIn("other@example.com", "pro", "trialing");
    expect((await other.as("POST", PATH, { label: "x" })).status).toBe(201);
  });

  it("refuses unusable names", async () => {
    const s = await start();
    const u = await s.signIn("pro@example.com", "pro", "active");
    for (const body of [undefined, null, [], {}, { label: 5 }, { label: "  " }, { label: "x".repeat(61) }, { label: "a\nb" }, { label: "x".repeat(3000) }]) {
      expect((await u.as("POST", PATH, body)).status).toBe(400);
    }
  });
});

describe("using keys", () => {
  it("signs, passes the Pro check, and records when it was last used", async () => {
    const s = await start();
    const u = await s.signIn("pro@example.com", "pro", "active");
    const { api_key, key } = await u.mint();
    expect((await s.sign(api_key)).status).toBe(200);
    expect((await s.proCheck(api_key)).status).toBe(400);
    const lastUsed = () => (s.db.prepare("SELECT last_used_at AS t FROM api_keys WHERE id = ?").get(key.id) as { t: string }).t;
    const first = lastUsed();
    expect(Date.now() - Date.parse(first)).toBeLessThan(60_000);
    await s.sign(api_key);
    expect(lastUsed()).toBe(first); // one write an hour is enough
    s.db.exec("UPDATE api_keys SET last_used_at = '2026-01-01T00:00:00.000Z'");
    await s.sign(api_key);
    expect(lastUsed() > "2026-01-02").toBe(true);
  });

  it("runs real checks without using the free daily one", async () => {
    const s = await start();
    const { api_key } = await (await s.signIn("pro@example.com", "pro", "active")).mint();
    vi.stubGlobal("fetch", async (input: RequestInfo | URL) => {
      const url = new URL(input instanceof Request ? input.url : String(input));
      if (url.hostname === "cloudflare-dns.com") {
        const answer = url.searchParams.get("type") === "A" ? [{ type: 1, data: "93.184.216.34" }] : [];
        return Response.json({ Status: 0, Answer: answer });
      }
      return new Response(`<html><body><p>${"We never use customer content to train AI models. ".repeat(60)}</p></body></html>`, { headers: { "content-type": "text/html" } });
    });
    for (const domain of ["one-new-tool.com", "two-new-tool.com"]) {
      const res = await s.post("/v1/check", { domain, source_url: `https://${domain}/privacy` }, { "X-Api-Key": api_key });
      expect([200, 201, 202]).toContain(res.status);
    }
    expect(s.db.prepare("SELECT COUNT(*) AS n FROM pending_checks").get()).toEqual({ n: 2 });
    // Counted for the account, never under an IP address.
    const slots = s.db.prepare("SELECT client_ip FROM anonymous_check_log").all() as { client_ip: string }[];
    expect(slots.map((r) => r.client_ip.replace(/[^:]+$/, "*"))).toEqual(["customer:1:*", "customer:1:*"]);
  });

  it("stops working the moment it is revoked", async () => {
    const s = await start();
    const u = await s.signIn("pro@example.com", "pro", "active");
    const { api_key, key } = await u.mint();
    const kept = await u.mint("other");
    expect((await s.sign(api_key)).status).toBe(200);

    const stranger = await s.signIn("other@example.com", "pro", "active");
    expect((await stranger.as("DELETE", `${PATH}/${key.id}`)).status).toBe(404);
    expect((await s.sign(api_key)).status).toBe(200);

    const res = await u.as("DELETE", `${PATH}/${key.id}`);
    expect((await json<{ key: PublicKey }>(res)).key.revoked_at).toMatch(/^\d{4}-/);
    expect((await s.sign(api_key)).status).toBe(403);
    expect((await s.proCheck(api_key)).status).toBe(403);
    expect((await u.as("DELETE", `${PATH}/${key.id}`)).status).toBe(404);
    expect((await s.sign(kept.api_key)).status).toBe(200);
  });

  it("stops working the moment the subscription lapses, and never outlives the account", async () => {
    const s = await start();
    const u = await s.signIn("pro@example.com", "pro", "active");
    const { api_key } = await u.mint();
    for (const [plan, status] of [["free", "canceled"], ["pro", "past_due"], ["starter", "active"]]) {
      u.setPlan(plan, status);
      expect([(await s.sign(api_key)).status, (await s.proCheck(api_key)).status]).toEqual([403, 403]);
    }
    u.setPlan("pro", "active");
    expect((await s.sign(api_key)).status).toBe(200);
    s.db.exec("DELETE FROM users");
    expect((await s.sign(api_key)).status).toBe(403);
    expect(s.db.prepare("SELECT COUNT(*) AS n FROM api_keys WHERE user_id IS NOT NULL").get()).toEqual({ n: 0 });
  });

  it("still serves the request when the last-used time can't be written", async () => {
    const s = await start();
    const { api_key } = await (await s.signIn("pro@example.com", "pro", "active")).mint();
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    s.db.exec("CREATE TRIGGER no_use BEFORE UPDATE OF last_used_at ON api_keys BEGIN SELECT RAISE(ABORT, 'no'); END");
    expect((await s.sign(api_key)).status).toBe(200);
    expect(JSON.stringify(warn.mock.calls)).not.toContain("pp_live_");
    warn.mockRestore();
  });
});

describe("migration and rollback", () => {
  const cols = (db: SqliteDb) => (db.prepare("SELECT name, type, \"notnull\", dflt_value FROM pragma_table_info('api_keys')").all() as object[]).map((c) => ({ ...c }));
  const indexes = (db: SqliteDb) => (db.prepare("SELECT name FROM sqlite_master WHERE type = 'index' AND tbl_name = 'api_keys' AND sql IS NOT NULL ORDER BY name").all() as { name: string }[]).map((r) => r.name);

  it("gives an old database the same table as schema.sql, keeps old keys, and rolls back safely", async () => {
    const { db: fresh } = await setup();
    const target = { cols: cols(fresh), indexes: indexes(fresh) };

    // An old database: schema.sql with this change taken out, by the rollback itself.
    const s = await start();
    s.db.exec(ROLLBACK);
    const before = { cols: cols(s.db), indexes: indexes(s.db) };
    expect(before.cols).toHaveLength(6);

    s.db.exec(MIGRATION);
    expect({ cols: cols(s.db), indexes: indexes(s.db) }).toEqual(target);
    expect((await s.sign("paid-key")).status).toBe(200);
    expect((await s.sign("free-key")).status).toBe(403);

    const u = await s.signIn("pro@example.com", "pro", "active");
    const { api_key } = await u.mint();
    expect((await s.sign(api_key)).status).toBe(200);

    s.db.exec(ROLLBACK);
    expect({ cols: cols(s.db), indexes: indexes(s.db) }).toEqual(before);
    // What the previous backend's query sees: hand-made keys unchanged, customer keys off.
    const old = async (key: string) => ({ ...(s.db.prepare("SELECT tier, revoked FROM api_keys WHERE key_hash = ?").get(await sha256Hex(key)) as object) });
    expect(await old("paid-key")).toEqual({ tier: "paid", revoked: 0 });
    expect(await old(api_key)).toEqual({ tier: "free", revoked: 1 });
  });
});

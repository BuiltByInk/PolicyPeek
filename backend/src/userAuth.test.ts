import { describe, it, expect } from "vitest";
import {
  MAGIC_LINK_TTL_SECONDS,
  SESSION_COOKIE_NAME,
  SESSION_TTL_SECONDS,
  buildClearSessionCookie,
  buildSessionCookie,
  createMagicLink,
  generateOpaqueToken,
  getSessionUser,
  hashToken,
  normalizeEmail,
  readSessionCookie,
  redeemMagicLink,
  revokeSession,
} from "./userAuth";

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

function setupDb() {
  const sqlite = new DatabaseSync!(":memory:");
  sqlite.exec("PRAGMA foreign_keys = ON;");
  sqlite.exec(MIGRATION_SQL);
  return { sqlite, db: d1Over(sqlite) };
}

describe("token & email helpers", () => {
  it("generateOpaqueToken produces unique 32-byte base64url tokens", () => {
    const t1 = generateOpaqueToken();
    const t2 = generateOpaqueToken();
    expect(t1).not.toBe(t2);
    // 32 bytes base64url without padding = 43 chars
    expect(t1).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(t2).toMatch(/^[A-Za-z0-9_-]{43}$/);
  });

  it("hashToken computes deterministic 64-char SHA-256 hex digests", async () => {
    const h1 = await hashToken("abc123");
    const h2 = await hashToken("abc123");
    const h3 = await hashToken("abc124");
    expect(h1).toBe(h2);
    expect(h1).not.toBe(h3);
    expect(h1).toMatch(/^[a-f0-9]{64}$/);
    // Known SHA-256("abc123")
    expect(h1).toBe("6ca13d52ca70c883e0f0bb101e425a89e8624de51db2d2392593af6a84118090");
  });

  it("normalizeEmail trims, lowercases, and rejects invalid addresses", () => {
    expect(normalizeEmail("  Alice.Smith+tag@Example.COM  ")).toBe("alice.smith+tag@example.com");
    expect(normalizeEmail("ops@sub.acme.co.uk")).toBe("ops@sub.acme.co.uk");

    expect(normalizeEmail("")).toBeNull();
    expect(normalizeEmail("   ")).toBeNull();
    expect(normalizeEmail("no-at-sign.com")).toBeNull();
    expect(normalizeEmail("a@@example.com")).toBeNull();
    expect(normalizeEmail(".lead@example.com")).toBeNull();
    expect(normalizeEmail("trail.@example.com")).toBeNull();
    expect(normalizeEmail("two..dots@example.com")).toBeNull();
    expect(normalizeEmail("user@localhost")).toBeNull();
    expect(normalizeEmail("user@-bad.com")).toBeNull();
    expect(normalizeEmail("user@bad-.com")).toBeNull();
    expect(normalizeEmail("user@example.c")).toBeNull();
    expect(normalizeEmail("user name@example.com")).toBeNull();
    expect(normalizeEmail("user@example.com\r\nBcc:evil@x.com")).toBeNull();
    // Over 254 chars (64 + 1 + 63 + 1 + 63 + 1 + 63 + 4 = 260)
    expect(
      normalizeEmail(`${"a".repeat(64)}@${"b".repeat(63)}.${"c".repeat(63)}.${"d".repeat(63)}.com`),
    ).toBeNull();
  });

  it("session cookie helpers set secure flags and parse Cookie headers safely", () => {
    const setCookie = buildSessionCookie("tok_abc123", 3600);
    expect(setCookie).toBe(
      `${SESSION_COOKIE_NAME}=tok_abc123; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=3600`,
    );

    const clearCookie = buildClearSessionCookie();
    expect(clearCookie).toBe(
      `${SESSION_COOKIE_NAME}=; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=0`,
    );

    expect(readSessionCookie(null)).toBeNull();
    expect(readSessionCookie("")).toBeNull();
    expect(readSessionCookie("other=1; foo=bar")).toBeNull();
    expect(readSessionCookie(`${SESSION_COOKIE_NAME}=`)).toBeNull();
    expect(readSessionCookie(`${SESSION_COOKIE_NAME}=my-token-val`)).toBe("my-token-val");
    expect(readSessionCookie(`theme=dark; ${SESSION_COOKIE_NAME}=tok_xyz; foo=a=b`)).toBe("tok_xyz");
  });
});

describe.skipIf(!DatabaseSync)("magic-link & session lifecycle (D1/SQLite)", () => {
  it("stores only hashed magic-link tokens in D1 with 15-minute TTL", async () => {
    const { sqlite, db } = setupDb();
    const now = new Date("2026-12-22T12:00:00.000Z");

    const link = await createMagicLink(db, "  Founder@Acme.io ", now);
    expect(link.email).toBe("founder@acme.io");
    expect(link.expiresAt).toBe(new Date(now.getTime() + MAGIC_LINK_TTL_SECONDS * 1000).toISOString());

    const rows = sqlite.prepare("SELECT * FROM magic_links").all() as Record<string, unknown>[];
    expect(rows).toHaveLength(1);
    // Plaintext token must NEVER be stored in D1.
    expect(rows[0].token_hash).not.toBe(link.token);
    expect(rows[0].token_hash).toBe(await hashToken(link.token));
    expect(rows[0].used_at).toBeNull();
  });

  it("rejects invalid emails in createMagicLink", async () => {
    const { db } = setupDb();
    await expect(createMagicLink(db, "not-an-email")).rejects.toThrow(/Invalid email/);
  });

  it("redeems a magic link once, creates user + 30-day hashed session, and blocks replay", async () => {
    const { sqlite, db } = setupDb();
    const t0 = new Date("2026-12-22T12:00:00.000Z");
    const link = await createMagicLink(db, "alice@example.com", t0);

    const t1 = new Date("2026-12-22T12:05:00.000Z");
    const redeemed = await redeemMagicLink(db, link.token, t1);
    expect(redeemed).not.toBeNull();
    expect(redeemed!.user.email).toBe("alice@example.com");
    expect(redeemed!.user.plan).toBe("free");
    expect(redeemed!.user.subscription_status).toBe("inactive");
    expect(redeemed!.expiresAt).toBe(new Date(t1.getTime() + SESSION_TTL_SECONDS * 1000).toISOString());

    // Session stored as SHA-256 hash only.
    const sessionRows = sqlite.prepare("SELECT * FROM sessions").all() as Record<string, unknown>[];
    expect(sessionRows).toHaveLength(1);
    expect(sessionRows[0].token_hash).not.toBe(redeemed!.sessionToken);
    expect(sessionRows[0].token_hash).toBe(await hashToken(redeemed!.sessionToken));

    // Replay attempt MUST fail.
    const replay = await redeemMagicLink(db, link.token, new Date("2026-12-22T12:06:00.000Z"));
    expect(replay).toBeNull();
    expect(sqlite.prepare("SELECT * FROM sessions").all()).toHaveLength(1);
  });

  it("blocks concurrent replay races so only one caller succeeds", async () => {
    const { db } = setupDb();
    const now = new Date("2026-12-22T12:00:00.000Z");
    const link = await createMagicLink(db, "race@example.com", now);

    const results = await Promise.all([
      redeemMagicLink(db, link.token, now),
      redeemMagicLink(db, link.token, now),
      redeemMagicLink(db, link.token, now),
    ]);
    const successes = results.filter((r) => r !== null);
    expect(successes).toHaveLength(1);
  });

  it("rejects expired and unknown magic-link tokens", async () => {
    const { db } = setupDb();
    const t0 = new Date("2026-12-22T12:00:00.000Z");
    const link = await createMagicLink(db, "bob@example.com", t0);

    // Exactly at expiry -> expired (`expires_at > now` is false)
    const atExpiry = new Date(t0.getTime() + MAGIC_LINK_TTL_SECONDS * 1000);
    expect(await redeemMagicLink(db, link.token, atExpiry)).toBeNull();
    expect(await redeemMagicLink(db, "totally-unknown-token", t0)).toBeNull();
    expect(await redeemMagicLink(db, "", t0)).toBeNull();
  });

  it("preserves existing user id and plan on subsequent magic-link logins", async () => {
    const { sqlite, db } = setupDb();
    const t0 = new Date("2026-12-22T12:00:00.000Z");
    const link1 = await createMagicLink(db, "pro@example.com", t0);
    const first = await redeemMagicLink(db, link1.token, t0);
    expect(first).not.toBeNull();

    // Simulate Stripe upgrading the user to Pro
    sqlite
      .prepare("UPDATE users SET plan = 'pro', subscription_status = 'active' WHERE id = ?")
      .run(first!.user.id);

    const t1 = new Date("2026-12-23T12:00:00.000Z");
    const link2 = await createMagicLink(db, "PRO@EXAMPLE.COM", t1);
    const second = await redeemMagicLink(db, link2.token, t1);
    expect(second).not.toBeNull();
    expect(second!.user.id).toBe(first!.user.id);
    expect(second!.user.plan).toBe("pro");
    expect(second!.user.subscription_status).toBe("active");
    expect(second!.user.updated_at).toBe(t1.toISOString());
  });

  it("resolves valid sessions, rejects expired ones, and revokes sessions cleanly", async () => {
    const { db } = setupDb();
    const t0 = new Date("2026-12-22T12:00:00.000Z");
    const link = await createMagicLink(db, "carol@example.com", t0);
    const redeemed = await redeemMagicLink(db, link.token, t0);
    expect(redeemed).not.toBeNull();

    // Valid right after creation
    const active = await getSessionUser(db, redeemed!.sessionToken, new Date("2026-12-25T00:00:00.000Z"));
    expect(active?.email).toBe("carol@example.com");

    // Expired after 30 days
    const expired = await getSessionUser(
      db,
      redeemed!.sessionToken,
      new Date(t0.getTime() + SESSION_TTL_SECONDS * 1000),
    );
    expect(expired).toBeNull();

    // Revoke works and prevents further resolution
    expect(await revokeSession(db, redeemed!.sessionToken)).toBe(true);
    expect(await revokeSession(db, redeemed!.sessionToken)).toBe(false);
    expect(await getSessionUser(db, redeemed!.sessionToken, t0)).toBeNull();
  });
});

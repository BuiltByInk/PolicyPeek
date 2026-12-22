import { describe, it, expect } from "vitest";
import { createMagicLink, redeemMagicLink, type UserRecord } from "./userAuth";
import {
  PLAN_TOOL_LIMITS,
  addWatchlistTool,
  effectiveToolLimit,
  getOrCreateDefaultWatchlist,
  getWatchlistWithItems,
  normalizeWatchlistDomain,
  removeWatchlistTool,
  updateWatchlistAlerts,
  validateSlackWebhookUrl,
} from "./watchlist";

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

const BASE_SCHEMA_SQL = readFileSync(new URL("../schema.sql", HERE), "utf8");
const MIGRATION_SQL = readFileSync(
  new URL("../migrations/2026-12-22-add-monetization-watchlists.sql", HERE),
  "utf8",
);
const ROLLBACK_SQL = readFileSync(
  new URL("../rollbacks/2026-12-22-add-monetization-watchlists.rollback.sql", HERE),
  "utf8",
);

function setupDb() {
  const sqlite = new DatabaseSync!(":memory:");
  sqlite.exec("PRAGMA foreign_keys = ON;");
  sqlite.exec(MIGRATION_SQL);
  return { sqlite, db: d1Over(sqlite) };
}

async function createUser(db: D1Database, email: string): Promise<UserRecord> {
  const now = new Date("2026-12-22T12:00:00.000Z");
  const link = await createMagicLink(db, email, now);
  const res = await redeemMagicLink(db, link.token, now);
  return res!.user;
}

describe("plan limits", () => {
  it("enforces free=3, starter=15, pro=75 only for active/trialing subscriptions", () => {
    expect(PLAN_TOOL_LIMITS).toEqual({ free: 3, starter: 15, pro: 75 });

    expect(effectiveToolLimit({ plan: "free", subscription_status: "inactive" })).toBe(3);
    expect(effectiveToolLimit({ plan: "free", subscription_status: "active" })).toBe(3);

    expect(effectiveToolLimit({ plan: "starter", subscription_status: "active" })).toBe(15);
    expect(effectiveToolLimit({ plan: "starter", subscription_status: "trialing" })).toBe(15);
    expect(effectiveToolLimit({ plan: "starter", subscription_status: "inactive" })).toBe(3);
    expect(effectiveToolLimit({ plan: "starter", subscription_status: "past_due" })).toBe(3);
    expect(effectiveToolLimit({ plan: "starter", subscription_status: "canceled" })).toBe(3);

    expect(effectiveToolLimit({ plan: "pro", subscription_status: "active" })).toBe(75);
    expect(effectiveToolLimit({ plan: "pro", subscription_status: "trialing" })).toBe(75);
    expect(effectiveToolLimit({ plan: "pro", subscription_status: "canceled" })).toBe(3);
    expect(effectiveToolLimit({ plan: "pro", subscription_status: "past_due" })).toBe(3);
  });
});

describe("Slack webhook URL validation (SSRF protection)", () => {
  it("accepts canonical Slack Incoming Webhook URLs", () => {
    const valid = ["https://hooks.slack.com", "services", "T00000000", "B00000000", "placeholderFixtureToken24"].join("/");
    expect(validateSlackWebhookUrl(valid)).toBe(valid);
    expect(validateSlackWebhookUrl(`  ${valid}  `)).toBe(valid);
  });

  it("rejects non-HTTPS, non-Slack hosts, SSRF targets, ports, userinfo, and traversal", () => {
    const badUrls = [
      "",
      "http://hooks.slack.com/services/T00/B00/XXXX",
      "https://169.254.169.254/latest/meta-data/",
      "https://127.0.0.1/services/T00/B00/XXXX",
      "https://localhost/services/T00/B00/XXXX",
      "https://hooks.slack.com.evil.com/services/T00/B00/XXXX",
      "https://evil.com/services/T00/B00/XXXX",
      "https://hooks.slack.com@evil.com/services/T00/B00/XXXX",
      "https://user:pass@hooks.slack.com/services/T00/B00/XXXX",
      "https://hooks.slack.com:8443/services/T00/B00/XXXX",
      "https://hooks.slack.com/services/T00/B00/XXXX?foo=bar",
      "https://hooks.slack.com/services/T00/B00/XXXX#frag",
      "https://hooks.slack.com/services/T00/B00",
      "https://hooks.slack.com/services/T00/B00/../../admin",
      "https://hooks.slack.com/workflows/T00/B00/XXXX",
      "javascript:alert(1)",
    ];
    for (const u of badUrls) {
      expect(validateSlackWebhookUrl(u), `expected ${u} to be rejected`).toBeNull();
    }
  });
});

describe("domain normalization", () => {
  it("normalizes domains and URLs to eTLD+1", () => {
    expect(normalizeWatchlistDomain("ChatGPT.com")).toBe("chatgpt.com");
    expect(normalizeWatchlistDomain("https://www.Claude.ai/pricing?plan=pro")).toBe("claude.ai");
    expect(normalizeWatchlistDomain("app.acme.co.uk/dashboard")).toBe("acme.co.uk");
    expect(normalizeWatchlistDomain("mytool.vercel.app")).toBe("mytool.vercel.app");
    expect(normalizeWatchlistDomain("openai.com.")).toBe("openai.com");
  });

  it("rejects public suffixes, IP addresses, localhost, and malformed input", () => {
    for (const bad of [
      "",
      "   ",
      "co.uk",
      "github.io",
      "vercel.app",
      "localhost",
      "127.0.0.1",
      "[::1]",
      "not a domain",
      "ftp://openai.com",
      "javascript:alert(1)",
      "-bad.com",
    ]) {
      expect(normalizeWatchlistDomain(bad), `expected ${bad} to be rejected`).toBeNull();
    }
  });
});

describe.skipIf(!DatabaseSync)("watchlist CRUD & plan enforcement (D1/SQLite)", () => {
  it("creates a single default watchlist per user even under concurrent first-time calls", async () => {
    const { sqlite, db } = setupDb();
    const user = await createUser(db, "default@example.com");

    const [w1, w2, w3] = await Promise.all([
      getOrCreateDefaultWatchlist(db, user.id, new Date("2026-12-22T12:00:00.000Z")),
      getOrCreateDefaultWatchlist(db, user.id, new Date("2026-12-22T12:00:00.000Z")),
      getOrCreateDefaultWatchlist(db, user.id, new Date("2026-12-22T12:00:00.000Z")),
    ]);
    expect(w1.id).toBe(`default:${user.id}`);
    expect(w2.id).toBe(w1.id);
    expect(w3.id).toBe(w1.id);
    expect(w1.name).toBe("My AI Stack");

    const rows = sqlite
      .prepare("SELECT id FROM watchlists WHERE user_id = ?")
      .all(user.id) as { id: string }[];
    expect(rows).toHaveLength(1);
  });

  it("blocks concurrent TOCTOU plan-limit bypasses when adding tools simultaneously", async () => {
    const { db } = setupDb();
    const user = await createUser(db, "race@example.com");

    // Fill 2 of 3 free slots
    expect((await addWatchlistTool(db, user, "openai.com")).ok).toBe(true);
    expect((await addWatchlistTool(db, user, "anthropic.com")).ok).toBe(true);

    // Fire two distinct adds concurrently for the final remaining slot
    const results = await Promise.all([
      addWatchlistTool(db, user, "cursor.com"),
      addWatchlistTool(db, user, "notion.so"),
    ]);

    const okResults = results.filter((r) => r.ok);
    const limitResults = results.filter((r) => !r.ok && r.error === "limit_reached");
    expect(okResults).toHaveLength(1);
    expect(limitResults).toHaveLength(1);

    const finalList = await getWatchlistWithItems(db, user.id);
    expect(finalList?.items).toHaveLength(3);
  });

  it("enforces free limit (3), allows idempotent re-add at limit, and frees slots on remove", async () => {
    const { db } = setupDb();
    const user = await createUser(db, "free@example.com");

    expect(await addWatchlistTool(db, user, "https://www.openai.com/policies")).toEqual({
      ok: true,
      domain: "openai.com",
      count: 1,
      limit: 3,
    });
    expect(await addWatchlistTool(db, user, "anthropic.com")).toEqual({
      ok: true,
      domain: "anthropic.com",
      count: 2,
      limit: 3,
    });
    expect(await addWatchlistTool(db, user, "cursor.com")).toEqual({
      ok: true,
      domain: "cursor.com",
      count: 3,
      limit: 3,
    });

    // Idempotent re-add of existing tool succeeds even when at limit
    expect(await addWatchlistTool(db, user, "OPENAI.COM")).toEqual({
      ok: true,
      domain: "openai.com",
      count: 3,
      limit: 3,
    });

    // 4th distinct tool is blocked by free limit
    expect(await addWatchlistTool(db, user, "notion.so")).toEqual({
      ok: false,
      error: "limit_reached",
      count: 3,
      limit: 3,
    });

    // Invalid domain rejected
    expect(await addWatchlistTool(db, user, "co.uk")).toEqual({
      ok: false,
      error: "invalid_domain",
      count: 3,
      limit: 3,
    });

    // Remove frees a slot
    expect(await removeWatchlistTool(db, user.id, "https://cursor.com/privacy")).toEqual({
      removed: true,
      domain: "cursor.com",
    });
    expect(await removeWatchlistTool(db, user.id, "cursor.com")).toEqual({
      removed: false,
      domain: "cursor.com",
    });

    expect(await addWatchlistTool(db, user, "notion.so")).toEqual({
      ok: true,
      domain: "notion.so",
      count: 3,
      limit: 3,
    });

    const withItems = await getWatchlistWithItems(db, user.id);
    expect(withItems).not.toBeNull();
    expect(withItems!.items.map((i) => i.tool_domain).sort()).toEqual([
      "anthropic.com",
      "notion.so",
      "openai.com",
    ]);
  });

  it("allows >3 tools for active starter plan and reverts canceled pro plan to free limit", async () => {
    const { db } = setupDb();
    const starterUser = await createUser(db, "starter@example.com");
    const activeStarter: UserRecord = { ...starterUser, plan: "starter", subscription_status: "active" };

    for (const d of ["a.com", "b.com", "c.com", "d.com"]) {
      const res = await addWatchlistTool(db, activeStarter, d);
      expect(res.ok).toBe(true);
    }

    // If subscription becomes canceled, user can no longer add new tools past free limit (3)
    const canceledStarter: UserRecord = { ...starterUser, plan: "starter", subscription_status: "canceled" };
    const blocked = await addWatchlistTool(db, canceledStarter, "e.com");
    expect(blocked).toEqual({
      ok: false,
      error: "limit_reached",
      count: 4,
      limit: 3,
    });
  });

  it("validates and updates alert email and Slack webhook URL", async () => {
    const { db } = setupDb();
    const user = await createUser(db, "alerts@example.com");
    const slackUrl = ["https://hooks.slack.com", "services", "T12345", "B67890", "fixtureToken123"].join("/");

    const ok1 = await updateWatchlistAlerts(db, user.id, {
      alertEmail: "Security@Acme.com",
      slackWebhookUrl: slackUrl,
    });
    expect(ok1.ok).toBe(true);
    if (ok1.ok) {
      expect(ok1.watchlist.alert_email).toBe("security@acme.com");
      expect(ok1.watchlist.slack_webhook_url).toBe(slackUrl);
    }

    // Invalid email rejected
    expect(await updateWatchlistAlerts(db, user.id, { alertEmail: "bad-email" })).toEqual({
      ok: false,
      error: "invalid_email",
    });

    // SSRF Slack webhook rejected
    expect(
      await updateWatchlistAlerts(db, user.id, {
        slackWebhookUrl: "https://169.254.169.254/services/T1/B2/secret",
      }),
    ).toEqual({
      ok: false,
      error: "invalid_slack_webhook",
    });

    // Clearing Slack webhook leaves alertEmail intact
    const ok2 = await updateWatchlistAlerts(db, user.id, { slackWebhookUrl: "" });
    expect(ok2.ok).toBe(true);
    if (ok2.ok) {
      expect(ok2.watchlist.alert_email).toBe("security@acme.com");
      expect(ok2.watchlist.slack_webhook_url).toBeNull();
    }
  });
});

describe.skipIf(!DatabaseSync)("migration & rollback SQL integrity", () => {
  const NEW_TABLES = [
    "users",
    "magic_links",
    "sessions",
    "watchlists",
    "watchlist_items",
    "stripe_events",
  ];
  const NEW_INDEXES = [
    "idx_magic_links_email",
    "idx_sessions_user_id",
    "idx_watchlists_user_id",
    "idx_watchlist_items_tool_domain",
  ];

  it("migration is additive-only and paired rollback cleanly drops all 6 tables and 4 indexes", () => {
    // Strip SQL comments before checking for destructive DDL/DML keywords.
    const stripped = MIGRATION_SQL.replace(/--.*$/gm, "");
    expect(stripped).not.toMatch(/\b(DROP|ALTER|UPDATE|TRUNCATE)\b/i);

    const sqlite = new DatabaseSync!(":memory:");
    sqlite.exec("PRAGMA foreign_keys = ON;");
    sqlite.exec(BASE_SCHEMA_SQL);
    sqlite.exec(MIGRATION_SQL);

    const listTables = () =>
      (sqlite.prepare("SELECT name FROM sqlite_master WHERE type = 'table'").all() as { name: string }[]).map(
        (r) => r.name,
      );
    const listIndexes = () =>
      (sqlite.prepare("SELECT name FROM sqlite_master WHERE type = 'index'").all() as { name: string }[]).map(
        (r) => r.name,
      );

    const tablesAfterMigrate = listTables();
    for (const t of NEW_TABLES) {
      expect(tablesAfterMigrate).toContain(t);
    }
    const indexesAfterMigrate = listIndexes();
    for (const idx of NEW_INDEXES) {
      expect(indexesAfterMigrate).toContain(idx);
    }

    // Apply rollback and confirm all 6 tables + 4 indexes are gone while base `tools` table survives
    sqlite.exec(ROLLBACK_SQL);

    const tablesAfterRollback = listTables();
    for (const t of NEW_TABLES) {
      expect(tablesAfterRollback).not.toContain(t);
    }
    expect(tablesAfterRollback).toContain("tools");

    const indexesAfterRollback = listIndexes();
    for (const idx of NEW_INDEXES) {
      expect(indexesAfterRollback).not.toContain(idx);
    }
  });
});

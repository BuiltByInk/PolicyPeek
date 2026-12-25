import { afterEach, describe, expect, it, vi } from "vitest";
import worker from "../index";
import type { Env } from "../index";
import { json, readRepo, setup, type SqliteDb } from "./testDb";
import { demandDomain, MAX_DEMAND_ROWS, MAX_DEMAND_WRITES_PER_REQUEST, pruneUnknownDemand, recordUnknownDemand } from "./unknownDemand";

const { DatabaseSync } = (await import("node:sqlite" as string)) as { DatabaseSync: new (p: string) => SqliteDb };
const TOKEN = "test-admin-token";
const NAME = "2026-12-24-add-unknown-tool-demand";

const rows = (db: SqliteDb) => db.prepare("SELECT * FROM unknown_tool_demand ORDER BY domain").all().map((r) => ({ ...(r as object) }));
const counts = (db: SqliteDb) => Object.fromEntries((rows(db) as { domain: string; hit_count: number }[]).map((r) => [r.domain, r.hit_count]));
const seed = (db: SqliteDb, domain: string, hits: number, seen = "2026-12-20") =>
  db.prepare("INSERT INTO unknown_tool_demand VALUES (?, ?, ?, ?)").run(domain, hits, seen, seen);

afterEach(() => vi.restoreAllMocks());

describe("demandDomain", () => {
  it("keeps only the registrable domain", () => {
    expect(demandDomain("newtool.ai")).toBe("newtool.ai");
    expect(demandDomain("jira.internal.acme.co.uk")).toBe("acme.co.uk");
    expect(demandDomain("app.mytool.vercel.app")).toBe("mytool.vercel.app");
  });

  it("ignores anything that isn't a public domain", () => {
    for (const host of [
      "localhost", "app.localhost", "printer.local", "db.internal", "wiki.corp", "nas.lan", "router.home", "x.test", "x.example", "x.invalid",
      "1.0.0.127.in-addr.arpa", "nas.home.arpa", "abc.onion", "127.0.0.1", "10.0.0.1", "::1",
      "co.uk", "vercel.app", "com", "", "a..com", ".acme.com", "-bad.com", "bad-.com", "under_score.com", "acme.com/path?q=1", "jane@acme.com",
      `${"a".repeat(60)}.${"b".repeat(40)}.com`, `${"a".repeat(64)}.com`,
    ]) {
      expect([host, demandDomain(host)]).toEqual([host, null]);
    }
  });

  it("allows exactly 100 characters", () => {
    const host = (n: number) => `${"a".repeat(50)}.${"b".repeat(n - 55)}.com`;
    expect(host(100)).toHaveLength(100);
    expect(demandDomain(host(100))).not.toBeNull();
    expect(demandDomain(host(101))).toBeNull();
  });
});

describe("counting in /v2", () => {
  it("counts unknown lookups and stores nothing but domain, count and dates", async () => {
    const { db, call, settle } = await setup();
    const headers = { "CF-Connecting-IP": "203.0.113.5", "X-Api-Key": "paid-key", "User-Agent": "secret-agent" };
    const res = await call("/v2/lookup?domain=https%3A%2F%2FApp.NewTool.ai%2Fu%2Fjane%3Ftoken%3Dabc&context=api_sdk", { headers });
    expect(res.status).toBe(404);
    expect(await json(res)).toEqual({ error: "not_found", domain: "app.newtool.ai" });
    await call("/v2/lookup?domain=newtool.ai", { headers });
    await settle();
    const day = expect.stringMatching(/^\d{4}-\d{2}-\d{2}$/);
    expect(rows(db)).toEqual([{ domain: "newtool.ai", hit_count: 2, first_seen_at: day, last_seen_at: day }]);
  });

  it("doesn't count known tools, bad requests or internal names", async () => {
    const { db, call, post, settle } = await setup();
    for (const d of ["openai.com", "chat.openai.com", "nope", "127.0.0.1", "app.localhost", "db.internal", "x.example"]) await call(`/v2/lookup?domain=${d}`);
    await call("/v2/lookup?domain=newtool.ai&context=bad");
    await post("/v2/audit", { domains: ["newtool.ai"], preset: "bad" });
    expect((await post("/v2/audit", { domains: ["openai.com", "wiki.corp", "printer.local"] })).status).toBe(200);
    await settle();
    expect(rows(db)).toEqual([]);
  });

  it("counts each unknown domain once per audit", async () => {
    const { db, post, settle } = await setup();
    await post("/v2/audit", { domains: ["openai.com", "a.newtool.ai", "b.newtool.ai", "other.io", "db.internal"] });
    await post("/v2/audit", { domains: ["other.io"] });
    await settle();
    expect(counts(db)).toEqual({ "newtool.ai": 1, "other.io": 2 });
  });

  it("caps the writes of one audit", async () => {
    const { db, post, settle } = await setup();
    const res = await post("/v2/audit", { domains: Array.from({ length: 100 }, (_, i) => `site${i}.com`) });
    expect((await json<{ result: { unknown_domains: string[] } }>(res)).result.unknown_domains).toHaveLength(100);
    await settle();
    expect(rows(db)).toHaveLength(MAX_DEMAND_WRITES_PER_REQUEST);
  });

  it("answers the same when the table is missing or the write fails", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const { call, post, settle } = await setup({ schema: (sql) => `${sql}\nDROP TABLE unknown_tool_demand;` });
    expect((await call("/v2/lookup?domain=newtool.ai")).status).toBe(404);
    expect((await post("/v2/audit", { domains: ["newtool.ai"] })).status).toBe(200);
    await expect(settle()).resolves.toBeDefined();
    expect(warn).toHaveBeenCalledTimes(2);
    expect(JSON.stringify(warn.mock.calls)).not.toContain("newtool");
  });

  it("doesn't wait for the write", async () => {
    const { env, call } = await setup();
    const real = env.DB;
    env.DB = {
      prepare: (sql: string) =>
        sql.includes("INSERT INTO unknown_tool_demand") ? { bind: () => ({ run: () => new Promise(() => {}) }) } : real.prepare(sql),
    } as unknown as D1Database;
    expect((await call("/v2/lookup?domain=newtool.ai")).status).toBe(404);
  });
});

describe("table size", () => {
  it("stops adding at the cap but keeps counting what it has", async () => {
    const { db, env } = await setup();
    for (let i = 0; i < MAX_DEMAND_ROWS - 1; i++) seed(db, `old${i}.com`, 1);
    await recordUnknownDemand(env, ["old0.com", "new1.com", "new2.com"]);
    await recordUnknownDemand(env, ["new3.com"]);
    expect(rows(db).length).toBeLessThanOrEqual(MAX_DEMAND_ROWS);
    await recordUnknownDemand(env, ["old0.com"]);
    expect(counts(db)).toMatchObject({ "old0.com": 3 });
    expect(rows(db)).toHaveLength(MAX_DEMAND_ROWS);
  });

  it("prunes stale domains in the daily purge", async () => {
    const { db, env, ctx, settle } = await setup();
    const now = Date.parse("2026-12-24T03:30:00Z");
    seed(db, "once-old.com", 1, "2026-12-09");
    seed(db, "once-new.com", 1, "2026-12-10");
    seed(db, "popular.com", 9, "2026-09-25");
    seed(db, "forgotten.com", 9, "2026-09-24");
    await pruneUnknownDemand(env, now);
    expect(Object.keys(counts(db))).toEqual(["once-new.com", "popular.com"]);

    seed(db, "ancient.com", 9, "2020-01-01");
    await worker.scheduled({ cron: "30 3 * * *" } as ScheduledController, env, ctx);
    await settle();
    expect(counts(db)).not.toHaveProperty("ancient.com");
  });
});

describe("GET /v1/admin/unknown-demand", () => {
  const admin = { headers: { "X-Admin-Token": TOKEN } };
  const open = () => setup({ env: { ADMIN_TOKEN: TOKEN } as Partial<Env> });

  it("needs the admin token", async () => {
    const { call, log } = await open();
    expect((await call("/v1/admin/unknown-demand")).status).toBe(401);
    expect((await call("/v1/admin/unknown-demand", { headers: { "X-Admin-Token": "wrong" } })).status).toBe(401);
    expect((await call("/v1/admin/unknown-demand", { headers: { "X-Api-Key": "paid-key" } })).status).toBe(401);
    expect((await call("/v1/admin/unknown-demand", { method: "POST", ...admin })).status).toBe(404);
    expect(log).toEqual([]);
  });

  it("lists the most wanted first, without tools added since", async () => {
    const { db, call, post, settle } = await open();
    seed(db, "low.com", 2);
    seed(db, "openai.com", 99);
    await post("/v2/audit", { domains: ["top.ai", "low.com"] });
    for (let i = 0; i < 4; i++) await call("/v2/lookup?domain=top.ai");
    await settle();
    const res = await call("/v1/admin/unknown-demand", admin);
    expect(res.status).toBe(200);
    expect(res.headers.get("Cache-Control")).toBe("no-store");
    expect(res.headers.get("Access-Control-Allow-Origin")).toBeNull();
    const { domains } = await json<{ domains: { domain: string; hit_count: number }[] }>(res);
    expect(domains.map((d) => [d.domain, d.hit_count])).toEqual([["top.ai", 5], ["low.com", 3]]);
    expect(Object.keys(domains[0])).toEqual(["domain", "hit_count", "first_seen_at", "last_seen_at"]);
  });

  it("applies and validates the limit", async () => {
    const { db, call } = await open();
    for (let i = 0; i < 60; i++) seed(db, `site${i}.com`, i + 1);
    const size = async (q: string) => (await json<{ domains: unknown[] }>(await call(`/v1/admin/unknown-demand${q}`, admin))).domains.length;
    expect([await size(""), await size("?limit=1"), await size("?limit=100")]).toEqual([50, 1, 60]);
    for (const bad of ["0", "101", "-1", "1.5", "x", ""]) {
      expect((await call(`/v1/admin/unknown-demand?limit=${bad}`, admin)).status).toBe(400);
    }
  });
});

describe("migration", () => {
  const migration = readRepo(`backend/migrations/${NAME}.sql`);
  const rollback = readRepo(`backend/rollbacks/${NAME}.rollback.sql`);
  const columns = (db: SqliteDb) => db.prepare("SELECT name, type, \"notnull\", dflt_value, pk FROM pragma_table_info('unknown_tool_demand')").all();
  const objects = (db: SqliteDb) => db.prepare("SELECT type, name, sql FROM sqlite_master ORDER BY type, name").all();

  it("matches schema.sql, can be repeated, and rolls back cleanly", async () => {
    const { db: full } = await setup();
    const { db, env } = await setup({ schema: (sql) => `${sql}\nDROP TABLE unknown_tool_demand;` });
    const before = objects(db);
    db.exec(migration);
    expect(columns(db)).toEqual(columns(full));
    expect(columns(db).map((c) => (c as { name: string }).name)).toEqual(["domain", "hit_count", "first_seen_at", "last_seen_at"]);

    await recordUnknownDemand(env, ["newtool.ai"]);
    db.exec(migration);
    expect(counts(db)).toEqual({ "newtool.ai": 1 });

    db.exec(rollback);
    db.exec(rollback);
    expect(objects(db)).toEqual(before);
    expect(db.prepare("SELECT COUNT(*) AS n FROM tools").get()).toMatchObject({ n: 5 });
  });

  it("applies to an empty database", () => {
    const db = new DatabaseSync(":memory:");
    db.exec(migration);
    db.exec(rollback);
    expect(objects(db)).toEqual([]);
  });
});

// The privacy notice says "The extension's lookups aren't counted."
describe("the browser extension", () => {
  it("looks up listed and unlisted sites without adding to the count", async () => {
    const { lookUp } = (await import("../../../extension/lookup.js" as string)) as { lookUp: (d: string) => Promise<{ via: string; domain: string } | null> };
    const { db, call, settle } = await setup();
    const asked: string[] = [];
    vi.spyOn(globalThis, "fetch").mockImplementation(async (url) => {
      const u = new URL(String(url));
      asked.push(u.pathname + u.search);
      return call(u.pathname + u.search);
    });
    expect(await lookUp("app.newtool.ai")).toBeNull();
    expect(await lookUp("chat.openai.com")).toMatchObject({ via: "v2", domain: "openai.com" });
    await settle();
    expect(asked).toEqual(["/v1/lookup?domain=app.newtool.ai", "/v1/lookup?domain=chat.openai.com", "/v2/lookup?domain=openai.com"]);
    expect(rows(db)).toEqual([]);
    // The same site asked of v2 directly is counted, so an empty table means something.
    await call("/v2/lookup?domain=app.newtool.ai");
    await settle();
    expect(counts(db)).toEqual({ "newtool.ai": 1 });
  });
});

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { sha256Hex } from "./auth";
import { CUSTOMER_DAILY_CHECK_CAP, GLOBAL_DAILY_CHECK_CAP, purgeOldAnonymousChecks, todayBucket } from "./rateLimit";
import { json, setup } from "./v2/testDb";

let pageStatus = 200;
beforeEach(() => {
  pageStatus = 200;
  vi.stubGlobal("fetch", async (input: RequestInfo | URL) => {
    const url = new URL(String(input));
    if (url.hostname === "cloudflare-dns.com") {
      return Response.json({ Answer: url.searchParams.get("type") === "A" ? [{ type: 1, data: "93.184.216.34" }] : [] });
    }
    if (url.hostname === "archive.org") return Response.json({});
    return new Response(`<p>${"We never use customer content to train models. ".repeat(20)}</p>`, { status: pageStatus });
  });
});
afterEach(() => vi.unstubAllGlobals());

async function start() {
  const s = await setup();
  for (const [id, key] of [[1, "one-a"], [1, "one-b"], [12, "twelve"]] as const) {
    s.db.prepare("INSERT OR IGNORE INTO users (id, email, plan, subscription_status) VALUES (?, ?, 'pro', 'active')").run(id, `u${id}@example.com`);
    s.db.prepare("INSERT INTO api_keys (key_hash, tier, user_id) VALUES (?, 'free', ?)").run(await sha256Hex(key), id);
  }
  let n = 0;
  const check = (key?: string, ip = "203.0.113.9") => {
    const domain = `new-tool-${++n}.com`;
    return s.post("/v1/check", { domain, source_url: `https://${domain}/privacy` }, { "CF-Connecting-IP": ip, ...(key ? { "X-Api-Key": key } : {}) });
  };
  const use = (id: number, count: number) => {
    for (let i = 0; i < count; i++) s.db.prepare("INSERT INTO anonymous_check_log (client_ip, day_bucket) VALUES (?, ?)").run(`customer:${id}:used-${i}`, todayBucket());
  };
  const rows = (like = "%") => (s.db.prepare("SELECT COUNT(*) AS n FROM anonymous_check_log WHERE client_ip LIKE ?").get(like) as { n: number }).n;
  return { ...s, check, use, rows };
}

describe("the daily check cap on customers' Pro keys", () => {
  it("is 100 for the account, shared by all its keys, and says when it resets", async () => {
    expect(CUSTOMER_DAILY_CHECK_CAP).toBe(100);
    const s = await start();
    s.use(1, 99);
    expect((await s.check("one-a")).status).toBe(202);
    const refused = await s.check("one-b");
    expect(refused.status).toBe(429);
    expect(Number(refused.headers.get("Retry-After"))).toBeGreaterThan(0);
    expect(await json(refused)).toMatchObject({ error: "daily_check_limit_reached", daily_limit: 100, resets_at: expect.stringMatching(/T00:00:00.000Z$/) });
    expect(s.rows("customer:1:%")).toBe(100);
    // Account 12 also starts with a 1.
    expect((await s.check("twelve")).status).toBe(202);
  });

  it("holds when requests arrive together", async () => {
    const s = await start();
    s.use(1, 95);
    const statuses = (await Promise.all(Array.from({ length: 12 }, () => s.check("one-a")))).map((r) => r.status);
    expect(statuses.filter((x) => x === 202)).toHaveLength(5);
    expect(statuses.filter((x) => x === 429)).toHaveLength(7);
  });

  it("gives a check back when the request fails", async () => {
    const s = await start();
    s.use(1, 99);
    pageStatus = 500;
    expect((await s.check("one-a")).status).toBe(502);
    expect(s.rows("customer:1:%")).toBe(99);
    pageStatus = 200;
    expect((await s.check("one-a")).status).toBe(202);
  });

  it("is separate from the free daily check and the global ceiling", async () => {
    const s = await start();
    s.use(1, 100);
    s.use(12, 100);
    s.use(99, GLOBAL_DAILY_CHECK_CAP);
    expect((await s.check()).status).toBe(202);
    expect((await s.check()).status).toBe(429);
    expect((await s.check("one-a", "203.0.113.10")).status).toBe(429);
    // Without a working subscription the key is worth one free check, like no key.
    s.db.exec("UPDATE users SET subscription_status = 'past_due' WHERE id = 12");
    expect((await s.check("twelve", "203.0.113.11")).status).toBe(202);
    expect((await s.check("twelve", "203.0.113.11")).status).toBe(429);
  });

  it("does not apply to keys we added by hand, and is cleared the next day", async () => {
    const s = await start();
    for (let i = 0; i < 3; i++) expect((await s.check("paid-key")).status).toBe(202);
    expect(s.rows()).toBe(0);
    s.use(1, 100);
    vi.spyOn(console, "warn").mockImplementation(() => {});
    await purgeOldAnonymousChecks(s.env, new Date(Date.now() + 86_400_000));
    expect(s.rows()).toBe(0);
    vi.restoreAllMocks();
  });
});

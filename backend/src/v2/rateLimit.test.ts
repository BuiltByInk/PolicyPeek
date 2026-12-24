import { describe, expect, it, vi } from "vitest";
import { RETRY_AFTER_SECONDS } from "../clientRateLimit";
import { json, readRepo, setup } from "./testDb";

/** Counts like the real binding: refuses once a key has used its allowance. */
function fakeLimiter(limit: number) {
  const counts = new Map<string, number>();
  return {
    counts,
    async limit({ key }: { key: string }) {
      const used = counts.get(key) ?? 0;
      if (used >= limit) return { success: false };
      counts.set(key, used + 1);
      return { success: true };
    },
  };
}
const ip = (address: string) => ({ "CF-Connecting-IP": address });
const audit = { domains: ["openai.com"] };

describe("v2 rate limits", () => {
  it("answers 429 with Retry-After, before touching D1", async () => {
    const { call, post, log } = await setup({
      env: { RL_V2_LOOKUP: fakeLimiter(1), RL_V2_AUDIT: fakeLimiter(1), RL_V2_SIGN: fakeLimiter(1) },
    });
    const calls: [() => Promise<Response>, number][] = [
      [() => call("/v2/lookup?domain=openai.com", { headers: ip("203.0.113.5") }), 200],
      [() => post("/v2/audit", audit, ip("203.0.113.5")), 200],
      [() => post("/v2/attestations/sign", {}, { ...ip("203.0.113.5"), "X-Api-Key": "made-up" }), 403],
    ];
    for (const [send, first] of calls) {
      expect((await send()).status).toBe(first);
      log.length = 0;
      const res = await send();
      expect(res.status).toBe(429);
      expect(res.headers.get("Retry-After")).toBe(String(RETRY_AFTER_SECONDS));
      expect(res.headers.get("Access-Control-Expose-Headers")).toBe("Retry-After");
      expect(res.headers.get("Access-Control-Allow-Origin")).toBe("*");
      expect(res.headers.get("Cache-Control")).toBe("no-store");
      expect(await json(res)).toMatchObject({ error: "rate_limited", retry_after_seconds: RETRY_AFTER_SECONDS });
      expect(log).toEqual([]);
    }
  });

  it("counts an IPv6 /64 as one client, and other addresses separately", async () => {
    const limiter = fakeLimiter(1);
    const { call } = await setup({ env: { RL_V2_LOOKUP: limiter } });
    const status = async (headers: Record<string, string>) => (await call("/v2/lookup?domain=openai.com", { headers })).status;
    expect(await status(ip("2001:db8:1:2::1"))).toBe(200);
    expect(await status(ip("2001:db8:1:2:ffff::9"))).toBe(429);
    expect(await status(ip("2001:db8:1:3::1"))).toBe(200);
    expect(await status(ip("203.0.113.5"))).toBe(200);
    expect(await status(ip("::ffff:203.0.113.5"))).toBe(429);
    // A caller can't pick its own identity.
    expect(await status({ "X-Forwarded-For": "198.51.100.1" })).toBe(200);
    expect(await status({ "X-Forwarded-For": "198.51.100.2" })).toBe(429);
    expect([...limiter.counts.keys()]).toEqual(["2001:db8:1:2::/64", "2001:db8:1:3::/64", "203.0.113.5", "unknown"]);
  });

  describe("addresses forwarded by the MCP server", () => {
    const SECRET = "a-long-shared-value";
    const lookups = async (secretOnBackend?: string) => {
      const limiter = fakeLimiter(1);
      const { call } = await setup({ env: { RL_V2_LOOKUP: limiter, INTERNAL_MCP_SECRET: secretOnBackend } });
      const status = async (headers: Record<string, string>) => (await call("/v2/lookup?domain=openai.com", { headers })).status;
      return { limiter, status };
    };
    const via = (address: string, secret?: string) => ({ "X-PP-Client-IP": address, ...(secret === undefined ? {} : { "X-PP-Internal-Secret": secret }) });

    it("gives two MCP users with different addresses separate counts", async () => {
      const { limiter, status } = await lookups(SECRET);
      expect(await status(via("203.0.113.5", SECRET))).toBe(200);
      expect(await status(via("203.0.113.6", SECRET))).toBe(200);
      expect(await status(via("203.0.113.5", SECRET))).toBe(429);
      expect(await status(via("2001:db8:1:2::1", SECRET))).toBe(200);
      expect(await status(via("2001:db8:1:2::2", SECRET))).toBe(429);
      // The same person calling the API directly is the same client.
      expect(await status(ip("203.0.113.6"))).toBe(429);
      expect([...limiter.counts.keys()]).toEqual(["203.0.113.5", "203.0.113.6", "2001:db8:1:2::/64"]);
    });

    it("ignores the address without the right secret", async () => {
      const { limiter, status } = await lookups(SECRET);
      expect(await status({ ...ip("198.51.100.1"), ...via("203.0.113.1") })).toBe(200);
      for (const [i, secret] of [undefined, "", "wrong", `${SECRET}x`, SECRET.slice(1)].entries()) {
        expect(await status({ ...ip("198.51.100.1"), ...via(`203.0.113.${i + 2}`, secret) })).toBe(429);
      }
      expect([...limiter.counts.keys()]).toEqual(["198.51.100.1"]);
    });

    it("ignores the address when the backend has no secret", async () => {
      for (const unset of [undefined, ""]) {
        const { limiter, status } = await lookups(unset);
        for (const sent of ["", "undefined", SECRET]) await status({ ...ip("198.51.100.1"), ...via("203.0.113.5", sent) });
        expect([...limiter.counts.keys()]).toEqual(["198.51.100.1"]);
      }
    });
  });

  it("does not count preflights, wrong methods or unlimited routes", async () => {
    const limiter = fakeLimiter(0);
    const { call } = await setup({ env: { RL_V2_LOOKUP: limiter, RL_V2_AUDIT: limiter, RL_V2_SIGN: limiter } });
    expect((await call("/v2/audit", { method: "OPTIONS" })).status).toBe(204);
    expect((await call("/v2/audit")).status).toBe(404);
    expect((await call("/v2/changes")).status).toBe(200);
    expect((await call("/v1/lookup?domain=openai.com")).status).toBe(200);
  });

  it("allows everything without the bindings, or when the limiter fails, and logs no address", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const open = await setup();
    const broken = await setup({ env: { RL_V2_AUDIT: { limit: () => Promise.reject(new Error("203.0.113.5")) } } });
    for (const { post } of [open, broken]) expect((await post("/v2/audit", audit, ip("203.0.113.5"))).status).toBe(200);
    expect(warn).toHaveBeenCalledTimes(1);
    expect(JSON.stringify(warn.mock.calls)).not.toContain("203.0.113.5");
    warn.mockRestore();
  });

  it("matches the config: 60-second windows and account-unique namespaces", () => {
    const toml = readRepo("backend/wrangler.toml");
    const mcp = readRepo("workers/mcp-server/wrangler.jsonc");
    const ids = [...toml.matchAll(/^namespace_id = "(\d+)"/gm), ...mcp.matchAll(/"namespace_id": "(\d+)"/g)].map((m) => m[1]);
    const periods = [...toml.matchAll(/^simple = .*period = (\d+)/gm), ...mcp.matchAll(/"period": (\d+)/g)].map((m) => Number(m[1]));
    expect(new Set(ids).size).toBe(5);
    expect(periods).toEqual(Array(5).fill(RETRY_AFTER_SECONDS));
    expect([...toml.matchAll(/^name = "(RL_\w+)"/gm)].map((m) => m[1])).toEqual(["RL_V2_LOOKUP", "RL_V2_AUDIT", "RL_V2_SIGN"]);
  });

  it("binds both MCP environments to this Worker, and won't deploy production without the secret", () => {
    const mcp = JSON.parse(readRepo("workers/mcp-server/wrangler.jsonc").replace(/^\s*\/\/.*$/gm, ""));
    const services = [{ binding: "BACKEND", service: /^name = "(.+)"/m.exec(readRepo("backend/wrangler.toml"))![1] }];
    expect([mcp.services, mcp.env.production.services]).toEqual([services, services]);
    expect(mcp.env.production.secrets.required).toEqual(["INTERNAL_MCP_SECRET"]);
  });
});

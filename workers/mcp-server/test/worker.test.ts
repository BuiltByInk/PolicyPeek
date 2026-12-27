import { beforeEach, describe, expect, it, vi } from "vitest";
import { offlineCatalog } from "../../../packages/cli/src/catalog.ts";
import type { UsageContext } from "../../../packages/core/src/index.ts";
import card from "../src/mcp-card.json" with { type: "json" };
import * as entry from "../src/index.ts";
import { MAX_BODY_BYTES } from "../src/limits.ts";

const worker = entry.default;

const store = new Map<string, Response>();
const upstream: { url: string; headers: Headers }[] = [];
let failUpstream = false;

beforeEach(() => {
  store.clear();
  upstream.length = 0;
  failUpstream = false;
  vi.stubGlobal("caches", {
    default: {
      match: async (k: string) => store.get(k)?.clone(),
      put: async (k: string, r: Response) => void store.set(k, r),
    },
  });
  // The API must be reached through the binding only.
  vi.stubGlobal("fetch", () => {
    throw new Error("public fetch");
  });
});

const BACKEND = {
  async fetch(input: string, init: RequestInit = {}) {
    const url = new URL(input);
    if (init.redirect === "error") throw new TypeError("workerd refuses this value");
    upstream.push({ url: input, headers: new Headers(init.headers) });
    if (failUpstream) return new Response("oops", { status: 500 });
    if (url.pathname === "/v2/lookup") {
      const tool = await offlineCatalog.lookup(url.searchParams.get("domain")!);
      return tool ? Response.json({ tool, evaluation: {} }) : Response.json({ error: "not_found", domain: "x" }, { status: 404 });
    }
    if (url.pathname === "/v2/audit") {
      const { domains, context } = JSON.parse(String(init.body)) as { domains: string[]; context: UsageContext };
      const r = await offlineCatalog.evaluate(domains, context);
      return Response.json({ result: { evaluations: r.evaluations, unknown_domains: r.unknownDomains }, catalog_snapshot_date: r.snapshotDate });
    }
    if (url.pathname === "/v2/changes") return Response.json({ changes: [], total: 0 });
    if (url.pathname === "/v2/attestations/sign") {
      if (new Headers(init.headers).get("X-Api-Key") !== "pro") return Response.json({ error: "pro_key_required" }, { status: 403 });
      return Response.json({ document: { ...(JSON.parse(String(init.body)) as object), attestation: { kid: "k" } } });
    }
    if (url.pathname === "/v1/check") {
      const h = new Headers(init.headers);
      if (h.get("X-Require-Pro") === "1" && h.get("X-Api-Key") !== "pro") return Response.json({ error: "pro_key_required" }, { status: 403 });
      return Response.json({ status: "pending" }, { status: 202 });
    }
    return Response.json({ error: "not_found" }, { status: 404 });
  },
} as unknown as entry.Env["BACKEND"];

const pending: Promise<unknown>[] = [];
const call = async (path: string, init: RequestInit = {}, env: Partial<entry.Env> = {}) => {
  const res = await worker.fetch(new Request(`https://mcp.getpolicypeek.com${path}`, init), { BACKEND, ...env }, { waitUntil: (p) => void pending.push(p) });
  await Promise.all(pending.splice(0));
  return res;
};
const post = (body: unknown, headers: Record<string, string> = {}) =>
  call("/mcp", {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json, text/event-stream", ...headers },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
type Rpc = { result: { tools: { name: string }[]; isError?: boolean; content: { text: string }[]; structuredContent: Record<string, any>; serverInfo: { name: string } } };
const rpc = async (method: string, params: object = {}, headers?: Record<string, string>) =>
  (await (await post({ jsonrpc: "2.0", id: 1, method, params }, headers)).json()) as Rpc;
const tool = async (name: string, args: object, headers?: Record<string, string>) => (await rpc("tools/call", { name, arguments: args }, headers)).result;

describe("MCP over HTTP", () => {
  it("initializes and lists exactly the tools its card advertises for HTTP", async () => {
    const init = await rpc("initialize", { protocolVersion: "2025-06-18", capabilities: {}, clientInfo: { name: "t", version: "1" } });
    expect(init.result.serverInfo.name).toBe("policypeek");
    const names = (await rpc("tools/list")).result.tools.map((t) => t.name).sort();
    expect(names).toEqual(card.tools.filter((t) => !("transports" in t)).map((t) => t.name).sort());
    expect(names).not.toContain("scan_local_repo");
    expect((await tool("scan_local_repo", { path: "/" })).isError).toBe(true);
  });

  it("answers lookups and audits from the API, and caches both", async () => {
    for (let i = 0; i < 2; i++) {
      expect((await tool("lookup_tool", { tool: "@anthropic-ai/sdk", context: "api_sdk" })).structuredContent.domain).toBe("claude.com");
      expect((await tool("audit_stack", { tools: ["openai", "deepl"] })).structuredContent.passed).toBe(false);
    }
    expect(upstream.map((u) => new URL(u.url).pathname)).toEqual(["/v2/lookup", "/v2/audit"]);
    await tool("audit_stack", { tools: ["openai"] });
    expect(upstream).toHaveLength(3);
  });

  it("finds alternatives verified on the API plan without a key, and caches the answer", async () => {
    for (let i = 0; i < 2; i++) {
      const r = (await tool("find_compliant_alternatives", { domain: "mistral.ai", limit: 15 })).structuredContent;
      expect(r.tier).toBe("api_sdk");
      expect(r.alternatives.map((a: { domain: string }) => a.domain)).toEqual(expect.arrayContaining(["openai.com", "claude.com"]));
      for (const a of r.alternatives) {
        expect(a).toMatchObject({ status: "compliant", verified_for_this_plan: true });
        expect([a.source_urls[0], a.last_verified_at, a.dpa_status]).toEqual([expect.stringMatching(/^https:/), expect.stringMatching(/^\d{4}-/), expect.any(String)]);
      }
      expect(r.not_checked_separately).toBeGreaterThan(0);
    }
    expect(upstream.map((u) => new URL(u.url).pathname)).toEqual(["/v2/audit"]);
  });

  it("compares a vendor's plans from one lookup, and marks the unchecked ones", async () => {
    const r = (await tool("compare_plans", { domain: "openai.com" })).structuredContent;
    expect(r.summary).toMatchObject({ no_training_by_default: ["business_team", "api_sdk"], not_checked_separately: ["paid_personal"] });
    expect(r.plans[1]).toMatchObject({ verdict: "Not checked separately", trains_by_default: null, evidence: {} });
    expect(r.plans[3].evidence.trains_by_default.quote).toMatch(/our API/);
    expect(upstream.map((u) => new URL(u.url).pathname)).toEqual(["/v2/lookup"]);
  });

  it("takes tool or domain for the vendor, and refuses two different ones without calling the API", async () => {
    const names = ["lookup_tool", "compare_plans", "get_opt_out_guide", "find_compliant_alternatives", "search_safe_alternatives", "get_policy_changes"];
    for (const name of names) {
      const [byTool, byDomain] = [await tool(name, { tool: "mistral.ai" }), await tool(name, { domain: "mistral.ai" })];
      expect(byTool.isError, name).toBeUndefined();
      expect(byDomain, name).toEqual(byTool);
    }
    // Three tools share one lookup, the alternatives tools ask about different plans, and the
    // other name always reaches the same cache entry.
    expect(upstream.map((u) => new URL(u.url).pathname)).toEqual(["/v2/lookup", "/v2/audit", "/v2/audit", "/v2/changes"]);
    expect(new URL(upstream[3]!.url).searchParams.get("domain")).toBe("mistral.ai");
    for (const name of names) {
      expect((await tool(name, { tool: "openai.com", domain: "claude.com" })).content[0].text, name).toMatch(/different vendors/);
    }
    expect(upstream).toHaveLength(4);
  });

  it("rejects bad input to both without calling the API, and explains an unknown vendor or a failure", async () => {
    for (const args of [{}, { category: "nope" }, { category: "llm-api", limit: 16 }, { category: "llm-api", tier: "nope" }]) {
      expect((await tool("find_compliant_alternatives", args)).isError, JSON.stringify(args)).toBe(true);
    }
    for (const args of [{}, { domain: "mystery thing" }]) expect((await tool("compare_plans", args)).isError).toBe(true);
    expect(upstream).toHaveLength(0);
    expect((await tool("compare_plans", { domain: "never-rated.example" })).content[0].text).toMatch(/no verdict/);
    failUpstream = true;
    expect((await tool("compare_plans", { domain: "openai.com" })).isError).toBe(true);
    expect((await tool("find_compliant_alternatives", { category: "llm-api" })).isError).toBe(true);
  });

  it("does not cache failures", async () => {
    failUpstream = true;
    expect((await tool("lookup_tool", { tool: "openai" })).isError).toBe(true);
    failUpstream = false;
    expect((await tool("lookup_tool", { tool: "openai" })).isError).toBeUndefined();
  });

  it("passes a caller's key on for signing only, and never stores or logs it", async () => {
    const logs = (["log", "warn", "error"] as const).map((m) => vi.spyOn(console, m).mockImplementation(() => {}));
    const none = await tool("issue_pbom_attestation", { tools: ["openai"] });
    expect(none.isError).toBe(true);
    expect(none.content[0].text).toMatch(/Pro API key/);
    for (const headers of [{ "X-Api-Key": "pro" }, { Authorization: "Bearer pro" }] as Record<string, string>[]) {
      const signed = await tool("issue_pbom_attestation", { tools: ["openai"] }, headers);
      expect(signed.structuredContent.document.attestation.kid).toBe("k");
    }
    const wrong = await tool("issue_pbom_attestation", { tools: ["openai"] }, { "X-Api-Key": "not-a-pro-key" });
    expect(wrong.isError).toBe(true);
    expect(JSON.stringify(wrong)).not.toContain("not-a-pro-key");
    for (const u of upstream) {
      expect(u.headers.has("X-Api-Key")).toBe(u.url.endsWith("/sign"));
      expect(u.headers.has("Authorization")).toBe(false);
    }
    expect([...store.keys()].join()).not.toContain("pro");
    for (const spy of logs) {
      expect(spy).not.toHaveBeenCalled();
      spy.mockRestore();
    }
  });

  it("takes a check only with an active Pro key, and never falls back to the free limit", async () => {
    const args = { domain: "new.example", policy_url: "https://new.example/privacy" };
    const none = await tool("submit_tool_check", args);
    expect([none.isError, none.content[0].text]).toEqual([true, expect.stringMatching(/needs a Pro API key.*local server/)]);
    expect(upstream).toHaveLength(0);

    const wrong = await tool("submit_tool_check", args, { "X-Api-Key": "made-up" });
    expect([wrong.isError, wrong.content[0].text]).toEqual([true, expect.stringMatching(/not an active Pro key/)]);
    expect(JSON.stringify(wrong)).not.toContain("made-up");

    for (const headers of [{ "X-Api-Key": "pro" }, { Authorization: "Bearer pro" }] as Record<string, string>[]) {
      expect((await tool("submit_tool_check", args, headers)).structuredContent.status).toBe("queued");
    }
    for (const u of upstream) expect(u.headers.get("X-Require-Pro")).toBe("1");
  });

  it("caps body size and batch length, and rejects bad JSON", async () => {
    expect((await post("x".repeat(MAX_BODY_BYTES + 1))).status).toBe(413);
    const stream = new ReadableStream({
      pull(c) {
        c.enqueue(new Uint8Array(64 * 1024));
      },
    });
    const streamed = await call("/mcp", { method: "POST", body: stream, duplex: "half" } as RequestInit);
    expect(streamed.status).toBe(413);
    expect((await post("{")).status).toBe(400);
    expect((await post(Array.from({ length: 11 }, (_, id) => ({ jsonrpc: "2.0", id, method: "ping" })))).status).toBe(400);
  });

  it("answers 405 for GET and DELETE, as a stateless server should", async () => {
    for (const method of ["GET", "DELETE"]) {
      const res = await call("/mcp", { method });
      expect([res.status, res.headers.get("Allow")]).toEqual([405, "POST, OPTIONS"]);
    }
  });
});

describe("rate limit", () => {
  const ping = (ip: string): RequestInit => ({
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json, text/event-stream", "CF-Connecting-IP": ip },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "ping" }),
  });

  it("answers 429 as a JSON-RPC error with Retry-After, per client", async () => {
    const seen = new Set<string>();
    const env: Partial<entry.Env> = {
      RL_MCP: { limit: async ({ key }) => ({ success: !seen.has(key) && Boolean(seen.add(key)) }) },
    };
    expect((await call("/mcp", ping("2001:db8:1:2::1"), env)).status).toBe(200);
    const res = await call("/mcp", ping("2001:db8:1:2::2"), env);
    expect([res.status, res.headers.get("Retry-After")]).toEqual([429, "60"]);
    expect(res.headers.get("Access-Control-Expose-Headers")).toContain("retry-after");
    expect(await res.json()).toEqual({ jsonrpc: "2.0", id: null, error: { code: -32000, message: "Too many requests. Try again in 60 seconds." } });
    expect((await call("/mcp", ping("203.0.113.5"), env)).status).toBe(200);
    expect([...seen]).toEqual(["2001:db8:1:2::/64", "203.0.113.5"]);
    expect((await call("/health", {}, env)).status).toBe(200);
  });

  it("lets requests through when the limiter fails", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    expect((await call("/mcp", ping("203.0.113.5"), { RL_MCP: { limit: () => Promise.reject(new Error("down")) } })).status).toBe(200);
    expect(warn).toHaveBeenCalledOnce();
    warn.mockRestore();
  });
});

describe("caller's address", () => {
  const lookup = (tool: string, headers: Record<string, string>): RequestInit => ({
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json, text/event-stream", ...headers },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/call", params: { name: "lookup_tool", arguments: { tool } } }),
  });
  const forwarded = () => upstream.map((u) => [u.headers.get("X-PP-Client-IP"), u.headers.get("X-PP-Internal-Secret")]);

  it("goes to the backend with the secret, and can't be chosen by the caller", async () => {
    const env = { INTERNAL_MCP_SECRET: "s3cret" };
    await call("/mcp", lookup("openai", { "CF-Connecting-IP": "203.0.113.5", "X-PP-Client-IP": "198.51.100.1", "X-PP-Internal-Secret": "guess" }), env);
    await call("/mcp", lookup("deepl", { "CF-Connecting-IP": "2001:db8:1:2::1" }), env);
    expect(forwarded()).toEqual([["203.0.113.5", "s3cret"], ["2001:db8:1:2::1", "s3cret"]]);
    // Cached answers are shared between callers, so neither value may reach the cache.
    for (const [key, res] of store) expect(key + JSON.stringify([...res.headers]) + (await res.text())).not.toMatch(/s3cret|203\.0\.113\.5/);
  });

  it("is not sent without the secret or without an address", async () => {
    await call("/mcp", lookup("openai", { "CF-Connecting-IP": "203.0.113.5", "X-PP-Client-IP": "198.51.100.1" }));
    await call("/mcp", lookup("deepl", { "X-PP-Client-IP": "198.51.100.1" }), { INTERNAL_MCP_SECRET: "s3cret" });
    expect(forwarded()).toEqual([[null, null], [null, null]]);
  });
});

describe("other routes", () => {
  it("exports only a handler, or workerd will not start it", () => {
    expect(Object.keys(entry)).toEqual(["default"]);
  });

  it("serves health, the card, CORS and security headers", async () => {
    expect(await (await call("/health")).json()).toEqual({ ok: true, service: "policypeek-mcp-server" });
    const res = await call("/.well-known/mcp.json");
    expect(await res.json()).toEqual(card);
    expect(res.headers.get("X-Content-Type-Options")).toBe("nosniff");
    expect(res.headers.get("Access-Control-Allow-Origin")).toBe("*");
    const preflight = await call("/mcp", { method: "OPTIONS" });
    expect(preflight.status).toBe(204);
    expect(preflight.headers.get("Access-Control-Allow-Headers")).toContain("mcp-protocol-version");
    expect((await call("/nope")).status).toBe(404);
  });
});

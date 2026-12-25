import { afterEach, describe, expect, it, vi } from "vitest";
import type { ComplianceStatus, ToolRecordV2, UsageContext } from "../../../packages/core/src/types.ts";
import { SECURITY_HEADERS } from "../securityHeaders";
import { badgeFor, escapeXml, renderBadge } from "./badgeV2";
import { json, readRepo, seedTier, setup, type SqliteDb } from "./testDb";

const EMERALD = "#1e7a34";
const TEAL = "#12586f";
const CRIMSON = "#b3261e";
const AMBER = "#92600a";
const SLATE = "#40464f";

/** The two visible texts and the colour behind the second. */
function read(svg: string) {
  const [label, message] = [...svg.matchAll(/<text[^>]*>([^<]*)<\/text>/g)].map((m) => m[1]);
  const fill = [...svg.matchAll(/<rect[^>]*fill="(#\w+)"/g)].map((m) => m[1])[1];
  return [label, message, fill];
}

/** Fails on anything but the badge's own elements, properly nested. */
function expectOnlyBadgeMarkup(svg: string) {
  const open: string[] = [];
  const rest = svg.replace(/<(\/?)([a-zA-Z]+)((?: [a-zA-Z0-9-]+="[^"<>]*")*)(\/?)>/g, (_, close, name, attrs, self) => {
    expect(["svg", "title", "linearGradient", "stop", "clipPath", "rect", "g", "text"]).toContain(name);
    expect(attrs.replace(/"[^"]*"/g, "")).not.toMatch(/ (on\w+|href|style)=/i);
    if (close) expect(open.pop()).toBe(name);
    else if (!self) open.push(name);
    return "";
  });
  expect(open).toEqual([]);
  expect(rest).not.toMatch(/[<>"']/);
  expect(rest.replace(/&(amp|lt|gt|quot|#39);/g, "")).not.toContain("&");
  expect(svg).not.toMatch(/[\u0000-\u001f\u007f-\u009f\u202a-\u202e\ufffe\uffff]/);
}

const rename = (db: SqliteDb, domain: string, name: string) => db.prepare("UPDATE tools SET name = ? WHERE domain = ?").run(name, domain);

const tool = (over: Partial<ToolRecordV2> = {}): ToolRecordV2 => ({
  domain: "acme.ai", name: "Acme", compliance_status: "compliant", summary: null, shared_domain: false, last_checked_at: null,
  auto_published: false, source_urls: [], trains_on_user_data: null, opt_out_available: null, gdpr_mentioned: null,
  data_retention: null, policy_facts: null, tier_facts: {}, ...over,
});

afterEach(() => vi.unstubAllGlobals());

describe("GET /v2/badge/:domain.svg", () => {
  it("shows each of the six statuses in its own words and colour", async () => {
    const { db, call } = await setup();
    db.exec("INSERT INTO tools (name, domain, compliance_status, source_urls) VALUES ('shop', 'shop.com', 'not_ai_tool', '[]')");
    const cases: [string, string, string, string][] = [
      ["claude.com", "PolicyPeek · claude", "Doesn&#39;t train on your data", EMERALD],
      ["openai.com", "PolicyPeek · openai", "Trains by default, you can opt out", TEAL],
      ["ahrefs.com", "PolicyPeek · ahrefs", "Trains on your data, no opt-out", CRIMSON],
      ["vague.ai", "PolicyPeek · vague", "Policy unclear", AMBER],
      ["google.com", "PolicyPeek · google", "Company-wide policy", AMBER],
      ["shop.com", "PolicyPeek · shop", "Not an AI tool", SLATE],
    ];
    for (const [domain, ...expected] of cases) {
      const res = await call(`/v2/badge/${domain}.svg`);
      expect(res.status).toBe(200);
      const svg = await res.text();
      expect(read(svg)).toEqual(expected);
      expectOnlyBadgeMarkup(svg);
    }
  });

  it("uses the website's labels and badge colours", () => {
    const labels = [...readRepo("frontend/src/verdicts.ts").matchAll(/status: "(\w+)", label: "([^"]+)"/g)];
    expect(labels).toHaveLength(6);
    for (const [, status, label] of labels) {
      expect(badgeFor(tool({ compliance_status: status as ComplianceStatus }), "consumer_free").message).toBe(label);
    }
    const site = readRepo("frontend/src/lib/stackBadge.ts") + readRepo("frontend/src/styles/global.css");
    for (const colour of [EMERALD, TEAL, CRIMSON, AMBER, SLATE]) expect(site).toContain(colour);
  });

  it("sends the image, cache, CORS and security headers", async () => {
    const { call } = await setup();
    for (const domain of ["openai.com", "unknown.example"]) {
      const { headers } = await call(`/v2/badge/${domain}.svg`);
      expect(headers.get("Content-Type")).toBe("image/svg+xml; charset=utf-8");
      expect(headers.get("Cache-Control")).toBe("public, max-age=3600, s-maxage=3600");
      expect(headers.get("Access-Control-Allow-Origin")).toBe("*");
      expect(headers.get("Content-Security-Policy")).toBe("default-src 'none'; sandbox");
      expect(headers.get("X-Content-Type-Options")).toBe("nosniff");
    }
    // The JSON API keeps its own policy.
    for (const path of ["/v2/lookup?domain=openai.com", "/v2/badge/nope.svg"]) {
      expect((await call(path)).headers.get("Content-Security-Policy")).toBe(SECURITY_HEADERS["Content-Security-Policy"]);
    }
  });

  it("uses the facts of the plan asked for", async () => {
    const { db, call } = await setup();
    rename(db, "openai.com", "OpenAI");
    seedTier(db, "openai.com", "api_sdk");
    seedTier(db, "openai.com", "business_team", { trains_by_default: "yes", opt_out_available: "no" });
    seedTier(db, "openai.com", "paid_personal", { trains_by_default: "unclear", opt_out_available: "unclear" });
    const badge = async (query: string) => read(await (await call(`/v2/badge/openai.com.svg${query}`)).text());
    expect(await badge("?tier=api_sdk")).toEqual(["PolicyPeek · OpenAI (API)", "Doesn&#39;t train on your data", EMERALD]);
    expect(await badge("?tier=business_team")).toEqual(["PolicyPeek · OpenAI (Business)", "Trains on your data, no opt-out", CRIMSON]);
    expect(await badge("?tier=paid_personal")).toEqual(["PolicyPeek · OpenAI (Paid)", "Policy unclear", AMBER]);
    expect(await badge("?tier=consumer_free")).toEqual(["PolicyPeek · OpenAI", "Trains by default, you can opt out", TEAL]);
    expect(await badge("")).toEqual(await badge("?tier=consumer_free"));
  });

  it("never puts the consumer verdict under a plan that wasn't checked", async () => {
    const { call } = await setup();
    for (const domain of ["claude.com", "openai.com", "ahrefs.com"]) {
      const [, message, fill] = read(await (await call(`/v2/badge/${domain}.svg?tier=api_sdk`)).text());
      expect([message, fill]).toEqual(["Plan not checked yet", SLATE]);
    }
  });

  it("never scopes a shared domain to one plan, even if tier facts exist", async () => {
    const { db, call } = await setup();
    seedTier(db, "google.com", "api_sdk");
    expect(read(await (await call("/v2/badge/google.com.svg?tier=api_sdk")).text())).toEqual(["PolicyPeek · google (API)", "Company-wide policy", AMBER]);
  });

  it("normalizes the domain and matches a parent domain", async () => {
    const { call } = await setup();
    const expected = await (await call("/v2/badge/openai.com.svg")).text();
    for (const path of ["OpenAI.com", "chat.openai.com", "openai.com.", encodeURIComponent("https://chat.openai.com/x?y")]) {
      expect(await (await call(`/v2/badge/${path}.svg`)).text()).toBe(expected);
    }
  });

  it("answers an unknown domain with a neutral badge and writes nothing", async () => {
    const { db, call, log, settle } = await setup();
    for (const query of ["", "?tier=api_sdk&style=flat-square"]) {
      const res = await call(`/v2/badge/newtool.ai.svg${query}`);
      expect(res.status).toBe(200);
      expect(read(await res.text())).toEqual(["PolicyPeek", "Not rated yet", SLATE]);
    }
    await call("/v2/badge/openai.com.svg?tier=api_sdk");
    await settle();
    expect(db.prepare("SELECT COUNT(*) AS n FROM unknown_tool_demand").get()).toEqual({ n: 0 });
    expect(log.length).toBeGreaterThan(0);
    for (const sql of log) expect(sql).toMatch(/^\s*SELECT\b/);
  });

  it("has a rounded and a square style", async () => {
    const { call } = await setup();
    const flat = await (await call("/v2/badge/openai.com.svg?style=flat")).text();
    const square = await (await call("/v2/badge/openai.com.svg?style=flat-square")).text();
    expect(flat).toBe(await (await call("/v2/badge/openai.com.svg")).text());
    expect(flat).toContain('rx="3"');
    expect(square).not.toMatch(/rx=|linearGradient/);
    expect(read(square)).toEqual(read(flat));
    expectOnlyBadgeMarkup(square);
  });

  it("refuses bad input without reading D1 or echoing it", async () => {
    const { call, log } = await setup();
    const hostile = encodeURIComponent('"><script>alert(1)</script>.com');
    for (const [path, error] of [
      ["nope.svg", "invalid_domain"],
      ["%E0%A4%A.svg", "invalid_domain"],
      [`${hostile}.svg`, "invalid_domain"],
      [`openai.com.svg?tier=${hostile}`, "invalid_tier"],
      ["openai.com.svg?tier=enterprise", "invalid_tier"],
      ["openai.com.svg?tier=", "invalid_tier"],
      [`openai.com.svg?style=${hostile}`, "invalid_style"],
      ["openai.com.svg?style=plastic", "invalid_style"],
    ]) {
      const res = await call(`/v2/badge/${path}`);
      expect([path, res.status]).toEqual([path, 400]);
      expect(res.headers.get("Content-Type")).toContain("application/json");
      const body = await json<{ error: string }>(res);
      expect(body.error).toBe(error);
      expect(JSON.stringify(body)).not.toContain("script");
    }
    expect(log).toEqual([]);
  });

  it("is a 404 for other paths and methods, and answers preflight", async () => {
    const { call } = await setup();
    for (const path of ["/v2/badge", "/v2/badge/", "/v2/badge/.svg", "/v2/badge/openai.com", "/v2/badge/openai.com.png", "/v2/badge/a/openai.com.svg"]) {
      expect([path, (await call(path)).status]).toEqual([path, 404]);
    }
    expect((await call("/v2/badge/openai.com.svg", { method: "POST" })).status).toBe(404);
    expect((await call("/v2/badge/openai.com.svg", { method: "OPTIONS" })).status).toBe(204);
  });

  it("shares the /v2/lookup limit when not cached, and a refused call reads no D1", async () => {
    const keys: string[] = [];
    const limiter = { limit: async ({ key }: { key: string }) => ({ success: keys.push(key) <= 2 }) };
    const { call, log } = await setup({ env: { RL_V2_LOOKUP: limiter } });
    const headers = { "CF-Connecting-IP": "203.0.113.5" };
    expect((await call("/v2/lookup?domain=openai.com", { headers })).status).toBe(200);
    expect((await call("/v2/badge/openai.com.svg", { headers })).status).toBe(200);
    log.length = 0;
    const res = await call("/v2/badge/openai.com.svg", { headers });
    expect(res.status).toBe(429);
    expect(res.headers.get("Retry-After")).toBe("60");
    expect(res.headers.get("Cache-Control")).toBe("no-store");
    expect(log).toEqual([]);
    expect(keys).toEqual(Array(3).fill("203.0.113.5"));
  });
});

describe("edge cache", () => {
  function stubCache(over: object = {}) {
    const store = new Map<string, Response>();
    const cache = {
      match: async (key: string) => store.get(key)?.clone(),
      put: async (key: string, res: Response) => void store.set(key, res),
      ...over,
    };
    vi.stubGlobal("caches", { default: cache });
    return store;
  }

  it("serves repeats without D1, whatever the spelling or extra parameters", async () => {
    const store = stubCache();
    const { call, log, settle } = await setup();
    const first = await (await call("/v2/badge/openai.com.svg")).text();
    await settle();
    log.length = 0;
    for (const path of ["openai.com.svg", "OPENAI.com.svg?cachebust=1", "openai.com.svg?style=flat&tier=consumer_free"]) {
      const res = await call(`/v2/badge/${path}`);
      expect(await res.text()).toBe(first);
      expect(res.headers.get("Content-Security-Policy")).toBe("default-src 'none'; sandbox");
      expect(res.headers.get("Access-Control-Allow-Origin")).toBe("*");
    }
    expect(log).toEqual([]);
    expect(store.size).toBe(1);
  });

  it("keeps domains, plans and styles apart, and stores no errors", async () => {
    const store = stubCache();
    const { call, settle } = await setup();
    for (const path of ["openai.com.svg", "claude.com.svg", "openai.com.svg?tier=api_sdk", "openai.com.svg?style=flat-square", "nope.svg", "openai.com.svg?tier=x"]) {
      await call(`/v2/badge/${path}`);
    }
    await settle();
    expect(store.size).toBe(4);
  });

  it("serves hits without counting them, and limits misses", async () => {
    stubCache();
    const keys: string[] = [];
    const limiter = { limit: async ({ key }: { key: string }) => ({ success: keys.push(key) <= 1 }) };
    const { call, log, settle } = await setup({ env: { RL_V2_LOOKUP: limiter } });
    expect((await call("/v2/badge/openai.com.svg")).status).toBe(200);
    await settle();
    log.length = 0;
    for (let i = 0; i < 5; i++) expect((await call("/v2/badge/openai.com.svg")).status).toBe(200);
    expect(keys).toHaveLength(1);
    // Over the limit: anything not cached is refused, and what is cached still works.
    for (const path of ["claude.com.svg", "openai.com.svg?tier=api_sdk", "nope.svg"]) {
      expect([path, (await call(`/v2/badge/${path}`)).status]).toEqual([path, 429]);
    }
    expect((await call("/v2/badge/openai.com.svg")).status).toBe(200);
    expect(log).toEqual([]);
    // A 429 is never stored.
    await settle();
    expect((await call("/v2/badge/claude.com.svg")).status).toBe(429);
  });

  it("still answers when the cache fails", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const fail = () => Promise.reject(new Error("down"));
    stubCache({ match: fail, put: fail });
    const { call, settle } = await setup();
    expect((await call("/v2/badge/openai.com.svg")).status).toBe(200);
    await settle();
    expect(warn).toHaveBeenCalledTimes(1);
    warn.mockRestore();
  });
});

describe("hostile tool names", () => {
  const NAMES = [
    "<script>alert(1)</script>",
    "</text></svg><script>alert(1)</script>",
    '" onload="alert(1)',
    "' onload='alert(1)",
    "]]><!--<![CDATA[",
    '<!DOCTYPE x [<!ENTITY e SYSTEM "file:///etc/passwd">]>&e;',
    "&lt;script&gt; &#60; &amp;",
    "a\u0000b\u0008c\u001fd\u202ee\ufffef\ud800g",
    "$& $1 $` $'",
  ];

  it("stay text, in both styles and through the real route", async () => {
    const { db, call } = await setup();
    for (const name of NAMES) {
      rename(db, "openai.com", name);
      for (const style of ["flat", "flat-square"] as const) {
        expectOnlyBadgeMarkup(await (await call(`/v2/badge/openai.com.svg?style=${style}`)).text());
        expectOnlyBadgeMarkup(renderBadge(badgeFor(tool({ name }), "consumer_free"), style));
        expectOnlyBadgeMarkup(renderBadge({ label: name.replace(/[\p{C}]/gu, ""), message: name.replace(/[\p{C}]/gu, ""), fill: name.replace(/[\p{C}]/gu, "") }, style));
      }
    }
  });

  it("are escaped once", () => {
    expect(escapeXml(`<a b="c" d='e'>&amp;`)).toBe("&lt;a b=&quot;c&quot; d=&#39;e&#39;&gt;&amp;amp;");
  });

  it("are cut to a sane length without splitting a character, and fall back to the domain", () => {
    const label = (name: string, tier: UsageContext = "consumer_free") => badgeFor(tool({ name }), tier).label;
    expect(label("x".repeat(5000))).toBe(`PolicyPeek · ${"x".repeat(39)}…`);
    expect(label("😀".repeat(50))).toBe(`PolicyPeek · ${"😀".repeat(39)}…`);
    expect(label("x".repeat(5000), "api_sdk")).toMatch(/… \(API\)$/);
    expect(label(" \u0000\u200b ")).toBe("PolicyPeek · acme.ai");
  });
});

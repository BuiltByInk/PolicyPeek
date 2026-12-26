import { describe, expect, it } from "vitest";
import { CATALOG_REGISTRY } from "../../../packages/core/src/registry/index.ts";
import type { AuditV2Response, LookupV2Response } from "../../../packages/core/src/types.ts";
import { json, seedTier, setup } from "./testDb";

describe("GET /v2/lookup", () => {
  it("answers each usage context from its own facts, and says so when it has none", async () => {
    const { db, call } = await setup();
    seedTier(db, "openai.com", "api_sdk");
    const status: Record<string, [string, boolean]> = {};
    for (const context of ["consumer_free", "paid_personal", "business_team", "api_sdk"]) {
      const res = await call(`/v2/lookup?domain=openai.com&context=${context}`);
      expect(res.status).toBe(200);
      const { evaluation } = await json<LookupV2Response>(res);
      status[context] = [evaluation.effective_status, evaluation.tier_verified];
      if (context === "business_team") expect(evaluation.warnings.join()).toMatch(/No separately verified business_team/);
    }
    expect(status).toEqual({
      consumer_free: ["compliant_with_caveats", true],
      paid_personal: ["compliant_with_caveats", false],
      business_team: ["compliant_with_caveats", false],
      api_sdk: ["compliant", true],
    });
  });

  it("defaults to consumer_free, matches a parent domain, and is public and cacheable", async () => {
    const { call } = await setup();
    const res = await call("/v2/lookup?domain=https://chat.OPENAI.com/x");
    const body = await json<LookupV2Response>(res);
    expect(body.evaluation.context).toBe("consumer_free");
    expect([body.tool.domain, body.tool.matched_domain]).toEqual(["chat.openai.com", "openai.com"]);
    expect(res.headers.get("Access-Control-Allow-Origin")).toBe("*");
    expect(res.headers.get("Cache-Control")).toBe("public, max-age=300");
  });

  it("resolves product domains to their catalog entry, in v1 and v2", async () => {
    const { db, call, settle } = await setup();
    for (const [host, matched] of [
      ["chatgpt.com", "openai.com"],
      ["claude.ai", "claude.com"],
      ["console.anthropic.com", "claude.com"],
      ["gemini.google.com", "google.com"],
    ]) {
      const v1 = await call(`/v1/lookup?domain=${host}`);
      expect([v1.status, await json(v1)]).toMatchObject([200, { domain: host, matched_domain: matched }]);
      const v2 = await call(`/v2/lookup?domain=${host}`);
      expect([v2.status, await json(v2)]).toMatchObject([200, { tool: { domain: host, matched_domain: matched } }]);
    }
    await settle();
    expect(db.prepare("SELECT COUNT(*) AS n FROM unknown_tool_demand").get()).toEqual({ n: 0 });

    for (const path of ["/v1/lookup", "/v2/lookup"]) {
      expect((await call(`${path}?domain=notchatgpt.com`)).status).toBe(404);
      // An alias whose target isn't in the catalog is simply not found.
      expect((await call(`${path}?domain=perplexity.com`)).status).toBe(404);
    }
    db.prepare("INSERT INTO tools (name, domain, compliance_status, source_urls) VALUES ('Own', 'chatgpt.com', 'unrated', '[]')").run();
    for (const path of ["/v1/lookup", "/v2/lookup"]) {
      expect(JSON.stringify(await json(await call(`${path}?domain=chatgpt.com`)))).toContain('"matched_domain":"chatgpt.com"');
    }
  });

  it("returns the evidence quote with the tier facts", async () => {
    const { db, call } = await setup();
    seedTier(db, "claude.com", "api_sdk");
    const { tool } = await json<LookupV2Response>(await call("/v2/lookup?domain=claude.com&context=api_sdk"));
    expect(tool.tier_facts.api_sdk?.evidence.trains_by_default.quote).toBe("We do not train on API data.");
  });

  it("never scopes a shared domain to one product, even if tier facts exist", async () => {
    const { db, call } = await setup();
    seedTier(db, "google.com", "api_sdk");
    const { evaluation } = await json<LookupV2Response>(await call("/v2/lookup?domain=google.com&context=api_sdk"));
    expect(evaluation.effective_status).toBe("shared_domain_unverified");
  });

  it("works on a database without the facts tables", async () => {
    const { call } = await setup({
      schema: (sql) => `${sql}\nDROP TABLE tool_tier_facts; DROP TABLE tool_policy_facts;`,
    });
    const res = await call("/v2/lookup?domain=openai.com&context=api_sdk");
    expect(res.status).toBe(200);
    expect((await json<LookupV2Response>(res)).tool).toMatchObject({ policy_facts: null, tier_facts: {} });
  });

  it("rejects bad input and unknown domains", async () => {
    const { call } = await setup();
    expect((await call("/v2/lookup")).status).toBe(400);
    expect((await call("/v2/lookup?domain=nope")).status).toBe(400);
    expect((await call("/v2/lookup?domain=openai.com&context=enterprise")).status).toBe(400);
    expect((await call("/v2/lookup?domain=unknown.example")).status).toBe(404);
    expect((await call("/v2/lookup?domain=openai.com", { method: "DELETE" })).status).toBe(404);
  });

  it("answers CORS preflight", async () => {
    const { call } = await setup();
    const res = await call("/v2/audit", { method: "OPTIONS" });
    expect(res.status).toBe(204);
    expect(res.headers.get("Access-Control-Allow-Headers")).toContain("x-api-key");
  });
});

describe("POST /v2/audit", () => {
  const all = ["openai.com", "claude.com", "ahrefs.com", "google.com", "vague.ai", "unknown.example"];

  it("evaluates known and unknown domains together", async () => {
    const { db, post } = await setup();
    seedTier(db, "openai.com", "api_sdk");
    const res = await post("/v2/audit", { domains: all, context: "api_sdk", preset: "api-zero-training" });
    expect(res.status).toBe(200);
    const { result, catalog_snapshot_date } = await json<AuditV2Response>(res);
    expect(catalog_snapshot_date).toBe("2026-12-20");
    expect(result.passed).toBe(false);
    expect(result.unknown_domains).toEqual(["unknown.example"]);
    expect(result.summary).toMatchObject({ total_vendors: 6, compliant: 2, not_compliant: 1, unknown: 1, error_count: 1 });
  });

  it("presets change the outcome", async () => {
    const { post } = await setup();
    const passed = async (preset: string) =>
      (await json<AuditV2Response>(await post("/v2/audit", { domains: ["openai.com"], preset }))).result.passed;
    expect(await passed("startup-default")).toBe(true);
    expect(await passed("api-zero-training")).toBe(false);
    expect(await passed("strict-gdpr")).toBe(false);
  });

  it("applies custom allow and deny lists", async () => {
    const { post } = await setup();
    const { result } = await json<AuditV2Response>(
      await post("/v2/audit", { domains: ["ahrefs.com", "claude.com"], rules: { allow_domains: ["Ahrefs.com"], deny_domains: ["claude.com"] } }),
    );
    expect(result.violations.map((v) => v.rule_id)).toEqual(["policypeek/deny-domain"]);
  });

  it("counts subdomains of one tool once", async () => {
    const { post } = await setup();
    const { result } = await json<AuditV2Response>(await post("/v2/audit", { domains: ["openai.com", "api.openai.com", "chat.openai.com"] }));
    expect(result.summary.total_vendors).toBe(1);
  });

  it("takes 100 domains, refuses 101, and stays inside D1's bind limit", async () => {
    const { post } = await setup();
    const many = (n: number) => Array.from({ length: n }, (_, i) => `a.b.c.d.site${i}.com`);
    expect((await post("/v2/audit", { domains: many(100) })).status).toBe(200);
    const res = await post("/v2/audit", { domains: many(101) });
    expect(res.status).toBe(400);
    expect(await json(res)).toMatchObject({ error: "too_many_domains" });
  });

  it("caps the payload and validates every field", async () => {
    const { post } = await setup();
    expect((await post("/v2/audit", { domains: ["openai.com"], pad: "x".repeat(33_000) })).status).toBe(413);
    for (const [body, error] of [
      ["{", "invalid_json"],
      [[], "invalid_json"],
      [{}, "missing_domains"],
      [{ domains: [] }, "missing_domains"],
      [{ domains: [5] }, "invalid_domain"],
      [{ domains: ["openai.com"], context: "x" }, "invalid_context"],
      [{ domains: ["openai.com"], preset: "x" }, "invalid_preset"],
      [{ domains: ["openai.com"], rules: { fail_on_statuses: [] } }, "invalid_rules"],
      [{ domains: ["openai.com"], rules: { fail_on_status: ["bad"] } }, "invalid_rules"],
      [{ domains: ["openai.com"], rules: { constructor: true } }, "invalid_rules"],
    ] as const) {
      const res = await post("/v2/audit", body);
      expect([res.status, (await json<{ error: string }>(res)).error]).toEqual([400, error]);
    }
  });
});

describe("GET /v2/registry", () => {
  it("serves the full registry with a working ETag", async () => {
    const { call } = await setup();
    const res = await call("/v2/registry");
    expect(await res.clone().json()).toEqual(CATALOG_REGISTRY);
    expect(res.headers.get("Cache-Control")).toBe("public, max-age=3600");
    const etag = res.headers.get("ETag")!;
    expect((await call("/v2/registry", { headers: { "If-None-Match": etag } })).status).toBe(304);
    expect((await call("/v2/registry", { headers: { "If-None-Match": '"other"' } })).status).toBe(200);
  });
});

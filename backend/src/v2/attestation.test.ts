import { describe, expect, it, vi } from "vitest";
import {
  buildAiPbomV1,
  generateEd25519KeyPair,
  verifyPbomWithJwks,
  type AiPbomDocument,
  type AiPbomPayload,
  type AuditV2Response,
  type JwksDocument,
  type PolicyRulePreset,
} from "../../../packages/core/src/index.ts";
import { json, seedTier, setup } from "./testDb";

async function signingSetup() {
  const pair = await generateEd25519KeyPair("test-key-1");
  const old = await generateEd25519KeyPair("retired-key");
  const s = await setup({
    env: {
      PBOM_SIGNING_PRIVATE_JWK: JSON.stringify(pair.privateJwk),
      PBOM_SIGNING_KID: "test-key-1",
      PBOM_SIGNING_PUBLIC_JWKS: JSON.stringify([pair.publicJwk, old.publicJwk]),
    },
  });
  seedTier(s.db, "openai.com", "api_sdk");
  const payload = async (preset: PolicyRulePreset = "api-zero-training", rules?: object): Promise<AiPbomPayload> => {
    const audit = await json<AuditV2Response>(
      await s.post("/v2/audit", { domains: ["openai.com", "ahrefs.com", "unknown.example"], context: "api_sdk", preset, rules }),
    );
    return buildAiPbomV1({
      projectName: "demo",
      policyPreset: rules ? "custom" : preset,
      catalogSnapshotDate: audit.catalog_snapshot_date,
      evaluationResult: audit.result,
    }).payload;
  };
  const sign = (p: unknown, key: string | null = "paid-key") =>
    s.post("/v2/attestations/sign", { payload: p }, key ? { "X-Api-Key": key } : {});
  return { ...s, pair, payload, sign };
}

describe("AI-PBOM signing", () => {
  it("needs an active paid key", async () => {
    const { db, payload, sign } = await signingSetup();
    const p = await payload();
    expect((await sign(p, null)).status).toBe(401);
    expect((await sign(p, "free-key")).status).toBe(403);
    expect((await sign(p, "made-up")).status).toBe(403);
    db.exec("UPDATE api_keys SET revoked = 1");
    expect((await sign(p)).status).toBe(403);
  });

  it("fails verification after any one-byte change to the document", async () => {
    const { payload, sign, call } = await signingSetup();
    const { document } = await json<{ document: AiPbomDocument }>(await sign(await payload()));
    const jwks = await json<JwksDocument>(await call("/.well-known/policypeek-jwks.json"));
    const text = JSON.stringify(document);
    let checked = 0;
    for (let i = 0; i < text.length; i++) {
      const changed = text.slice(0, i) + (text[i] === "0" ? "1" : "0") + text.slice(i + 1);
      let parsed: AiPbomDocument;
      try {
        parsed = JSON.parse(changed) as AiPbomDocument;
      } catch {
        continue; // no longer JSON
      }
      const valid = await verifyPbomWithJwks(parsed, jwks).then((r) => r.valid, () => false);
      expect(valid, `byte ${i}: ${text.slice(i - 20, i + 20)}`).toBe(false);
      checked++;
    }
    expect(checked).toBeGreaterThan(1000);
  });

  it("signs a document that verifies offline, and stops verifying when changed", async () => {
    const { payload, sign, call } = await signingSetup();
    const res = await sign(await payload());
    expect(res.status).toBe(200);
    expect(res.headers.get("Cache-Control")).toBe("no-store");
    const { document } = await json<{ document: AiPbomDocument }>(res);
    const jwks = await json<JwksDocument>(await call("/.well-known/policypeek-jwks.json"));
    expect(jwks.keys.map((k) => k.kid)).toEqual(["test-key-1", "retired-key"]);
    expect(await verifyPbomWithJwks(document, jwks)).toMatchObject({ valid: true, issuer: "https://api.getpolicypeek.com" });

    const tampered = structuredClone(document);
    tampered.payload.project.name = "demO";
    expect((await verifyPbomWithJwks(tampered, jwks)).valid).toBe(false);
  });

  it("signs the dpa-required and enterprise-audit presets, but not a made-up one", async () => {
    const { payload, sign } = await signingSetup();
    for (const preset of ["dpa-required", "enterprise-audit"] as const) {
      const p = await payload(preset);
      expect(p.policy_preset).toBe(preset);
      expect((await sign(p)).status).toBe(200);
      expect((await sign({ ...p, policy_passed: !p.policy_passed })).status).toBe(409);
    }
    expect((await sign({ ...(await payload()), policy_preset: "gdpr-certified" as never })).status).toBe(400);
  });

  it("will not vouch for a verdict the catalog does not give", async () => {
    const { payload, sign } = await signingSetup();
    const forge = async (change: (p: AiPbomPayload) => void) => {
      const p = await payload();
      change(p);
      const res = await sign(p);
      expect(res.status).toBe(409);
      return (await json<{ mismatched: string[] }>(res)).mismatched;
    };
    const vendor = (p: AiPbomPayload, d: string) => p.vendors.find((v) => v.domain === d)!;
    expect(await forge((p) => { vendor(p, "ahrefs.com").effective_status = "compliant"; })).toContain("ahrefs.com");
    expect(await forge((p) => { vendor(p, "unknown.example").trains_by_default = "no"; })).toContain("unknown.example");
    expect(await forge((p) => { vendor(p, "openai.com").source_urls = ["https://evil.example/"]; })).toContain("openai.com");
    expect(await forge((p) => { p.policy_passed = true; })).toContain("policy_passed");
    expect(await forge((p) => { p.violations = []; p.policy_passed = true; })).toContain("violations");
    expect(await forge((p) => { p.summary.not_compliant = 0; })).toContain("summary");
  });

  it("signs a custom-rules result when its own numbers agree", async () => {
    const { payload, sign } = await signingSetup();
    const p = await payload("startup-default", { allow_domains: ["ahrefs.com"] });
    expect([p.policy_preset, p.policy_passed]).toEqual(["custom", true]);
    expect((await sign(p)).status).toBe(200);
    p.summary.error_count = 3;
    expect((await sign(p)).status).toBe(409);
  });

  it("refuses malformed, oversized and future-dated payloads", async () => {
    const { payload, sign, post } = await signingSetup();
    const p = await payload();
    expect((await sign(undefined)).status).toBe(400);
    expect((await sign({ ...p, extra: 1 })).status).toBe(400);
    expect((await sign({ ...p, disclaimer: "Certified compliant" })).status).toBe(400);
    expect((await sign({ ...p, generated_at: "2099-01-01T00:00:00.000Z" })).status).toBe(400);
    expect((await post("/v2/attestations/sign", "{", { "X-Api-Key": "paid-key" })).status).toBe(400);
    expect((await post("/v2/attestations/sign", { payload: p, pad: "x".repeat(131_073) }, { "X-Api-Key": "paid-key" })).status).toBe(413);
  });

  it("fails closed when signing is not, or wrongly, configured", async () => {
    const { env, payload, sign, pair } = await signingSetup();
    const p = await payload();
    const errors = vi.spyOn(console, "error").mockImplementation(() => {});
    const other = await generateEd25519KeyPair("test-key-1");
    for (const change of [
      { PBOM_SIGNING_PRIVATE_JWK: undefined },
      { PBOM_SIGNING_PRIVATE_JWK: "{not json" },
      { PBOM_SIGNING_PRIVATE_JWK: JSON.stringify(other.privateJwk) },
      { PBOM_SIGNING_KID: "unpublished" },
      { PBOM_SIGNING_PUBLIC_JWKS: "[]" },
    ]) {
      const before = { ...env };
      Object.assign(env, change);
      const res = await sign(p);
      expect([res.status, (await json<{ error: string }>(res)).error]).toEqual([503, "signing_not_configured"]);
      Object.assign(env, before);
    }
    expect(JSON.stringify(errors.mock.calls)).not.toContain(pair.privateJwk.d);
    errors.mockRestore();
  });

  it("serves an empty key set when unconfigured, and never a private key", async () => {
    const plain = await setup();
    expect(await json(await plain.call("/.well-known/policypeek-jwks.json"))).toEqual({ keys: [] });
    const pair = await generateEd25519KeyPair("oops");
    const leaky = await setup({ env: { PBOM_SIGNING_PUBLIC_JWKS: JSON.stringify([pair.privateJwk]) } });
    const text = await (await leaky.call("/.well-known/policypeek-jwks.json")).text();
    expect(text).toContain(pair.publicJwk.x);
    expect(text).not.toContain(pair.privateJwk.d);
  });
});

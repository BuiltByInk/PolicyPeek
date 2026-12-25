import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  AI_PBOM_SPEC_VERSION,
  buildAiPbomV1,
  canonicalJson,
  computeCanonicalSha256,
  evaluateContext,
  evaluatePolicyRules,
  generateEd25519KeyPair,
  matchDetections,
  POLICY_PRESETS,
  PRESET_NOTICE,
  resolvePolicyRules,
  signPbomPayload,
  verifyPbomAttestation,
  verifyPbomWithJwks,
} from "../src/index.ts";
import type { ContextEvaluation, PolicyRulePreset, ToolRecordV2, UsageContext } from "../src/index.ts";

function makeOpenAiFixture(): ToolRecordV2 {
  return {
    domain: "openai.com",
    name: "OpenAI",
    compliance_status: "compliant_with_caveats",
    summary: "Trains on consumer free/Plus chats by default unless opted out.",
    shared_domain: false,
    last_checked_at: "2026-12-20T00:00:00Z",
    source_urls: ["https://openai.com/policies/privacy-policy/"],
    trains_on_user_data: true,
    opt_out_available: true,
    gdpr_mentioned: true,
    data_retention: "30 days for API abuse monitoring",
    policy_facts: {
      trains_by_default: "yes",
      opt_out_method: "Toggle 'Improve the model for everyone' off in Data Controls",
      opt_out_url: "https://help.openai.com/en/articles/5722486-how-your-data-is-used-to-improve-model-performance",
      opt_out_available_on: "free",
      retention_period: "30 days",
      retention_days: 30,
      zero_data_retention_offered: "yes",
      business_plan_differs: "yes",
      business_plan_note: "API, Team, and Enterprise do not train on customer data by default.",
      source_url: "https://openai.com/policies/privacy-policy/",
      last_verified_at: "2026-12-20",
    },
    tier_facts: {
      api_sdk: {
        tier: "api_sdk",
        trains_by_default: "no",
        opt_out_available: "not_applicable",
        opt_out_method: null,
        opt_out_url: null,
        zero_data_retention: "enterprise_only",
        retention_days: 30,
        retention_note: "Up to 30 days for abuse monitoring unless ZDR is enabled.",
        dpa_available: "yes",
        dpa_url: "https://openai.com/policies/data-processing-addendum/",
        eu_data_residency: "enterprise_only",
        source_url: "https://openai.com/enterprise-privacy/",
        last_verified_at: "2026-12-24",
        evidence: {
          trains_by_default: {
            quote: "We do not train our models on your business data by default.",
            url: ["https://openai.com/enterprise-privacy/"],
            checked: "2026-12-24",
            origin: "vendor_doc",
          },
        },
      },
    },
  };
}

function makeUnverifiedTierTool(): ToolRecordV2 {
  return {
    domain: "example-ai.dev",
    name: "Example AI",
    compliance_status: "not_compliant",
    summary: "Trains on user prompts by default with no opt-out.",
    shared_domain: false,
    last_checked_at: "2026-12-01T00:00:00Z",
    source_urls: ["https://example-ai.dev/privacy"],
    trains_on_user_data: true,
    opt_out_available: false,
    gdpr_mentioned: false,
    data_retention: "90 days",
    policy_facts: {
      trains_by_default: "yes",
      opt_out_method: null,
      opt_out_url: null,
      opt_out_available_on: "none",
      retention_period: "90 days",
      retention_days: 90,
      zero_data_retention_offered: "no",
      business_plan_differs: "yes",
      business_plan_note: "Enterprise contracts may disable training.",
      source_url: "https://example-ai.dev/privacy",
      last_verified_at: "2026-12-01",
    },
    tier_facts: {},
  };
}

describe("evaluateContext", () => {
  it("evaluates api_sdk tier deterministically when tier_facts exist", () => {
    const ev = evaluateContext(makeOpenAiFixture(), "api_sdk");
    assert.equal(ev.baseline_status, "compliant_with_caveats");
    assert.equal(ev.effective_status, "compliant");
    assert.equal(ev.differs_from_baseline, true);
    assert.equal(ev.tier_verified, true);
    assert.equal(ev.dpa_available, "yes");
    assert.equal(ev.retention_days, 30);
    assert.equal(ev.warnings.length, 0);
  });

  it("falls back transparently without guessing when api_sdk tier_facts are missing", () => {
    const ev = evaluateContext(makeUnverifiedTierTool(), "api_sdk");
    assert.equal(ev.effective_status, "not_compliant");
    assert.equal(ev.differs_from_baseline, false);
    assert.equal(ev.tier_verified, false);
    assert.ok(ev.warnings.some((w) => w.includes("falling back to baseline consumer verdict")));
    assert.ok(ev.warnings.some((w) => w.includes("Enterprise contracts may disable training")));
  });

  it("short-circuits shared_domain_unverified regardless of context", () => {
    const sharedTool: ToolRecordV2 = {
      ...makeOpenAiFixture(),
      domain: "google.com",
      name: "Google Gemini",
      compliance_status: "shared_domain_unverified",
      shared_domain: true,
    };
    const ev = evaluateContext(sharedTool, "api_sdk");
    assert.equal(ev.effective_status, "shared_domain_unverified");
    assert.equal(ev.tier_verified, false);
  });
});

describe("evaluatePolicyRules", () => {
  it("passes api-zero-training when OpenAI is evaluated in api_sdk context", () => {
    const ev = evaluateContext(makeOpenAiFixture(), "api_sdk");
    const res = evaluatePolicyRules([ev], [], {
      context: "api_sdk",
      preset: "api-zero-training",
    });
    assert.equal(res.passed, true);
    assert.equal(res.summary.compliant, 1);
    assert.equal(res.violations.length, 0);
  });

  it("fails strict-gdpr on unverified tier, excessive retention, and unknown vendor", () => {
    const ev = evaluateContext(makeUnverifiedTierTool(), "api_sdk");
    const res = evaluatePolicyRules([ev], ["shadow-ai.example"], {
      context: "api_sdk",
      preset: "strict-gdpr",
    });
    assert.equal(res.passed, false);
    const ruleIds = new Set(res.violations.map((v) => v.rule_id));
    assert.ok(ruleIds.has("policypeek/status-not_compliant"));
    assert.ok(ruleIds.has("policypeek/unverified-tier"));
    assert.ok(ruleIds.has("policypeek/require-dpa"));
    assert.ok(ruleIds.has("policypeek/max-retention-days"));
    assert.ok(ruleIds.has("policypeek/unknown-vendor"));
  });

  it("respects allow_domains and deny_domains overrides", () => {
    const openAi = evaluateContext(makeOpenAiFixture(), "api_sdk");
    const badTool = evaluateContext(makeUnverifiedTierTool(), "api_sdk");
    const res = evaluatePolicyRules([openAi, badTool], [], {
      context: "api_sdk",
      preset: "api-zero-training",
      rules: {
        allow_domains: ["example-ai.dev"],
        deny_domains: ["openai.com"],
      },
    });
    assert.equal(res.passed, false);
    assert.equal(res.violations.length, 1);
    assert.equal(res.violations[0]?.rule_id, "policypeek/deny-domain");
    assert.equal(res.violations[0]?.domain, "openai.com");
  });
});

describe("dpa-required and enterprise-audit", () => {
  const openAi = (change: Partial<ContextEvaluation> = {}, context: UsageContext = "api_sdk") => ({
    ...evaluateContext(makeOpenAiFixture(), "api_sdk"),
    context,
    ...change,
  });
  const failures = (preset: PolicyRulePreset, evs: ContextEvaluation[], unknown: string[] = [], context: UsageContext = "api_sdk") =>
    evaluatePolicyRules(evs, unknown, { context, preset })
      .violations.filter((v) => v.severity === "error")
      .map((v) => v.rule_id.replace("policypeek/", ""));

  it("both pass a verified vendor that does not train and has a DPA", () => {
    assert.deepEqual(failures("dpa-required", [openAi()]), []);
    assert.deepEqual(failures("enterprise-audit", [openAi()]), []);
  });

  it("both fail on default training, with or without an opt-out", () => {
    for (const preset of ["dpa-required", "enterprise-audit"] as const) {
      for (const effective_status of ["not_compliant", "compliant_with_caveats"] as const) {
        assert.deepEqual(failures(preset, [openAi({ effective_status })]), [`status-${effective_status}`]);
      }
    }
  });

  it("dpa-required needs a DPA on business and API plans only", () => {
    for (const dpa_available of ["no", "unclear"] as const) {
      for (const context of ["api_sdk", "business_team"] as const) {
        assert.deepEqual(failures("dpa-required", [openAi({ dpa_available }, context)], [], context), ["require-dpa"]);
      }
      for (const context of ["consumer_free", "paid_personal"] as const) {
        assert.deepEqual(failures("dpa-required", [openAi({ dpa_available }, context)], [], context), []);
      }
    }
    assert.deepEqual(failures("dpa-required", [openAi({ dpa_available: "enterprise_only" })]), []);
    assert.equal(resolvePolicyRules({ preset: "dpa-required", context: "consumer_free", rules: { require_dpa: true } }).require_dpa, true);
    assert.equal(POLICY_PRESETS["dpa-required"].require_dpa, true, "the shared preset is not mutated");
  });

  it("enterprise-audit fails on unverified plans and unknown vendors, dpa-required only warns about unknown ones", () => {
    assert.deepEqual(failures("enterprise-audit", [openAi({ tier_verified: false })]), ["unverified-tier"]);
    assert.deepEqual(failures("enterprise-audit", [], ["shadow.example"]), ["unknown-vendor"]);
    assert.deepEqual(failures("enterprise-audit", [openAi({ dpa_available: "no" })]), []);
    assert.deepEqual(failures("dpa-required", [], ["shadow.example"]), []);
  });

  it("leaves startup-default and api-zero-training as they were", () => {
    const rest = {
      fail_on_unknown: false, fail_on_unverified_tier: false, require_zero_data_retention: false, require_dpa: false,
      require_eu_data_residency: false, max_retention_days: null, allow_domains: [], deny_domains: [],
    };
    assert.deepEqual(POLICY_PRESETS["startup-default"], {
      fail_on_status: ["not_compliant"], warn_on_status: ["compliant_with_caveats", "unrated", "shared_domain_unverified"], ...rest,
    });
    assert.deepEqual(POLICY_PRESETS["api-zero-training"], {
      fail_on_status: ["not_compliant", "compliant_with_caveats"], warn_on_status: ["unrated", "shared_domain_unverified"], ...rest,
    });
  });

  it("says that a preset is not a legal finding", () => {
    assert.match(PRESET_NOTICE, /not legal certification/);
  });
});

describe("AI-PBOM canonicalization & Ed25519 attestation", () => {
  it("produces identical canonical JSON regardless of object key order", async () => {
    const a = { b: 2, a: 1, nested: { z: true, y: [3, 1, 2] } };
    const b = { nested: { y: [3, 1, 2], z: true }, a: 1, b: 2 };
    assert.equal(canonicalJson(a), canonicalJson(b));
    assert.equal(await computeCanonicalSha256(a), await computeCanonicalSha256(b));
  });

  it("signs an AI-PBOM v1 document with Ed25519 and verifies offline via JWKS", async () => {
    const kp = await generateEd25519KeyPair("pp-test-2026-12");
    const ev = evaluateContext(makeOpenAiFixture(), "api_sdk");
    const evalRes = evaluatePolicyRules([ev], [], {
      context: "api_sdk",
      preset: "api-zero-training",
    });

    const detected = matchDetections([
      { ecosystem: "npm", identifier: "openai", file_path: "package.json", line: 12 },
      { ecosystem: "env", identifier: "OPENAI_API_KEY", file_path: ".env.example", line: 3 },
    ]);

    const unsigned = buildAiPbomV1({
      projectName: "demo-app",
      repository: "BuiltByInk/demo-app",
      commitSha: "abc1234",
      policyPreset: "api-zero-training",
      catalogSnapshotDate: "2026-12-24",
      evaluationResult: evalRes,
      detectedVendors: detected,
      generatedAt: "2026-12-24T12:00:00.000Z",
    });

    assert.equal(unsigned.payload.spec_version, AI_PBOM_SPEC_VERSION);
    assert.equal(unsigned.payload.vendors[0]?.detected_via.length, 2);

    const signed = await signPbomPayload(unsigned.payload, {
      privateJwk: kp.privateJwk,
      kid: kp.kid,
      issuedAt: "2026-12-24T12:00:01.000Z",
    });

    const directOk = await verifyPbomAttestation(signed, kp.publicJwk);
    assert.equal(directOk.valid, true);
    assert.equal(directOk.kid, kp.kid);

    const jwksOk = await verifyPbomWithJwks(signed, { keys: [kp.publicJwk] });
    assert.equal(jwksOk.valid, true);

    // Only one spelling of the signature is accepted.
    const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_=";
    const accepted: string[] = [];
    for (const c of alphabet) {
      const respelled = structuredClone(signed);
      respelled.attestation!.signature = respelled.attestation!.signature.slice(0, -1) + c;
      if ((await verifyPbomWithJwks(respelled, { keys: [kp.publicJwk] })).valid) accepted.push(c);
    }
    assert.deepEqual(accepted, [signed.attestation!.signature.at(-1)]);

    // Tamper check: mutating a single field must fail verification.
    const tampered = structuredClone(signed);
    tampered.payload.policy_passed = false;
    const tamperedRes = await verifyPbomWithJwks(tampered, { keys: [kp.publicJwk] });
    assert.equal(tamperedRes.valid, false);
    assert.equal(tamperedRes.reason, "payload_digest_mismatch");
  });
});

describe("matchDetections", () => {
  it("normalizes PyPI and env keys and supports custom MCP mappings", () => {
    const detected = matchDetections(
      [
        { ecosystem: "pypi", identifier: "LangChain_Anthropic", file_path: "requirements.txt", line: 4 },
        { ecosystem: "env", identifier: "anthropic_api_key", file_path: ".env.example", line: 1 },
        { ecosystem: "mcp", identifier: "@supabase/mcp-server-supabase", file_path: ".mcp.json", line: 8 },
        { ecosystem: "mcp", identifier: "internal-custom-mcp", file_path: ".mcp.json", line: 14 },
      ],
      undefined,
      { "internal-custom-mcp": "custom-ai.internal" },
    );

    assert.deepEqual(
      detected.map((d) => d.domain),
      ["claude.com", "custom-ai.internal", "supabase.com"],
    );
    assert.equal(detected[0]?.sources.length, 2);
  });
});

import { signPbomPayload, verifyPbomWithJwks } from "../../../packages/core/src/crypto.ts";
import { evaluateContext, evaluatePolicyRules } from "../../../packages/core/src/evaluate.ts";
import { canonicalJson, DEFAULT_PBOM_DISCLAIMER } from "../../../packages/core/src/pbom.ts";
import { AI_PBOM_SPEC_VERSION } from "../../../packages/core/src/types.ts";
import type {
  AiPbomPayload,
  AiPbomVendorEntry,
  ContextEvaluation,
  SignAttestationResponse,
} from "../../../packages/core/src/types.ts";
import { resolveTier } from "../auth";
import { readBodyLimited } from "../check";
import type { Env } from "../index";
import { publicJwks } from "./jwks";
import { loadTools, MAX_BATCH_DOMAINS, normalizeHost } from "./tierFactsDb";
import { badRequest, isContext, isObject, isPreset, STATUSES } from "./validate";

export const MAX_SIGN_BYTES = 131_072;
export const ISSUER = "https://api.getpolicypeek.com";

type Check = (v: unknown) => boolean;
const str = (max: number): Check => (v) => typeof v === "string" && v.length > 0 && v.length <= max;
const nullable = (c: Check): Check => (v) => v === null || c(v);
const optional = (c: Check): Check => (v) => v === undefined || c(v);
const oneOf = (...list: unknown[]): Check => (v) => list.includes(v);
const list = (c: Check, max: number): Check => (v) => Array.isArray(v) && v.length <= max && v.every(c);
const bool: Check = (v) => typeof v === "boolean";
const count: Check = (v) => Number.isInteger(v) && (v as number) >= 0 && (v as number) <= 1_000_000;
const isoTime: Check = (v) => typeof v === "string" && v.length <= 40 && /^\d{4}-\d{2}-\d{2}T/.test(v) && !Number.isNaN(Date.parse(v));
/** Unknown keys are refused: nothing gets signed that was not checked. */
const shape = (fields: Record<string, Check>): Check => (v) =>
  isObject(v) &&
  Object.keys(v).every((k) => Object.hasOwn(fields, k)) &&
  Object.entries(fields).every(([k, check]) => check(v[k]));

const TRAINING = oneOf("yes", "no", "not_applicable", "unclear");
const FEATURE = oneOf("yes", "no", "enterprise_only", "not_applicable", "unclear");
const VENDOR_STATUS = oneOf(...STATUSES, "unknown");

const vendorShape = shape({
  domain: (v) => typeof v === "string" && normalizeHost(v) === v,
  name: str(200),
  in_catalog: bool,
  baseline_status: VENDOR_STATUS,
  effective_status: VENDOR_STATUS,
  tier_verified: bool,
  trains_by_default: TRAINING,
  opt_out_available: TRAINING,
  opt_out_url: nullable(str(2000)),
  zero_data_retention: FEATURE,
  retention_days: nullable(count),
  dpa_available: FEATURE,
  dpa_url: nullable(str(2000)),
  eu_data_residency: FEATURE,
  source_urls: list(str(2000), 50),
  last_verified_at: nullable(str(40)),
  detected_via: list(
    shape({
      ecosystem: oneOf("npm", "pypi", "go", "cargo", "rubygems", "composer", "env", "host", "mcp"),
      identifier: str(300),
      file_path: str(1000),
      line: optional(count),
    }),
    1000,
  ),
});

const FIELDS: Record<keyof AiPbomPayload, Check> = {
  spec_version: oneOf(AI_PBOM_SPEC_VERSION),
  generated_at: isoTime,
  project: shape({ name: str(200), repository: optional(nullable(str(500))), commit_sha: optional(nullable(str(100))) }),
  evaluation_context: isContext,
  policy_preset: (v) => v === "custom" || isPreset(v),
  policy_passed: bool,
  catalog_snapshot_date: nullable((v) => typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v)),
  summary: shape({
    total_vendors: count,
    compliant: count,
    compliant_with_caveats: count,
    not_compliant: count,
    unrated: count,
    shared_domain_unverified: count,
    unknown: count,
    error_count: count,
    warning_count: count,
  }),
  vendors: list(vendorShape, MAX_BATCH_DOMAINS),
  violations: list(
    shape({
      rule_id: (v) => typeof v === "string" && /^policypeek\/[a-z_-]{1,60}$/.test(v),
      severity: oneOf("error", "warning"),
      domain: str(253),
      tool_name: str(200),
      message: str(1000),
      remediation: nullable(str(3000)),
      source_url: nullable(str(2000)),
    }),
    1000,
  ),
  disclaimer: oneOf(DEFAULT_PBOM_DISCLAIMER),
};

export function invalidField(payload: unknown): string | null {
  if (!isObject(payload)) return "payload";
  const extra = Object.keys(payload).find((k) => !Object.hasOwn(FIELDS, k));
  if (extra) return extra.slice(0, 60);
  return Object.entries(FIELDS).find(([k, check]) => !check(payload[k]))?.[0] ?? null;
}

/** The fields PolicyPeek itself vouches for by signing. */
const VOUCHED = [
  "name",
  "baseline_status",
  "effective_status",
  "tier_verified",
  "trains_by_default",
  "opt_out_available",
  "opt_out_url",
  "zero_data_retention",
  "retention_days",
  "dpa_available",
  "dpa_url",
  "eu_data_residency",
  "source_urls",
  "last_verified_at",
] as const satisfies readonly (keyof AiPbomVendorEntry & keyof ContextEvaluation)[];

const same = (a: unknown, b: unknown) => canonicalJson(a) === canonicalJson(b);

/**
 * The caller writes the whole payload, so a signature alone would let anyone with
 * a key have PolicyPeek vouch for a verdict it never gave. Every vendor fact is
 * therefore recomputed from the catalog, and the totals and the pass/fail result
 * from those. Returns the parts that disagree (empty = safe to sign).
 *
 * With preset "custom" the caller's own rules are not in the document, so only
 * the internal consistency of `violations` and `policy_passed` can be checked.
 */
async function mismatches(env: Env, p: AiPbomPayload): Promise<string[]> {
  const bad: string[] = [];
  const domains = p.vendors.map((v) => v.domain);
  if (new Set(domains).size !== domains.length) return ["vendors: duplicate domain"];

  const tools = await loadTools(env, domains);
  const evaluations: ContextEvaluation[] = [];
  const unknown: string[] = [];
  for (const v of p.vendors) {
    const tool = tools.get(v.domain);
    if (!tool) {
      unknown.push(v.domain);
      if (v.in_catalog || v.effective_status !== "unknown" || v.baseline_status !== "unknown" || v.tier_verified) bad.push(v.domain);
      else if (v.trains_by_default !== "unclear" || v.source_urls.length > 0 || v.last_verified_at !== null) bad.push(v.domain);
      else if (v.opt_out_available !== "unclear" || v.zero_data_retention !== "unclear" || v.dpa_available !== "unclear") bad.push(v.domain);
      else if (v.eu_data_residency !== "unclear" || v.retention_days !== null || v.opt_out_url || v.dpa_url) bad.push(v.domain);
      continue;
    }
    const ev = evaluateContext(tool, p.evaluation_context);
    evaluations.push(ev);
    if (!v.in_catalog || tool.domain !== v.domain || VOUCHED.some((k) => !same(v[k], ev[k]))) bad.push(v.domain);
  }

  const errors = p.violations.filter((v) => v.severity === "error").length;
  if (p.policy_passed !== (errors === 0)) bad.push("policy_passed");
  if (p.violations.some((v) => !domains.includes(v.domain))) bad.push("violations");

  const custom = p.policy_preset === "custom";
  const expected = evaluatePolicyRules(evaluations, unknown, {
    context: p.evaluation_context,
    preset: custom ? undefined : (p.policy_preset as Exclude<AiPbomPayload["policy_preset"], "custom">),
  });
  const summary = custom
    ? { ...expected.summary, error_count: errors, warning_count: p.violations.length - errors }
    : expected.summary;
  if (!same(p.summary, summary)) bad.push("summary");
  if (!custom) {
    const sorted = (list: AiPbomPayload["violations"]) => list.map(canonicalJson).sort();
    if (!same(sorted(p.violations), sorted(expected.violations))) bad.push("violations");
  }
  return [...new Set(bad)];
}

const notConfigured = () =>
  Response.json({ error: "signing_not_configured", message: "Signing is not available yet." }, { status: 503 });

/** POST /v2/attestations/sign. Paid API key required. */
export async function handleSignAttestation(request: Request, env: Env): Promise<Response> {
  const res = await sign(request, env);
  res.headers.set("Cache-Control", "no-store");
  return res;
}

async function sign(request: Request, env: Env): Promise<Response> {
  if (!request.headers.get("X-Api-Key")) {
    return Response.json({ error: "api_key_required", message: "Send a Pro API key in X-Api-Key." }, { status: 401 });
  }
  if ((await resolveTier(request, env)) !== "paid") {
    return Response.json({ error: "pro_key_required", message: "This key is not an active Pro API key." }, { status: 403 });
  }
  const jwks = publicJwks(env);
  const kid = env.PBOM_SIGNING_KID;
  // A signature nobody can check is worse than none, so the key must be published.
  if (!env.PBOM_SIGNING_PRIVATE_JWK || !kid || !jwks.keys.some((k) => k.kid === kid)) return notConfigured();

  const text = await readBodyLimited(request, MAX_SIGN_BYTES);
  if (text === null) return Response.json({ error: "payload_too_large", max_bytes: MAX_SIGN_BYTES }, { status: 413 });
  let body: unknown;
  try {
    body = JSON.parse(text);
  } catch {
    return badRequest("invalid_json", "The request body must be JSON");
  }
  const payload = isObject(body) ? body.payload : undefined;
  const field = invalidField(payload);
  if (field) return badRequest("invalid_payload", `Not a valid AI-PBOM v1 payload: check ${field}`);
  const valid = payload as AiPbomPayload;
  if (Date.parse(valid.generated_at) > Date.now() + 5 * 60_000) {
    return badRequest("invalid_payload", "generated_at is in the future");
  }

  const bad = await mismatches(env, valid);
  if (bad.length) {
    return Response.json(
      {
        error: "catalog_mismatch",
        message: "The document does not match the current catalog. Run the scan again without --offline, then sign.",
        mismatched: bad.slice(0, 50),
      },
      { status: 409 },
    );
  }

  try {
    const { kty, crv, x, d } = JSON.parse(env.PBOM_SIGNING_PRIVATE_JWK) as JsonWebKey;
    const document = await signPbomPayload(valid, { privateJwk: { kty, crv, x, d } as JsonWebKey, kid, issuer: ISSUER });
    if (!(await verifyPbomWithJwks(document, jwks)).valid) throw new Error("published key does not match");
    const response: SignAttestationResponse = { document };
    return Response.json(response);
  } catch {
    // Never log the error itself: a parse error can quote the key.
    console.error("attestation signing failed: check PBOM_SIGNING_* configuration");
    return notConfigured();
  }
}

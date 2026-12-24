import { AI_PBOM_SPEC_VERSION } from "./types.ts";
import type {
  AiPbomDocument,
  AiPbomPayload,
  AiPbomVendorEntry,
  DetectedVendor,
  PolicyEvaluationResult,
  PolicyRulePreset,
} from "./types.ts";

export const DEFAULT_PBOM_DISCLAIMER =
  "Generated from PolicyPeek's deterministic evaluation of published vendor privacy policies. Informational only; not legal advice.";

/**
 * Deterministic canonical JSON serialization (recursively sorts object keys,
 * preserves array order, strips `undefined` object properties).
 * Guarantees identical byte representation across Workers, Node, and Browsers
 * for SHA-256 hashing and Ed25519 signature verification.
 */
export function canonicalJson(value: unknown): string {
  if (value === null || typeof value !== "object") {
    return JSON.stringify(value);
  }
  if (Array.isArray(value)) {
    return `[${value.map((item) => (item === undefined ? "null" : canonicalJson(item))).join(",")}]`;
  }
  const record = value as Record<string, unknown>;
  const keys = Object.keys(record)
    .filter((k) => record[k] !== undefined)
    .sort();
  const pairs = keys.map((k) => `${JSON.stringify(k)}:${canonicalJson(record[k])}`);
  return `{${pairs.join(",")}}`;
}

export async function computeCanonicalSha256(value: unknown): Promise<string> {
  const bytes = new TextEncoder().encode(canonicalJson(value));
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return bytesToHex(new Uint8Array(digest));
}

export interface BuildPbomInput {
  projectName: string;
  repository?: string | null;
  commitSha?: string | null;
  policyPreset: PolicyRulePreset | "custom";
  catalogSnapshotDate: string | null;
  evaluationResult: PolicyEvaluationResult;
  detectedVendors?: DetectedVendor[];
  generatedAt?: string;
}

export function buildAiPbomV1(input: BuildPbomInput): AiPbomDocument {
  const detectionByDomain = new Map<string, DetectedVendor>();
  for (const d of input.detectedVendors ?? []) {
    detectionByDomain.set(d.domain.toLowerCase(), d);
  }

  const vendors: AiPbomVendorEntry[] = [];

  for (const ev of input.evaluationResult.evaluations) {
    const det = detectionByDomain.get(ev.domain.toLowerCase());
    vendors.push({
      domain: ev.domain,
      name: ev.name,
      in_catalog: true,
      baseline_status: ev.baseline_status,
      effective_status: ev.effective_status,
      tier_verified: ev.tier_verified,
      trains_by_default: ev.trains_by_default,
      opt_out_available: ev.opt_out_available,
      opt_out_url: ev.opt_out_url,
      zero_data_retention: ev.zero_data_retention,
      retention_days: ev.retention_days,
      dpa_available: ev.dpa_available,
      dpa_url: ev.dpa_url,
      eu_data_residency: ev.eu_data_residency,
      source_urls: ev.source_urls,
      last_verified_at: ev.last_verified_at,
      detected_via: det?.sources ?? [],
    });
  }

  for (const domain of input.evaluationResult.unknown_domains) {
    const det = detectionByDomain.get(domain.toLowerCase());
    vendors.push({
      domain,
      name: det?.inferred_name ?? domain,
      in_catalog: false,
      baseline_status: "unknown",
      effective_status: "unknown",
      tier_verified: false,
      trains_by_default: "unclear",
      opt_out_available: "unclear",
      opt_out_url: null,
      zero_data_retention: "unclear",
      retention_days: null,
      dpa_available: "unclear",
      dpa_url: null,
      eu_data_residency: "unclear",
      source_urls: [],
      last_verified_at: null,
      detected_via: det?.sources ?? [],
    });
  }

  vendors.sort((a, b) => a.domain.localeCompare(b.domain));

  const payload: AiPbomPayload = {
    spec_version: AI_PBOM_SPEC_VERSION,
    generated_at: input.generatedAt ?? new Date().toISOString(),
    project: {
      name: input.projectName,
      repository: input.repository ?? null,
      commit_sha: input.commitSha ?? null,
    },
    evaluation_context: input.evaluationResult.context,
    policy_preset: input.policyPreset,
    policy_passed: input.evaluationResult.passed,
    catalog_snapshot_date: input.catalogSnapshotDate,
    summary: input.evaluationResult.summary,
    vendors,
    violations: input.evaluationResult.violations,
    disclaimer: DEFAULT_PBOM_DISCLAIMER,
  };

  return { payload };
}

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

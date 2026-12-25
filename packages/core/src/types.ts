/**
 * Canonical shared TypeScript contracts for the PolicyPeek Privacy-as-Code
 * & AI Privacy Oracle ecosystem (Tracks A-F).
 *
 * Invariant: `ComplianceStatus` matches `backend/src/rules.ts` verbatim.
 * LLM extraction produces structured facts only; deterministic evaluators
 * produce verdicts and policy pass/fail results.
 */

export type ComplianceStatus =
  | "not_compliant"
  | "compliant"
  | "compliant_with_caveats"
  | "unrated"
  | "shared_domain_unverified"
  | "not_ai_tool";

export type UsageContext =
  | "consumer_free"
  | "paid_personal"
  | "business_team"
  | "api_sdk";

export type TriState = "yes" | "no" | "unclear";

export type TierTrainingState = "yes" | "no" | "not_applicable" | "unclear";

export type TierFeatureState =
  | "yes"
  | "no"
  | "enterprise_only"
  | "not_applicable"
  | "unclear";

export type OptOutPlanScope =
  | "free"
  | "paid"
  | "business"
  | "none"
  | "not_applicable"
  | "unclear";

export interface EvidenceEntry {
  quote: string;
  url: string[];
  checked: string; // YYYY-MM-DD
  origin?: string;
}

export interface ToolPolicyFacts {
  trains_by_default: TriState;
  opt_out_method: string | null;
  opt_out_url: string | null;
  opt_out_available_on: OptOutPlanScope;
  retention_period: string | null;
  retention_days: number | null;
  zero_data_retention_offered: TriState;
  business_plan_differs: TriState;
  business_plan_note: string | null;
  source_url: string;
  last_verified_at: string; // YYYY-MM-DD
  evidence?: Record<string, EvidenceEntry>;
}

export interface ToolTierFacts {
  tier: UsageContext;
  trains_by_default: TierTrainingState;
  opt_out_available: TierTrainingState;
  opt_out_method: string | null;
  opt_out_url: string | null;
  zero_data_retention: TierFeatureState;
  retention_days: number | null;
  retention_note: string | null;
  dpa_available: TierFeatureState;
  dpa_url: string | null;
  eu_data_residency: TierFeatureState;
  source_url: string;
  last_verified_at: string; // YYYY-MM-DD
  evidence: Record<string, EvidenceEntry>;
}

export interface ToolRecordV2 {
  domain: string;
  matched_domain?: string;
  name: string;
  compliance_status: ComplianceStatus;
  summary: string | null;
  shared_domain: boolean;
  last_checked_at: string | null;
  auto_published?: boolean;
  source_urls: string[];
  trains_on_user_data: boolean | null;
  opt_out_available: boolean | null;
  gdpr_mentioned: boolean | null;
  data_retention: string | null;
  policy_facts: ToolPolicyFacts | null;
  tier_facts: Partial<Record<UsageContext, ToolTierFacts>>;
}

export interface ContextEvaluation {
  domain: string;
  name: string;
  context: UsageContext;
  baseline_status: ComplianceStatus;
  effective_status: ComplianceStatus;
  differs_from_baseline: boolean;
  tier_verified: boolean;
  trains_by_default: TierTrainingState;
  opt_out_available: TierTrainingState;
  opt_out_method: string | null;
  opt_out_url: string | null;
  zero_data_retention: TierFeatureState;
  retention_days: number | null;
  dpa_available: TierFeatureState;
  dpa_url: string | null;
  eu_data_residency: TierFeatureState;
  reasons: string[];
  warnings: string[];
  source_urls: string[];
  last_verified_at: string | null;
}

// ---------------------------------------------------------------------------
// Privacy-as-Code Policy Configuration (`policypeek.json`)
// ---------------------------------------------------------------------------

/**
 * Presets are PolicyPeek training-policy guardrails, not legal certification.
 * `strict-gdpr` and `dpa-required` are different presets: see POLICY_PRESETS.
 */
export type PolicyRulePreset =
  | "strict-gdpr"
  | "api-zero-training"
  | "startup-default"
  | "dpa-required"
  | "enterprise-audit";

export type ViolationSeverity = "error" | "warning";

export interface PolicyRules {
  /** Statuses that fail evaluation. */
  fail_on_status: ComplianceStatus[];
  /** Statuses that emit warnings without failing CI. */
  warn_on_status?: ComplianceStatus[];
  /** Fail when a detected vendor has no catalog entry in PolicyPeek. */
  fail_on_unknown?: boolean;
  /** Fail when evaluating api_sdk/business_team without verified tier_facts. */
  fail_on_unverified_tier?: boolean;
  /** Require zero_data_retention === 'yes' (or 'enterprise_only' if allowed). */
  require_zero_data_retention?: boolean;
  allow_enterprise_only_zdr?: boolean;
  /** Require dpa_available === 'yes' (or 'enterprise_only' if allowed). */
  require_dpa?: boolean;
  allow_enterprise_only_dpa?: boolean;
  /** Require eu_data_residency === 'yes' (or 'enterprise_only' if allowed). */
  require_eu_data_residency?: boolean;
  allow_enterprise_only_eu_residency?: boolean;
  /** Maximum allowed stated retention_days (ignored when null unless strict). */
  max_retention_days?: number | null;
  /** Explicitly approved vendor domains (bypass policy failures, still listed in PBOM). */
  allow_domains?: string[];
  /** Explicitly banned vendor domains (always fail regardless of verdict). */
  deny_domains?: string[];
}

export interface PolicyConfig {
  $schema?: string;
  version: "1";
  context: UsageContext;
  preset?: PolicyRulePreset;
  rules?: Partial<PolicyRules>;
  ignore_paths?: string[];
  /** Optional custom domain overrides for internal/private MCP servers or proxies. */
  custom_mappings?: Record<string, string>;
}

export interface PolicyViolation {
  rule_id: string;
  severity: ViolationSeverity;
  domain: string;
  tool_name: string;
  message: string;
  remediation: string | null;
  source_url: string | null;
}

export interface PolicyEvaluationResult {
  passed: boolean;
  context: UsageContext;
  summary: {
    total_vendors: number;
    compliant: number;
    compliant_with_caveats: number;
    not_compliant: number;
    unrated: number;
    shared_domain_unverified: number;
    unknown: number;
    error_count: number;
    warning_count: number;
  };
  evaluations: ContextEvaluation[];
  unknown_domains: string[];
  violations: PolicyViolation[];
}

// ---------------------------------------------------------------------------
// Deterministic Fingerprint Registry (SDKs, Env Keys, API Hosts, MCP Servers)
// ---------------------------------------------------------------------------

export type FingerprintEcosystem =
  | "npm"
  | "pypi"
  | "go"
  | "cargo"
  | "rubygems"
  | "composer"
  | "env"
  | "host"
  | "mcp";

export interface FingerprintEntry {
  domain: string;
  name: string;
  category?: string;
  /** Default context implied when detected in code (typically 'api_sdk'). */
  default_context?: UsageContext;
  npm?: string[];
  pypi?: string[];
  go?: string[];
  cargo?: string[];
  rubygems?: string[];
  composer?: string[];
  /** Environment variable KEY NAMES only (scanner must NEVER read values). */
  env_keys?: string[];
  /** API hostnames observed in config/source code (e.g. api.openai.com). */
  api_hosts?: string[];
  /** MCP server package names, command identifiers, or remote URLs. */
  mcp_servers?: string[];
}

export interface RegistryDocument {
  schema_version: "1.0.0";
  generated_at: string; // ISO-8601 UTC
  entries: FingerprintEntry[];
}

export interface DetectionSource {
  ecosystem: FingerprintEcosystem;
  identifier: string;
  file_path: string;
  line?: number;
}

export interface DetectedVendor {
  domain: string;
  inferred_name: string;
  inferred_context: UsageContext;
  sources: DetectionSource[];
}

// ---------------------------------------------------------------------------
// Open AI-PBOM v1 Specification & Ed25519 Attestation
// ---------------------------------------------------------------------------

export const AI_PBOM_SPEC_VERSION = "policypeek.ai-pbom/v1" as const;

export interface AiPbomVendorEntry {
  domain: string;
  name: string;
  in_catalog: boolean;
  baseline_status: ComplianceStatus | "unknown";
  effective_status: ComplianceStatus | "unknown";
  tier_verified: boolean;
  trains_by_default: TierTrainingState;
  opt_out_available: TierTrainingState;
  opt_out_url: string | null;
  zero_data_retention: TierFeatureState;
  retention_days: number | null;
  dpa_available: TierFeatureState;
  dpa_url: string | null;
  eu_data_residency: TierFeatureState;
  source_urls: string[];
  last_verified_at: string | null;
  detected_via: DetectionSource[];
}

export interface AiPbomPayload {
  spec_version: typeof AI_PBOM_SPEC_VERSION;
  generated_at: string; // ISO-8601 UTC
  project: {
    name: string;
    repository?: string | null;
    commit_sha?: string | null;
  };
  evaluation_context: UsageContext;
  policy_preset: PolicyRulePreset | "custom";
  policy_passed: boolean;
  catalog_snapshot_date: string | null;
  summary: PolicyEvaluationResult["summary"];
  vendors: AiPbomVendorEntry[];
  violations: PolicyViolation[];
  disclaimer: string;
}

export interface PbomAttestation {
  alg: "EdDSA";
  kid: string;
  issuer: string; // e.g. "https://api.getpolicypeek.com"
  issued_at: string; // ISO-8601 UTC
  payload_sha256: string; // lowercase hex of canonical JSON(payload)
  signature: string; // base64url(Ed25519(UTF8(signingInput)))
}

export interface AiPbomDocument {
  payload: AiPbomPayload;
  attestation?: PbomAttestation;
}

export interface PublicEd25519Jwk {
  kty: "OKP";
  crv: "Ed25519";
  x: string;
  kid: string;
  use?: "sig";
  alg?: "EdDSA";
}

export interface JwksDocument {
  keys: PublicEd25519Jwk[];
}

// ---------------------------------------------------------------------------
// API v2 Contracts
// ---------------------------------------------------------------------------

export interface LookupV2Response {
  tool: ToolRecordV2;
  evaluation: ContextEvaluation;
}

export interface AuditV2Request {
  domains: string[];
  context?: UsageContext;
  preset?: PolicyRulePreset;
  rules?: Partial<PolicyRules>;
}

export interface AuditV2Response {
  result: PolicyEvaluationResult;
  catalog_snapshot_date: string | null;
}

export interface PolicyChangeV2Item {
  id: string;
  domain: string;
  tool_name: string;
  changed_at: string;
  old_status: ComplianceStatus | null;
  new_status: ComplianceStatus;
  note: string | null;
  source: "compliance_changelog" | "watcher_approved";
  old_excerpt?: string | null;
  new_excerpt?: string | null;
  source_url?: string | null;
}

export interface ChangesV2Response {
  changes: PolicyChangeV2Item[];
  total: number;
}

export interface SignAttestationRequest {
  payload: AiPbomPayload;
}

export interface SignAttestationResponse {
  document: AiPbomDocument;
}

import {
  buildAiPbomV1,
  evaluatePolicyRules,
  type AiPbomDocument,
  type DetectedVendor,
  type PolicyConfig,
  type PolicyEvaluationResult,
} from "../../core/src/index.ts";
import { CATALOG_REGISTRY } from "../../core/src/registry/index.ts";
import type { Catalog } from "./catalog.ts";
import { presetLabel } from "./policy.ts";

export interface AuditInput {
  vendors: DetectedVendor[];
  config: PolicyConfig;
  catalog: Catalog;
  project: { name: string; repository?: string | null; commitSha?: string | null };
  generatedAt?: string;
  /** The caller typed the domains in, so all of them may be looked up. */
  askAll?: boolean;
}
export interface AuditOutput {
  result: PolicyEvaluationResult;
  pbom: AiPbomDocument;
  vendors: DetectedVendor[];
  snapshotDate: string | null;
}

const REGISTRY_DOMAINS = new Set(CATALOG_REGISTRY.entries.map((e) => e.domain));

/**
 * Verdicts for the detected vendors, then the policy, which always runs here.
 * A remote MCP host that is in neither the registry nor custom_mappings is
 * reported as unknown without being sent: it may name a private server.
 */
export async function auditVendors(input: AuditInput): Promise<AuditOutput> {
  const { vendors, config, catalog } = input;
  const mapped = new Set(Object.values(config.custom_mappings ?? {}).map((d) => d.toLowerCase()));
  const askable = vendors.map((v) => v.domain).filter((d) => input.askAll || REGISTRY_DOMAINS.has(d) || mapped.has(d));
  const local = vendors.map((v) => v.domain).filter((d) => !askable.includes(d));

  const { evaluations, unknownDomains, snapshotDate } = askable.length
    ? await catalog.evaluate(askable, config.context)
    : { evaluations: [], unknownDomains: [], snapshotDate: null };
  const result = evaluatePolicyRules(evaluations, [...unknownDomains, ...local].sort(), config);
  const pbom = buildAiPbomV1({
    projectName: input.project.name,
    repository: input.project.repository,
    commitSha: input.project.commitSha,
    policyPreset: presetLabel(config),
    catalogSnapshotDate: snapshotDate,
    evaluationResult: result,
    detectedVendors: vendors,
    ...(input.generatedAt ? { generatedAt: input.generatedAt } : {}),
  });
  return { result, pbom, vendors, snapshotDate };
}

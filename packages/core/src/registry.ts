import type {
  DetectedVendor,
  DetectionSource,
  FingerprintEcosystem,
  FingerprintEntry,
  RegistryDocument,
} from "./types.ts";
import { CATALOG_REGISTRY } from "./registry/index.ts";

/** Used when no registry is passed: the checked, complete catalog registry. */
export const DEFAULT_REGISTRY: RegistryDocument = CATALOG_REGISTRY;

export interface DetectionInput {
  ecosystem: FingerprintEcosystem;
  identifier: string;
  file_path: string;
  line?: number;
}

/**
 * Deterministically matches normalized identifiers (package names, env KEY names,
 * API hostnames, or MCP server identifiers) against a `RegistryDocument`.
 * Never inspects or accepts secret values.
 */
export function matchDetections(
  inputs: DetectionInput[],
  registry: RegistryDocument = DEFAULT_REGISTRY,
  customMappings?: Record<string, string>,
): DetectedVendor[] {
  const index = buildLookupIndex(registry.entries);
  const detected = new Map<string, DetectedVendor>();

  for (const item of inputs) {
    const rawId = item.identifier.trim();
    if (!rawId) continue;

    const normalizedKey = normalizeIdentifier(item.ecosystem, rawId);
    const entry = index.get(`${item.ecosystem}:${normalizedKey}`);
    const customDomain = customMappings?.[rawId] ?? customMappings?.[normalizedKey];

    const domain = entry?.domain ?? customDomain;
    if (!domain) continue;

    const domainKey = domain.toLowerCase();
    const source: DetectionSource = {
      ecosystem: item.ecosystem,
      identifier: rawId,
      file_path: item.file_path,
      ...(item.line !== undefined ? { line: item.line } : {}),
    };

    const existing = detected.get(domainKey);
    if (existing) {
      const duplicate = existing.sources.some(
        (s) =>
          s.ecosystem === source.ecosystem &&
          s.identifier === source.identifier &&
          s.file_path === source.file_path &&
          s.line === source.line,
      );
      if (!duplicate) existing.sources.push(source);
    } else {
      detected.set(domainKey, {
        domain: domainKey,
        inferred_name: entry?.name ?? domainKey,
        inferred_context: entry?.default_context ?? "api_sdk",
        sources: [source],
      });
    }
  }

  return [...detected.values()].sort((a, b) => a.domain.localeCompare(b.domain));
}

function buildLookupIndex(entries: FingerprintEntry[]): Map<string, FingerprintEntry> {
  const map = new Map<string, FingerprintEntry>();
  const add = (eco: FingerprintEcosystem, values: string[] | undefined, entry: FingerprintEntry) => {
    for (const v of values ?? []) {
      map.set(`${eco}:${normalizeIdentifier(eco, v)}`, entry);
    }
  };
  for (const entry of entries) {
    add("npm", entry.npm, entry);
    add("pypi", entry.pypi, entry);
    add("go", entry.go, entry);
    add("cargo", entry.cargo, entry);
    add("rubygems", entry.rubygems, entry);
    add("composer", entry.composer, entry);
    add("env", entry.env_keys, entry);
    add("host", entry.api_hosts, entry);
    add("mcp", entry.mcp_servers, entry);
  }
  return map;
}

function normalizeIdentifier(eco: FingerprintEcosystem, raw: string): string {
  const trimmed = raw.trim();
  if (eco === "env") return trimmed.toUpperCase();
  if (eco === "pypi") return trimmed.toLowerCase().replace(/[-_.]+/g, "-");
  return trimmed.toLowerCase();
}

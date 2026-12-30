import type { FingerprintEntry, RegistryDocument } from "../types.ts";
import catalogFingerprints from "./catalog-fingerprints.json" with { type: "json" };

/**
 * Complete catalog fingerprint registry: one entry per AI tool in
 * `frontend/data/tools.json` (`not_ai_tool` rows excluded).
 *
 * Every package name was confirmed to exist in its public registry (npm, PyPI,
 * Go proxy, crates.io, RubyGems, Packagist) on 24, 25, 27, 29 or 30 December 2026,
 * and checked to belong to the vendor or to be a client for that vendor's API. Names that merely
 * collide with a vendor are left out on purpose (PyPI `pika` is an AMQP client,
 * `jasper` a test framework, `descript` a file parser). A tool without a known
 * SDK keeps an entry with no identifiers rather than a guessed one. Open-source
 * libraries that work without the vendor's service are left out too (`langchain`,
 * `transformers`, `crewai`, `mem0ai`, Stagehand, Arize Phoenix), because finding one doesn't show use.
 *
 * `env_keys` are variable NAMES. Scanners must never read values.
 */
export const CATALOG_REGISTRY: RegistryDocument = catalogFingerprints as RegistryDocument;

export const REGISTRY_CATEGORIES = [
  "llm-api",
  "coding-assistant",
  "design-media",
  "audio-voice",
  "productivity-saas",
  "search-research",
  "automation-agents",
  "developer-platform",
  "translation",
  "writing-marketing",
  "meetings-notes",
  "security-data",
] as const;

const IDENTIFIER_FIELDS = [
  "npm",
  "pypi",
  "go",
  "cargo",
  "rubygems",
  "composer",
  "env_keys",
  "api_hosts",
  "mcp_servers",
] as const satisfies readonly (keyof FingerprintEntry)[];

const SHAPES: Record<(typeof IDENTIFIER_FIELDS)[number], RegExp> = {
  npm: /^(@[a-z0-9][a-z0-9._-]*\/)?[a-z0-9][a-z0-9._-]*$/,
  pypi: /^[a-z0-9]([a-z0-9._-]*[a-z0-9])?$/i,
  go: /^[a-z0-9.-]+\.[a-z]{2,}\/\S+$/,
  cargo: /^[a-z][a-z0-9_-]*$/i,
  rubygems: /^[a-z][a-z0-9_.-]*$/i,
  composer: /^[a-z0-9][a-z0-9_.-]*\/[a-z0-9][a-z0-9_.-]*$/,
  env_keys: /^[A-Z][A-Z0-9_]*$/,
  api_hosts: /^[a-z0-9-]+(\.[a-z0-9-]+)+$/,
  mcp_servers: /^(https:\/\/\S+|(@[a-z0-9][a-z0-9._-]*\/)?[a-z0-9][a-z0-9._-]*)$/,
};

/**
 * Returns a list of problems (empty = valid). `catalogDomains` is the full set
 * of domains the registry must cover exactly: no unknown entry, none missing.
 */
export function validateRegistry(doc: RegistryDocument, catalogDomains: Iterable<string>): string[] {
  const problems: string[] = [];
  const expected = new Set(catalogDomains);
  const seen = new Set<string>();
  const owners = new Map<string, string>();
  const categories = new Set<string>(REGISTRY_CATEGORIES);

  if (doc.schema_version !== "1.0.0") problems.push(`unsupported schema_version: ${doc.schema_version}`);
  if (Number.isNaN(Date.parse(doc.generated_at))) problems.push(`invalid generated_at: ${doc.generated_at}`);

  for (const entry of doc.entries) {
    const { domain } = entry;
    if (seen.has(domain)) problems.push(`duplicate domain: ${domain}`);
    seen.add(domain);
    if (!expected.has(domain)) problems.push(`domain not in catalog: ${domain}`);
    if (!entry.name) problems.push(`${domain}: missing name`);
    if (!entry.category || !categories.has(entry.category)) {
      problems.push(`${domain}: unknown category ${entry.category}`);
    }
    for (const field of IDENTIFIER_FIELDS) {
      for (const value of entry[field] ?? []) {
        if (!SHAPES[field].test(value)) problems.push(`${domain}: malformed ${field} identifier ${value}`);
        const normalized = field === "pypi" ? value.toLowerCase().replace(/[-_.]+/g, "-") : value.toLowerCase();
        const key = `${field}:${normalized}`;
        const owner = owners.get(key);
        if (owner !== undefined) {
          problems.push(
            owner === domain
              ? `${domain}: repeated ${field} identifier ${value}`
              : `${field} identifier ${value} claimed by both ${owner} and ${domain}`,
          );
        }
        owners.set(key, domain);
      }
    }
  }
  for (const domain of expected) {
    if (!seen.has(domain)) problems.push(`catalog domain missing from registry: ${domain}`);
  }
  return problems;
}

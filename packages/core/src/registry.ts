import type {
  DetectedVendor,
  DetectionSource,
  FingerprintEcosystem,
  FingerprintEntry,
  RegistryDocument,
} from "./types.ts";

/**
 * Starter seed fingerprints for core contract tests.
 * Track B populates the complete 87-tool catalog registry in
 * `packages/core/src/registry/catalog-fingerprints.json` (and exports it here).
 */
export const STARTER_FINGERPRINTS: FingerprintEntry[] = [
  {
    domain: "openai.com",
    name: "OpenAI",
    category: "llm-api",
    default_context: "api_sdk",
    npm: ["openai", "@ai-sdk/openai", "@langchain/openai"],
    pypi: ["openai", "langchain-openai"],
    go: ["github.com/openai/openai-go", "github.com/sashabaranov/go-openai"],
    cargo: ["async-openai"],
    env_keys: ["OPENAI_API_KEY", "OPENAI_ORG_ID"],
    api_hosts: ["api.openai.com"],
    mcp_servers: ["@openai/mcp-server", "openai-mcp"],
  },
  {
    domain: "claude.com",
    name: "Anthropic Claude",
    category: "llm-api",
    default_context: "api_sdk",
    npm: ["@anthropic-ai/sdk", "@ai-sdk/anthropic", "@langchain/anthropic"],
    pypi: ["anthropic", "langchain-anthropic"],
    go: ["github.com/anthropics/anthropic-sdk-go"],
    cargo: ["anthropic-sdk"],
    env_keys: ["ANTHROPIC_API_KEY"],
    api_hosts: ["api.anthropic.com"],
    mcp_servers: ["@anthropic-ai/mcp-server"],
  },
  {
    domain: "deepl.com",
    name: "DeepL",
    category: "translation",
    default_context: "api_sdk",
    npm: ["deepl-node"],
    pypi: ["deepl"],
    env_keys: ["DEEPL_AUTH_KEY", "DEEPL_API_KEY"],
    api_hosts: ["api.deepl.com", "api-free.deepl.com"],
  },
  {
    domain: "elevenlabs.io",
    name: "ElevenLabs",
    category: "audio-voice",
    default_context: "api_sdk",
    npm: ["elevenlabs", "@elevenlabs/elevenlabs-js"],
    pypi: ["elevenlabs"],
    env_keys: ["ELEVENLABS_API_KEY", "XI_API_KEY"],
    api_hosts: ["api.elevenlabs.io"],
    mcp_servers: ["elevenlabs-mcp"],
  },
  {
    domain: "supabase.com",
    name: "Supabase",
    category: "developer-platform",
    default_context: "api_sdk",
    npm: ["@supabase/supabase-js"],
    pypi: ["supabase"],
    env_keys: ["SUPABASE_URL", "SUPABASE_ANON_KEY", "SUPABASE_SERVICE_ROLE_KEY"],
    api_hosts: ["api.supabase.com"],
    mcp_servers: ["@supabase/mcp-server-supabase"],
  },
];

export const DEFAULT_REGISTRY: RegistryDocument = {
  schema_version: "1.0.0",
  generated_at: "2026-12-24T00:00:00.000Z",
  entries: STARTER_FINGERPRINTS,
};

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

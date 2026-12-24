import type { DetectionInput, FingerprintEntry, RegistryDocument } from "../../../core/src/index.ts";

/**
 * AI provider names as Terraform and editor configs spell them, and container
 * images. A detection carries only the fixed identifier from these tables, never
 * the text it was found in.
 *
 * Bedrock, Vertex AI and Azure OpenAI belong to companies whose catalog entry is
 * "Company-wide policy", so they get no verdict of their own. A vendor that is not
 * in the catalog is reported as not rated.
 */
const PROVIDERS: Record<string, { domain: string; aliases?: string[] }> = {
  openai: { domain: "openai.com" },
  anthropic: { domain: "claude.com", aliases: ["claude"] },
  cohere: { domain: "cohere.com" },
  mistral: { domain: "mistral.ai", aliases: ["mistralai"] },
  deepseek: { domain: "deepseek.com" },
  elevenlabs: { domain: "elevenlabs.io" },
  perplexity: { domain: "perplexity.ai" },
  gemini: { domain: "google.com" },
  vertex: { domain: "google.com", aliases: ["vertexai", "googlevertexai"] },
  bedrock: { domain: "amazon.com", aliases: ["awsbedrock", "amazonbedrock"] },
  "azure-openai": { domain: "microsoft.com", aliases: ["azureopenai"] },
  huggingface: { domain: "huggingface.co", aliases: ["huggingfaceinferenceapi"] },
  replicate: { domain: "replicate.com" },
};

const IMAGES: [RegExp, id: string, domain: string][] = [
  [/(?:^|\/)ollama\/ollama$/, "ollama/ollama", "ollama.com"],
  [/(?:^|\/)vllm\/vllm-openai$/, "vllm/vllm-openai", "vllm.ai"],
  [/(?:^|\/)huggingface\/[\w.-]+$/, "huggingface", "huggingface.co"],
  [/(?:^|\/)n8nio\/n8n$/, "n8nio/n8n", "n8n.io"],
  [/^r8\.im\//, "r8.im", "replicate.com"],
  [/^nvcr\.io\/nim\//, "nvcr.io/nim", "nvidia.com"],
];

/** Key names the shared registry does not have. */
const ENV_KEYS: Record<string, string[]> = {
  "huggingface.co": ["HF_TOKEN", "HF_API_TOKEN", "HUGGINGFACE_API_KEY", "HUGGINGFACE_TOKEN", "HUGGING_FACE_HUB_TOKEN", "HUGGINGFACEHUB_API_TOKEN"],
  "replicate.com": ["REPLICATE_API_TOKEN", "REPLICATE_API_KEY"],
  "amazon.com": ["AWS_BEARER_TOKEN_BEDROCK", "CLAUDE_CODE_USE_BEDROCK"],
  "google.com": ["CLAUDE_CODE_USE_VERTEX"],
  "microsoft.com": ["AZURE_OPENAI_API_KEY", "AZURE_OPENAI_KEY", "AZURE_OPENAI_ENDPOINT"],
};

const NAMES: Record<string, string> = {
  "huggingface.co": "Hugging Face",
  "nvidia.com": "NVIDIA NIM",
  "ollama.com": "Ollama",
  "replicate.com": "Replicate",
  "vllm.ai": "vLLM",
};

const BY_SPELLING = new Map(Object.entries(PROVIDERS).flatMap(([id, p]) => [id, ...(p.aliases ?? [])].map((a) => [a.replaceAll("-", ""), id] as const)));

/** "Mistral", "vertex_ai" and "huggingface-inference-api" to a known provider id. */
export const providerId = (name: string): string | null => BY_SPELLING.get(name.toLowerCase().replace(/[-_\s]/g, "")) ?? null;

/** Ignores the tag, the digest and a registry mirror in front. */
export function imageId(ref: string): string | null {
  if (ref.length > 500) return null;
  const path = ref.toLowerCase().replace(/@.*$/, "").replace(/:[^/]*$/, "");
  return IMAGES.find(([re]) => re.test(path))?.[1] ?? null;
}

/**
 * The ecosystem list is part of the AI-PBOM format and the signer refuses any other
 * value, so these use "host" and the prefix says what was found.
 */
export const named = (kind: "terraform" | "provider" | "image", id: string, file_path: string, line: number): DetectionInput => ({
  ecosystem: "host",
  identifier: `${kind}:${id}`,
  file_path,
  line,
});

/** The registry plus the names above. */
export function withLocalNames(registry: RegistryDocument): RegistryDocument {
  const extra = new Map<string, FingerprintEntry>();
  const entry = (domain: string): FingerprintEntry => {
    const known = registry.entries.find((e) => e.domain === domain);
    const e = extra.get(domain) ?? { domain, name: known?.name ?? NAMES[domain] ?? domain, env_keys: ENV_KEYS[domain] ?? [], api_hosts: [] };
    extra.set(domain, e);
    return e;
  };
  for (const [id, { domain }] of Object.entries(PROVIDERS)) entry(domain).api_hosts!.push(`terraform:${id}`, `provider:${id}`);
  for (const [, id, domain] of IMAGES) entry(domain).api_hosts!.push(`image:${id}`);
  return { ...registry, entries: [...registry.entries, ...extra.values()] };
}

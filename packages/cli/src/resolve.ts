import { catalogDomainForHost, matchDetections, type FingerprintEcosystem } from "../../core/src/index.ts";
import { CATALOG_REGISTRY } from "../../core/src/registry/index.ts";

const ECOSYSTEMS: FingerprintEcosystem[] = ["npm", "pypi", "mcp", "host", "env", "go", "cargo", "rubygems", "composer"];

/**
 * A domain, URL, product name, package, env key name, API host or MCP server ->
 * the vendor domain. Null when nothing matches and it isn't a domain itself.
 * `aliases: false` keeps chatgpt.com as itself, for audits, whose rules compare exact names.
 */
export function resolveVendor(query: string, { aliases = true }: { aliases?: boolean } = {}): string | null {
  const q = query.trim();
  if (!q || q.length > 300) return null;
  let host = q.toLowerCase();
  try {
    if (q.includes("://")) host = new URL(q).hostname.toLowerCase();
  } catch {
    return null;
  }
  const entries = CATALOG_REGISTRY.entries;
  const byDomain = entries.find((e) => host === e.domain || host.endsWith(`.${e.domain}`));
  if (byDomain) return byDomain.domain;
  const byAlias = aliases ? catalogDomainForHost(host) : null;
  if (byAlias) return byAlias;
  for (const identifier of new Set([q, host])) {
    for (const ecosystem of ECOSYSTEMS) {
      const [hit] = matchDetections([{ ecosystem, identifier, file_path: "" }], CATALOG_REGISTRY);
      if (hit) return hit.domain;
    }
  }
  const byName = entries.find((e) => e.name.toLowerCase() === q.toLowerCase());
  if (byName) return byName.domain;
  // "otter" -> otter.ai, unless two vendors share that first label.
  const byLabel = entries.filter((e) => e.domain.split(".")[0] === host);
  if (byLabel.length === 1) return byLabel[0]!.domain;
  return /^[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}$/.test(host) ? host : null;
}

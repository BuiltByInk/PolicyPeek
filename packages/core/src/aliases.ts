/**
 * Product sites whose catalog card is under another domain of the same company.
 * Same list as backend/src/domainAliases.ts, which has the rule for adding one;
 * a test keeps them equal. For lookups and search only: audits and signing
 * compare exact names.
 */
export const HOST_ALIASES: Readonly<Record<string, string>> = {
  "anthropic.com": "claude.com",
  "chatgpt.com": "openai.com",
  "claude.ai": "claude.com",
  "duck.ai": "duckduckgo.com",
  "graphite.dev": "graphite.com",
  "lambda.ai": "lambda.com",
  "neon.tech": "neon.com",
  "notion.so": "notion.com",
  "perplexity.com": "perplexity.ai",
  "railway.app": "railway.com",
};

/** Hosts under an alias that belong to that company's customers (apps deployed on Railway), so they get no verdict. */
export const CUSTOMER_HOSTS: readonly string[] = ["up.railway.app"];

/** The catalog domain for an alias or a subdomain of one, or null. */
export function catalogDomainForHost(host: string): string | null {
  const h = host.toLowerCase();
  if (CUSTOMER_HOSTS.some((c) => h === c || h.endsWith(`.${c}`))) return null;
  for (const [alias, domain] of Object.entries(HOST_ALIASES)) {
    if (h === alias || h.endsWith(`.${alias}`)) return domain;
  }
  return null;
}

// Product sites whose catalog entry is under another domain of the same company.
// Curated by hand: each line says one published policy covers both names, so add
// one only when that is confirmed. Subdomains need no line (gemini.google.com
// already finds google.com). Same map as backend/src/domainAliases.ts; a test
// keeps them equal. After a change, run scripts/sync-manifest-matches.mjs.
export const DOMAIN_ALIASES = {
  "anthropic.com": "claude.com",
  "chatgpt.com": "openai.com",
  "claude.ai": "claude.com",
  "duck.ai": "duckduckgo.com",
  "notion.so": "notion.com",
  "perplexity.com": "perplexity.ai",
};

/** The catalog domain an alias host, or a subdomain of one, stands for. Null for any other host. */
export function aliasTarget(hostname) {
  const labels = hostname.toLowerCase().replace(/\.$/, "").split(".");
  for (let i = 0; i < labels.length - 1; i++) {
    const domain = labels.slice(i).join(".");
    if (Object.hasOwn(DOMAIN_ALIASES, domain)) return DOMAIN_ALIASES[domain];
  }
  return null;
}

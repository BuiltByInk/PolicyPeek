/**
 * Vendor-owned hosts that differ from the domain on the vendor's catalog card.
 * People type the address they use (chatgpt.com), but the card is openai.com.
 * Only add a host the same vendor runs for the same product.
 */
export const HOST_ALIASES: Readonly<Record<string, string>> = {
  "chatgpt.com": "openai.com",
  "claude.ai": "claude.com",
  "anthropic.com": "claude.com",
  "copilot.com": "microsoft.com",
  "duck.ai": "duckduckgo.com",
  "notion.so": "notion.com",
  "zoom.us": "zoom.com",
};

/** The catalog domain for an alias or a subdomain of one, or null. */
export function catalogDomainForHost(host: string): string | null {
  const h = host.toLowerCase();
  for (const [alias, domain] of Object.entries(HOST_ALIASES)) {
    if (h === alias || h.endsWith(`.${alias}`)) return domain;
  }
  return null;
}

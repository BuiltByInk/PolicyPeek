export const MAX_STACK_SHARE_DOMAINS = 100;
const CANONICAL_ORIGIN = "https://getpolicypeek.com";
const DOMAIN_RE = /^[a-z0-9]([a-z0-9-]*[a-z0-9])?(\.[a-z0-9]([a-z0-9-]*[a-z0-9])?)+$/;

export interface StackSummaryTool {
  name: string;
  domain: string;
  label: string;
  href: string;
}

function normalizeDomain(raw: string): string {
  return raw.trim().toLowerCase().replace(/^www\./, "");
}

function sanitizeOrigin(origin: string): string {
  try {
    const parsed = new URL(origin);
    if (parsed.protocol === "https:" || parsed.protocol === "http:") {
      return parsed.origin;
    }
  } catch {
    // Fall back to canonical origin.
  }
  return CANONICAL_ORIGIN;
}

function escapeMarkdownCell(value: string): string {
  return String(value ?? "")
    .replace(/[\r\n]+/g, " ")
    .replace(/\|/g, "\\|")
    .trim();
}

function resolveToolUrl(href: string, origin: string): string {
  try {
    const parsed = new URL(href, origin);
    if (parsed.protocol === "https:" || parsed.protocol === "http:") {
      return parsed.href;
    }
  } catch {
    // Ignore invalid href.
  }
  return `${origin}/tools/`;
}

/**
 * Deduplicates, normalizes, validates, sorts, and caps domain strings,
 * returning a comma-separated query parameter value.
 */
export function encodeStackParam(domains: string[]): string {
  if (!Array.isArray(domains)) return "";
  const unique = new Set<string>();
  for (const item of domains) {
    if (typeof item !== "string") continue;
    const d = normalizeDomain(item);
    if (DOMAIN_RE.test(d)) {
      unique.add(d);
    }
  }
  return [...unique].sort().slice(0, MAX_STACK_SHARE_DOMAINS).join(",");
}

/**
 * Parses `?tools=a.com,b.com` from a URL search string, strictly filtering
 * against `allowedDomains` so untrusted query strings can never inject
 * arbitrary values into the page.
 */
export function parseStackParam(search: string, allowedDomains: Set<string>): string[] {
  if (typeof search !== "string" || !(allowedDomains instanceof Set) || allowedDomains.size === 0) {
    return [];
  }
  const params = new URLSearchParams(search);
  const raw = params.get("tools");
  if (!raw) return [];

  const allowed = new Set<string>();
  for (const domain of allowedDomains) {
    if (typeof domain === "string") {
      const normalized = normalizeDomain(domain);
      if (DOMAIN_RE.test(normalized)) {
        allowed.add(normalized);
      }
    }
  }

  const parsed: string[] = [];
  const seen = new Set<string>();
  for (const part of raw.split(",")) {
    const d = normalizeDomain(part);
    if (!d || seen.has(d)) continue;
    if (!DOMAIN_RE.test(d) || !allowed.has(d)) continue;
    seen.add(d);
    parsed.push(d);
    if (parsed.length >= MAX_STACK_SHARE_DOMAINS) break;
  }
  return parsed.sort();
}

/**
 * Builds a shareable `/stack/?tools=...` URL using a validated http(s) origin.
 */
export function buildShareUrl(origin: string, domains: string[]): string {
  const base = sanitizeOrigin(origin);
  const encoded = encodeStackParam(domains);
  return encoded ? `${base}/stack/?tools=${encoded}` : `${base}/stack/`;
}

/**
 * Builds a neutral, Slack/Jira/email-ready Markdown summary of the selected
 * stack with verdict counts and a link back to the shareable PolicyPeek audit URL.
 */
export function buildStackMarkdownSummary(tools: StackSummaryTool[], shareUrl: string): string {
  const safeShareUrl = (() => {
    try {
      const parsed = new URL(shareUrl);
      if (parsed.protocol === "https:" || parsed.protocol === "http:") {
        return parsed.href;
      }
    } catch {
      // Fall back to canonical stack URL.
    }
    return `${CANONICAL_ORIGIN}/stack/`;
  })();

  const origin = sanitizeOrigin(safeShareUrl);
  const list = Array.isArray(tools) ? tools : [];
  const count = list.length;
  const heading = `## PolicyPeek AI Stack Audit (${count} ${count === 1 ? "tool" : "tools"})`;

  if (count === 0) {
    return `${heading}\n\nNo tools selected.\n\nShareable audit link: ${safeShareUrl}`;
  }

  const countsByLabel = new Map<string, number>();
  for (const tool of list) {
    const label = escapeMarkdownCell(tool.label || "Policy unclear");
    countsByLabel.set(label, (countsByLabel.get(label) ?? 0) + 1);
  }

  const summaryLines = [...countsByLabel.entries()].map(([label, n]) => `- ${label}: ${n}`);
  const rows = list.map((tool) => {
    const name = escapeMarkdownCell(tool.name);
    const domain = escapeMarkdownCell(tool.domain);
    const label = escapeMarkdownCell(tool.label);
    const url = resolveToolUrl(tool.href, origin);
    return `| ${name} | ${domain} | ${label} | ${url} |`;
  });

  return [
    heading,
    "",
    ...summaryLines,
    "",
    "| Tool | Domain | Published policy verdict | Details |",
    "| --- | --- | --- | --- |",
    ...rows,
    "",
    `Shareable audit link: ${safeShareUrl}`,
  ].join("\n");
}

import { evaluateContext } from "../../../packages/core/src/evaluate.ts";
import type { ComplianceStatus, ToolRecordV2, UsageContext } from "../../../packages/core/src/types.ts";
import type { Env } from "../index";
import { loadTools, normalizeHost } from "./tierFactsDb";
import { badRequest, CONTEXTS, isContext } from "./validate";

export const BADGE_PATH = /^\/v2\/badge\/([^/]+)\.svg$/;
export const BADGE_STYLES = ["flat", "flat-square"] as const;
export type BadgeStyle = (typeof BADGE_STYLES)[number];

// The site's own colours (frontend/src/vendorBadge.ts, lib/stackBadge.ts and global.css).
const EMERALD = "#1e7a34";
const TEAL = "#12586f";
const CRIMSON = "#b3261e";
const AMBER = "#92600a";
const SLATE = "#40464f";
const INK = "#111318";

// Labels are the ones in frontend/src/verdicts.ts, word for word (badgeV2.test.ts checks).
// Slate is for "not an AI tool" and for badges that carry no verdict.
const VERDICTS: Record<ComplianceStatus, { text: string; fill: string }> = {
  compliant: { text: "Doesn't train on your data", fill: EMERALD },
  compliant_with_caveats: { text: "Trains by default, you can opt out", fill: TEAL },
  not_compliant: { text: "Trains on your data, no opt-out", fill: CRIMSON },
  unrated: { text: "Policy unclear", fill: AMBER },
  shared_domain_unverified: { text: "Company-wide policy", fill: AMBER },
  not_ai_tool: { text: "Not an AI tool", fill: SLATE },
};
const TIER_SUFFIX: Record<UsageContext, string> = {
  consumer_free: "",
  paid_personal: " (Paid)",
  business_team: " (Business)",
  api_sdk: " (API)",
};
const MAX_NAME_CHARS = 40;

interface Badge {
  label: string;
  message: string;
  fill: string;
}

/** Drops what XML 1.0 forbids (control characters, lone surrogates) and invisible or bidi characters. */
function cleanText(value: string): string {
  const chars = [...value.replace(/[\p{C}\s]+/gu, " ").trim()];
  return chars.length > MAX_NAME_CHARS ? `${chars.slice(0, MAX_NAME_CHARS - 1).join("").trimEnd()}…` : chars.join("");
}

export function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/** What the badge says. The verdict is always evaluateContext()'s, never decided here. */
export function badgeFor(tool: ToolRecordV2 | undefined, context: UsageContext): Badge {
  if (!tool) return { label: "PolicyPeek", message: "Not rated yet", fill: SLATE };
  const { effective_status: status, tier_verified } = evaluateContext(tool, context);
  const label = `PolicyPeek · ${cleanText(tool.name) || tool.domain}${TIER_SUFFIX[context]}`;
  // evaluateContext() answers with the consumer verdict plus a warning when a plan has no
  // facts of its own. A badge can't carry the warning, so it must not show that verdict
  // under the plan's name.
  if (!tier_verified && status !== "shared_domain_unverified") {
    return { label, message: "Plan not checked yet", fill: SLATE };
  }
  return { label, message: VERDICTS[status].text, fill: VERDICTS[status].fill };
}

/** Approximate width in 11px Verdana. textLength then pins the text to it in any font. */
function textWidth(text: string): number {
  let width = 0;
  for (const c of text) {
    if (/[ijlI.,:;'’|()·\s]/.test(c)) width += 4.2;
    else if (/[mwMW%@]/.test(c)) width += 10;
    else if (/[A-Z]/.test(c)) width += 7.8;
    else if (c.codePointAt(0)! >= 0x1100) width += 11;
    else width += 6.6;
  }
  return Math.ceil(width);
}

export function renderBadge({ label, message, fill }: Badge, style: BadgeStyle): string {
  const lt = textWidth(label);
  const mt = textWidth(message);
  const lw = lt + 12;
  const width = lw + mt + 12;
  const title = escapeXml(`${label}: ${message}`);
  const flat = style === "flat";
  const text = (x: number, length: number, value: string) =>
    `<text x="${x}" y="14" textLength="${length}" lengthAdjust="spacingAndGlyphs">${escapeXml(value)}</text>`;
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="20" viewBox="0 0 ${width} 20" role="img" aria-label="${title}">`,
    `<title>${title}</title>`,
    flat
      ? `<linearGradient id="s" x2="0" y2="100%"><stop offset="0" stop-color="#fff" stop-opacity=".1"/><stop offset="1" stop-opacity=".1"/></linearGradient><clipPath id="r"><rect width="${width}" height="20" rx="3"/></clipPath>`
      : "",
    flat ? `<g clip-path="url(#r)">` : `<g shape-rendering="crispEdges">`,
    `<rect width="${lw}" height="20" fill="${INK}"/><rect x="${lw}" width="${width - lw}" height="20" fill="${escapeXml(fill)}"/>`,
    flat ? `<rect width="${width}" height="20" fill="url(#s)"/>` : "",
    `</g>`,
    `<g fill="#fff" font-family="Verdana,Geneva,DejaVu Sans,sans-serif" font-size="11">`,
    text(6, lt, label),
    text(lw + 6, mt, message),
    `</g></svg>`,
  ].join("");
}

// Workers run in front of Cloudflare's cache, so s-maxage alone caches nothing at the
// edge: the Worker has to use the Cache API. There is none under vitest.
const edgeCache = (): Cache | null => (typeof caches === "undefined" ? null : caches.default);

interface BadgeRequest {
  host: string;
  tier: UsageContext;
  style: BadgeStyle;
  /** Built from the checked values only, so extra query parameters can't dodge the cache. */
  key: string;
}

/** The checked request, or the 400 that refuses it. */
function parseBadgeRequest(request: Request): BadgeRequest | Response {
  const url = new URL(request.url);
  let host: string | null = null;
  try {
    host = normalizeHost(decodeURIComponent(BADGE_PATH.exec(url.pathname)?.[1] ?? ""));
  } catch {
    // Malformed percent-encoding.
  }
  if (!host) return badRequest("invalid_domain", "Use /v2/badge/example.com.svg");

  // Refused rather than ignored: a misspelled tier must not show another plan's verdict.
  const tier = url.searchParams.get("tier") ?? "consumer_free";
  if (!isContext(tier)) return badRequest("invalid_tier", `tier must be one of ${CONTEXTS.join(", ")}`);
  const style = BADGE_STYLES.find((s) => s === (url.searchParams.get("style") ?? "flat"));
  if (!style) return badRequest("invalid_style", `style must be one of ${BADGE_STYLES.join(", ")}`);

  return { host, tier, style, key: `${url.origin}/v2/badge/${host}.svg?tier=${tier}&style=${style}` };
}

/**
 * The edge-cached badge, if there is one. The router asks for it before the rate limiter:
 * image proxies such as GitHub's fetch for many readers from few addresses, and a hit
 * reads no D1.
 */
export async function cachedBadge(request: Request): Promise<Response | null> {
  const cache = edgeCache();
  if (!cache) return null;
  const parsed = parseBadgeRequest(request);
  if (parsed instanceof Response) return null;
  return (await cache.match(parsed.key).catch(() => undefined)) ?? null;
}

/**
 * GET /v2/badge/<host>.svg?tier=<usage context>&style=flat|flat-square. Public, no key.
 * Read-only: unlike /v2/lookup, an unknown domain is not counted in unknown_tool_demand.
 */
export async function handleBadgeV2(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
  const parsed = parseBadgeRequest(request);
  if (parsed instanceof Response) return parsed;
  const { host, tier, style, key } = parsed;

  const tool = (await loadTools(env, [host])).get(host);
  const response = new Response(renderBadge(badgeFor(tool, tier), style), {
    headers: {
      "Content-Type": "image/svg+xml; charset=utf-8",
      "Cache-Control": "public, max-age=3600, s-maxage=3600",
    },
  });
  const cache = edgeCache();
  if (cache) {
    ctx.waitUntil(cache.put(key, response.clone()).catch(() => console.warn("[badge] edge cache write failed")));
  }
  return response;
}

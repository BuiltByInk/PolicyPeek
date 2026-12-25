// "AI Privacy Scorecard" on /stack/: one self-contained SVG picture of the stack.
// Like the badge, it is a dated summary of published policies. It never says
// "compliant", "certified" or "verified".
import { escapeXml } from "../vendorBadge.ts";
import type { BadgeTool } from "./stackBadge.ts";

export const SCORECARD_FILE = "ai-privacy-scorecard.svg";
export const SCORECARD_WIDTH = 1200;
export const SCORECARD_HEIGHT = 630;

export interface ScorecardInput {
  tools: Pick<BadgeTool, "name" | "status" | "unverified">[];
  /** UsageContext the stack is judged on. */
  plan: string;
  /** Catalog date, YYYY-MM-DD. */
  asOf: string | null;
  /** Set when the stack is exactly what a repo scan found. */
  repo?: { name: string; partial: boolean; unrated: number } | null;
  /** Geist as base64 WOFF2. An SVG in an <img> can't load a font from a URL. */
  font?: string | null;
}

const PLANS: Record<string, string> = { consumer_free: "Consumer / free", business_team: "Business / team", api_sdk: "API / SDK" };

// Least favourable first. Colours are the light theme's verdict colours in global.css.
const GROUPS = [
  { label: "Trains, no opt-out", bg: "#fdecea", fg: "#b3261e" },
  { label: "Trains, opt-out available", bg: "#e4f0f5", fg: "#12586f" },
  { label: "Doesn't train by default", bg: "#e8f5ec", fg: "#1a6e2f" },
  { label: "Unclear or not checked", bg: "#fdf4e3", fg: "#875708" },
] as const;

/** A plan we didn't check is "not checked", never the consumer verdict. Same rule as the badge. */
const groupOf = (t: ScorecardInput["tools"][number]) =>
  t.unverified ? 3 : t.status === "not_compliant" ? 0 : t.status === "compliant_with_caveats" ? 1 : t.status === "compliant" ? 2 : 3;

/** Escaped, on one line, and without characters that are invalid in XML or reorder text. */
function safe(value: string, max: number): string {
  const chars = [...String(value).slice(0, 1000).replace(/\s+/g, " ").replace(/[\p{Cc}\p{Cf}\p{Cs}\uFFFE\uFFFF]/gu, "").trim()];
  return escapeXml(chars.length > max ? `${chars.slice(0, max - 1).join("")}…` : chars.join(""));
}

const MAX_NAMES = 6;

/** Null for an empty stack. */
export function buildScorecard({ tools, plan, asOf, repo, font }: ScorecardInput): { svg: string; alt: string } | null {
  if (tools.length === 0) return null;
  const groups = GROUPS.map((g, i) => ({ ...g, names: tools.filter((t) => groupOf(t) === i).map((t) => t.name) }));
  const planName = PLANS[plan] ?? PLANS.consumer_free!;
  const date = asOf && /^\d{4}-\d{2}-\d{2}$/.test(asOf) ? asOf : null;
  const vendors = `${tools.length} ${tools.length === 1 ? "vendor" : "vendors"}`;
  const repoText = repo ? `${safe(repo.name, 56)}${repo.partial ? " (partial scan)" : ""}` : null;
  const unrated = repo && repo.unrated > 0 ? `${repo.unrated} more found, not rated yet` : null;
  // Built from the raw name: the caller sets it as an attribute, and the SVG escapes it once.
  const alt = [
    `AI Privacy Scorecard${repo ? ` for ${repo.name}${repo.partial ? " (partial scan)" : ""}` : ""}: ${vendors} on ${planName} terms`,
    ...groups.map((g) => `${g.label}: ${g.names.length}`),
    unrated,
    `Policy data from PolicyPeek${date ? `, ${date}` : ""}`,
  ].filter(Boolean).join(". ");

  const left = 64, inner = SCORECARD_WIDTH - left * 2, gap = 16;
  const colWidth = (inner - gap * 3) / 4;
  let barX = left;
  const bar = groups.map((g) => {
    const w = (inner * g.names.length) / tools.length;
    const rect = w ? `<rect x="${barX.toFixed(1)}" y="218" width="${w.toFixed(1)}" height="14" fill="${g.fg}"/>` : "";
    barX += w;
    return rect;
  });
  const columns = groups.flatMap((g, i) => {
    const shown = g.names.length > MAX_NAMES ? g.names.slice(0, MAX_NAMES - 1) : g.names;
    const rows = shown.map((n) => safe(n, 26));
    if (shown.length < g.names.length) rows.push(`+ ${g.names.length - shown.length} more`);
    return [
      // A nested <svg> clips, so a name in wide letters can't run into the next column.
      `<svg x="${left + i * (colWidth + gap)}" y="256" width="${colWidth}" height="292">`,
      `<rect width="${colWidth}" height="112" rx="12" fill="${g.bg}"/>`,
      `<text x="18" y="58" font-size="46" font-weight="600" letter-spacing="-2" fill="${g.fg}">${g.names.length}</text>`,
      `<text x="18" y="92" font-size="18" font-weight="500" fill="${g.fg}">${escapeXml(g.label)}</text>`,
      ...rows.map((r, n) => `<text x="18" y="${144 + n * 27}" font-size="18" fill="#0c111d">${r}</text>`),
      `</svg>`,
    ];
  });

  const svg = [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${SCORECARD_WIDTH}" height="${SCORECARD_HEIGHT}" viewBox="0 0 ${SCORECARD_WIDTH} ${SCORECARD_HEIGHT}" role="img" aria-label="${safe(alt, 600)}">`,
    `<title>${safe(alt, 600)}</title>`,
    font && /^[A-Za-z0-9+/]+=*$/.test(font) ? `<style>@font-face{font-family:Geist;font-weight:100 900;src:url(data:font/woff2;base64,${font}) format("woff2")}</style>` : "",
    `<clipPath id="bar"><rect x="${left}" y="218" width="${inner}" height="14" rx="7"/></clipPath>`,
    `<rect width="${SCORECARD_WIDTH}" height="${SCORECARD_HEIGHT}" fill="#f8f9fb"/>`,
    `<rect x="24.5" y="24.5" width="1151" height="581" rx="20" fill="#fff" stroke="#d8dce4"/>`,
    `<g font-family="Geist,system-ui,-apple-system,Segoe UI,Arial,sans-serif">`,
    `<text x="${left}" y="98" font-size="44" font-weight="600" letter-spacing="-1.6" fill="#0c111d">AI Privacy Scorecard</text>`,
    repoText ? `<svg x="${left}" y="112" width="${inner - 240}" height="36"><text y="25" font-size="22" font-weight="500" fill="#1f4596">${repoText}</text></svg>` : "",
    `<text x="${left}" y="${repoText ? 182 : 140}" font-size="20" fill="#525a6b">Judged on ${escapeXml(planName)} terms${unrated ? ` · ${unrated}` : ""}</text>`,
    `<text x="${left + inner}" y="116" text-anchor="end" font-size="72" font-weight="600" letter-spacing="-3" fill="#0c111d">${tools.length}</text>`,
    `<text x="${left + inner}" y="148" text-anchor="end" font-size="20" fill="#525a6b">${tools.length === 1 ? "vendor" : "vendors"}</text>`,
    `<g clip-path="url(#bar)">${bar.join("")}</g>`,
    ...columns,
    `<text x="${left}" y="580" font-size="17" font-weight="500" fill="#0c111d">Policy data from PolicyPeek${date ? ` · ${date}` : ""}</text>`,
    `<text x="${left + inner}" y="580" text-anchor="end" font-size="17" fill="#525a6b">From published policies. Not a certificate. getpolicypeek.com/stack</text>`,
    `</g>`,
    `</svg>`,
    "",
  ].filter((line, i, all) => line || i === all.length - 1).join("\n");
  return { svg, alt };
}

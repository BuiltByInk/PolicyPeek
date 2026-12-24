// "Share / embed badge" on /stack/: a static SVG and the snippets around it.
// Everything runs in the visitor's browser. The badge is a picture of the
// result on a date, so it carries that date. It never says "compliant",
// "certified" or "verified": anyone can edit an SVG.
import { buildShareUrl } from "./stackShare.ts";
import { escapeXml } from "../vendorBadge.ts";

export const BADGE_FILE = "ai-privacy-badge.svg";
const SITE = "https://getpolicypeek.com";
const HEIGHT = 24;

export interface BadgeTool {
  name: string;
  domain: string;
  status: string;
  /** Site-relative card path. */
  href: string;
  /** This plan's terms were not checked separately. */
  unverified: boolean;
}

export interface StackBadgeInput {
  tools: BadgeTool[];
  /** UsageContext the stack is judged on. */
  plan: string;
  /** Catalog date, YYYY-MM-DD. */
  asOf: string | null;
}

export interface StackBadge {
  svg: string;
  alt: string;
  link: string;
  width: number;
  height: number;
}

const PLAN_SUFFIX: Record<string, string> = { business_team: " (business)", api_sdk: " (API)" };

/** Counts in words. A plan we didn't check counts as "not checked", never as the consumer verdict. */
function summary(tools: BadgeTool[]): { text: string; fill: string } {
  const n = { green: 0, caveat: 0, red: 0, unclear: 0, unchecked: 0 };
  for (const t of tools) {
    if (t.unverified) n.unchecked++;
    else if (t.status === "compliant") n.green++;
    else if (t.status === "compliant_with_caveats") n.caveat++;
    else if (t.status === "not_compliant") n.red++;
    else n.unclear++;
  }
  const parts = [
    n.red && `${n.red} no opt-out`,
    n.caveat && `${n.caveat} opt-out available`,
    n.green && `${n.green} ${n.green === 1 ? "doesn't" : "don't"} train`,
    n.unclear && `${n.unclear} unclear`,
    n.unchecked && `${n.unchecked} not checked`,
  ].filter(Boolean);
  // The least favourable result sets the colour, so green means every tool.
  const fill = n.red ? "#b3261e" : n.unclear || n.unchecked ? "#92600a" : n.caveat ? "#12586f" : "#1e7a34";
  return { text: parts.join(" · "), fill };
}

/** Null for an empty stack. */
export function buildStackBadge({ tools, plan, asOf }: StackBadgeInput): StackBadge | null {
  if (tools.length === 0) return null;
  const { text, fill } = summary(tools);
  const left = `AI Privacy Stack${PLAN_SUFFIX[plan] ?? ""}`;
  const right = asOf && /^\d{4}-\d{2}-\d{2}$/.test(asOf) ? `${text} · ${asOf}` : text;
  const alt = `${left}, ${tools.length} ${tools.length === 1 ? "tool" : "tools"}: ${right} (PolicyPeek)`;
  // textLength pins each text to its box whatever font the viewer has.
  const lt = Math.round(left.length * 6.9), rt = Math.round(right.length * 6.2);
  const lw = lt + 18, width = lw + rt + 18;
  const svg = [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${HEIGHT}" viewBox="0 0 ${width} ${HEIGHT}" role="img" aria-label="${escapeXml(alt)}">`,
    `  <title>${escapeXml(alt)}</title>`,
    `  <rect width="${lw}" height="${HEIGHT}" fill="#111318"/>`,
    `  <rect x="${lw}" width="${width - lw}" height="${HEIGHT}" fill="${fill}"/>`,
    `  <g fill="#fff" font-family="Verdana,Geneva,DejaVu Sans,sans-serif" font-size="11">`,
    `    <text x="9" y="16" font-weight="700" textLength="${lt}" lengthAdjust="spacingAndGlyphs">${escapeXml(left)}</text>`,
    `    <text x="${lw + 9}" y="16" textLength="${rt}" lengthAdjust="spacingAndGlyphs">${escapeXml(right)}</text>`,
    `  </g>`,
    `</svg>`,
    "",
  ].join("\n");
  const share = buildShareUrl(SITE, tools.map((t) => t.domain));
  const link = PLAN_SUFFIX[plan] ? `${share}&view=report&plan=${plan}` : share;
  return { svg, alt, link, width, height: HEIGHT };
}

const cardUrl = (href: string) => {
  const u = new URL(href, SITE);
  return u.origin === SITE ? u.href : `${SITE}/tools/`;
};
const mdText = (s: string) => s.replace(/\s+/g, " ").replace(/[\\`*_[\]<>&]/g, "\\$&");

export function badgeMarkdown(badge: StackBadge, tools: BadgeTool[], listTools: boolean): string {
  const md = `[![${mdText(badge.alt)}](${BADGE_FILE})](${badge.link})`;
  return listTools ? `${md}\n\n${tools.map((t) => `- [${mdText(t.name)}](${cardUrl(t.href)})`).join("\n")}` : md;
}

export function badgeHtml(badge: StackBadge, tools: BadgeTool[], listTools: boolean): string {
  const html = `<a href="${escapeXml(badge.link)}"><img src="${BADGE_FILE}" alt="${escapeXml(badge.alt)}" width="${badge.width}" height="${badge.height}"></a>`;
  return listTools
    ? `${html}\n<ul>\n${tools.map((t) => `  <li><a href="${escapeXml(cardUrl(t.href))}">${escapeXml(t.name)}</a></li>`).join("\n")}\n</ul>`
    : html;
}

// Embeddable vendor trust badge helpers (CT-05, Moat #2).
// Only tools with compliance_status === "compliant" are eligible for a badge.
// Wording strictly uses the canonical neutral verdict label from verdicts.ts
// (never "compliant", "GDPR certified", or legal claims).
import type { Tool } from "./types";
import { VERDICTS } from "./verdicts.ts";
import { toolUrl } from "./toolPaths.mjs";

const SITE = "https://getpolicypeek.com";
const LEFT_LABEL = "PolicyPeek";
const RIGHT_LABEL =
  VERDICTS.find((v) => v.status === "compliant")?.label ?? "Doesn't train on your data";

export const BADGE_HEIGHT = 24;

export function escapeXml(value: string): string {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function isBadgeEligible(tool: Pick<Tool, "compliance_status">): boolean {
  return tool.compliance_status === "compliant";
}

export function badgePath(domain: string): string {
  return `/badges/${domain}.svg`;
}

/**
 * The badge people embed: drawn by backend/src/v2/badgeV2.ts from the current verdict, so
 * it changes when the verdict does. The /badges/ files are rebuilt with the site and
 * stay up for older embeds.
 */
export function liveBadgeUrl(domain: string): string {
  return `https://api.getpolicypeek.com/v2/badge/${domain}.svg`;
}

/** No verdict in the text: the live picture can change after the snippet is pasted. */
const liveAltText = (toolName: string) => `PolicyPeek verdict for ${toolName}`;

export function badgeDimensions(
  leftText: string = LEFT_LABEL,
  rightText: string = RIGHT_LABEL
): { leftWidth: number; rightWidth: number; width: number; height: number } {
  const leftWidth = Math.max(76, Math.round(leftText.length * 6.8 + 18));
  const rightWidth = Math.max(96, Math.round(rightText.length * 6.6 + 22));
  return {
    leftWidth,
    rightWidth,
    width: leftWidth + rightWidth,
    height: BADGE_HEIGHT,
  };
}

export function badgeAltText(toolName: string): string {
  return `PolicyPeek: ${toolName} — ${RIGHT_LABEL}`;
}

export function buildVendorBadgeSvg(tool: Pick<Tool, "name" | "domain">): string {
  const { leftWidth, rightWidth, width, height } = badgeDimensions(LEFT_LABEL, RIGHT_LABEL);
  const titleText = escapeXml(badgeAltText(tool.name));
  const leftText = escapeXml(LEFT_LABEL);
  const rightText = escapeXml(RIGHT_LABEL);
  const leftCenter = (leftWidth / 2).toFixed(1);
  const rightCenter = (leftWidth + rightWidth / 2).toFixed(1);
  const textY = 16;

  return [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-label="${titleText}">`,
    `  <title>${titleText}</title>`,
    `  <g shape-rendering="crispEdges">`,
    `    <rect x="0" y="0" width="${leftWidth}" height="${height}" fill="#111318" />`,
    `    <rect x="${leftWidth}" y="0" width="${rightWidth}" height="${height}" fill="#1e7a34" />`,
    `    <rect x="0.5" y="0.5" width="${width - 1}" height="${height - 1}" fill="none" stroke="#111318" stroke-width="1" />`,
    `  </g>`,
    `  <g fill="#ffffff" text-anchor="middle" font-family="Verdana,Geneva,DejaVu Sans,sans-serif" font-size="11">`,
    `    <text x="${leftCenter}" y="${textY}" font-weight="700">${leftText}</text>`,
    `    <text x="${rightCenter}" y="${textY}" font-weight="700">${rightText}</text>`,
    `  </g>`,
    `</svg>`,
    "",
  ].join("\n");
}

export function buildHtmlEmbedSnippet(tool: Pick<Tool, "name" | "domain">): string {
  const href = escapeXml(toolUrl(tool.domain));
  const src = escapeXml(liveBadgeUrl(tool.domain));
  const alt = escapeXml(liveAltText(tool.name));
  return `<a href="${href}"><img src="${src}" alt="${alt}" height="20" /></a>`;
}

export function buildMarkdownEmbedSnippet(tool: Pick<Tool, "name" | "domain">): string {
  const alt = liveAltText(tool.name).replace(/[\[\]]/g, "");
  return `[![${alt}](${liveBadgeUrl(tool.domain)})](${toolUrl(tool.domain)})`;
}

export const BADGE_VERDICT_LABEL = RIGHT_LABEL;

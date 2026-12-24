// RSS 2.0, Atom 1.0 and JSON bodies for /changes/ (Phase 2, 30 Nov 2026). Built
// from the same published records as the page; nothing is added here.
import { changeUrl, driftOf, driftPulse, type PolicyChange } from "./policyChanges";
import { VERDICTS } from "./verdicts";
import { toolUrl } from "./toolPaths.mjs";

const SITE = "https://getpolicypeek.com";
export const FEED_TITLE = "PolicyPeek policy changes";
export const FEED_DESC = "Real policy-text changes found when PolicyPeek re-reads a vendor's own published page.";

export function xml(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

const label = (s: string | null | undefined) => (s ? VERDICTS.find((v) => v.status === s)?.label ?? null : null);

/** Plain-text body: summary, before/after excerpts, verdicts, source. */
export function entryText(c: PolicyChange): string {
  const parts = [c.summary];
  if (c.oldExcerpt && c.newExcerpt) parts.push(`Before: "${c.oldExcerpt}"`, `After: "${c.newExcerpt}"`);
  const b = label(c.verdictBefore);
  const a = label(c.verdictAfter);
  if (b && a) parts.push(b === a ? `Verdict unchanged: ${a}.` : `Verdict: ${b} -> ${a}.`);
  parts.push(`Source: ${c.sourceUrl}`);
  return parts.join("\n");
}

const title = (c: PolicyChange) => `${c.toolName}: policy text changed${c.verdictDirectionChanged ? " (verdict changed)" : ""}`;
const link = (c: PolicyChange) => `${toolUrl(c.toolDomain)}#policy-history`;

export function rssBody(changes: PolicyChange[]): string {
  const items = changes.map((c) => `    <item>
      <title>${xml(title(c))}</title>
      <link>${xml(link(c))}</link>
      <guid isPermaLink="false">${xml(c.id)}</guid>
      <pubDate>${new Date(`${c.date}T00:00:00Z`).toUTCString()}</pubDate>
      <description>${xml(entryText(c))}</description>
    </item>`).join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${FEED_TITLE}</title>
    <link>${SITE}/changes/</link>
    <description>${FEED_DESC}</description>
    <language>en-gb</language>
    <atom:link href="${SITE}/changes/rss.xml" rel="self" type="application/rss+xml"/>
${items}
  </channel>
</rss>
`;
}

export function atomBody(changes: PolicyChange[]): string {
  // <updated> must not move on every build when nothing changed: latest entry date, else a fixed epoch.
  const updated = changes.length ? `${changes.map((c) => c.date).sort().at(-1)}T00:00:00Z` : "2026-11-13T00:00:00Z";
  const entries = changes.map((c) => `  <entry>
    <title>${xml(title(c))}</title>
    <id>${SITE}/changes/#${xml(c.id)}</id>
    <link rel="alternate" type="text/html" href="${xml(link(c))}"/>
    <link rel="related" href="${xml(c.sourceUrl)}"/>
    <updated>${c.date}T00:00:00Z</updated>
    <summary type="text">${xml(entryText(c))}</summary>
  </entry>`).join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>
<feed xmlns="http://www.w3.org/2005/Atom" xml:lang="en-gb">
  <title>${FEED_TITLE}</title>
  <subtitle>${FEED_DESC}</subtitle>
  <id>${SITE}/changes/</id>
  <link rel="alternate" type="text/html" href="${SITE}/changes/"/>
  <link rel="self" type="application/atom+xml" href="${SITE}/changes/atom.xml"/>
  <updated>${updated}</updated>
  <author><name>PolicyPeek</name></author>
${entries}
</feed>
`;
}

export const JSON_FEED_PATH = "/changes/index.json";
/** Keyed on the catalog domain, also for a product card that lives at /tools/<parent>/<slug>/. */
export const toolFeedPath = (domain: string) => `/changes/by-tool/${domain}.json`;

/** Every tool has a feed, empty until it has a published change, so a poller never sees a 404. */
export function jsonFeed(changes: PolicyChange[], tool?: { name: string; domain: string }): string {
  const { total, counts } = driftPulse(changes);
  const body = {
    schema_version: "1",
    title: tool ? `${FEED_TITLE}: ${tool.name}` : FEED_TITLE,
    description: `${FEED_DESC} Published changes only. Not legal advice.`,
    home_page_url: tool ? toolUrl(tool.domain) : `${SITE}/changes/`,
    feed_url: `${SITE}${tool ? toolFeedPath(tool.domain) : JSON_FEED_PATH}`,
    ...(tool ? { tool: { name: tool.name, domain: tool.domain } } : {}),
    total,
    counts,
    changes: changes.map((c) => ({
      id: c.id,
      url: changeUrl(c.id),
      published_at: c.date,
      detected_at: c.detectedAt ?? null,
      tool_name: c.toolName,
      domain: c.toolDomain,
      tool_page: toolUrl(c.toolDomain),
      summary: c.summary,
      source_url: c.sourceUrl,
      old_excerpt: c.oldExcerpt ?? null,
      new_excerpt: c.newExcerpt ?? null,
      drift: driftOf(c),
      verdict_changed: c.verdictDirectionChanged,
      verdict_before: c.verdictBefore ?? null,
      verdict_before_label: label(c.verdictBefore),
      verdict_after: c.verdictAfter ?? null,
      verdict_after_label: label(c.verdictAfter),
    })),
  };
  return JSON.stringify(body, null, 2) + "\n";
}

// Pure checks for tool page titles and descriptions (CTR pass, 6 Dec 2026).
// Used by integrations/tool-seo-check.mjs after `astro build` and by tests.
// Reports only: it never changes a page and never fails the build.

export const SHORT_VERDICTS = ["Yes, opt out", "Yes, no opt-out", "No", "Unclear"];
const CHECKED_RE = /\bChecked \d{1,2} (Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec) \d{4}\.$/;
const VERDICT_START_RE = /^(Yes|No|Unclear)[.,]/;

const decode = (s) => s.replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">");
const meta = (html, attr, name) => {
  const m = html.match(new RegExp(`<meta ${attr}="${name}" content="([^"]*)"`));
  return m ? decode(m[1]) : null;
};

/** Everything the check needs from one built tool page. */
export function readToolPage(html) {
  const title = decode(html.match(/<title>([^<]*)<\/title>/)?.[1] ?? "");
  let ld = null;
  for (const m of html.matchAll(/<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)) {
    try {
      const j = JSON.parse(m[1]);
      ld = (Array.isArray(j) ? j : [j]).find((x) => x && x["@type"] === "WebPage") ?? ld;
    } catch { /* ignore */ }
  }
  return {
    title,
    description: meta(html, "name", "description"),
    noindex: /<meta name="robots" content="noindex/.test(html),
    ogTitle: meta(html, "property", "og:title"),
    ogDescription: meta(html, "property", "og:description"),
    twitterTitle: meta(html, "name", "twitter:title"),
    twitterDescription: meta(html, "name", "twitter:description"),
    ldName: ld?.name ?? null,
    ldDescription: ld?.description ?? null,
  };
}

/** Front matter title/description of a Markdown twin (integrations/page-markdown.mjs). */
export function readMarkdownTwin(md) {
  const fm = md.match(/^---\n([\s\S]*?)\n---/)?.[1] ?? "";
  const field = (k) => { const m = fm.match(new RegExp(`^${k}: (.*)$`, "m")); try { return m ? JSON.parse(m[1]) : null; } catch { return null; } };
  return { title: field("title"), description: field("description") };
}

/** Warnings for one tool page. `twin` is the Markdown twin's front matter, if any. */
export function checkToolPage(path, page, twin = null) {
  const w = [];
  if (page.noindex) return w; // not-an-AI-tool pages: no verdict to show
  const t = page.title, d = page.description ?? "";
  const titleVerdict = SHORT_VERDICTS.find((v) => t.includes(`? ${v}`));
  if (!titleVerdict) w.push(`${path}: title has no verdict: "${t}"`);
  if (t.length > 60) w.push(`${path}: title is ${t.length} characters (over 60)`);
  if (!d) w.push(`${path}: no meta description`);
  else {
    if (!VERDICT_START_RE.test(d)) w.push(`${path}: description doesn't start with a verdict: "${d}"`);
    if (!CHECKED_RE.test(d)) w.push(`${path}: description has no "Checked d Mon yyyy." date: "${d}"`);
    if (d.length < 120 || d.length > 155) w.push(`${path}: description is ${d.length} characters (target 120–155)`);
  }
  if (titleVerdict && d && VERDICT_START_RE.test(d) && titleVerdict.split(",")[0] !== d.match(VERDICT_START_RE)[1]) {
    w.push(`${path}: title verdict "${titleVerdict}" and description verdict disagree`);
  }
  for (const [k, v] of [["og:title", page.ogTitle], ["twitter:title", page.twitterTitle], ["JSON-LD WebPage name", page.ldName], ["Markdown twin title", twin?.title]]) {
    if (v != null && v !== t) w.push(`${path}: ${k} doesn't match <title>`);
  }
  for (const [k, v] of [["og:description", page.ogDescription], ["twitter:description", page.twitterDescription], ["JSON-LD WebPage description", page.ldDescription], ["Markdown twin description", twin?.description]]) {
    if (v != null && v !== d) w.push(`${path}: ${k} doesn't match the meta description`);
  }
  return w;
}

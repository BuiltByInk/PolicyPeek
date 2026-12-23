import { defineConfig } from "astro/config";
import sitemap from "@astrojs/sitemap";
import csp from "./integrations/csp.mjs";
import pageMarkdown from "./integrations/page-markdown.mjs";
import productRedirects from "./integrations/product-redirects.mjs";
import toolSeoCheck from "./integrations/tool-seo-check.mjs";
import { toolUrl } from "./src/toolPaths.mjs";
import { applyCounts, applyCountsToModule, COUNT_TOKENS } from "./integrations/catalog-counts.mjs";
import { readFileSync } from "node:fs";

// Replace {{TOOL_COUNT}} etc. in guide Markdown before Astro compiles it,
// so the HTML guide pages match the substituted Markdown twins.
function catalogCountsPlugin() {
  return {
    name: "catalog-counts",
    enforce: "pre",
    transform(code, id) {
      const path = id.split("?")[0];
      if (!path.endsWith(".md") || !path.includes("/src/guides/")) return null;
      if (!code.includes("{{")) return null;
      // `?raw` imports arrive as `export default "<JSON string>"`; tokens can
      // hold newlines (the {{TABLE_*}} tables), so substitute inside the
      // decoded string and re-encode it rather than splicing raw text in.
      const raw = code.match(/^export default ("(?:[^"\\]|\\.)*");?\s*$/s);
      if (raw) return { code: `export default ${JSON.stringify(applyCounts(JSON.parse(raw[1])))};`, map: null };
      return { code: applyCountsToModule(code), map: null };
    },
  };
}

// Two-tier cards (src/tiers.ts). TWO_TIER_UI: unset = off (today's pages),
// "on" = data/tiers.json, "preview" = a fixture with unapproved sample tiers for
// screenshots and tests. A preview build refuses to write to frontend/dist, the
// folder that gets deployed.
const TWO_TIER_UI = process.env.TWO_TIER_UI || "off";
if (!["off", "on", "preview"].includes(TWO_TIER_UI)) throw new Error(`TWO_TIER_UI must be "on" or "preview", got "${TWO_TIER_UI}"`);
function twoTierPlugin() {
  // TWO_TIER_PREVIEW_FILE: another preview fixture, used by tests/two-tier.test.mjs.
  const file = TWO_TIER_UI === "preview" ? process.env.TWO_TIER_PREVIEW_FILE ?? new URL("./tests/fixtures/tiers-preview.json", import.meta.url) : new URL("./data/tiers.json", import.meta.url);
  return {
    name: "two-tier-data",
    resolveId: (id) => (id === "virtual:tiers" ? "\0virtual:tiers" : null),
    load: (id) => {
      if (id !== "\0virtual:tiers") return null;
      // Off: no data and no stylesheet, so the build is the same as without this feature.
      if (TWO_TIER_UI === "off") return "export default [];";
      return `import "/src/two-tier.css";\nexport default ${JSON.stringify(JSON.parse(readFileSync(file, "utf8")))};`;
    },
  };
}
const twoTierGuard = {
  name: "two-tier-guard",
  hooks: {
    "astro:config:done": ({ config }) => {
      if (TWO_TIER_UI === "preview" && config.outDir.href === new URL("./dist/", import.meta.url).href) {
        throw new Error("TWO_TIER_UI=preview uses unapproved sample tiers. Build it with --outDir, never into frontend/dist.");
      }
    },
  },
};

const SITE = "https://getpolicypeek.com";

// not_ai_tool pages are noindex (see Layout.astro's `noindex` prop), so keep
// them out of the sitemap too -- a sitemap that lists noindex URLs sends
// search engines contradictory signals. Read from the same tools.json the
// pages are built from, so the two can't drift.
const tools = JSON.parse(readFileSync(new URL("./data/tools.json", import.meta.url), "utf8"));
const noindexUrls = new Set(
  tools
    .filter((t) => t.compliance_status === "not_ai_tool")
    .map((t) => toolUrl(t.domain))
);

// <lastmod> for every sitemap URL (SEO health check, 2026-11-04), from real
// dates only: a tool page uses its last_checked_at, a guide its `modified`
// date from src/guides.ts, everything else the build date.
const toolLastmod = new Map(
  tools
    .filter((t) => t.last_checked_at && !Number.isNaN(new Date(t.last_checked_at).getTime()))
    .map((t) => [toolUrl(t.domain), new Date(t.last_checked_at).toISOString()])
);
// src/guides.ts uses import.meta.glob, so it can't be imported here; read its
// META block as text instead (tests check the result against the pages).
const guidesSrc = readFileSync(new URL("./src/guides.ts", import.meta.url), "utf8");
const defaultModified = guidesSrc.match(/\.map\(\(m\) => \(\{[^}]*modified: "(\d{4}-\d{2}-\d{2})"/)?.[1];
const guideLastmod = new Map();
for (const m of guidesSrc.matchAll(/\{ slug: "([a-z0-9-]+)"([^\n]*)\}/g)) {
  const own = m[2].match(/modified: "(\d{4}-\d{2}-\d{2})"/)?.[1];
  // dataStatus guides move forward with the catalogue (same rule as src/guides.ts).
  const status = m[2].match(/dataStatus: "([a-z_]+)"/)?.[1];
  const live = status ? (status === "all" ? COUNT_TOKENS.LATEST_CHECKED_ISO : COUNT_TOKENS[`LATEST_CHECKED_ISO_${status}`]) : "";
  const base = own ?? defaultModified;
  const d = live && base && live > base ? live : base;
  if (d) guideLastmod.set(`${SITE}/guides/${m[1]}/`, new Date(`${d}T00:00:00Z`).toISOString());
}
// /guides/ itself changes whenever a guide does.
const latestGuide = [...guideLastmod.values()].sort().at(-1);
if (latestGuide) guideLastmod.set(`${SITE}/guides/`, latestGuide);
const categorySrc = readFileSync(new URL("./src/categories.ts", import.meta.url), "utf8");
const categoryLastmod = new Map();
for (const block of categorySrc.split("{").slice(1)) {
  const slug = block.match(/slug: "([a-z0-9-]+)"/)?.[1];
  const domains = [...block.split("]")[0].matchAll(/"([^"]+)"/g)].map((m) => m[1]).filter((d) => d.includes("."));
  if (!slug || !domains.length) continue;
  const dates = domains.map((d) => tools.find((t) => t.domain === d)?.last_checked_at).filter(Boolean).map((d) => new Date(d).toISOString());
  dates.sort();
  const latest = dates.at(-1);
  if (latest) categoryLastmod.set(`${SITE}/categories/${slug}/`, latest);
}
const latestCat = [...categoryLastmod.values()].sort().at(-1);
if (latestCat) categoryLastmod.set(`${SITE}/categories/`, latestCat);
// Comparison pages (/compare/<slug>/): the later of the page's published date
// and the two tools' last_checked_at, the same date the page shows as
// "Last updated" (src/comparisons.ts). /compare/ takes the latest of them.
const comparisons = JSON.parse(readFileSync(new URL("./data/comparisons.json", import.meta.url), "utf8")).comparisons;
const compareLastmod = new Map();
for (const c of comparisons) {
  const dates = [c.a, c.b].map((d) => tools.find((t) => t.domain === d)?.last_checked_at).filter(Boolean).map((d) => new Date(d).toISOString().slice(0, 10));
  const latest = [c.published, ...dates].sort().at(-1);
  compareLastmod.set(`${SITE}/compare/${c.slug}/`, new Date(`${latest}T00:00:00Z`).toISOString());
}
const latestCompare = [...compareLastmod.values()].sort().at(-1);
if (latestCompare) compareLastmod.set(`${SITE}/compare/`, latestCompare);
// /changes/ stays at the build date until a real change record is published.
const buildDate = new Date().toISOString();
const lastmodFor = (url) => toolLastmod.get(url) ?? guideLastmod.get(url) ?? categoryLastmod.get(url) ?? compareLastmod.get(url) ?? buildDate;

export default defineConfig({
  output: "static",
  site: SITE,
  trailingSlash: "always",
  vite: { plugins: [catalogCountsPlugin(), twoTierPlugin()] },
  integrations: [twoTierGuard, pageMarkdown(), productRedirects(), csp(), toolSeoCheck(), sitemap({
      filter: (page) => !noindexUrls.has(page),
      serialize: (item) => ({ ...item, lastmod: lastmodFor(item.url) }),
    })],
});

// SEO/AEO upgrades (10 Dec 2026): one source of truth for catalogue counts,
// llms.txt framing, site-wide Organization/WebSite
// JSON-LD, Dataset JSON-LD, and the answer-first tool page template.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { BADGE_LABEL, tokensFrom } from "../integrations/catalog-counts-core.mjs";
import { runAstroBuild, toFileUrl } from "./_helpers.mjs";

const FRONTEND = fileURLToPath(new URL("..", import.meta.url));
const tools = JSON.parse(readFileSync(join(FRONTEND, "data/tools.json"), "utf8"));
const TOKENS = tokensFrom(tools);
const VERDICTS = JSON.parse(execFileSync(process.execPath, ["--experimental-strip-types", "--no-warnings", "--input-type=module", "-e",
  `const m = await import(${JSON.stringify(toFileUrl(join(FRONTEND, "src/verdicts.ts")))}); console.log(JSON.stringify(m.VERDICTS));`], { encoding: "utf8" }));
// The only tool allowed past 60 words. VEED's answer line is a steward-approved
// override (toolOverrides.ts) that is 56 words on its own, so with "Last
// checked: <date>. Source: veed.io." the BLUF reaches 63. Every other tool,
// including any new one, must stay within 40-60 words.
const BLUF_OVER_60_ALLOWED = "veed.io";

let dist;
const read = (p) => readFileSync(join(dist, p), "utf8");
const decode = (s) => s.replace(/&#39;|&#x27;/g, "'").replace(/&quot;|&#34;/g, '"').replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">");
const text = (h) => decode(h.replace(/<[^>]+>/g, "")).replace(/\s+/g, " ").trim();
const words = (s) => s.split(/\s+/).filter((w) => /[A-Za-z0-9]/.test(w)).length;
const ld = (h) => [...h.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].flatMap((m) => [JSON.parse(m[1])].flat());

before(() => {
  dist = mkdtempSync(join(tmpdir(), "pp-seo-aeo-"));
  const env = { ...process.env }; delete env.PUBLIC_CF_BEACON_TOKEN;
  runAstroBuild(dist, { cwd: FRONTEND, env, stdio: "pipe" });
});
after(() => dist && rmSync(dist, { recursive: true, force: true }));

test("badge labels in the count tokens match VERDICTS", () => {
  for (const v of VERDICTS) assert.equal(BADGE_LABEL[v.status], v.label, v.status);
});

test("no-opt-out guide: count, list and table come from the catalogue", () => {
  const nc = tools.filter((t) => t.compliance_status === "not_compliant");
  const md = read("guides/ai-tools-that-train-on-your-data-no-opt-out.md");
  const html = read("guides/ai-tools-that-train-on-your-data-no-opt-out/index.html");
  for (const doc of [md, html]) assert.doesNotMatch(doc, /\{\{[A-Za-z0-9_]+\}\}/);
  assert.ok(md.includes(`rates ${nc.length} of ${TOKENS.RATED_COUNT} AI tools`));
  const rows = md.split("\n").filter((l) => /^\| \[[^\]]+\]\(https:\/\/getpolicypeek\.com\/tools\//.test(l));
  assert.deepEqual(rows.map((r) => r.match(/\/tools\/([^/]+)\//)[1]).sort(), nc.map((t) => t.domain).sort());
  for (const t of nc) assert.ok(html.includes(`href="https://getpolicypeek.com/tools/${t.domain}/"`), t.domain);
  assert.match(html, /<meta name="description" content="14 AI tools|<meta name="description" content="\d+ AI tools/);
  assert.ok(html.includes(`content="${nc.length} AI tools whose own policies`));
});

test("homepage, /tools/ and llms.txt agree on the rated count", () => {
  const rated = TOKENS.RATED_COUNT;
  assert.ok(read("index.html").includes(`Browse all ${rated} rated AI tools`));
  assert.ok(text(read("tools/index.html")).includes(`${rated} AI tools rated, plus`));
  assert.ok(read("llms.txt").includes(`Current counts: ${rated} AI tools rated (`));
});

test("every page: Organization + WebSite JSON-LD with the disambiguating name, and an apex canonical", () => {
  for (const p of ["index.html", "data/index.html", "tools/openai.com/index.html", "guides/which-ai-coding-tools-train-on-your-code/index.html", "questions/does-claude-train-on-your-data/index.html"]) {
    const h = read(p);
    const blocks = ld(h);
    const org = blocks.find((b) => b["@type"] === "Organization" && b["@id"] === "https://getpolicypeek.com/#organization");
    const site = blocks.find((b) => b["@type"] === "WebSite");
    assert.ok(org && site, p);
    assert.equal(org.name, "PolicyPeek");
    assert.equal(org.alternateName, "PolicyPeek: AI Privacy Policy Checker");
    assert.equal(org.url, "https://getpolicypeek.com");
    assert.match(org.description, /AI privacy policy checker/);
    assert.match(h, /<link rel="canonical" href="https:\/\/getpolicypeek\.com\//, p);
    assert.doesNotMatch(h, /<link rel="canonical" href="https:\/\/www\./, p);
  }
});

test("/data/: Dataset JSON-LD with both files, CC BY 4.0, version and dateModified", () => {
  const d = ld(read("data/index.html")).find((b) => b["@type"] === "Dataset");
  assert.equal(d.license, "https://creativecommons.org/licenses/by/4.0/");
  assert.match(d.version, /^\d{4}-\d{2}-\d{2}$/);
  assert.equal(d.dateModified, d.version);
  const urls = d.distribution.map((x) => x.contentUrl);
  assert.ok(urls.includes("https://getpolicypeek.com/data/policypeek.json") && urls.includes("https://getpolicypeek.com/data/policypeek.csv"));
});

test("tool pages: H1, 40-60 word BLUF with Last checked, summary table, verbatim clause, cite button", () => {
  for (const t of tools) {
    if (t.compliance_status === "not_ai_tool") continue;
    const h = read(`tools/${t.domain}/index.html`);
    const start = h.indexOf('<header class="detail-head"');
    const head = h.slice(start, h.indexOf("</header>", start));
    assert.equal(text(head.match(/<h1[^>]*>([\s\S]*?)<\/h1>/)[1]), `Does ${t.name} train on your data?`, t.domain);
    const bluf = text(head.match(/<p class="answer"[^>]*>([\s\S]*?)<\/p>/)[1]);
    if (t.domain === BLUF_OVER_60_ALLOWED) assert.ok(words(bluf) >= 40 && words(bluf) <= 65, `${t.domain}: ${words(bluf)} words`);
    else assert.ok(words(bluf) >= 40 && words(bluf) <= 60, `${t.domain}: ${words(bluf)} words: ${bluf}`);
    const d = new Date(t.last_checked_at).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
    assert.ok(bluf.includes(`Last checked: ${d}.`), t.domain);
    const table = head.match(/<table class="verdict-summary"[\s\S]*?<\/table>/)?.[0];
    assert.ok(table, `${t.domain}: summary table`);
    const rows = [...table.matchAll(/<th scope="row"[^>]*>([^<]*)<\/th>\s*<td[^>]*>([\s\S]*?)<\/td>/g)].map((m) => [m[1], text(m[2])]);
    assert.deepEqual(rows.map((r) => r[0]), ["Verdict", "Trains by default?", "Opt-out available?", "Source policy", "Last checked"], t.domain);
    assert.equal(rows[0][1], BADGE_LABEL[t.compliance_status], t.domain);
    assert.equal(rows[4][1], d, t.domain);
    if (t.summary && t.summary.trim()) {
      const fig = head.match(/<figure class="clause"[\s\S]*?<\/figure>/)?.[0];
      if (fig) {
        const src = t.source_urls.find((u) => /^https?:/.test(u));
        assert.ok(fig.includes(`href="${new URL(src).href.replaceAll("&", "&amp;")}"`), `${t.domain}: clause links the policy`);
        for (const p of fig.matchAll(/<blockquote[^>]*>[\s\S]*?<\/blockquote>/g)) for (const q of p[0].matchAll(/<p[^>]*>([\s\S]*?)<\/p>/g)) assert.ok(t.summary.includes(decode(q[1])), t.domain);
      }
    }
    const cite = head.match(/<button type="button" class="cite" data-cite="([^"]+)"/)?.[1];
    assert.equal(decode(cite ?? ""), `PolicyPeek, ${t.name} card, checked ${d}, https://getpolicypeek.com/tools/${t.domain}/`, t.domain);
  }
});

test("FAQPage covers 'Does X train on your data?' and 'How do I opt out of X AI training?' (tool page, or its /questions/ page)", () => {
  const qaSlugs = new Map();
  for (const m of read("llms.txt").matchAll(/tools\/([^ ]+)\.md\): [^\n]*By plan: https:\/\/getpolicypeek\.com\/questions\/([^/]+)\//g)) qaSlugs.set(m[1], m[2]);
  for (const t of tools) {
    if (t.compliance_status === "not_ai_tool") continue;
    const page = qaSlugs.has(t.domain) ? `questions/${qaSlugs.get(t.domain)}/index.html` : `tools/${t.domain}/index.html`;
    const faq = ld(read(page)).find((b) => b["@type"] === "FAQPage");
    assert.ok(faq, `${t.domain}: FAQPage on ${page}`);
    const names = faq.mainEntity.map((q) => q.name);
    assert.ok(names.includes(`Does ${t.name} train on your data?`), `${t.domain}: ${names}`);
    const opt = /\bAI$/.test(t.name) ? `How do I opt out of ${t.name} training?` : `How do I opt out of ${t.name} AI training?`;
    assert.ok(names.includes(opt) || names.includes(`How do I opt out of ${t.name} AI training?`), `${t.domain}: ${names}`);
  }
});

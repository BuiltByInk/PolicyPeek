// Comparison pages (/compare/<slug>/, 10 Dec 2026). Every fact must come from
// the catalog data, quotes must be word for word, and the pages must be
// reachable from tool pages, llms.txt and the sitemap. Builds its own dist.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, readdirSync, statSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { runAstroBuild, toFileUrl } from "./_helpers.mjs";

const FRONTEND = fileURLToPath(new URL("..", import.meta.url));
const json = (p) => JSON.parse(readFileSync(join(FRONTEND, p), "utf8"));
const tools = json("data/tools.json");
const evidence = json("data/policy-facts-evidence.json");
const { comparisons } = json("data/comparisons.json");
const { VERDICTS } = JSON.parse(execFileSync(process.execPath, ["--experimental-strip-types", "--no-warnings", "--input-type=module", "-e",
  `const m = await import(${JSON.stringify(toFileUrl(join(FRONTEND, "src/verdicts.ts")))}); console.log(JSON.stringify({ VERDICTS: m.VERDICTS }));`], { encoding: "utf8" }));
const label = (s) => VERDICTS.find((v) => v.status === s).label;
const tool = (d) => tools.find((t) => t.domain === d);
const day = (iso) => new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
const decode = (s) => s.replace(/&amp;/g, "&").replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, "<").replace(/&gt;/g, ">");
const text = (h) => decode(h.replace(/<script[\s\S]*?<\/script>/g, "").replace(/<style[\s\S]*?<\/style>/g, "").replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ");
const norm = (s) => s.replace(/\s+/g, " ").trim();

let dist;
const read = (p) => readFileSync(join(dist, p), "utf8");
before(() => {
  dist = mkdtempSync(join(tmpdir(), "pp-compare-test-"));
  const env = { ...process.env };
  delete env.PUBLIC_CF_BEACON_TOKEN;
  runAstroBuild(dist, { cwd: FRONTEND, env, stdio: "pipe" });
});
after(() => dist && rmSync(dist, { recursive: true, force: true }));

test("config: 55 pairs, unique slugs, every domain is a rated tool with policy facts, intros carry no verdict words", () => {
  assert.equal(comparisons.length, 55);
  assert.equal(new Set(comparisons.map((c) => c.slug)).size, 55);
  // One page per pair, whichever way round it is written.
  assert.equal(new Set(comparisons.map((c) => [c.a, c.b].sort().join(" "))).size, 55);
  // windsurf-vs-cursor was taken out of the first release (12 Dec 2026) while the Cursor card was reviewed. The
  // review ended with Policy unclear, and the pair came back as cursor-vs-windsurf (29 Dec 2026).
  assert.ok(!comparisons.some((c) => c.slug === "windsurf-vs-cursor"));
  for (const c of comparisons) {
    for (const d of [c.a, c.b]) {
      const t = tool(d);
      assert.ok(t, `${c.slug}: ${d} in catalog`);
      assert.notEqual(t.compliance_status, "not_ai_tool", d);
      assert.ok(t.policy_facts, `${d} has policy facts (so it is in /data/policypeek.json)`);
    }
    assert.doesNotMatch(c.intro, /\bcompliant\b|doesn't train|no opt-out|policy unclear|—/i, `${c.slug} intro`);
  }
});

test("each page: one H1 in the required form, a 40-60 word verdict with both check dates, title <= 60 chars", () => {
  for (const c of comparisons) {
    const h = read(`compare/${c.slug}/index.html`);
    const h1s = [...h.matchAll(/<h1[^>]*>([\s\S]*?)<\/h1>/g)].map((m) => decode(m[1]));
    assert.equal(h1s.length, 1, c.slug);
    assert.match(h1s[0], /^.+ vs\. .+: Which Trains on Your Data\?$/, c.slug);
    const bluf = decode(h.match(/<p class="bluf"[^>]*>([\s\S]*?)<\/p>/)[1]);
    const words = bluf.split(/\s+/).filter(Boolean).length;
    assert.ok(words >= 40 && words <= 60, `${c.slug}: ${words} words`);
    for (const d of [c.a, c.b]) assert.ok(bluf.includes(day(tool(d).last_checked_at)), `${c.slug}: ${d} date in verdict`);
    assert.ok(bluf.startsWith("Last checked") === false && /Last checked:/.test(bluf), c.slug);
    const title = decode(h.match(/<title>([^<]*)<\/title>/)[1]);
    assert.ok(title.length <= 60, `${c.slug}: title ${title.length} chars`);
    assert.doesNotMatch(text(h.match(/<main[\s\S]*<\/main>/)[0]), /\bcompliant\b/i, c.slug);
  }
});

test("table: badge, training, opt-out, source link and last-checked come from the data", () => {
  for (const c of comparisons) {
    const h = read(`compare/${c.slug}/index.html`);
    const table = h.match(/<table[\s\S]*?<\/table>/)[0];
    for (const row of ["Verdict", "Trains on your data by default?", "Opt-out available?", "Source policy", "Last checked"]) assert.ok(text(table).includes(row), `${c.slug}: ${row}`);
    for (const d of [c.a, c.b]) {
      const t = tool(d);
      assert.ok(text(table).includes(label(t.compliance_status)), `${c.slug}: ${d} badge`);
      assert.ok(decode(table).includes(`href="${t.policy_facts.source_url}"`), `${c.slug}: ${d} source link`);
      assert.ok(table.includes(`datetime="${t.last_checked_at.slice(0, 10)}"`), `${c.slug}: ${d} date`);
      assert.ok(table.includes(`href="/tools/${d}/"`), `${c.slug}: ${d} card link`);
    }
  }
});

test("quotes are word for word from the stored policy wording or evidence, and link to an http(s) source", () => {
  for (const c of comparisons) {
    const h = read(`compare/${c.slug}/index.html`);
    const blocks = [...h.matchAll(/<blockquote cite="([^"]+)"[^>]*>\s*<p[^>]*>([\s\S]*?)<\/p>/g)];
    for (const d of [c.a, c.b]) {
      const t = tool(d);
      if (t.compliance_status === "shared_domain_unverified") continue;
      const ev = Object.values(evidence[d] ?? {}).map((e) => e.quote).filter(Boolean);
      const pool = [t.summary ?? "", ...ev].map(norm);
      const mine = blocks.filter(([, , q]) => pool.some((p) => p.includes(norm(decode(q)))));
      // An unclear policy has no clause that answers the question: the card's explanation is shown whole, never a piece of it.
      if (t.compliance_status === "unrated") {
        assert.equal(mine.length, 0, `${c.slug}: ${d} has no lifted quote`);
        assert.ok(norm(text(h)).includes(norm(t.summary)), `${c.slug}: ${d} explanation`);
        assert.ok(norm(read(`compare/${c.slug}.md`)).includes(norm(t.summary)), `${c.slug}.md: ${d} explanation`);
        for (const u of t.source_urls) assert.ok(decode(h).includes(`href="${u}"`), `${c.slug}: ${d} ${u}`);
        continue;
      }
      assert.ok(mine.length >= 1, `${c.slug}: ${d} has a quote`);
      assert.doesNotMatch(h, /No clause to quote\./, c.slug);
    }
    for (const [, url, q] of blocks) {
      assert.match(url, /^https?:\/\//, c.slug);
      const all = [c.a, c.b].flatMap((d) => [tool(d).summary ?? "", ...Object.values(evidence[d] ?? {}).map((e) => e.quote ?? "")]).map(norm);
      assert.ok(all.some((p) => p.includes(norm(decode(q)))), `${c.slug}: quote not found verbatim: ${decode(q).slice(0, 60)}`);
    }
  }
});

// Mid-sentence fragments read as the opposite of what the vendor says (the
// Fireflies ZDR clause, 10 Dec 2026, read as if it trains). A blockquote may not
// open with an ellipsis followed by a lower-case word or a list marker, and may
// not open with a bare list marker such as "(3)" either.
export const FRAGMENT = /^\s*(?:(?:\.\.\.|…)\s*(?:[a-z]|\(\s*(?:\d+|[a-z]{1,4})\s*\)|\d+[.)])|\(\s*(?:\d+|[ivx]{1,4}|[a-z])\s*\)|\d+[.)]\s)/;

test("fragment rule: catches ellipsis + lower case and list markers, allows normal sentences", () => {
  for (const bad of ["...or (3) used for training", "…used for training", "... (3) used for training", "...(iv) stored", "(3) used for training internal or external AI models.", "2) accessed by any vendor"]) assert.match(bad, FRAGMENT, bad);
  for (const ok of ["We do not use personal information for AI model training.", "Tabnine does not train on your code.", "...We may use Content", "(Free, Plus, Pro) users"]) assert.doesNotMatch(ok, FRAGMENT, ok);
});

test("no blockquote on a /compare/ page (HTML or .md) starts mid-sentence", () => {
  for (const c of comparisons) {
    const h = read(`compare/${c.slug}/index.html`);
    for (const [, , q] of h.matchAll(/<blockquote cite="([^"]+)"[^>]*>\s*<p[^>]*>([\s\S]*?)<\/p>/g)) assert.doesNotMatch(decode(q), FRAGMENT, `${c.slug}: ${decode(q).slice(0, 60)}`);
    for (const [, q] of read(`compare/${c.slug}.md`).matchAll(/^> (?!Source: )(.+)$/gm)) assert.doesNotMatch(q, FRAGMENT, `${c.slug}.md: ${q.slice(0, 60)}`);
  }
  // The Fireflies quote must show the negation itself.
  const ff = read("compare/otter-vs-fireflies/index.html");
  assert.match(decode(ff), /<blockquote cite="https:\/\/fireflies\.ai\/privacy-policy"[^>]*>\s*<p[^>]*>We do not use personal information for AI model training/);
});

test("FAQPage JSON-LD has the three required questions, and each is visible on the page", () => {
  for (const c of comparisons) {
    const h = read(`compare/${c.slug}/index.html`);
    const ld = [...h.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].flatMap((m) => [].concat(JSON.parse(m[1])));
    const faq = ld.find((x) => x["@type"] === "FAQPage");
    assert.ok(faq, c.slug);
    const qs = faq.mainEntity.map((q) => q.name);
    assert.equal(qs.length, 3, c.slug);
    assert.match(qs[0], /^Does .+ or .+ train on your data\?$/);
    assert.match(qs[1], /^Which is more private: .+ or .+\?$/);
    assert.match(qs[2], /^Can you opt out of AI training in .+ and .+\?$/);
    for (const q of faq.mainEntity) {
      assert.ok(text(h).includes(q.name), `${c.slug}: question visible`);
      assert.ok(text(h).includes(q.acceptedAnswer.text), `${c.slug}: answer visible`);
    }
  }
});

test("Markdown twin exists with the H1, the table and every quote", () => {
  for (const c of comparisons) {
    const md = read(`compare/${c.slug}.md`);
    const h = read(`compare/${c.slug}/index.html`);
    const h1 = decode(h.match(/<h1[^>]*>([\s\S]*?)<\/h1>/)[1]);
    assert.ok(md.includes(`\n# ${h1}\n`), c.slug);
    assert.match(md, /\n\| PolicyPeek badge \|/, c.slug);
    for (const [, , q] of h.matchAll(/<blockquote cite="([^"]+)"[^>]*>\s*<p[^>]*>([\s\S]*?)<\/p>/g)) assert.ok(md.includes(`> ${decode(q)}`), `${c.slug}: quote in .md`);
    assert.ok(h.includes(`rel="alternate" type="text/markdown" href="https://getpolicypeek.com/compare/${c.slug}.md"`), c.slug);
  }
});

test("tool pages link to every comparison that features them, and only those", () => {
  const featured = new Map();
  for (const c of comparisons) for (const d of [c.a, c.b]) featured.set(d, [...(featured.get(d) ?? []), c.slug]);
  for (const t of tools) {
    const h = read(`tools/${t.domain}/index.html`);
    const sec = h.match(/<section class="compare-for"[\s\S]*?<\/section>/)?.[0];
    const want = featured.get(t.domain) ?? [];
    if (!want.length) { assert.equal(sec, undefined, t.domain); continue; }
    assert.ok(sec, `${t.domain} has a Compare section`);
    for (const s of want) assert.ok(sec.includes(`href="/compare/${s}/"`), `${t.domain} -> ${s}`);
  }
  // openai.com is in four pairs (chatgpt-vs-perplexity, chatgpt-vs-gemini, chatgpt-vs-claude, openai-vs-deepseek).
  assert.equal((featured.get("openai.com") ?? []).length, 4);
});

test("discovery: /compare/ index, llms.txt ## Comparisons with dates, llms-full, sitemap", () => {
  const idx = read("compare/index.html");
  for (const c of comparisons) assert.ok(idx.includes(`href="/compare/${c.slug}/"`), c.slug);
  const llms = read("llms.txt");
  const sec = llms.split("\n## Comparisons\n")[1].split("\n## ")[0];
  for (const c of comparisons) {
    const line = sec.split("\n").find((l) => l.includes(`(https://getpolicypeek.com/compare/${c.slug}.md)`));
    assert.ok(line, c.slug);
    for (const d of [c.a, c.b]) assert.ok(line.includes(`checked ${day(tool(d).last_checked_at)}`), `${c.slug}: ${d} date in llms.txt`);
  }
  const full = read("llms-full.txt");
  for (const c of comparisons) assert.ok(full.includes(`Source: https://getpolicypeek.com/compare/${c.slug}/`), c.slug);
  const sitemap = read("sitemap-0.xml");
  assert.ok(sitemap.includes("<loc>https://getpolicypeek.com/compare/</loc>"));
  for (const c of comparisons) assert.match(sitemap, new RegExp(`<loc>https://getpolicypeek.com/compare/${c.slug}/</loc><lastmod>\\d{4}-\\d{2}-\\d{2}T`), c.slug);
});

test("no broken internal links on comparison pages, the index, or tool pages that link to them", () => {
  const exists = (href) => {
    const p = href.split("#")[0].split("?")[0];
    if (!p || p === "/") return true;
    const f = join(dist, decodeURIComponent(p));
    return p.endsWith("/") ? existsSync(join(f, "index.html")) : existsSync(f) && statSync(f).isFile();
  };
  const pages = ["compare/index.html", ...comparisons.map((c) => `compare/${c.slug}/index.html`),
    ...[...new Set(comparisons.flatMap((c) => [c.a, c.b]))].map((d) => `tools/${d}/index.html`)];
  for (const p of pages) {
    for (const [, href] of read(p).matchAll(/href="(\/[^"]*)"/g)) assert.ok(exists(href), `${p}: ${href}`);
  }
  for (const c of comparisons) {
    for (const [, url] of read(`compare/${c.slug}.md`).matchAll(/\]\((https:\/\/getpolicypeek\.com[^)]*)\)/g)) assert.ok(exists(url.replace("https://getpolicypeek.com", "")), `${c.slug}.md: ${url}`);
  }
  assert.ok(readdirSync(join(dist, "compare")).length >= 19);
  assert.ok(!existsSync(join(dist, "compare/windsurf-vs-cursor")) && !existsSync(join(dist, "compare/windsurf-vs-cursor.md")));
});

test("the 32 pairs added 29 Dec 2026 are all published", () => {
  const added = `cursor-vs-github-copilot cursor-vs-windsurf cursor-vs-claude openai-vs-deepseek claude-vs-gemini groq-vs-fireworks-ai
    deepgram-vs-assemblyai elevenlabs-vs-cartesia fathom-vs-otter fathom-vs-fireflies granola-vs-otter krisp-vs-otter linear-vs-asana
    notion-vs-coda figma-vs-framer canva-vs-figma supabase-vs-neon pinecone-vs-weaviate qdrant-vs-pinecone vercel-vs-netlify render-vs-fly-io
    sentry-vs-datadog posthog-vs-amplitude mixpanel-vs-amplitude intercom-vs-zendesk hubspot-vs-pipedrive klaviyo-vs-mailchimp
    docusign-vs-pandadoc deel-vs-rippling languagetool-vs-grammarly gamma-vs-beautiful-ai dify-vs-n8n`.split(/\s+/);
  assert.equal(added.length, 32);
  for (const slug of added) assert.ok(existsSync(join(dist, `compare/${slug}/index.html`)), slug);
});

test("meta descriptions are 160 characters or fewer and end as a whole sentence", () => {
  const seen = new Set();
  for (const c of comparisons) {
    const d = decode(read(`compare/${c.slug}/index.html`).match(/<meta name="description" content="([^"]*)"/)[1]);
    assert.ok(d.length <= 160 && d.endsWith("."), `${c.slug}: ${d.length} ${d}`);
    assert.ok(!seen.has(d), `${c.slug}: same description as another page`);
    seen.add(d);
  }
});

test("an unclear default isn't called an unclear opt-out", () => {
  // Applies to an unrated card with a recorded opt-out. Cursor was one until 30 Dec 2026.
  const unclearDefault = (d) => { const t = tools.find((x) => x.domain === d); return t.compliance_status === "unrated" && t.opt_out_available === true; };
  for (const c of comparisons.filter((x) => unclearDefault(x.a) || unclearDefault(x.b))) {
    assert.match(text(read(`compare/${c.slug}/index.html`)), /Yes, but the policy doesn't clearly say what the default is/, c.slug);
  }
  const cursor = text(read("compare/cursor-vs-claude/index.html"));
  assert.doesNotMatch(cursor, /doesn't clearly say what the default is/);
  assert.match(cursor, /Not needed: doesn't train by default/);
});

test("each page links to at most 12 other comparisons, those sharing a tool first", () => {
  for (const c of comparisons) {
    const more = read(`compare/${c.slug}/index.html`).match(/<section class="more"[\s\S]*?<\/section>/)[0];
    const slugs = [...more.matchAll(/href="\/compare\/([a-z0-9-]+)\/"/g)].map((m) => m[1]);
    assert.ok(slugs.length > 0 && slugs.length <= 12 && !slugs.includes(c.slug), c.slug);
    const shares = slugs.map((s) => comparisons.find((x) => x.slug === s)).map((x) => [x.a, x.b].some((d) => d === c.a || d === c.b));
    assert.deepEqual(shares, [...shares].sort((x, y) => y - x), c.slug);
  }
});

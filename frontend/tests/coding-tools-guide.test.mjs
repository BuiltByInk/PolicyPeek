// /guides/which-ai-coding-tools-train-on-your-code/ (1 Dec 2026): routing,
// title, exact answer paragraph, headline counts against tools.json (these
// fail if a coding tool's verdict changes, so the answer can't go stale
// silently), table rows vs catalog, .md + .csv twins, JSON-LD, llms.txt,
// sitemap, and the 301 from the retired coding-assistants guide (merged 10 Dec 2026).
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, existsSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { runAstroBuild } from "./_helpers.mjs";

const FRONTEND = fileURLToPath(new URL("..", import.meta.url));
const SLUG = "which-ai-coding-tools-train-on-your-code";
const URL_ = `https://getpolicypeek.com/guides/${SLUG}/`;
const SRC = readFileSync(join(FRONTEND, `src/guides/${SLUG}.md`), "utf8").replace(/\r\n/g, "\n");
const tools = JSON.parse(readFileSync(join(FRONTEND, "data/tools.json"), "utf8"));
const DATELINE = "Published 1 December 2026 · Sources checked 27 December 2026";
const ANSWER =
  "Of the 22 AI coding tools PolicyPeek tracks, four train on your code with no opt-out on the rated plan (Windsurf Free, Devin Free, Base44 and Replit Free), six train by default with an opt-out, and seven (Tabnine, Sourcegraph Cody, Abacus.AI, Retool AI, Augment Code, Supabase and Graphite) say they don't. Four are unclear, including Cursor; Amazon Q Developer has a company-wide policy.";

// The coding category's domain list, read from src/categories.ts.
const catSrc = readFileSync(join(FRONTEND, "src/categories.ts"), "utf8");
const CODING = [...catSrc.split('slug: "coding"')[1].split("domains: [")[1].split("]")[0].matchAll(/"([^"]+)"/g)].map((m) => m[1]);

const EXPECTED = {
  not_compliant: ["windsurf.com", "cognition.ai", "base44.com", "replit.com"],
  compliant_with_caveats: ["github.com", "jetbrains.com", "lovable.dev", "bolt.new", "v0.app", "greptile.com"],
  compliant: ["tabnine.com", "sourcegraph.com", "abacus.ai", "retool.com", "augmentcode.com", "supabase.com", "graphite.com"],
  unrated: ["cursor.com", "coderabbit.ai", "qodo.ai", "continue.dev"], // Cursor: Policy unclear from 15 Dec 2026
  shared_domain_unverified: ["amazon.com"],
};

let dir;
const read = (p) => readFileSync(join(dir, p), "utf8");
const decode = (s) => s.replace(/&#39;|&#x27;|&rsquo;|’/g, "'").replace(/&quot;|&#34;/g, '"').replace(/&amp;/g, "&").replace(/<[^>]+>/g, "");

before(() => {
  dir = mkdtempSync(join(tmpdir(), "pp-coding-guide-"));
  const env = { ...process.env };
  delete env.PUBLIC_CF_BEACON_TOKEN;
  runAstroBuild(dir, { cwd: FRONTEND, env, stdio: "pipe" });
});
after(() => dir && rmSync(dir, { recursive: true, force: true }));

test("headline counts match tools.json for the 22 coding-category tools", () => {
  assert.equal(CODING.length, 22);
  const byStatus = {};
  for (const d of CODING) {
    const t = tools.find((x) => x.domain === d);
    assert.ok(t, `${d} is in tools.json`);
    (byStatus[t.compliance_status] ??= []).push(d);
  }
  for (const [status, domains] of Object.entries(EXPECTED)) {
    assert.deepEqual([...(byStatus[status] ?? [])].sort(), [...domains].sort(), status);
  }
  assert.equal(Object.values(byStatus).flat().length, 22);
  assert.equal(tools.find((t) => t.domain === "windsurf.com").policy_facts.opt_out_available_on, "paid");
});

test("route, title, dateline and exact first paragraph", () => {
  const h = read(`guides/${SLUG}/index.html`);
  assert.match(h, new RegExp(`<link rel="canonical" href="${URL_.replace(/\./g, "\\.")}">`));
  assert.equal((h.match(/<h1[\s>]/g) || []).length, 1);
  assert.match(decode(h.match(/<h1[^>]*>([\s\S]*?)<\/h1>/)[1]), /^Which AI coding tools train on your code\?$/);
  assert.match(h, /<title>Which AI Coding Tools Train on Your Code\? · PolicyPeek<\/title>/);
  // Markdown source: H1, dateline, then the answer, word for word; dateline again at the end.
  const lines = SRC.split("\n").filter((l) => l.trim());
  assert.equal(lines[0], "# Which AI coding tools train on your code?");
  assert.equal(lines[1], `*${DATELINE}*`);
  assert.equal(lines[2], ANSWER);
  assert.equal(lines.at(-1), `*${DATELINE}*`);
  assert.equal(ANSWER.split(/\s+/).filter((w) => /[a-z0-9]/i.test(w)).length, 63);
  // HTML: first body paragraph after the dateline is the answer (smart quotes normalised).
  const article = h.slice(h.indexOf('<article class="guide"'));
  const paras = [...article.matchAll(/<p[^>]*>([\s\S]*?)<\/p>/g)].map((m) => decode(m[1]).trim()).filter((p) => !p.startsWith("By PolicyPeek"));
  assert.equal(paras[0], DATELINE);
  assert.equal(paras[1], ANSWER);
  assert.ok(paras.filter((p) => p === DATELINE).length === 2, "dateline under the title and at the end");
});

test("table: exactly the 22 coding tools, catalog badge and last-checked date on every row", () => {
  const rows = SRC.split("\n").filter((l) => /^\| \[[^\]]+\]\(https:\/\/getpolicypeek\.com\/tools\//.test(l));
  assert.equal(rows.length, 22);
  const label = {
    not_compliant: "Trains on your data, no opt-out",
    compliant_with_caveats: "Trains by default, you can opt out",
    compliant: "Doesn't train on your data",
    unrated: "Policy unclear",
    shared_domain_unverified: "Company-wide policy",
  };
  const seen = [];
  for (const r of rows) {
    const cells = r.slice(1, -1).split(" | ").map((c) => c.trim());
    assert.equal(cells.length, 6, r);
    const domain = cells[0].match(/\/tools\/([^/]+)\//)[1];
    seen.push(domain);
    const t = tools.find((x) => x.domain === domain);
    assert.equal(cells[1], `**${label[t.compliance_status]}**`, domain);
    assert.ok(cells[5].startsWith(t.last_checked_at.slice(0, 10)), `${domain}: last checked ${cells[5]} vs ${t.last_checked_at}`);
  }
  assert.deepEqual([...seen].sort(), [...CODING].sort());
  // v0 and Amazon Q link to their catalog keys.
  assert.ok(SRC.includes("[v0](https://getpolicypeek.com/tools/v0.app/)"));
  assert.ok(SRC.includes("[Amazon Q Developer](https://getpolicypeek.com/tools/amazon.com/)"));
  // Bolt.new: card date plus dataset date.
  assert.ok(SRC.includes("2026-10-28 (dataset 2026-09-06)"));
  // Nothing outside the coding category.
  for (const other of ["microsoft.com", "claude.com", "openai.com"]) assert.ok(!SRC.includes(`/tools/${other}/`), other);
});

test("Windsurf shows 'Trains on your data, no opt-out' in the HTML table", () => {
  const h = read(`guides/${SLUG}/index.html`);
  const row = h.match(/<tr>\s*<td><a href="https:\/\/getpolicypeek\.com\/tools\/windsurf\.com\/">[\s\S]*?<\/tr>/)?.[0];
  assert.ok(row, "Windsurf row");
  assert.match(row, /<strong>Trains on your data, no opt-out<\/strong>/);
});

test("Markdown and CSV copies are served", () => {
  const md = read(`guides/${SLUG}.md`).replace(/\r\n/g, "\n");
  assert.ok(md.startsWith("# Which AI coding tools train on your code?\n"));
  assert.ok(md.includes(ANSWER));
  assert.ok(existsSync(join(dir, `guides/${SLUG}.csv`)));
  const csv = read(`guides/${SLUG}.csv`).trim().split("\r\n");
  assert.equal(csv[0], "Tool,domain,tool_page,Verdict,Trains by default?,Opt-out (and where),Plans that differ,Last checked");
  assert.equal(csv.length, 23);
  const windsurf = csv.find((l) => l.includes(",windsurf.com,"));
  assert.match(windsurf, /,Trains on your data\, no opt-out,|,"Trains on your data, no opt-out",/);
  assert.doesNotMatch(csv.join("\n"), /\*\*|\]\(/);
  // Only the guide with a csvTable gets a CSV.
  assert.ok(!existsSync(join(dir, "guides/do-ai-coding-assistants-train-on-your-code.csv")));
  assert.ok(SRC.includes(`(https://getpolicypeek.com/guides/${SLUG}.csv)`));
});

test("JSON-LD: Article (1 Dec 2026) and FAQPage matching the visible FAQ", () => {
  const h = read(`guides/${SLUG}/index.html`);
  const ld = [...h.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].flatMap((m) => [JSON.parse(m[1])].flat());
  const article = ld.find((x) => x["@type"] === "Article");
  assert.equal(article.datePublished, "2026-12-01");
  assert.equal(article.dateModified, "2026-12-29"); // Greptile and Graphite added, 29 Dec 2026
  assert.equal(article.mainEntityOfPage, URL_);
  const faq = ld.find((x) => x["@type"] === "FAQPage");
  assert.deepEqual(faq.mainEntity.map((q) => q.name), [
    "Which AI coding tools train on your code?",
    "Does Cursor train on my code?",
    "Does GitHub Copilot train on my code?",
    "Does Windsurf train on my code?",
    "Does Tabnine train on my code?",
    "Does Base44 train on my app data?",
    "Does Lovable train on my projects?",
    "Does Bolt.new train on UK users' code?",
    "Which AI coding tools don't train on your code?",
    "How do I stop an AI coding tool training on my code?",
  ]);
});

test("guides index, sitemap, llms.txt and the dataset's JSON-LD", () => {
  assert.ok(read("guides/index.html").includes(`href="/guides/${SLUG}/"`));
  assert.ok(read("sitemap-0.xml").includes(`<loc>${URL_}</loc><lastmod>2026-12-29T00:00:00.000Z</lastmod>`));
  assert.match(read("llms.txt"), new RegExp(`- \\[Which AI coding tools train on your code\\?\\]\\(https://getpolicypeek\\.com/guides/${SLUG}\\.md\\): `));
  const data = read("data/index.html");
  assert.match(data, /"@type":"Dataset"/);
});

test("retired coding-assistants guide: gone from the build, 301 to this guide, no links left", () => {
  const OLD = "do-ai-coding-assistants-train-on-your-code";
  assert.ok(!existsSync(join(FRONTEND, `src/guides/${OLD}.md`)));
  assert.ok(!existsSync(join(dir, `guides/${OLD}/index.html`)));
  const r = readFileSync(join(FRONTEND, "public/_redirects"), "utf8");
  assert.match(r, new RegExp(`^/guides/${OLD}/ /guides/${SLUG}/ 301$`, "m"));
  assert.match(r, new RegExp(`^/guides/${OLD} /guides/${SLUG}/ 301$`, "m"));
  assert.match(r, new RegExp(`^/guides/${OLD}\\.md /guides/${SLUG}\\.md 301$`, "m"));
  for (const p of ["llms.txt", "llms-full.txt", "sitemap-0.xml", "guides/index.html", `guides/${SLUG}/index.html`]) assert.ok(!read(p).includes(OLD), p);
});

test("no InkLLM or business CTAs", () => {
  assert.doesNotMatch(SRC, /inkllm|book a|consultation|gumroad|£/i);
});

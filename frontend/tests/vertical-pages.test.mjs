// The /for/<slug>/ pages: real catalog data only, no claim beyond what ships,
// working links, structured data, Markdown twins, and layout and contrast in a
// real browser. The browser part skips itself without Playwright.
import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { existsSync, mkdtempSync, readFileSync, rmSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { extname, join } from "node:path";
import { FRONTEND_DIR, runAstroBuild } from "./_helpers.mjs";
import { LIMITS, VERTICALS } from "../src/data/verticals.ts";
import { DEV_TOOLS_RELEASED } from "../src/devtools.ts";
import { evaluateContext } from "../../packages/core/src/index.ts";
import { snapshotTools } from "../../packages/cli/src/catalog.ts";

const require = createRequire(import.meta.url);
let chromium = null;
for (const name of ["playwright", "playwright-core"]) {
  try {
    chromium ??= require(name).chromium;
  } catch {
    /* skipped below */
  }
}
const skip = chromium ? false : "Playwright not found (set NODE_PATH to a directory that has it)";
const SITE = "https://getpolicypeek.com";
const LOCAL = "http://localhost:4999";
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".woff2": "font/woff2" };
const LABELS = {
  compliant: "Doesn't train on your data",
  compliant_with_caveats: "Trains by default, you can opt out",
  not_compliant: "Trains on your data, no opt-out",
  unrated: "Policy unclear",
  shared_domain_unverified: "Company-wide policy",
};
const tools = JSON.parse(readFileSync(join(FRONTEND_DIR, "data/tools.json"), "utf8"));
const tiers = new Map(snapshotTools().map((t) => [t.domain, t.tier_facts]));
const unesc = (s) => s.replace(/&quot;/g, '"').replace(/&#39;|&#x27;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");
const text = (html) => unesc(html.replace(/<(script|style)[\s\S]*?<\/\1>/g, " ").replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ").trim();

let outDir, browser, csp;
const read = (p) => readFileSync(join(outDir, p), "utf8");
const page = (v) => read(`for/${v.slug}/index.html`);
const main = (v) => page(v).match(/<main[\s\S]*<\/main>/)[0];
before(async () => {
  outDir = mkdtempSync(join(tmpdir(), "pp-for-"));
  runAstroBuild(outDir);
  csp = /Content-Security-Policy: (.+)/.exec(read("_headers"))[1];
  if (!skip) browser = await chromium.launch();
});
after(async () => {
  await browser?.close();
  if (outDir) rmSync(outDir, { recursive: true, force: true });
});

test("there are five pages, each in the sitemap and linked from every footer", () => {
  assert.deepEqual(VERTICALS.map((v) => v.slug), ["startups", "agencies", "fintech", "legal", "healthcare"]);
  const sitemap = read("sitemap-0.xml");
  for (const v of VERTICALS) {
    assert.ok(sitemap.includes(`<loc>${SITE}/for/${v.slug}/</loc>`), v.slug);
    for (const p of ["index.html", "tools/openai.com/index.html"]) {
      assert.ok(read(p).match(/<footer[\s\S]*<\/footer>/)[0].includes(`href="/for/${v.slug}/"`), `${p} -> ${v.slug}`);
    }
  }
});

test("title, description, canonical, h1 and calls to action", () => {
  for (const v of VERTICALS) {
    const h = page(v);
    const title = unesc(h.match(/<title>([^<]*)/)[1]);
    assert.ok(title.startsWith(v.h1) && title.length <= 60, title);
    assert.equal(unesc(h.match(/name="description" content="([^"]*)"/)[1]), v.description);
    assert.ok(v.description.length < 160, `${v.slug}: ${v.description.length}`);
    assert.ok(h.includes(`<link rel="canonical" href="${SITE}/for/${v.slug}/">`));
    assert.equal(text(h.match(/<h1[^>]*>([\s\S]*?)<\/h1>/)[1]), v.h1);
    assert.equal((h.match(/<h1/g) ?? []).length, 1);
    const hero = h.match(/<section class="hero"[\s\S]*?<\/section>/)[0];
    for (const href of ["/stack/", "/stack/#aup", "/pricing/"]) assert.ok(hero.includes(`href="${href}"`), `${v.slug} ${href}`);
  }
});

test("each page shows 6 to 8 catalog tools with today's verdict, plan checks and facts", () => {
  const word = {
    dpa_available: { yes: "Yes", no: "No", enterprise_only: "Enterprise plans only" },
    zero_data_retention: { yes: "Offered", no: "No", enterprise_only: "Enterprise plans only" },
  };
  for (const v of VERTICALS) {
    assert.ok(v.tools.length >= 6 && v.tools.length <= 8 && new Set(v.tools).size === v.tools.length, v.slug);
    const rows = [...page(v).matchAll(/<tr[^>]*data-domain="([^"]+)"[\s\S]*?<\/tr>/g)];
    assert.deepEqual(rows.map((r) => r[1]), v.tools);
    for (const [row, domain] of rows) {
      const tool = tools.find((t) => t.domain === domain);
      const cells = [...row.matchAll(/<td[\s\S]*?<\/td>/g)].map((m) => text(m[0]));
      assert.ok(text(row).startsWith(tool.name), domain);
      assert.ok(row.includes(`href="/tools/${domain}/"`), domain);
      assert.ok(cells[0].startsWith(LABELS[tool.compliance_status]), `${domain}: ${cells[0]}`);
      ["business_team", "api_sdk"].forEach((context, i) => {
        const ev = evaluateContext({ ...tool, tier_facts: tiers.get(domain) ?? {} }, context);
        const want = ev.tier_verified ? LABELS[ev.effective_status] : "Not checked separately";
        assert.ok(cells[1 + i].startsWith(want), `${domain} ${context}: ${cells[1 + i]}`);
        ["dpa_available", "zero_data_retention"].forEach((field, j) => {
          const value = ev.tier_verified && word[field][ev[field]];
          const plan = i ? "API" : "Business";
          if (value) assert.match(cells[3 + j], new RegExp(`${value} \\([^)]*${plan}`), `${domain} ${field}`);
          else assert.ok(!cells[3 + j].includes(plan), `${domain} ${field}: ${cells[3 + j]}`);
        });
      });
      for (const cell of cells.slice(3)) assert.ok(cell === "Not on file" || /\([^)]+\) \S+\.\S+/.test(cell), `${domain}: a fact without its source: ${cell}`);
    }
  }
});

// Zero retention often covers one product or needs an opt-out first.
test("every zero-retention answer comes with the vendor's own words", () => {
  for (const v of VERTICALS) {
    const h = main(v);
    const offered = [...h.matchAll(/<tr[^>]*data-domain="([^"]+)"[\s\S]*?<\/tr>/g)]
      .filter(([row]) => text([...row.matchAll(/<td[\s\S]*?<\/td>/g)].at(-1)[0]) !== "Not on file").map((m) => m[1]);
    const section = h.match(/<section[^>]*data-zdr[\s\S]*?<\/section>/)?.[0] ?? "";
    assert.equal((section.match(/<q /g) ?? []).length, offered.length, v.slug);
    for (const d of offered) {
      const quotes = Object.values(tiers.get(d)).map((f) => f.evidence?.zero_data_retention?.quote?.trim());
      assert.ok(quotes.some((q) => q && text(section).includes(q.replace(/\s+/g, " "))), d);
    }
  }
});

test("the BAA notes are word for word from the cards, and only on the healthcare page", () => {
  for (const v of VERTICALS) {
    const section = page(v).match(/<section[^>]*data-baa[\s\S]*?<\/section>/)?.[0];
    assert.equal(Boolean(section), v.slug === "healthcare", v.slug);
    if (!section) continue;
    const items = [...section.matchAll(/<li[^>]*><a href="\/tools\/([^"]+)\/"[^>]*>[^<]*<\/a>: ([\s\S]*?)<\/li>/g)];
    assert.deepEqual(items.map((m) => m[1]), v.tools.filter((d) => /\bBAAs?\b/.test(tools.find((t) => t.domain === d).summary ?? "")));
    for (const [, domain, note] of items) assert.ok(tools.find((t) => t.domain === domain).summary.replace(/\s+/g, " ").includes(text(note)), domain);
  }
});

test("no claim beyond what the product does", () => {
  for (const v of VERTICALS) {
    // Not the links: a vendor's own address can contain a word our copy mustn't.
    for (const body of [text(page(v)), read(`for/${v.slug}.md`).replace(/\]\([^)]*\)/g, "]"), JSON.stringify(v)]) {
      // A signature shows that a file was changed. It can't prevent the change.
      assert.doesNotMatch(body, /tamper-?proof/i);
      // Same bans as pricing-checkout.test.mjs, plus legal conclusions.
      assert.doesNotMatch(body, /clause diff|nightly|instant (?:change|email|alert)|real-?time|priority re-?check|attestation|audit[- ]ready|human[- ]reviewed/i);
      assert.doesNotMatch(body, /\bcompliant\b|HIPAA|GDPR|PCI|SOC ?2|DORA|\bFCA\b|\bSRA\b|guarantee/i);
      assert.doesNotMatch(body, /trusted by|customers (?:love|say)|\d+ ?%|\d+x\b|save \d+/i);
    }
    const body = text(main(v));
    assert.match(body, /It is not legal advice/);
    if (/signed/i.test(JSON.stringify(v.steps))) assert.match(body, /does not certify that a vendor, or your company, complies with the law/);
  }
  // Every page tells people to run the command line tool or buy signing.
  assert.equal(DEV_TOOLS_RELEASED, true);
});

test("the limits and the recheck rate match the backend", () => {
  const backend = (f) => readFileSync(join(FRONTEND_DIR, "../backend/src", f), "utf8");
  const [pro, starter] = [...backend("customerAuth.ts").matchAll(/maxTools: (\d+),\s+maxWatchlists: (\d+)/g)].map((m) => m.slice(1).map(Number));
  assert.deepEqual([LIMITS.proTools, LIMITS.proWatchlists, LIMITS.starterTools], [...pro, starter[0]]);
  const per = backend("cron.ts").match(/MAX_RECHECKS_PER_RUN = (\d+)/)[1];
  for (const v of VERTICALS.filter((x) => /alert/i.test(JSON.stringify(x.steps)))) assert.ok(text(main(v)).includes(`up to ${per} catalog tools a day`), v.slug);
});

test("every internal link and anchor resolves, and outside links are https", () => {
  const redirects = read("_redirects");
  for (const v of VERTICALS) {
    for (const [, raw] of main(v).matchAll(/href="([^"]+)"/g)) {
      const href = unesc(raw);
      if (!href.startsWith("/")) {
        assert.ok(href.startsWith("https://"), href);
        continue;
      }
      const url = new URL(href, SITE);
      const file = join(outDir, url.pathname, url.pathname.endsWith("/") ? "index.html" : "");
      assert.ok(existsSync(file), `${v.slug}: ${href}`);
      assert.ok(!redirects.split("\n").some((l) => l.startsWith(`${url.pathname} `)), `${href} is a redirect`);
      if (url.hash) assert.ok(readFileSync(file, "utf8").includes(`id="${url.hash.slice(1)}"`), `${v.slug}: ${href}`);
    }
  }
});

test("JSON-LD: page, tool list, breadcrumb, and an FAQ that matches the visible one", () => {
  for (const v of VERTICALS) {
    const blocks = [...page(v).matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].flatMap((m) => JSON.parse(m[1]));
    const by = (type) => blocks.find((b) => b["@type"] === type);
    assert.equal(by("WebPage").url, `${SITE}/for/${v.slug}/`);
    assert.deepEqual(by("ItemList").itemListElement.map((i) => i.url), v.tools.map((d) => `${SITE}/tools/${d}/`));
    assert.equal(by("BreadcrumbList").itemListElement.at(-1).item, `${SITE}/for/${v.slug}/`);
    const visible = [...page(v).matchAll(/<dt[^>]*>([\s\S]*?)<\/dt>\s*<dd[^>]*>([\s\S]*?)<\/dd>/g)].map((m) => [text(m[1]), text(m[2])]);
    assert.deepEqual(by("FAQPage").mainEntity.map((q) => [q.name, q.acceptedAnswer.text]), visible);
    assert.ok(visible.length >= 3);
  }
});

test("Markdown twins carry the same tools, verdicts and questions", () => {
  for (const v of VERTICALS) {
    const md = read(`for/${v.slug}.md`);
    assert.ok(page(v).includes(`<link rel="alternate" type="text/markdown" href="${SITE}/for/${v.slug}.md">`));
    assert.ok(md.startsWith("---\ntitle: ") && md.includes(`\nurl: ${SITE}/for/${v.slug}/\n---\n\n# ${v.h1}\n`));
    const table = md.split("\n").filter((l) => l.startsWith("| ["));
    assert.equal(table.length, v.tools.length);
    v.tools.forEach((d, i) => {
      assert.ok(table[i].includes(`](${SITE}/tools/${d}/) | **${LABELS[tools.find((t) => t.domain === d).compliance_status]}** |`), table[i]);
      assert.equal(table[i].split(/(?<!\\)\|/).length, 9, table[i]);
    });
    for (const f of v.faqs) assert.ok(md.includes(`### ${f.q}\n\n${f.a}`));
    assert.doesNotMatch(md, /undefined|\[object|\]\(\//);
  }
});

// Vendor text is untrusted. Astro escapes it as long as nobody opts out.
test("the page never renders raw HTML", () => {
  for (const f of ["[slug].astro", "_vertical.ts", "[slug].md.ts"]) {
    assert.doesNotMatch(readFileSync(join(FRONTEND_DIR, "src/pages/for", f), "utf8"), /set:html|innerHTML|Fragment|\bfetch\(/, f);
  }
  for (const v of VERTICALS) assert.doesNotMatch(main(v), /<(?:script|iframe|img)|\son\w+=|javascript:/i);
});

/** Text under 4.5:1 (3:1 when large) against the first solid background behind it. */
const lowContrast = (p) =>
  p.evaluate(() => {
    const ctx = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
    const rgba = (c) => {
      ctx.clearRect(0, 0, 1, 1);
      ctx.fillStyle = c;
      ctx.fillRect(0, 0, 1, 1);
      return [...ctx.getImageData(0, 0, 1, 1).data];
    };
    const lum = ([r, g, b]) => [r, g, b].map((v) => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)).reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i], 0);
    const bad = [];
    for (const el of document.querySelectorAll("main *, footer *")) {
      const words = [...el.childNodes].filter((n) => n.nodeType === 3).map((n) => n.data).join("").trim();
      if (!words || !el.checkVisibility() || el.closest(".sr-only")) continue;
      const style = getComputedStyle(el);
      let back = el;
      while (back.parentElement && rgba(getComputedStyle(back).backgroundColor)[3] < 255) back = back.parentElement;
      const [a, b] = [lum(rgba(style.color)), lum(rgba(getComputedStyle(back).backgroundColor))].sort((x, y) => y - x);
      const ratio = (a + 0.05) / (b + 0.05);
      const size = parseFloat(style.fontSize);
      if (ratio < (size >= 24 || (size >= 18.66 && Number(style.fontWeight) >= 700) ? 3 : 4.5)) bad.push(`${ratio.toFixed(2)} ${words.slice(0, 40)}`);
    }
    return bad;
  });

for (const width of [375, 1280]) {
  for (const colorScheme of ["light", "dark"]) {
    test(`${width}px ${colorScheme}: fits, is readable, and makes no outside request`, { skip }, async () => {
      for (const v of VERTICALS) {
        const p = await (await browser.newContext({ viewport: { width, height: 900 }, colorScheme })).newPage();
        const problems = [];
        p.on("pageerror", (e) => problems.push(String(e)));
        p.on("console", (m) => m.type() === "error" && problems.push(m.text()));
        await p.route("**/*", (route) => {
          const url = new URL(route.request().url());
          let file = join(outDir, decodeURIComponent(url.pathname));
          if (existsSync(file) && statSync(file).isDirectory()) file = join(file, "index.html");
          if (url.origin !== LOCAL || !existsSync(file)) {
            problems.push(url.href);
            return route.abort();
          }
          return route.fulfill({ contentType: TYPES[extname(file)] ?? "application/octet-stream", headers: { "content-security-policy": csp }, body: readFileSync(file) });
        });
        await p.goto(`${LOCAL}/for/${v.slug}/`);
        await p.evaluate(() => document.fonts.ready);
        const wide = await p.evaluate(() =>
          [document.documentElement, ...document.querySelectorAll("main .tablewrap, main pre, main li, main td, main th, main .badge")]
            .filter((el) => el.scrollWidth > el.clientWidth + 1 && getComputedStyle(el).display !== "inline").map((el) => `${el.tagName}.${el.className} ${el.textContent.trim().slice(0, 40)}`));
        assert.deepEqual(wide, [], `${v.slug} overflows`);
        assert.deepEqual(await lowContrast(p), [], v.slug);
        assert.deepEqual(problems, [], v.slug);
        if (process.env.PP_SHOTS) await p.screenshot({ path: join(process.env.PP_SHOTS, `${v.slug}-${width}-${colorScheme}.png`), fullPage: true });
        await p.context().close();
      }
    });
  }
}

// The three buyer guides (25 Dec 2026). Every plan verdict, date and vendor quote
// must match the catalog, and nothing unreleased may be sold as available.
import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { existsSync, mkdtempSync, readFileSync, rmSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { extname, join } from "node:path";
import { FRONTEND_DIR, runAstroBuild } from "./_helpers.mjs";
import { DEV_TOOLS_RELEASED } from "../src/devtools.ts";
import { NOT_CHECKED, planRows } from "../src/planMatrix.ts";
import { VERDICTS } from "../src/verdicts.ts";
import { snapshotTools } from "../../packages/cli/src/catalog.ts";

const PLANS = "consumer-vs-business-vs-api-ai-plans";
const PBOM = "how-to-answer-ai-security-questionnaires-ai-pbom";
const CODING = "ai-coding-assistants-privacy-comparison";
const SLUGS = [PLANS, PBOM, CODING];
const md = Object.fromEntries(SLUGS.map((s) => [s, readFileSync(join(FRONTEND_DIR, `src/guides/${s}.md`), "utf8")]));
const tools = JSON.parse(readFileSync(join(FRONTEND_DIR, "data/tools.json"), "utf8"));
const tiers = new Map(snapshotTools().map((t) => [t.domain, t.tier_facts]));
const label = Object.fromEntries(VERDICTS.map((v) => [v.status, v.label]));

/** What each plan's cell must say for a tool, from the same code as "Verdict by Plan". */
function expected(domain) {
  const tool = tools.find((t) => t.domain === domain);
  assert.ok(tool, `${domain} is in the catalog`);
  const rows = planRows({ ...tool, tier_facts: tiers.get(domain) ?? {} });
  return { tool, plan: Object.fromEntries(rows.map((r) => [r.context, r.verdict ? label[r.verdict.status] : NOT_CHECKED])) };
}
const tableRows = (slug) =>
  md[slug].split("\n").flatMap((l) => {
    const domain = /^\| \[[^\]]+\]\(https:\/\/getpolicypeek\.com\/tools\/([^/)]+)\/\) \|/.exec(l)?.[1];
    return domain ? [{ domain, cells: l.slice(1, -1).split(" | ").slice(1).map((c) => c.replace(/\*\*/g, "").trim()) }] : [];
  });

test("every plan verdict in the tables matches the catalog", () => {
  const plans = tableRows(PLANS);
  assert.equal(plans.length, 10);
  for (const { domain, cells } of plans) {
    const { plan } = expected(domain);
    assert.deepEqual(cells, [plan.consumer_free, plan.paid_personal, plan.business_team, plan.api_sdk], domain);
  }
  const coding = tableRows(CODING);
  assert.deepEqual(coding.map((r) => r.domain).sort(), ["amazon.com", "cursor.com", "github.com", "jetbrains.com", "replit.com", "sourcegraph.com", "tabnine.com", "windsurf.com"]);
  for (const { domain, cells } of coding) {
    const { plan, tool } = expected(domain);
    assert.deepEqual(cells, [plan.consumer_free, plan.paid_personal, plan.business_team, tool.policy_facts.last_verified_at], domain);
  }
});

test("every vendor quote is word for word in the catalog", () => {
  const norm = (s) => s.replace(/[“”]/g, '"').replace(/[‘’]/g, "'").replace(/\s+/g, " ");
  const source = norm([...tools.map((t) => t.summary ?? ""), ...[...tiers.values()].flatMap((t) => Object.values(t ?? {})).flatMap((f) => Object.values(f.evidence ?? {}).map((e) => e.quote ?? ""))].join("\n"));
  let checked = 0;
  for (const s of SLUGS) {
    for (const [, quote] of md[s].matchAll(/"([^"\n]*)"/g)) {
      if (quote.length < 36) continue; // badge names and short phrases
      assert.ok(source.includes(norm(quote)), `${s}: ${quote}`);
      checked++;
    }
  }
  assert.ok(checked >= 14, `checked ${checked} quotes`);
});

test("the questionnaire guide links the right pages and matches the release state", () => {
  for (const path of ["stack", "developers", "pricing"]) assert.ok(md[PBOM].includes(`https://getpolicypeek.com/${path}/`), path);
  // When the tools ship, this fails until the guide's "Not released yet" wording is updated.
  assert.equal(/\*\*Not released yet\.\*\*/.test(md[PBOM]), !DEV_TOOLS_RELEASED);
  assert.equal(/Signed ones are not released yet/.test(md[PBOM]), !DEV_TOOLS_RELEASED);
  assert.doesNotMatch(md[PBOM], /npx |npm install/);
});

test("no legal conclusions, sales copy or raw HTML", () => {
  for (const s of SLUGS) {
    assert.match(md[s], /not legal advice/i, s);
    assert.doesNotMatch(md[s], /GDPR[- ]compliant|is compliant|guarantee|human[- ]reviewed|InkLLM|gumroad|[£$]\d/i, s);
    assert.doesNotMatch(md[s], /<[a-z!/]|javascript:/i, s);
  }
});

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
const SITE = "http://localhost:4999";
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".woff2": "font/woff2" };
let outDir, browser;
before(async () => {
  if (skip) return;
  outDir = mkdtempSync(join(tmpdir(), "pp-buyer-guides-"));
  runAstroBuild(outDir);
  browser = await chromium.launch();
});
after(async () => {
  await browser?.close();
  if (outDir) rmSync(outDir, { recursive: true, force: true });
});

test("the guides fit a phone and a desktop, and their links work", { skip }, async () => {
  const csp = /Content-Security-Policy: (.+)/.exec(readFileSync(join(outDir, "_headers"), "utf8"))[1];
  for (const width of [375, 1280]) {
    const page = await (await browser.newContext({ viewport: { width, height: 800 } })).newPage();
    const errors = [];
    page.on("pageerror", (e) => errors.push(String(e)));
    page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
    await page.route("**/*", (route) => {
      const url = new URL(route.request().url());
      if (url.origin !== SITE) return route.abort();
      let file = join(outDir, decodeURIComponent(url.pathname));
      if (existsSync(file) && statSync(file).isDirectory()) file = join(file, "index.html");
      if (!existsSync(file)) return route.fulfill({ status: 404, body: "" });
      return route.fulfill({ contentType: TYPES[extname(file)] ?? "application/octet-stream", headers: { "content-security-policy": csp }, body: readFileSync(file) });
    });
    for (const s of SLUGS) {
      await page.goto(`${SITE}/guides/${s}/`);
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width, `${s} at ${width}: no sideways scroll`);
      assert.equal(await page.locator("article.guide h1").count(), 1);
      const links = await page.$$eval("article.guide a", (as) => as.map((a) => a.href.replace("https://getpolicypeek.com", location.origin)));
      for (const l of links.filter((l) => l.startsWith(SITE))) assert.ok(existsSync(join(outDir, new URL(l).pathname)), `${s}: ${l}`);
    }
    assert.deepEqual(errors, []);
  }
});

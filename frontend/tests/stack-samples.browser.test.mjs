// Real-browser tests of the sample stacks and the questionnaire CSV on /stack/.
// Skips itself without Playwright, like manifest-scan.browser.test.mjs.
import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { existsSync, mkdtempSync, readFileSync, rmSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { extname, join } from "node:path";
import { runAstroBuild } from "./_helpers.mjs";
import { SAMPLE_STACKS } from "../src/lib/stackSamples.ts";
import { CSV_COLUMNS } from "../src/lib/stackCsv.ts";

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
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".woff2": "font/woff2" };

let outDir, browser, csp;
before(async () => {
  if (skip) return;
  outDir = mkdtempSync(join(tmpdir(), "pp-samples-"));
  runAstroBuild(outDir);
  csp = /Content-Security-Policy: (.+)/.exec(readFileSync(join(outDir, "_headers"), "utf8"))[1];
  browser = await chromium.launch();
});
after(async () => {
  await browser?.close();
  if (outDir) rmSync(outDir, { recursive: true, force: true });
});

/** `evaluations`: changes the per-plan data before the page gets it. */
async function open({ path = "/stack/", width = 1280, evaluations } = {}) {
  const page = await (await browser.newContext({ viewport: { width, height: 800 } })).newPage();
  const errors = [];
  const requests = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  page.on("request", (r) => requests.push(`${r.method()} ${r.url()}`));
  await page.route("**/*", (route) => {
    const url = new URL(route.request().url());
    if (url.origin !== SITE) return route.abort();
    let file = join(outDir, decodeURIComponent(url.pathname));
    if (existsSync(file) && statSync(file).isDirectory()) file = join(file, "index.html");
    if (!existsSync(file)) return route.fulfill({ status: 404, body: "" });
    let body = readFileSync(file);
    if (evaluations && url.pathname === "/stack/evaluations.json") {
      const data = JSON.parse(body);
      evaluations(data);
      body = JSON.stringify(data);
    }
    return route.fulfill({ contentType: TYPES[extname(file)] ?? "application/octet-stream", headers: { "content-security-policy": csp }, body });
  });
  await page.goto(SITE + path);
  await page.waitForSelector("[data-samples]:visible");
  return { page, errors, requests };
}
const stack = (page) => page.evaluate(() => JSON.parse(localStorage.getItem("policypeek:stack:v1") ?? "[]"));
const pickSample = async (page, label) => {
  await page.click(`[data-sample]:text-is("${label}")`);
  await page.waitForFunction((l) => document.querySelector("[data-import-msg]").textContent.includes(l), label);
  await page.waitForSelector("[data-found]:visible");
};
const download = async (page) => {
  const [file] = await Promise.all([page.waitForEvent("download"), page.click("[data-export-csv]")]);
  return { name: file.suggestedFilename(), text: readFileSync(await file.path(), "utf8") };
};

test("each sample fills the stack with verdicts per plan, a Trust Report and a badge", { skip }, async () => {
  for (const width of [375, 1280]) {
    const { page, errors, requests } = await open({ width });
    for (const s of SAMPLE_STACKS) {
      await pickSample(page, s.label);
      assert.deepEqual(await stack(page), [...s.domains].sort(), "replaces the last sample");
      assert.equal(await page.textContent("[data-total]"), "5");
      assert.equal(await page.locator("[data-found-body] tr").count(), 5);
      assert.equal(await page.locator("[data-found-body] .tc-pill").count(), 15, "one verdict per plan");
      assert.match(await page.getAttribute("[data-badge-img]", "alt"), /5 tools/);
      assert.ok(await page.locator("[data-found-body] tr").first().evaluate((el) => el.getBoundingClientRect().top < innerHeight), "result is on screen");
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width, "no sideways scroll");
    }
    await page.click("[data-found-report]");
    await page.waitForSelector("[data-report]:visible");
    assert.equal(await page.locator("[data-report-body] tr").count(), 5);
    assert.ok(requests.every((r) => r.startsWith(`GET ${SITE}/`)), "nothing is sent");
    assert.deepEqual(errors, []);
  }
});

test("a sample can be undone, which brings the visitor's own stack back", { skip }, async () => {
  const { page } = await open({ path: "/stack/?tools=zoom.com" });
  await pickSample(page, SAMPLE_STACKS[0].label);
  assert.ok(!(await stack(page)).includes("zoom.com"));
  await page.click("[data-import-msg] button");
  assert.deepEqual(await stack(page), ["zoom.com"]);
  assert.equal(await page.isVisible("[data-found]"), false);
});

test("the CSV downloads for the chosen plan", { skip }, async () => {
  const { page, errors } = await open();
  assert.equal(await page.isVisible("[data-export-csv]"), false, "nothing to download yet");
  await pickSample(page, "AI Coding Startup");
  await page.check('input[value="business_team"]');
  await page.waitForSelector("[data-context-note]:visible");
  const { name, text } = await download(page);
  assert.equal(name, "ai-security-questionnaire.csv");
  const lines = text.split("\r\n");
  assert.equal(lines[0], CSV_COLUMNS.join(","));
  assert.equal(lines.length, 7);
  assert.ok(lines.slice(1, 6).every((l) => l.includes(",Business / team,")));
  assert.match(text, /\r\nSupabase,supabase\.com,Business \/ team,"Not checked for this plan\. /);
  assert.deepEqual(errors, []);
});

test("hostile catalog text stays text on the page and in the CSV", { skip }, async () => {
  const xss = `=<img src=x onerror="window.pwned=1"><script>window.pwned=1</script>`;
  const { page, errors } = await open({
    evaluations: (data) => {
      for (const list of Object.values(data.contexts)) for (const e of list) Object.assign(e, { name: xss, source_urls: ["javascript:window.pwned=1"], dpa_url: "javascript:window.pwned=1" });
    },
  });
  await pickSample(page, "Content & Media Team");
  const { text } = await download(page);
  assert.equal(text.split("\r\n").filter((l) => l.startsWith(`"'=<img src=x onerror=""window.pwned=1"">`)).length, 5);
  assert.doesNotMatch(text, /javascript:/);
  await page.click("[data-open-report]");
  await page.waitForSelector("[data-report]:visible");
  assert.ok((await page.textContent("[data-report-body]")).includes(xss));
  assert.equal(await page.locator('[data-report-body] img, [data-report-body] script, [data-import] img, a[href^="javascript:"]').count(), 0);
  assert.equal(await page.evaluate(() => window.pwned), undefined);
  assert.deepEqual(errors, []);
});

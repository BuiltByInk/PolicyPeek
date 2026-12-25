// Real-browser tests: the live check offered when a search finds nothing, the AI
// subprocessors page on /stack/, and contrast and fit of both and /benchmarks/ in
// light and dark. Skips itself without Playwright, like manifest-scan.browser.test.mjs.
import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { existsSync, mkdtempSync, readFileSync, rmSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { extname, join } from "node:path";
import { runAstroBuild } from "./_helpers.mjs";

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
  outDir = mkdtempSync(join(tmpdir(), "pp-wave8-"));
  runAstroBuild(outDir);
  csp = /Content-Security-Policy: (.+)/.exec(readFileSync(join(outDir, "_headers"), "utf8"))[1];
  browser = await chromium.launch();
});
after(async () => {
  await browser?.close();
  if (outDir) rmSync(outDir, { recursive: true, force: true });
});

async function open(path, { width = 1280, colorScheme = "light", evaluations } = {}) {
  const context = await browser.newContext({ viewport: { width, height: 900 }, colorScheme, permissions: ["clipboard-read", "clipboard-write"] });
  const page = await context.newPage();
  const errors = [];
  const offsite = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  await page.route("**/*", (route) => {
    const url = new URL(route.request().url());
    if (url.origin !== SITE) {
      offsite.push(url.href);
      return route.abort();
    }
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
  return { page, errors, offsite };
}
const sideways = (page) => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
const focused = (page) => page.evaluate(() => document.activeElement?.id);

/** Text under 4.5:1 (3:1 when large) against the first solid background behind it. */
const lowContrast = (page, root) =>
  page.evaluate((selector) => {
    const ctx = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
    const rgba = (c) => {
      ctx.clearRect(0, 0, 1, 1);
      ctx.fillStyle = c;
      ctx.fillRect(0, 0, 1, 1);
      return [...ctx.getImageData(0, 0, 1, 1).data];
    };
    const lum = ([r, g, b]) => [r, g, b].map((v) => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)).reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i], 0);
    const bad = [];
    for (const el of document.querySelectorAll(`${selector} *`)) {
      const text = el instanceof HTMLTextAreaElement ? el.value : [...el.childNodes].filter((n) => n.nodeType === 3).map((n) => n.data).join("").trim();
      if (!text || !el.checkVisibility() || el.closest(".sr-only, svg")) continue;
      const style = getComputedStyle(el);
      let back = el;
      while (back.parentElement && rgba(getComputedStyle(back).backgroundColor)[3] < 255) back = back.parentElement;
      const [a, b] = [lum(rgba(style.color)), lum(rgba(getComputedStyle(back).backgroundColor))].sort((x, y) => y - x);
      const ratio = (a + 0.05) / (b + 0.05);
      const size = parseFloat(style.fontSize);
      if (ratio < (size >= 24 || (size >= 18.66 && Number(style.fontWeight) >= 700) ? 3 : 4.5)) bad.push(`${ratio.toFixed(2)} ${text.slice(0, 40)}`);
    }
    return bad;
  }, root);

test("homepage: an unknown website is one click from the live check, with nothing sent", { skip }, async () => {
  const { page, errors, offsite } = await open("/");
  await page.fill("#home-q", "https://www.Unknown-Tool.example/pricing");
  await page.click(".find button");
  assert.equal(new URL(page.url()).pathname, "/");
  await page.click("form.find [data-live-check]");
  assert.equal(await page.inputValue("#f-domain"), "unknown-tool.example");
  assert.equal(await focused(page), "f-source");
  assert.deepEqual([errors, offsite], [[], []]);
  // A different search replaces the website and drops the last tool's policy link.
  await page.fill("#f-source", "unknown-tool.example/privacy");
  await page.fill("#home-q", "Some Unknown Assistant");
  assert.equal(await page.isVisible("form.find [data-live-check]"), false, "the old message goes when the search changes");
  await page.press("#home-q", "Enter");
  await page.click("form.find [data-live-check]");
  assert.deepEqual([await page.inputValue("#f-domain"), await page.inputValue("#f-source"), await focused(page)], ["", "", "f-domain"]);
  await page.context().close();
});

test("homepage: a tool we have goes to its search result, by name, alias or pasted link", { skip }, async () => {
  for (const q of ["ChatGPT", "cursor", "https://www.openai.com/policies"]) {
    const { page } = await open("/");
    await page.fill("#home-q", q);
    await page.click(".find button");
    await page.waitForURL("**/tools/?q=*");
    assert.ok((await page.locator("#register li.row:visible").count()) > 0, q);
    assert.equal(await page.isVisible("#no-match"), false, q);
    await page.context().close();
  }
});

test("/tools/: no match offers the live check, but a filter hiding a known tool doesn't", { skip }, async () => {
  const hostile = `<img src=x onerror="document.title='pwned'">`;
  const { page, errors } = await open(`/tools/?q=${encodeURIComponent(hostile)}`);
  assert.equal(await page.textContent("#no-match [data-lc-query]"), hostile);
  assert.equal(await page.locator("#no-match img").count(), 0);
  await page.fill("#q", "newtool.example");
  await page.click("#no-match [data-live-check]");
  assert.deepEqual([await page.inputValue("#f-domain"), await focused(page)], ["newtool.example", "f-source"]);
  await page.fill("#q", "openai.com");
  await page.click('.chip[data-slug="not-ai-tool"]');
  assert.equal(await page.isVisible("#no-match [data-live-check]"), false);
  assert.ok(await page.isVisible("#nm-filter"));
  await page.click("#nm-clear");
  assert.equal(await page.isVisible("#no-match"), false);
  assert.deepEqual(errors, []);
  await page.context().close();
});

test("/stack/: downloads and copies the subprocessors page for the chosen plan", { skip }, async () => {
  const { page, errors } = await open("/stack/?tools=openai.com,deepseek.com");
  const [file] = await Promise.all([page.waitForEvent("download"), page.click("[data-disc-download]")]);
  assert.equal(file.suggestedFilename(), "AI-SUBPROCESSORS.md");
  const md = readFileSync(await file.path(), "utf8");
  assert.match(md, /^\| ChatGPT \(openai\.com\) \| Consumer \/ free \| Trains by default, you can opt out \| Yes \| /m);
  assert.equal(await page.inputValue("#stack-disclosure"), md);
  await page.check('input[name="stack-context"][value="business_team"]');
  await page.waitForSelector("[data-disc-preview]", { state: "hidden" });
  await page.click('[data-disc-copy="html"]');
  await page.waitForFunction(() => document.querySelector("[data-disc-status]").textContent === "HTML copied.");
  const html = await page.evaluate(() => navigator.clipboard.readText());
  assert.match(html, /<th scope="row">ChatGPT \(openai\.com\)<\/th><td>Business \/ team<\/td><td>Doesn&#39;t train on your data<\/td><td>No<\/td>/);
  assert.match(html, /DeepSeek[^\n]*Not checked for this plan\. Consumer verdict: /);
  await page.click("[data-clear-stack]");
  assert.equal(await page.isVisible("[data-disc]"), false);
  assert.deepEqual(errors, []);
  await page.context().close();
});

test("/stack/: hostile vendor data does nothing on the page or in the published HTML", { skip }, async () => {
  const evil = `</textarea><img src=x onerror="window.pwned=1"><script>window.pwned=1</script>`;
  const { page } = await open("/stack/?tools=openai.com", {
    evaluations: (d) => Object.assign(d.contexts.consumer_free.find((e) => e.domain === "openai.com"), { name: evil, dpa_available: "yes", dpa_url: "javascript:window.pwned=1", source_urls: ["javascript:window.pwned=1", `https://a.com/"onclick="window.pwned=1`] }),
  });
  await page.click('[data-disc-copy="html"]');
  await page.waitForSelector("[data-disc-preview]:visible");
  const html = await page.inputValue("#stack-disclosure");
  const blank = await browser.newPage();
  await blank.setContent(html);
  const seen = await blank.evaluate(() => ({ pwned: window.pwned, bad: document.querySelectorAll("img, script, [onclick], [onerror], a:not([href^='https://'])").length, name: document.querySelector("tbody th").textContent }));
  assert.deepEqual(seen, { pwned: undefined, bad: 0, name: `${evil} (openai.com)` });
  assert.equal(await page.evaluate(() => window.pwned), undefined);
  await blank.close();
  await page.context().close();
});

for (const width of [375, 1280]) {
  for (const colorScheme of ["light", "dark"]) {
    test(`${width}px ${colorScheme}: new sections fit and are readable`, { skip }, async () => {
      const shots = process.env.PP_SHOTS;
      const check = async (path, root, prepare) => {
        const { page, errors } = await open(path, { width, colorScheme });
        await prepare?.(page);
        assert.ok((await sideways(page)) <= 0, `${path} scrolls sideways`);
        assert.deepEqual(await lowContrast(page, root), [], path);
        assert.deepEqual(errors, [], path);
        if (shots) await page.locator(root).first().screenshot({ path: join(shots, `${path.replace(/\W+/g, "_")}${width}-${colorScheme}.png`) });
        await page.context().close();
      };
      await check("/benchmarks/", "main");
      await check("/", ".hero", async (page) => {
        await page.fill("#home-q", "a-tool-with-quite-a-long-name-that-we-have-not-checked.example");
        await page.click(".find button");
        await page.waitForSelector("form.find [data-live-check]:visible");
      });
      await check("/tools/?q=nothing-like-this.example", "#no-match");
      await check("/stack/?tools=openai.com,claude.com", ".share", async (page) => {
        await page.click('[data-disc-copy="md"]');
        await page.waitForSelector("[data-disc-preview]:visible");
      });
    });
  }
}

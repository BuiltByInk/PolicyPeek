// Real-browser layout checks at phone, tablet and desktop width: no sideways
// scroll, no console errors, a working phone menu, and nothing drawn over the
// tool names. Skips itself without Playwright, like manifest-scan.browser.test.mjs.
import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { existsSync, mkdtempSync, readFileSync, rmSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { extname, join } from "node:path";
import { runAstroBuild } from "./_helpers.mjs";
import { DEV_TOOLS_RELEASED, EDITOR_EXTENSION_RELEASED } from "../src/devtools.ts";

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
const PAGES = ["/", "/tools/", "/tools/openai.com/", "/stack/", "/pricing/", "/changes/", "/developers/", "/data/", "/watchlist/", "/benchmarks/", "/slack/"];
// Long words on both sides, so the redline has something to overflow with.
const CHANGE = {
  id: "layout-1", date: "2026-12-02", toolName: "ChatGPT", toolDomain: "openai.com", summary: "Training default changed.",
  sourceUrl: "https://openai.com/policies/", verdictDirectionChanged: true, elliotApproved: true,
  verdictBefore: "compliant", verdictAfter: "compliant_with_caveats",
  oldExcerpt: `We do not use your content. See ${"https://example.com/".repeat(4)}`, newExcerpt: `We may use your content. See ${"https://example.org/".repeat(4)}`,
};

let outDir, browser, csp;
before(async () => {
  outDir = mkdtempSync(join(tmpdir(), "pp-layout-"));
  runAstroBuild(outDir, { env: { ...process.env, PP_CHANGES_TEST: JSON.stringify([CHANGE]) } });
  csp = /Content-Security-Policy: (.+)/.exec(readFileSync(join(outDir, "_headers"), "utf8"))[1];
  if (!skip) browser = await chromium.launch();
});
after(async () => {
  await browser?.close();
  if (outDir) rmSync(outDir, { recursive: true, force: true });
});

async function open(path, width) {
  const page = await (await browser.newContext({ viewport: { width, height: 900 } })).newPage();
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
  await page.goto(SITE + path);
  return { page, errors };
}
const sideways = (page) => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

test("the homepage strip tags every tool that isn't released", () => {
  const strip = readFileSync(join(outDir, "index.html"), "utf8").match(/<section class="code-tools"[\s\S]*?<\/section>/)[0];
  assert.ok(strip.includes('href="/stack/#scan"'));
  assert.equal((strip.match(/Not released yet/g) ?? []).length, DEV_TOOLS_RELEASED ? 0 : 2);
  const tagged = [...strip.matchAll(/<li[\s\S]*?<\/li>/g)].map(([li]) => li).filter((li) => li.includes("Coming soon"));
  assert.equal(tagged.length, EDITOR_EXTENSION_RELEASED ? 0 : 1);
  for (const li of tagged) assert.ok(li.includes('href="/developers/#editor"'));
  assert.doesNotMatch(strip, /npx|npm install/);
});

for (const width of [375, 768, 1280]) {
  test(`${width}px: no sideways scroll and no console errors`, { skip }, async () => {
    for (const path of PAGES) {
      const { page, errors } = await open(path, width);
      assert.ok((await sideways(page)) <= 0, `${path} scrolls sideways`);
      assert.deepEqual(errors, [], path);
      await page.context().close();
    }
  });

  test(`${width}px: /stack/ with tools picked and the Trust Report fit, and verdicts don't cover tool names`, { skip }, async () => {
    const { page, errors } = await open("/stack/?tools=claude.com,openai.com,mistral.ai", width);
    const covered = await page.evaluate(() =>
      [...document.querySelectorAll(".tool-card")].filter((card) => {
        const pill = card.querySelector(".tc-pill").getBoundingClientRect();
        return [...card.querySelectorAll(".tc-name, .tc-domain")].some((el) => {
          const range = document.createRange();
          range.selectNodeContents(el);
          const r = range.getBoundingClientRect();
          return r.right > pill.left && r.left < pill.right && r.bottom > pill.top && r.top < pill.bottom;
        });
      }).map((c) => c.dataset.cardDomain));
    assert.deepEqual(covered, []);
    assert.ok((await sideways(page)) <= 0);
    await page.click("[data-open-report]");
    await page.waitForSelector("[data-report]:visible");
    assert.ok((await sideways(page)) <= 0, "Trust Report");
    assert.deepEqual(errors, []);
    await page.context().close();
  });
}

test("the main links are in the header: inline on desktop, behind a Menu button on phones", { skip }, async () => {
  const LINKS = ["/stack/", "/changes/", "/developers/", "/pricing/"];
  const { page: wide } = await open("/", 1280);
  assert.equal(await wide.isVisible(".menu-btn"), false);
  for (const l of LINKS) assert.ok(await wide.isVisible(`nav.site a[href="${l}"]`), l);
  const { page } = await open("/", 375);
  assert.equal(await page.isVisible('nav.site a[href="/stack/"]'), false);
  await page.focus(".menu-btn");
  await page.keyboard.press("Enter");
  for (const l of LINKS) assert.ok(await page.isVisible(`nav.site a[href="${l}"]`), l);
  assert.ok((await sideways(page)) <= 0);
  await page.keyboard.press("Escape");
  assert.equal(await page.isVisible('nav.site a[href="/stack/"]'), false);
});

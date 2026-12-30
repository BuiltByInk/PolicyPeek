// Real-browser tests for /compare/: the "compare any 2 tools" picker, share links,
// hostile data and links, and fit and contrast at 375px and 1280px in light and
// dark. Skips itself without Playwright, like wave8.browser.test.mjs.
import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { existsSync, mkdtempSync, readFileSync, rmSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { extname, join } from "node:path";
import { FRONTEND_DIR, runAstroBuild } from "./_helpers.mjs";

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
const { comparisons } = JSON.parse(readFileSync(join(FRONTEND_DIR, "data/comparisons.json"), "utf8"));

let outDir, browser, csp;
before(async () => {
  if (skip) return;
  outDir = mkdtempSync(join(tmpdir(), "pp-picker-browser-"));
  runAstroBuild(outDir);
  csp = /Content-Security-Policy: (.+)/.exec(readFileSync(join(outDir, "_headers"), "utf8"))[1];
  browser = await chromium.launch();
});
after(async () => {
  await browser?.close();
  if (outDir) rmSync(outDir, { recursive: true, force: true });
});

/** `data` edits /compare/tools.json before the page sees it; `fail` makes it a 500. */
async function open(path, { width = 1280, colorScheme = "light", data, fail = false, permissions = ["clipboard-read", "clipboard-write"] } = {}) {
  const context = await browser.newContext({ viewport: { width, height: 900 }, colorScheme, permissions });
  const page = await context.newPage();
  const errors = [], offsite = [], fetched = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  await page.route("**/*", (route) => {
    const url = new URL(route.request().url());
    if (url.origin !== SITE) {
      offsite.push(url.href);
      return route.abort();
    }
    fetched.push(url.pathname);
    let file = join(outDir, decodeURIComponent(url.pathname));
    if (existsSync(file) && statSync(file).isDirectory()) file = join(file, "index.html");
    if (!existsSync(file) || (fail && url.pathname === "/compare/tools.json")) return route.fulfill({ status: fail ? 500 : 404, body: "" });
    let body = readFileSync(file);
    if (data && url.pathname === "/compare/tools.json") {
      const d = JSON.parse(body);
      data(d);
      body = JSON.stringify(d);
    }
    return route.fulfill({ contentType: TYPES[extname(file)] ?? "application/octet-stream", headers: { "content-security-policy": csp }, body });
  });
  await page.goto(SITE + path);
  return { page, errors, offsite, fetched };
}
const RESULT = "[data-picker-result]";
const shown = (page) => page.waitForSelector(`${RESULT} table`);
const status = (page) => page.textContent("[data-picker-status]");
const row = (page, label) => page.locator(`${RESULT} tbody tr`, { has: page.locator(`th:text-is("${label}")`) }).locator("td").allInnerTexts();
const sideways = (page) => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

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

test("a share link opens the comparison on its plan, using only this site", { skip }, async () => {
  const { page, errors, offsite } = await open("/compare/?a=openai.com&b=claude.com&plan=api_sdk");
  await shown(page);
  assert.equal(await page.textContent(`${RESULT} h3`), "ChatGPT vs Claude: API & SDK");
  assert.deepEqual(await page.locator(`${RESULT} tbody th`).allInnerTexts(), ["Verdict", "Trains by default?", "Opt-out?", "DPA offered?", "Data retention", "Source links", "Last verified"]);
  assert.deepEqual(await row(page, "Verdict"), ["Doesn't train on your data", "Doesn't train on your data"]);
  assert.deepEqual(await row(page, "Source links"), ["help.openai.com", "anthropic.com"]);
  assert.equal(await page.inputValue("#cmp-plan"), "api_sdk");
  assert.equal(await page.getAttribute(`${RESULT} .actions a`, "href"), "/compare/chatgpt-vs-claude/");
  await page.selectOption("#cmp-plan", "consumer_free");
  await page.waitForFunction(() => location.search === "?a=openai.com&b=claude.com&plan=consumer_free");
  assert.deepEqual(await row(page, "Verdict"), ["Trains by default, you can opt out", "Trains by default, you can opt out"]);
  assert.match((await row(page, "Source links"))[1], /^anthropic\.com\/legal\/privacy\n/, "two pages on one site can be told apart");
  assert.deepEqual([errors, offsite], [[], []]);
  await page.context().close();
});

test("typing and submitting by keyboard works, and the copied link opens the same comparison", { skip }, async () => {
  const { page, errors, fetched } = await open("/compare/");
  assert.ok(!fetched.includes("/compare/tools.json"), "the data loads only when the picker is used");
  await page.fill("#cmp-a", "cursor");
  await page.fill("#cmp-b", "https://www.windsurf.com/pricing");
  await page.selectOption("#cmp-plan", "business_team");
  await page.press("#cmp-b", "Enter");
  await shown(page);
  await page.click(`${RESULT} button`);
  await page.waitForSelector(`${RESULT} .copied:text-is("Link copied.")`);
  const link = await page.evaluate(() => navigator.clipboard.readText());
  assert.equal(link, `${SITE}/compare/?a=cursor.com&b=windsurf.com&plan=business_team`);
  const heading = await page.textContent(`${RESULT} h3`);
  await page.goto(link);
  await shown(page);
  assert.equal(await page.textContent(`${RESULT} h3`), heading);
  assert.deepEqual(errors, []);
  await page.context().close();
});

test("a plan nobody checked gets no verdict, source or date", { skip }, async () => {
  const { page } = await open("/compare/?a=cursor.com&b=claude.com&plan=paid_personal");
  await shown(page);
  const cells = await page.locator(`${RESULT} td`).allInnerTexts();
  assert.equal(cells.length, 14);
  assert.deepEqual([...new Set(cells)], ["Not checked separately"]);
  assert.equal(await page.locator(`${RESULT} .tc-pill`).count(), 0);
  assert.match(await page.textContent(RESULT), /We haven't checked Claude's Paid Personal terms separately, so we give no verdict/);
  await page.context().close();
});

test("unknown, repeated and missing tools get a plain message, and a failed download can be retried", { skip }, async () => {
  for (const [query, want] of [
    ["?a=openai.com&b=nosuchtool.example", /couldn't match "nosuchtool\.example"/],
    ["?a=openai.com&b=chatgpt.com", /two different tools/],
    ["?a=openai.com", /Choose two tools/],
  ]) {
    const { page } = await open(`/compare/${query}`);
    await page.waitForFunction(() => document.querySelector("[data-picker-status]").textContent);
    assert.match(await status(page), want, query);
    assert.equal(await page.isVisible(RESULT), false, query);
    await page.context().close();
  }
  const { page } = await open("/compare/?a=openai.com&b=claude.com", { fail: true });
  await page.waitForFunction(() => /didn't load/.test(document.querySelector("[data-picker-status]").textContent));
  await page.unroute("**/*");
  await page.route("**/compare/tools.json", (r) => r.fulfill({ contentType: "application/json", body: readFileSync(join(outDir, "compare/tools.json")) }));
  await page.click("[data-picker] button");
  await shown(page);
  await page.context().close();
});

test("changing a tool clears the old result, so it can't be read as the new one", { skip }, async () => {
  const { page } = await open("/compare/?a=openai.com&b=claude.com");
  await shown(page);
  await page.fill("#cmp-b", "gem");
  await page.waitForSelector(RESULT, { state: "hidden" });
  await page.fill("#cmp-b", "Gemini (google.com)");
  await shown(page);
  assert.match(await page.textContent(`${RESULT} h3`), /^ChatGPT vs Gemini/);
  await page.context().close();
});

const HOSTILE = `<img src=x onerror="window.pwned=1"><script>window.pwned=1</script>`;
test("hostile text in a share link is shown as text", { skip }, async () => {
  const { page, errors } = await open(`/compare/?a=${encodeURIComponent(HOSTILE)}&b=${encodeURIComponent('"><svg onload=window.pwned=1>')}&plan=${encodeURIComponent(HOSTILE)}`);
  await page.waitForFunction(() => document.querySelector("[data-picker-status]").textContent);
  assert.ok((await status(page)).includes(HOSTILE));
  assert.equal(await page.locator(".picker img, .picker svg, .picker script").count(), 0);
  assert.equal(await page.evaluate(() => window.pwned), undefined);
  assert.equal(await page.inputValue("#cmp-plan"), "consumer_free");
  assert.deepEqual(errors, []);
  await page.context().close();
});

test("hostile vendor data is shown as text, and unsafe links are dropped", { skip }, async () => {
  const { page, errors, offsite } = await open("/compare/?a=openai.com&b=claude.com", {
    data: (d) => {
      const t = d.tools.find((x) => x.domain === "openai.com");
      t.name = HOSTILE;
      t.path = "javascript:window.pwned=1";
      Object.assign(t.plans.consumer_free, {
        status: `x" onclick="window.pwned=1`, trains: HOSTILE, optOut: HOSTILE, optOutHow: HOSTILE, dpa: HOSTILE, dpaUrl: "javascript:window.pwned=1",
        retention: HOSTILE, sources: ["javascript:window.pwned=1", "data:text/html,<script>1</script>", "https://ok.example/policy"], verified: HOSTILE,
      });
    },
  });
  await shown(page);
  for (const label of ["Trains by default?", "Opt-out?", "DPA offered?", "Data retention"]) assert.ok((await row(page, label))[0].includes(HOSTILE), label);
  assert.equal(await page.locator(`${RESULT} img, ${RESULT} script, ${RESULT} [onclick], ${RESULT} [onerror]`).count(), 0);
  const hrefs = await page.locator(`${RESULT} a`).evaluateAll((as) => as.map((a) => a.getAttribute("href")));
  assert.ok(hrefs.includes("https://ok.example/policy"));
  for (const h of hrefs) assert.match(h, /^(https:\/\/|\/(tools|compare)\/)/);
  // A status we don't know is never shown as a finding, and a bad date isn't shown at all.
  assert.equal((await row(page, "Verdict"))[0], "Policy unclear");
  assert.equal((await row(page, "Last verified"))[0], "Not recorded");
  assert.equal(await page.evaluate(() => window.pwned), undefined);
  assert.deepEqual([errors, offsite], [[], []]);
  await page.context().close();
});

for (const width of [375, 1280]) {
  for (const colorScheme of ["light", "dark"]) {
    test(`${width}px ${colorScheme}: the picker and every comparison page fit and are readable`, { skip }, async () => {
      const { page, errors } = await open("/compare/", { width, colorScheme });
      assert.ok((await sideways(page)) <= 0, "/compare/ scrolls sideways");
      // Each verdict style, a long name, and an unchecked plan.
      for (const [a, b, plan] of [["cursor.com", "windsurf.com", "consumer_free"], ["openai.com", "google.com", "consumer_free"], ["groq.com", "hancocyber.com", "consumer_free"], ["cursor.com", "openai.com", "api_sdk"]]) {
        await page.goto(`${SITE}/compare/?a=${a}&b=${b}&plan=${plan}`);
        await shown(page);
        assert.ok((await sideways(page)) <= 0, `${a} vs ${b} scrolls sideways`);
        assert.equal(await page.evaluate((s) => { const w = document.querySelector(`${s} .tablewrap`); return w.scrollWidth - w.clientWidth; }, RESULT), 0, `${a} vs ${b}: table fits`);
        assert.deepEqual(await lowContrast(page, ".picker"), [], `${a} vs ${b}`);
      }
      for (const { slug } of comparisons) {
        await page.goto(`${SITE}/compare/${slug}/`);
        assert.ok((await sideways(page)) <= 0, `${slug} scrolls sideways`);
        assert.deepEqual(await lowContrast(page, "main"), [], slug);
      }
      assert.deepEqual(errors, []);
      await page.context().close();
    });
  }
}

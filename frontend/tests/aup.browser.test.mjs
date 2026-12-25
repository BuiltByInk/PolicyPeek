// Real-browser tests of the AI acceptable use policy panel, /stack/#aup.
// Skips itself without Playwright, like manifest-scan.browser.test.mjs.
import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { existsSync, mkdtempSync, readFileSync, rmSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { extname, join } from "node:path";
import { runAstroBuild, toFileUrl } from "./_helpers.mjs";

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
const STACK = "?tools=openai.com,claude.com,cursor.com,github.com,supabase.com";

let outDir, browser, csp;
before(async () => {
  if (skip) return;
  outDir = mkdtempSync(join(tmpdir(), "pp-aup-"));
  runAstroBuild(outDir);
  csp = /Content-Security-Policy: (.+)/.exec(readFileSync(join(outDir, "_headers"), "utf8"))[1];
  browser = await chromium.launch();
});
after(async () => {
  await browser?.close();
  if (outDir) rmSync(outDir, { recursive: true, force: true });
});

/** `evaluations`: changes the per-plan data before the page gets it, or "fail". */
async function open({ path = `/stack/${STACK}#aup`, width = 1280, colorScheme = "light", evaluations } = {}) {
  const context = await browser.newContext({ viewport: { width, height: 800 }, colorScheme });
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  const page = await context.newPage();
  const errors = [];
  const requests = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  page.on("request", (r) => requests.push(`${r.method()} ${r.url()} ${r.postData() ?? ""}`));
  await page.route("**/*", (route) => {
    const url = new URL(route.request().url());
    if (url.protocol === "blob:") return route.continue();
    if (url.origin !== SITE) return route.abort();
    let file = join(outDir, decodeURIComponent(url.pathname));
    if (existsSync(file) && statSync(file).isDirectory()) file = join(file, "index.html");
    if (!existsSync(file)) return route.fulfill({ status: 404, body: "" });
    let body = readFileSync(file);
    if (evaluations && url.pathname === "/stack/evaluations.json") {
      if (evaluations === "fail") return route.fulfill({ status: 503, body: "" });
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
const download = async (page, kind) => {
  const [file] = await Promise.all([page.waitForEvent("download"), page.click(`[data-aup-run="${kind}"]`)]);
  const path = await file.path();
  return { name: file.suggestedFilename(), path, text: readFileSync(path, "utf8") };
};
const sideways = (page) => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
const section = (md, n) => md.split(/^## /m).find((s) => s.startsWith(`${n}. `));

for (const width of [375, 1280]) {
  for (const colorScheme of ["light", "dark"]) {
    test(`${width}px ${colorScheme}: fill in, copy and download both files`, { skip }, async () => {
      const { page, errors, requests } = await open({ width, colorScheme });
      assert.ok(await page.locator("#aup").evaluate((el) => Math.abs(el.getBoundingClientRect().top) < innerHeight / 2), "#aup is on screen");
      await page.fill("#aup-company", "Smith & Co");
      await page.fill("#aup-email", "it@smith.example");
      const { name, text } = await download(page, "md");
      assert.equal(name, "AI-ACCEPTABLE-USE-POLICY.md");
      assert.ok(text.startsWith("# AI Acceptable Use Policy\n"));
      assert.ok(text.includes("[it@smith.example](mailto:it@smith.example)"));
      assert.match(section(text, 3), /ChatGPT|OpenAI/);
      assert.ok(section(text, 3).includes("(https://help.openai.com/en/articles/5722486-how-your-data-is-used-to-improve-model-performance)"));

      await page.click('[data-aup-run="copy"]');
      await page.waitForFunction(() => document.querySelector("[data-aup-status]").textContent.startsWith("Markdown copied."));
      assert.equal((await page.evaluate(() => navigator.clipboard.readText())).replace(/\r\n/g, "\n"), text);
      assert.equal(await page.inputValue("#aup-text"), text);
      assert.ok((await sideways(page)) <= 0, "no sideways scroll");

      const html = await download(page, "html");
      assert.equal(html.name, "AI-ACCEPTABLE-USE-POLICY.html");
      assert.match(html.text, /@font-face\{font-family:"Geist"/);
      assert.ok(requests.every((r) => /^GET (blob:)?http:\/\/localhost:4999\//.test(r)), "only this site is asked");
      assert.ok(!requests.some((r) => /smith/i.test(r)), "what was typed is never sent");
      assert.ok(!(await page.evaluate(() => JSON.stringify([{ ...localStorage }, { ...sessionStorage }, location.href]))).match(/smith/i), "or saved");
      assert.deepEqual(errors, []);

      const doc = await (await browser.newContext({ viewport: { width, height: 800 }, colorScheme })).newPage();
      const docErrors = [];
      doc.on("console", (m) => m.type() === "error" && docErrors.push(m.text()));
      await doc.setContent(html.text);
      assert.ok((await sideways(doc)) <= 0, "the file fits too");
      assert.equal(await doc.evaluate(() => document.fonts.ready.then(() => document.fonts.check('16px "Geist"') && document.fonts.size)), 1);
      assert.equal(await doc.locator("script").count(), 0);
      assert.ok((await doc.pdf()).length > 5000);
      assert.deepEqual(docErrors, []);
    });
  }
}

test("a changed plan re-sorts the tools, and an unchecked plan is pending", { skip }, async () => {
  const { page, errors } = await open();
  const data = JSON.parse(readFileSync(join(outDir, "stack/evaluations.json"), "utf8"));
  for (const plan of ["consumer_free", "business_team", "api_sdk"]) {
    await page.check(`input[value="${plan}"]`);
    await page.waitForFunction((p) => document.querySelector("[data-context-note]").hidden === (p === "consumer_free"), plan);
    assert.equal(await page.isVisible("[data-aup-preview]"), false, "an old preview is gone");
    const { text } = await download(page, "md");
    for (const domain of new URLSearchParams(STACK).get("tools").split(",")) {
      const e = data.contexts[plan].find((x) => x.domain === domain);
      const want = !e.tier_verified ? 5 : { compliant: 2, compliant_with_caveats: 3, not_compliant: 4 }[e.effective_status] ?? 5;
      assert.deepEqual([2, 3, 4, 5].filter((n) => section(text, n).includes(`(${domain})`)), [want], `${domain} on ${plan}`);
    }
  }
  assert.deepEqual(errors, []);
});

test("works from a sample stack and a dropped manifest", { skip }, async () => {
  const { page } = await open({ path: "/stack/#aup" });
  assert.equal(await page.isVisible("[data-aup-form]"), false);
  assert.ok(await page.isVisible("[data-aup-empty]"));
  await page.click('[data-sample]:text-is("SaaS Operations Team")');
  await page.waitForSelector("[data-aup-form]:visible");
  assert.ok((await download(page, "md")).text.includes("(slack.com)"));
  await page.click("[data-clear-stack]");
  assert.equal(await page.isVisible("[data-aup-form]"), false);
  await page.setInputFiles("[data-import-file]", { name: "package.json", mimeType: "application/json", buffer: Buffer.from('{"dependencies":{"openai":"^4.0.0"}}') });
  await page.waitForFunction(() => document.querySelector('input[value="api_sdk"]').checked);
  const { text } = await download(page, "md");
  assert.ok(text.includes("(openai.com)") && text.includes("API / SDK"));
});

test("hostile company, email and vendor text runs nothing, on the page or in the file", { skip }, async () => {
  const xss = `"></title></style><img src=x onerror="window.pwned=1"><script>window.pwned=1</script>`;
  const { page, errors } = await open({
    evaluations: (data) => {
      for (const list of Object.values(data.contexts)) for (const e of list) Object.assign(e, { name: xss, opt_out_method: xss, opt_out_url: "javascript:window.pwned=1", source_urls: ["javascript:window.pwned=1"] });
    },
  });
  await page.fill("#aup-company", xss);
  await page.fill("#aup-email", `a@b.com"><img src=x onerror=window.pwned=1>`);
  await page.press("#aup-email", "Tab");
  await page.waitForFunction(() => document.querySelector("[data-aup-email-note]").textContent !== "");
  assert.equal(await page.getAttribute("#aup-email", "aria-invalid"), "true");
  const { path, text } = await download(page, "html");
  assert.ok(text.includes("[Security contact email]"));
  assert.doesNotMatch(text, /<script|<img|javascript:/);
  assert.equal(await page.locator("#aup img, #aup script").count(), 0);
  assert.equal(await page.evaluate(() => window.pwned), undefined);
  assert.deepEqual(errors, []);

  // Opened without the file's own CSP too: escaping alone has to be enough.
  for (const html of [text, text.replace(/<meta http-equiv[^>]*>/, "")]) {
    const doc = await (await browser.newContext()).newPage();
    await doc.goto(toFileUrl(path)).catch(() => {});
    await doc.setContent(html);
    await doc.waitForTimeout(100);
    assert.equal(await doc.evaluate(() => window.pwned), undefined);
    assert.equal(await doc.locator('script, img, [onerror], a[href^="javascript:"]').count(), 0);
    assert.ok((await doc.textContent("h1 + p")).includes("<img src=x"), "shown as text");
  }
});

test("missing vendor data gives an error, never a guessed policy", { skip }, async () => {
  const { page } = await open({ evaluations: "fail" });
  await page.click('[data-aup-run="md"]');
  await page.waitForFunction(() => document.querySelector("[data-aup-status]").textContent.startsWith("Couldn't load"));
  assert.equal(await page.isVisible("[data-aup-preview]"), false);
});

test("/aup/ leads to the panel, and every footer links it", { skip }, () => {
  const rules = readFileSync(join(outDir, "_redirects"), "utf8").split("\n");
  for (const from of ["/aup", "/aup/"]) assert.ok(rules.includes(`${from} /stack/#aup 302`), from);
  assert.match(readFileSync(join(outDir, "index.html"), "utf8"), /<footer[\s\S]*href="\/stack\/#aup"/);
});

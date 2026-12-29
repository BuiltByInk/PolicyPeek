// Real-browser tests of dropping and pasting project files on /stack/. Skips
// itself without Playwright, like pro-keys-and-report.browser.test.mjs.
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
  outDir = mkdtempSync(join(tmpdir(), "pp-manifest-"));
  runAstroBuild(outDir);
  csp = /Content-Security-Policy: (.+)/.exec(readFileSync(join(outDir, "_headers"), "utf8"))[1];
  browser = await chromium.launch();
});
after(async () => {
  await browser?.close();
  if (outDir) rmSync(outDir, { recursive: true, force: true });
});

async function open(path = "/stack/") {
  const page = await (await browser.newContext()).newPage();
  const errors = [];
  const requests = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  page.on("request", (r) => requests.push({ method: r.method(), url: r.url(), body: r.postData() }));
  // Records which files the page opens.
  await page.addInitScript(() => {
    window.opened = [];
    for (const m of ["text", "arrayBuffer", "stream", "slice"]) {
      const original = Blob.prototype[m];
      Blob.prototype[m] = function (...a) {
        window.opened.push(this.name);
        return original.apply(this, a);
      };
    }
  });
  await page.route("**/*", (route) => {
    const url = new URL(route.request().url());
    if (url.origin !== SITE) return route.abort();
    let file = join(outDir, decodeURIComponent(url.pathname));
    if (existsSync(file) && statSync(file).isDirectory()) file = join(file, "index.html");
    if (!existsSync(file)) return route.fulfill({ status: 404, body: "" });
    return route.fulfill({ contentType: TYPES[extname(file)] ?? "application/octet-stream", headers: { "content-security-policy": csp }, body: readFileSync(file) });
  });
  await page.goto(SITE + path);
  await page.waitForSelector("[data-import]:visible");
  requests.length = 0;
  return { page, errors, requests };
}

const drop = (page, files, target = "[data-drop]") =>
  page.evaluate(
    ([list, sel]) => {
      const data = new DataTransfer();
      for (const [name, text] of list) data.items.add(new File([text], name));
      const el = document.querySelector(sel);
      for (const type of ["dragover", "drop"]) {
        const e = new DragEvent(type, { dataTransfer: data, bubbles: true, cancelable: true });
        el.dispatchEvent(e);
        if (!e.defaultPrevented) throw new Error(`${type}: the browser would open the file`);
      }
    },
    [files, target],
  );
const message = async (page, re) => {
  await page.waitForFunction((s) => new RegExp(s).test(document.querySelector("[data-import-msg]").textContent), re.source);
  return page.textContent("[data-import-msg]");
};
const stack = (page) => page.evaluate(() => JSON.parse(localStorage.getItem("policypeek:stack:v1") ?? "[]"));

test("dropped files fill the stack, verdicts, badge and Trust Report, and nothing is sent", { skip }, async () => {
  const { page, errors, requests } = await open();
  assert.equal(await page.textContent(".local-badge"), "Parsed locally in your browser — nothing is uploaded");
  // On the heading, not the box: the whole page takes the drop.
  await drop(page, [["package.json", '{"dependencies":{"openai":"4","private-s3cret-pkg":"1"}}'], ["requirements.txt", "anthropic==1\n"], ["Dockerfile", "FROM vllm/vllm-openai\n"]], "h1");
  const msg = await message(page, /API \/ SDK terms/);
  assert.match(msg, /package\.json: Added [^.]+\.requirements\.txt: Added [^.]+\.Dockerfile: No AI vendors we know were found\. Not rated yet: vLLM\./);
  assert.deepEqual(await stack(page), ["claude.com", "openai.com"]);
  assert.equal(await page.textContent("[data-total]"), "2");

  const rows = await page.locator("[data-found-body] tr").all();
  assert.equal(rows.length, 2);
  for (const row of rows) assert.equal(await row.locator(".tc-pill").count(), 3, "one verdict per plan");
  assert.match(await page.textContent("[data-found-body]"), /openai \(package\.json, line 1\)/);
  assert.notEqual(await rows[0].locator(".tc-pill").first().evaluate((el) => getComputedStyle(el).backgroundColor), "rgba(0, 0, 0, 0)", "coloured");
  assert.equal(await page.isChecked('input[value="api_sdk"]'), true);
  assert.match(await page.getAttribute("[data-badge-img]", "alt"), /\(API\), 2 tools/);

  await page.setViewportSize({ width: 380, height: 800 });
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 380, "no sideways scroll on a phone");
  await page.click("[data-found-report]");
  await page.waitForSelector("[data-report]:visible");
  assert.equal(await page.locator("[data-report-body] tr").count(), 2);
  assert.ok(requests.every((r) => r.method === "GET" && !r.body && r.url.startsWith(SITE)), JSON.stringify(requests));
  assert.doesNotMatch(JSON.stringify(requests), /s3cret|openai|package/);
  assert.doesNotMatch(await page.evaluate(() => JSON.stringify([{ ...localStorage }, { ...sessionStorage }, location.href])), /s3cret/);
  assert.deepEqual(errors, []);
});

test("pasting works, and keeps the plan and tools already chosen", { skip }, async () => {
  const { page } = await open("/stack/?tools=figma.com");
  await page.fill("[data-import-text]", "[package]\nname = \"x\"\n[dependencies]\nasync-openai = \"0.27\"\n");
  await page.click("[data-import-run]");
  await page.waitForSelector("[data-found]:visible");
  assert.deepEqual(await stack(page), ["figma.com", "openai.com"]);
  assert.equal(await page.isChecked('input[value="consumer_free"]'), true);
  await page.click("[data-clear-stack]");
  assert.equal(await page.isVisible("[data-found]"), false);
});

test("a .env or an oversized file is refused without being opened", { skip }, async () => {
  const { page, requests } = await open();
  await drop(page, [[".env", "OPENAI_API_KEY=s3cret"], [".env.local", "OPENAI_API_KEY=s3cret"], ["go.mod", "x".repeat(256 * 1024 + 1)], [".env.example", "ANTHROPIC_API_KEY=\n"]]);
  const msg = await message(page, /\.env\.example: Added/);
  assert.match(msg, /\.env: Refused and not opened\..*\.env\.local: Refused and not opened\..*go\.mod: Too large\. The limit is 256 KB\./);
  assert.equal(await page.locator("[data-import-msg] .warn").count(), 3);
  assert.deepEqual(await page.evaluate(() => window.opened), [".env.example"]);
  assert.deepEqual(await stack(page), ["claude.com"]);

  await page.setInputFiles("[data-import-file]", { name: ".env.production", mimeType: "text/plain", buffer: Buffer.from("OPENAI_API_KEY=s3cret") });
  await message(page, /\.env\.production: Refused/);
  assert.ok(!(await page.evaluate(() => window.opened)).includes(".env.production"));
  assert.doesNotMatch((await page.content()) + JSON.stringify(requests), /s3cret/);
});

test("any refused paste is wiped from the box", { skip }, async () => {
  const { page, errors, requests } = await open();
  const value = "a1b2c3d4".repeat(4);
  const secret = /real passwords or API keys/;
  for (const [text, why] of [
    [`OPENAI_API_KEY=${value}`, secret],
    [`-----BEGIN ${"PRIVATE"} KEY-----\nMIIE+/${value}==`, secret],
    [`sk-${"proj"}-${value}`, secret],
    [`OPENAI_API_KEY: ${value}`, secret],
    [`{"OPENAI_API_KEY":"${value}"}`, secret],
    ["hunter2 is my password!", /Not a file we can read/],
    ['{"password":"hunter2"', /isn't valid JSON/],
    ['{"password":"hunter2"}', /No dependencies/],
    [`${value}\n`.repeat(9000), /Too large/],
  ]) {
    // Not fill(), which takes over 30 s on the large one.
    await page.$eval("[data-import-text]", (box, t) => (box.value = t), text);
    await page.click("[data-import-run]");
    const msg = await message(page, why);
    assert.ok(!msg.includes("a1b2") && !msg.includes("hunter2"));
    assert.equal(await page.inputValue("[data-import-text]"), "", text.slice(0, 60));
  }
  assert.deepEqual(await stack(page), []);
  assert.doesNotMatch(JSON.stringify(requests), /a1b2|hunter2/);
  assert.deepEqual(errors, []);
});

test("hostile names and content show as text and run nothing", { skip }, async () => {
  const { page, errors } = await open();
  const xss = `<img src=x onerror="window.pwned=1"><script>window.pwned=1</script>`;
  const domain = "<img src=x onerror=window.pwned=1>";
  await drop(page, [
    [`${xss}.txt`, xss],
    ["package.json", JSON.stringify({ dependencies: { [xss]: xss, openai: xss, __proto__x: "1" } })],
    [".mcp.json", JSON.stringify({ mcpServers: { [xss]: { command: xss, url: `https://evil.example/${xss}`, env: { [xss]: xss } } } })],
    ["ai-pbom.json", JSON.stringify({ payload: { vendors: [{ domain }] } })],
  ]);
  await page.waitForSelector('[data-verify][data-state="unsigned"]');
  const msg = await page.textContent("[data-import-msg]");
  assert.ok(msg.includes(domain), msg);
  assert.match(msg, /Not rated yet: evil\.example/);
  assert.equal(await page.locator("[data-import] img, [data-import] script").count(), 0);
  assert.deepEqual(await stack(page), ["openai.com"]);
  assert.equal(await page.evaluate(() => window.pwned), undefined);
  assert.deepEqual(errors, []);
});

// Real-browser tests of the GitHub repo scan and the scorecard on /stack/, with
// GitHub's API mocked and the site's real CSP. Skips itself without Playwright.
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
const API = "https://api.github.com/repos/";
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".woff2": "font/woff2" };

let outDir, browser, csp;
before(async () => {
  if (skip) return;
  outDir = mkdtempSync(join(tmpdir(), "pp-repo-"));
  runAstroBuild(outDir);
  csp = /Content-Security-Policy: (.+)/.exec(readFileSync(join(outDir, "_headers"), "utf8"))[1];
  browser = await chromium.launch();
});
after(async () => {
  await browser?.close();
  if (outDir) rmSync(outDir, { recursive: true, force: true });
});

const REPO = {
  "package.json": '{"dependencies":{"openai":"4"}}',
  "requirements.txt": "anthropic==1\n",
  Dockerfile: "FROM vllm/vllm-openai\n",
  ".env": "OPENAI_API_KEY=s3cret",
  "README.md": "hi",
};

/** `repos`: "owner/repo" -> files, or a { status, headers } answer. `saved`: the visitor's stack. */
async function open(path, repos = {}, saved = null) {
  const context = await browser.newContext({ acceptDownloads: true, permissions: ["clipboard-read", "clipboard-write"] });
  const page = await context.newPage();
  const errors = [];
  const github = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  page.on("console", (m) => m.type() === "error" && !/status of 40/.test(m.text()) && errors.push(m.text()));
  if (saved) await page.addInitScript((s) => localStorage.getItem("policypeek:stack:v1") ?? localStorage.setItem("policypeek:stack:v1", s), JSON.stringify(saved));
  await page.route("**/*", (route) => {
    const request = route.request();
    const href = request.url();
    if (href.startsWith(API)) {
      github.push({ url: href, method: request.method(), headers: request.headers() });
      const [name, file] = href.slice(API.length).split("/contents");
      const repo = repos[name];
      const headers = { "access-control-allow-origin": "*", "access-control-expose-headers": "X-RateLimit-Remaining, X-RateLimit-Reset" };
      if (!repo || repo.status) return route.fulfill({ status: repo?.status ?? 404, headers: { ...headers, ...repo?.headers }, body: "{}" });
      if (file) return route.fulfill({ headers, body: repo[file.slice(1)] });
      return route.fulfill({ headers, json: Object.entries(repo).map(([n, text]) => ({ name: n, type: "file", size: text.length })) });
    }
    const url = new URL(href);
    if (url.origin !== SITE) return route.abort();
    let file = join(outDir, decodeURIComponent(url.pathname));
    if (existsSync(file) && statSync(file).isDirectory()) file = join(file, "index.html");
    if (!existsSync(file)) return route.fulfill({ status: 404, body: "" });
    return route.fulfill({ contentType: TYPES[extname(file)] ?? "application/octet-stream", headers: { "content-security-policy": csp }, body: readFileSync(file) });
  });
  await page.goto(SITE + path);
  await page.waitForSelector("[data-import]:visible");
  return { page, errors, github };
}
const stack = (page) => page.evaluate(() => JSON.parse(localStorage.getItem("policypeek:stack:v1") ?? "[]"));
const text = async (page, sel, re) => {
  await page.waitForFunction(([s, r]) => new RegExp(r).test(document.querySelector(s).textContent), [sel, re.source]);
  return page.textContent(sel);
};
const scan = async (page, repo) => {
  await page.fill("[data-repo-input]", repo);
  await page.click("[data-repo-run]");
};
const MSG = "[data-import-msg]";
const alt = (page) => page.getAttribute("[data-score-img]", "alt");
async function download(page) {
  const [file] = await Promise.all([page.waitForEvent("download"), page.click("[data-score-download]")]);
  return { name: file.suggestedFilename(), svg: readFileSync(await file.path(), "utf8") };
}

test("a repo address fills the stack, and Undo brings the old one back", { skip }, async () => {
  const { page, errors, github } = await open("/stack/", { "acme/app": REPO }, ["figma.com"]);
  assert.equal(github.length, 0, "nothing is asked before the visitor does");
  await scan(page, "https://github.com/acme/app");
  const msg = await text(page, MSG, /Only the top folder/);
  assert.match(msg, /package\.json: Added [^.]+\.requirements\.txt: Added [^.]+\.Dockerfile: No AI vendors we know were found\. Not rated yet: vLLM\./);
  assert.deepEqual(await stack(page), ["claude.com", "openai.com"]);
  assert.equal(await page.isChecked('input[value="api_sdk"]'), true);
  assert.match(await alt(page), /^AI Privacy Scorecard for acme\/app: 2 vendors on API \/ SDK terms\..*1 more found, not rated yet/);

  assert.deepEqual(github.map((r) => r.url.split("/contents")[1]).sort(), ["", "/Dockerfile", "/package.json", "/requirements.txt"]);
  for (const r of github) {
    assert.equal(r.method, "GET");
    for (const h of ["authorization", "cookie", "referer"]) assert.equal(r.headers[h], undefined, h);
  }
  assert.doesNotMatch(await page.content(), /s3cret/);

  // Any change to the stack means the card is no longer about that repo.
  await page.click('[aria-label^="Remove "]');
  assert.match(await alt(page), /^AI Privacy Scorecard: 1 vendor /);
  assert.equal(await page.isVisible("[data-score-link]"), false);
  await page.click("text=Undo and restore my stack");
  assert.deepEqual(await stack(page), ["figma.com"]);
  assert.deepEqual(errors, []);
});

test("a ?repo= link scans on open, shows the card and can be copied again", { skip }, async () => {
  const { page, errors } = await open("/stack/?repo=acme/app&plan=business_team", { "acme/app": REPO }, ["figma.com"]);
  await text(page, "[data-score-status]", /Scanned acme\/app just now/);
  assert.deepEqual(await stack(page), ["claude.com", "openai.com"]);
  await page.waitForFunction(() => /Business \/ team/.test(document.querySelector("[data-score-img]").alt));
  await page.click("[data-score-link]");
  await text(page, "[data-score-link]", /Copied!/);
  assert.equal(await page.evaluate(() => navigator.clipboard.readText()), `${SITE}/stack/?repo=acme/app&plan=business_team`);
  await page.click("[data-score-status] button");
  assert.deepEqual(await stack(page), ["figma.com"]);
  assert.equal(new URL(page.url()).search, "");
  assert.deepEqual(errors, []);
});

test("a link that names its tools wins over ?repo=", { skip }, async () => {
  const { page, github } = await open("/stack/?tools=figma.com&repo=acme/app", { "acme/app": REPO });
  await page.waitForSelector("[data-score]:visible");
  assert.deepEqual([await stack(page), github.length], [["figma.com"], 0]);
});

test("a failed scan leaves the stack alone and says why", { skip }, async () => {
  const reset = String(Math.floor(Date.now() / 1000) + 1200);
  const { page, errors } = await open("/stack/?repo=acme/gone", { "acme/busy": { status: 403, headers: { "x-ratelimit-remaining": "0", "x-ratelimit-reset": reset } }, "acme/docs": { "README.md": "x" }, "acme/plain": { "package.json": '{"dependencies":{"left-pad":"1"}}' } }, ["figma.com"]);
  assert.match(await text(page, "[data-shared-banner]", /no public repo/), /The stack below is your own saved one/);
  for (const [repo, why] of [["acme/busy", /Try again in about 20 minutes/], ["acme/docs", /None of the project files/], ["acme/plain", /No AI vendors we rate were found/], ["nope", /isn't a GitHub repo/]]) {
    await scan(page, repo);
    await text(page, MSG, why);
  }
  assert.deepEqual(await stack(page), ["figma.com"]);
  assert.deepEqual(errors, []);
});

test("a file that can't be used marks the card as a partial scan", { skip }, async () => {
  const { page } = await open("/stack/", { "a/big": { ...REPO, "go.mod": "x".repeat(256 * 1024 + 1) }, "a/empty": { ...REPO, "package.json": '{"name":"x"}' } });
  await scan(page, "a/big");
  await text(page, MSG, /go\.mod: Too large/);
  await page.waitForFunction(() => /a\/big \(partial scan\)/.test(document.querySelector("[data-score-img]").alt));
  await scan(page, "a/empty");
  await page.waitForFunction(() => /a\/empty: /.test(document.querySelector("[data-score-img]").alt));
});

test("the downloaded scorecard is a valid picture on its own, with Geist inside", { skip }, async () => {
  const { page, errors } = await open("/stack/?tools=openai.com,claude.com,figma.com,slack.com");
  const { name, svg } = await download(page);
  assert.equal(name, "ai-privacy-scorecard.svg");
  assert.match(svg, /font\/woff2;base64,/);
  assert.match(svg, /Policy data from PolicyPeek/);
  // On a blank page: some Chromium versions apply the site's CSP to a document parsed on it.
  const blank = await page.context().newPage();
  assert.equal(await blank.evaluate((s) => new DOMParser().parseFromString(s, "image/svg+xml").querySelector("parsererror, script, image, a, foreignObject"), svg), null);
  await page.waitForFunction(() => document.querySelector("[data-score-img]").naturalWidth === 1200);
  // Under the site's CSP the font inside the picture is really used: without it the text looks different.
  const same = await page.evaluate(async (withFont) => {
    const draw = async (markup) => {
      const img = new Image();
      img.src = `data:image/svg+xml,${encodeURIComponent(markup)}`;
      await img.decode();
      const canvas = document.createElement("canvas");
      [canvas.width, canvas.height] = [1200, 630];
      const pen = canvas.getContext("2d");
      // The first draw can come before the font is ready.
      pen.drawImage(img, 0, 0);
      await new Promise((done) => setTimeout(done, 300));
      pen.clearRect(0, 0, 1200, 630);
      pen.drawImage(img, 0, 0);
      return canvas.toDataURL();
    };
    const plain = withFont.replace(/<style>.*<\/style>/, "");
    return [(await draw(plain)) === (await draw(plain)), (await draw(withFont)) === (await draw(plain))];
  }, svg);
  assert.deepEqual(same, [true, false]);
  await page.setViewportSize({ width: 380, height: 800 });
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 380, "no sideways scroll on a phone");
  assert.deepEqual(errors, []);
});

test("hostile ?repo= values and repo content run nothing and are never requested", { skip }, async () => {
  const xss = `<img src=x onerror="window.pwned=1"><script>window.pwned=1</script>`;
  for (const bad of [xss, "../../user", "acme/..", "https://evil.example/a/b", "a/b/../../c"]) {
    const { page, errors, github } = await open(`/stack/?repo=${encodeURIComponent(bad)}`);
    await text(page, MSG, /isn't a GitHub repo/);
    assert.equal(github.length, 0, bad);
    assert.equal(await page.evaluate(() => window.pwned), undefined);
    assert.deepEqual(errors, []);
  }
  const { page, errors } = await open("/stack/?repo=evil/repo", {
    "evil/repo": {
      "package.json": JSON.stringify({ dependencies: { openai: xss, [xss]: xss } }),
      ".mcp.json": JSON.stringify({ mcpServers: { [xss]: { url: `https://evil.example/${xss}`, env: { [xss]: xss } } } }),
      Dockerfile: xss,
      [xss]: xss,
    },
  });
  await text(page, "[data-score-status]", /Scanned evil\/repo/);
  assert.deepEqual(await stack(page), ["openai.com"]);
  assert.equal(await page.locator("[data-import] img, [data-import] script, [data-score-status] img").count(), 0);
  assert.doesNotMatch((await download(page)).svg, /onerror|<script/);
  assert.equal(await page.evaluate(() => window.pwned), undefined);
  assert.deepEqual(errors, []);
});

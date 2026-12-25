// Real-browser tests of "API & MCP Keys" and the alert webhook on /watchlist/ and the Trust Report on
// /stack/. The API is mocked. Skips itself without Playwright, like submit-form.test.mjs.
import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { existsSync, mkdtempSync, readFileSync, rmSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { extname, join } from "node:path";
import { evaluateContext, generateEd25519KeyPair, signPbomPayload } from "../../packages/core/src/index.ts";
import { snapshotTools } from "../../packages/cli/src/catalog.ts";
import { exportPbom } from "../src/lib/stackImport.ts";
import { packDocument } from "../src/lib/trustReport.ts";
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
const API = "http://api.test";
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".woff2": "font/woff2" };
const KEY = `pp_live_Ab3-${"x".repeat(39)}`;

let outDir, browser, pair, signedDoc;
before(async () => {
  if (skip) return;
  outDir = mkdtempSync(join(tmpdir(), "pp-keys-report-"));
  runAstroBuild(outDir, { env: { ...process.env, PUBLIC_API_BASE_URL: API } });
  browser = await chromium.launch();
  pair = await generateEd25519KeyPair("k1");
  const contexts = { api_sdk: snapshotTools().map((t) => evaluateContext(t, "api_sdk")) };
  const { payload } = exportPbom(["claude.com", "openai.com"], "api_sdk", { snapshot_date: "2026-12-23", contexts });
  payload.project.name = 'Acme <img src=x onerror="window.pwned=1">';
  signedDoc = await signPbomPayload(payload, { privateJwk: pair.privateJwk, kid: "k1" });
});
after(async () => {
  await browser?.close();
  if (outDir) rmSync(outDir, { recursive: true, force: true });
});

async function open(path, api, init) {
  const context = await browser.newContext({ permissions: ["clipboard-read", "clipboard-write"] });
  const page = await context.newPage();
  const errors = [];
  const requests = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  page.on("request", (r) => requests.push(r.url()));
  if (init) await page.addInitScript(init);
  await page.route("**/*", async (route) => {
    const req = route.request();
    const url = new URL(req.url());
    if (url.origin === API) {
      const cors = { "access-control-allow-origin": SITE, "access-control-allow-credentials": "true", "access-control-allow-headers": "content-type, authorization", "access-control-allow-methods": "GET, POST, PUT, DELETE" };
      if (req.method() === "OPTIONS") return route.fulfill({ status: 204, headers: cors });
      const { status = 200, json } = api(req.method(), url.pathname, req.postDataJSON());
      return route.fulfill({ status, headers: cors, json });
    }
    if (url.origin !== SITE) return route.abort();
    let file = join(outDir, decodeURIComponent(url.pathname));
    if (existsSync(file) && statSync(file).isDirectory()) file = join(file, "index.html");
    if (!existsSync(file)) return route.fulfill({ status: 404, body: "" });
    return route.fulfill({ contentType: TYPES[extname(file)] ?? "application/octet-stream", body: readFileSync(file) });
  });
  await page.goto(SITE + path);
  return { page, errors, requests };
}

function account(apiKeys) {
  const keys = [];
  const limits = { monitoringActive: true, maxTools: 75, maxWatchlists: 25, customPolicyUrls: apiKeys, slackAlerts: true, apiKeys };
  const api = (method, path, body) => {
    if (path === "/v1/auth/me") return { json: { user: { email: "a@example.com", plan: apiKeys ? "pro" : "starter", subscription_status: "active", limits } } };
    if (path === "/v1/watchlist") return { json: { watchlists: [{ id: 1, name: "Main", alert_email: null, slack_webhook_url: null, items: [] }], limits, total_tools: 0 } };
    if (path === "/v1/auth/logout") return { json: { ok: true } };
    if (path.startsWith("/v1/account/api-keys")) {
      if (method === "GET") return { json: { ok: true, max_active: 5, keys } };
      if (method === "POST") {
        const key = { id: keys.length + 1, label: body.label, masked_key: `${KEY.slice(0, 12)}...`, created_at: "2026-12-24T10:00:00.000Z", last_used_at: null, revoked_at: null };
        keys.unshift(key);
        return { status: 201, json: { ok: true, api_key: KEY, key } };
      }
      keys.find((k) => k.id === Number(path.split("/").pop())).revoked_at = "2026-12-24T11:00:00.000Z";
      return { json: { ok: true } };
    }
    throw new Error(`unexpected ${method} ${path}`);
  };
  return { api, keys };
}
const signIn = () => sessionStorage.setItem("policypeek:session:v1", "test-session-token-000000");

test("a Pro customer creates, copies once and revokes a key", { skip }, async () => {
  const { page, errors } = await open("/watchlist/", account(true).api, signIn);
  await page.waitForSelector("[data-key-empty]:visible");
  assert.match(await page.textContent('[data-snip="cli"]'), /^POLICYPEEK_API_KEY=pp_live_YOUR_KEY npx policypeek scan --format pbom --sign/);

  await page.fill("#key-label", "<b>CI</b>");
  await page.click("[data-key-create]");
  await page.waitForSelector("[data-key-new]:visible");
  assert.equal(await page.inputValue("[data-key-value]"), KEY);
  await page.click("[data-key-copy]");
  assert.equal(await page.evaluate(() => navigator.clipboard.readText()), KEY);
  assert.ok((await page.textContent('[data-snip="cli"]')).includes(KEY));
  assert.equal(JSON.parse(await page.textContent('[data-snip="mcp"]')).mcpServers.policypeek.env.POLICYPEEK_API_KEY, KEY);
  assert.match(await page.textContent("[data-key-tbody]"), /<b>CI<\/b>pp_live_Ab3-\.\.\.2026-12-24NeverActive/);
  const stored = await page.evaluate(() => JSON.stringify([{ ...localStorage }, { ...sessionStorage }, location.href]));
  assert.ok(!stored.includes("pp_live_"), "never stored or put in the address");

  await page.click("[data-key-done]");
  assert.ok(!(await page.content()).includes(KEY), "gone from the page");
  assert.equal(await page.inputValue("[data-key-value]"), "");

  page.on("dialog", (d) => d.accept());
  await page.click("[data-key-tbody] button");
  await page.waitForFunction(() => document.querySelector("[data-key-tbody]").textContent.includes("Revoked 2026-12-24"));
  assert.deepEqual(errors, []);
});

test("signing out wipes a new key, and other plans never see the section", { skip }, async () => {
  const pro = await open("/watchlist/", account(true).api, signIn);
  await pro.page.fill("#key-label", "CI");
  await pro.page.click("[data-key-create]");
  await pro.page.waitForSelector("[data-key-new]:visible");
  await pro.page.click("[data-wl-logout]");
  await pro.page.waitForSelector("[data-wl-signed-out]:visible");
  assert.ok(!(await pro.page.content()).includes(KEY));

  const starter = await open("/watchlist/", account(false).api, signIn);
  await starter.page.waitForSelector("[data-wl-user-plan]:visible");
  assert.equal(await starter.page.isVisible("[data-wl-keys]"), false);
  assert.ok(!starter.requests.some((u) => u.includes("api-keys")));
});

const HOOK = "https://hooks.example.com/policypeek";
const SECRET = `ppwh_${"s".repeat(43)}`;

/** A Starter account whose settings are really saved, like the backend does. */
function hookAccount() {
  const wl = { id: 1, name: "Main", alert_email: null, slack_webhook_url: null, webhook_type: null, webhook_url: null, webhook_has_secret: false, items: [] };
  const other = { ...wl, id: 2, name: "Second", webhook_type: "slack", webhook_url: "https://hooks.slack.com/services/saved" };
  const puts = [];
  const tests = [];
  const plain = account(false).api;
  const api = (method, path, body) => {
    if (path === "/v1/watchlist") return { json: { ...plain(method, path).json, watchlists: [wl, other] } };
    if (path === "/v1/watchlist/1/test-webhook") {
      tests.push(method);
      return tests.length === 1 ? { json: { ok: true, message: "Test sent. Check your server." } } : { status: 429, json: { error: "rate_limited", message: "Wait a moment and try again." } };
    }
    if (path === "/v1/watchlist/1") {
      puts.push(body);
      if (body.webhook_url?.includes("bad")) return { status: 400, json: { error: "invalid_webhook_url", message: "Use an https:// address." } };
      Object.assign(wl, { webhook_type: body.webhook_type, webhook_url: body.webhook_url });
      if (body.webhook_secret_action || body.webhook_type !== "generic") wl.webhook_has_secret = body.webhook_secret_action === "generate";
      return { json: { ok: true, watchlist: wl, ...(body.webhook_secret_action === "generate" ? { webhook_secret: SECRET } : {}) } };
    }
    return plain(method, path, body);
  };
  return { api, puts, tests };
}

test("a Starter customer saves a signed webhook, sees the secret once, and sends a test", { skip }, async () => {
  const { api, puts, tests } = hookAccount();
  const { page } = await open("/watchlist/", api, signIn);
  await page.waitForSelector("[data-wl-hook-type]:visible");
  assert.deepEqual([await page.isVisible("[data-wl-hook]"), await page.isVisible("[data-wl-hook-test]")], [false, false]);
  const msg = (text) => page.waitForFunction((t) => document.querySelector("[data-wl-settings-msg]").textContent.includes(t), text);
  const submit = () => page.click("[data-wl-settings-form] button[type=submit]");

  for (const type of ["slack", "teams", "discord"]) {
    await page.selectOption("[data-wl-hook-type]", type);
    assert.deepEqual([await page.isVisible("[data-wl-hook-url]"), await page.isVisible("[data-wl-sign]")], [true, false], type);
  }
  await page.selectOption("[data-wl-hook-type]", "generic");
  await page.fill("[data-wl-hook-url]", "https://bad.example.com/");
  await submit();
  await msg("Not saved. Use an https:// address.");

  await page.fill("[data-wl-hook-url]", HOOK);
  await page.check("[data-wl-sign-on]");
  await submit();
  await msg("Alert settings saved.");
  assert.deepEqual(puts.at(-1), { name: "Main", alert_email: null, webhook_type: "generic", webhook_url: HOOK, webhook_secret_action: "generate" });
  assert.equal(await page.inputValue("[data-wl-secret-value]"), SECRET);
  await page.click("[data-wl-secret-copy]");
  assert.equal(await page.evaluate(() => navigator.clipboard.readText()), SECRET);
  assert.ok(!(await page.evaluate(() => JSON.stringify([{ ...localStorage }, { ...sessionStorage }, location.href]))).includes("ppwh_"), "never stored or put in the address");
  await page.click("[data-wl-secret-done]");
  assert.deepEqual([await page.isVisible("[data-wl-secret]"), await page.inputValue("[data-wl-secret-value]")], [false, ""]);

  await page.click("[data-wl-hook-test]");
  await msg("Test sent. Check your server.");
  await page.click("[data-wl-hook-test]");
  await msg("Wait a moment and try again.");
  await page.fill("[data-wl-hook-url]", `${HOOK}2`);
  await page.click("[data-wl-hook-test]");
  await msg("Save your changes first");
  assert.equal(tests.length, 2);

  // Saving again keeps the secret, and unticking removes it.
  await page.fill("[data-wl-hook-url]", HOOK);
  await submit();
  await msg("Alert settings saved.");
  assert.ok(!("webhook_secret_action" in puts.at(-1)));
  await page.uncheck("[data-wl-sign-on]");
  await submit();
  await msg("Alert settings saved.");
  assert.equal(puts.at(-1).webhook_secret_action, "remove");

  await page.selectOption("[data-wl-hook-type]", "");
  await submit();
  await msg("Alert settings saved.");
  assert.deepEqual([puts.at(-1).webhook_type, puts.at(-1).webhook_url], [null, null]);
});

test("a new signing secret disappears when the workspace changes, and a saved Slack webhook still shows", { skip }, async () => {
  const { page, errors } = await open("/watchlist/", hookAccount().api, signIn);
  await page.waitForSelector("[data-wl-hook-type]:visible");
  await page.selectOption("[data-wl-hook-type]", "generic");
  await page.fill("[data-wl-hook-url]", HOOK);
  await page.check("[data-wl-sign-on]");
  await page.click("[data-wl-settings-form] button[type=submit]");
  await page.waitForSelector("[data-wl-secret]:visible");
  await page.selectOption("[data-wl-select]", "2");
  assert.equal(await page.inputValue("[data-wl-secret-value]"), "");
  assert.deepEqual([await page.inputValue("[data-wl-hook-type]"), await page.inputValue("[data-wl-hook-url]")], ["slack", "https://hooks.slack.com/services/saved"]);
  assert.deepEqual(errors, []);
});

const jwksApi = () => ({ json: { keys: [pair.publicJwk] } });
const copyReportLink = async (page) => {
  await page.click("[data-report-link]");
  await page.waitForFunction(() => document.querySelector("[data-report-msg]").textContent.startsWith("Link copied"));
  return page.evaluate(() => navigator.clipboard.readText());
};
const title = (page) => page.textContent("[data-report-title]");

test("an unsigned report says so, is shareable, and offers the upgrade", { skip }, async () => {
  const { page, errors } = await open("/stack/?tools=claude.com,elevenlabs.io", jwksApi);
  await page.click('input[value="api_sdk"]');
  await page.click("[data-open-report]");
  await page.waitForSelector("[data-report]:visible");
  assert.equal(await title(page), "AI Privacy Trust Report");
  assert.equal(await page.textContent("[data-report-status-title]"), "Not signed");
  assert.equal(await page.getAttribute("[data-report-cta] a", "href"), "/pricing/");
  assert.equal(await page.isVisible("[data-stack-main]"), false);
  assert.match(await page.textContent("[data-report-body]"), /Not on file/);
  assert.equal(await page.isVisible("[data-report-star]"), true);

  const link = await copyReportLink(page);
  const shared = await open(link.replace(SITE, ""), jwksApi);
  await shared.page.waitForSelector("[data-report]:visible");
  assert.equal(await shared.page.textContent("[data-report-body]"), await page.textContent("[data-report-body]"));
  assert.match(await shared.page.textContent("[data-report-meta]"), /API \/ SDK/);

  await page.emulateMedia({ media: "print" });
  assert.deepEqual([await page.isVisible("[data-report-cta]"), await page.isVisible(".report-actions"), await page.isVisible(".report-table")], [false, false, true]);
  assert.deepEqual(errors.concat(shared.errors), []);
});

test("a signed file opens a verified report, whose link is checked again by the reader", { skip }, async () => {
  const { page, errors } = await open("/stack/", jwksApi);
  await page.fill("[data-import-text]", JSON.stringify(signedDoc));
  await page.click("[data-import-run]");
  await page.click("[data-open-signed]");
  await page.waitForSelector("[data-report]:visible");
  assert.equal(await title(page), "Verified AI Privacy Trust Report");
  assert.equal(await page.isVisible("[data-report-cta]"), false);
  const link = await copyReportLink(page);

  const shared = await open(link.replace(SITE, ""), jwksApi, () => localStorage.setItem("policypeek:stack:v1", '["figma.com"]'));
  await shared.page.waitForSelector("[data-report]:visible");
  assert.equal(await title(shared.page), "Verified AI Privacy Trust Report");
  assert.match(await shared.page.textContent("[data-report-meta]"), /Acme <img/);
  assert.equal(await shared.page.evaluate(() => window.pwned), undefined);
  assert.equal(await shared.page.evaluate(() => localStorage.getItem("policypeek:stack:v1")), '["figma.com"]', "the reader's own stack is untouched");
  assert.ok(!shared.requests.some((u) => u.includes("report=")), "the document is never sent to a server");
  assert.deepEqual(errors.concat(shared.errors), []);
});

test("a changed, unsigned or own-key document never gets a verified report", { skip }, async () => {
  const forged = structuredClone(signedDoc);
  forged.payload.vendors[0].dpa_available = "yes";
  forged.payload.vendors[0].zero_data_retention = "yes";
  for (const doc of [forged, { payload: signedDoc.payload }]) {
    const { page } = await open(`/stack/#report=${await packDocument(doc)}`, jwksApi);
    await page.waitForSelector("[data-shared-banner]:visible");
    assert.match(await page.textContent("[data-shared-banner]"), /signature check failed/);
    assert.equal(await page.isVisible("[data-report]"), false);
  }

  const other = await generateEd25519KeyPair("mine");
  const own = await signPbomPayload(signedDoc.payload, { privateJwk: other.privateJwk, kid: "mine" });
  const { page } = await open("/stack/", jwksApi);
  await page.click(".drop summary");
  await page.fill("[data-import-key]", JSON.stringify(other.publicJwk));
  await page.fill("[data-import-text]", JSON.stringify(own));
  await page.click("[data-import-run]");
  await page.waitForSelector('[data-verify][data-state="verified"]');
  assert.equal(await page.isVisible("[data-open-signed]"), false);
});

test("the badge panel follows the stack and plan, copies snippets and downloads the SVG", { skip }, async () => {
  const { page, errors } = await open("/stack/", jwksApi);
  assert.equal(await page.isVisible("[data-badge-panel]"), false, "hidden until there is a stack");
  await page.fill("[data-import-text]", JSON.stringify(signedDoc));
  await page.click("[data-import-run]");
  await page.waitForSelector("[data-badge-panel]:visible");
  const img = page.locator("[data-badge-img]");
  assert.match(await img.getAttribute("alt"), /^AI Privacy Stack, 2 tools: 2 opt-out available · \d{4}-\d\d-\d\d \(PolicyPeek\)$/);
  assert.ok(await img.evaluate((el) => el.decode().then(() => el.naturalWidth > 100)), "the SVG renders");

  await page.click('input[value="api_sdk"]');
  await page.waitForFunction(() => document.querySelector("[data-badge-img]").alt.includes("(API), 2 tools: 2 don't train"));
  await page.check("[data-badge-list]");
  await page.click('[data-badge-copy="stack-badge-md"]');
  await page.waitForFunction(() => document.querySelector("[data-badge-status]").textContent === "Snippet copied.");
  const md = await page.evaluate(() => navigator.clipboard.readText());
  assert.match(md, /\(ai-privacy-badge\.svg\)\]\(https:\/\/getpolicypeek\.com\/stack\/\?tools=claude\.com,openai\.com&view=report&plan=api_sdk\)/);
  assert.match(md, /\]\(https:\/\/getpolicypeek\.com\/tools\/claude\.com\/\)/);

  const [download] = await Promise.all([page.waitForEvent("download"), page.click("[data-badge-download]")]);
  assert.equal(download.suggestedFilename(), "ai-privacy-badge.svg");
  assert.match(readFileSync(await download.path(), "utf8"), /^<svg [\s\S]*2 don&#39;t train/);

  await page.click("[data-clear-stack]");
  assert.equal(await page.isVisible("[data-badge-panel]"), false);
  assert.deepEqual(errors, []);
});

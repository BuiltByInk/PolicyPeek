// Real-browser tests of the monitoring card, board summary, sample signed AI-PBOM,
// set-up checklist and /slack/: at 375px and 1280px, light and dark. The API is
// mocked. Skips itself without Playwright, like manifest-scan.browser.test.mjs.
import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { existsSync, mkdtempSync, readFileSync, rmSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { extname, join } from "node:path";
import { MAX_ACTIONS, MAX_LISTED } from "../src/lib/boardSummary.ts";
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
const SHOTS = process.env.PP_SHOTS;
const STACK = "/stack/?tools=openai.com,claude.com,cursor.com,github.com,supabase.com";

let outDir, browser, csp;
before(async () => {
  if (skip) return;
  outDir = mkdtempSync(join(tmpdir(), "pp-conversion-"));
  runAstroBuild(outDir, { env: { ...process.env, PUBLIC_API_BASE_URL: API } });
  csp = /Content-Security-Policy: (.+)/.exec(readFileSync(join(outDir, "_headers"), "utf8"))[1].replace("; upgrade-insecure-requests", "");
  browser = await chromium.launch();
});
after(async () => {
  await browser?.close();
  if (outDir) rmSync(outDir, { recursive: true, force: true });
});

async function open(path, { width = 1280, colorScheme = "light", api, init, evaluations } = {}) {
  const context = await browser.newContext({ viewport: { width, height: 900 }, colorScheme });
  if (init) await context.addInitScript(init);
  const errors = [];
  const calls = [];
  const watch = (page) => {
    page.on("pageerror", (e) => errors.push(String(e)));
    page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  };
  await context.route("**/*", async (route) => {
    const req = route.request();
    const url = new URL(req.url());
    if (url.origin === API) {
      const headers = { "access-control-allow-origin": SITE, "access-control-allow-credentials": "true", "access-control-allow-headers": "content-type, authorization", "access-control-allow-methods": "GET, POST, PUT, DELETE" };
      if (req.method() === "OPTIONS") return route.fulfill({ status: 204, headers });
      calls.push({ method: req.method(), path: url.pathname, body: req.postDataJSON() });
      const { status = 200, json } = api?.(req.method(), url.pathname, req.postDataJSON()) ?? { status: 404, json: {} };
      return route.fulfill({ status, headers, json });
    }
    if (url.origin !== SITE) {
      calls.push({ method: req.method(), path: url.href });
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
  const page = await context.newPage();
  watch(page);
  await page.goto(SITE + path);
  return { page, errors, calls };
}
const saved = (page) => page.evaluate(() => JSON.parse(localStorage.getItem("policypeek:stack:v1") ?? "[]"));
const sideways = (page) => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
const text = (page, selector) => page.textContent(selector).then((t) => t.replace(/\s+/g, " ").trim());
const shot = (page, selector, name) => SHOTS && page.locator(selector).first().screenshot({ path: join(SHOTS, `${name}.png`) });

/** Text under 4.5:1 (3:1 when large) against the first solid background behind it. Same check as wave8.browser.test.mjs. */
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
      const own = [...el.childNodes].filter((n) => n.nodeType === 3).map((n) => n.data).join("").trim();
      if (!own || !el.checkVisibility() || el.closest(".sr-only, svg")) continue;
      const style = getComputedStyle(el);
      let back = el;
      while (back.parentElement && rgba(getComputedStyle(back).backgroundColor)[3] < 255) back = back.parentElement;
      const [a, b] = [lum(rgba(style.color)), lum(rgba(getComputedStyle(back).backgroundColor))].sort((x, y) => y - x);
      const ratio = (a + 0.05) / (b + 0.05);
      const size = parseFloat(style.fontSize);
      if (ratio < (size >= 24 || (size >= 18.66 && Number(style.fontWeight) >= 700) ? 3 : 4.5)) bad.push(`${ratio.toFixed(2)} ${own.slice(0, 40)}`);
    }
    return bad;
  }, root);

const downloadBoard = async (page) => {
  const [file] = await Promise.all([page.waitForEvent("download"), page.click("[data-board-download]")]);
  return { name: file.suggestedFilename(), html: readFileSync(await file.path(), "utf8") };
};

// --- An account like the backend's -----------------------------------------
function account({ pro = true, active = true, items = [], hook = null } = {}) {
  const limits = { monitoringActive: active, maxTools: pro ? 75 : 25, maxWatchlists: pro ? 25 : 1, customPolicyUrls: pro, slackAlerts: true, apiKeys: pro && active };
  const wl = { id: 41, name: "Primary AI Stack", alert_email: "ops@acme.example", webhook_type: hook ? "slack" : null, webhook_url: hook, webhook_has_secret: false, items: items.map((domain) => ({ domain, tool_name: domain, compliance_status: "unrated", last_checked_at: null, custom_policy_url: null, added_at: "2026-12-27" })) };
  const keys = [];
  const api = (method, path, body) => {
    if (path === "/v1/auth/me") return { json: { user: { email: "ops@acme.example", plan: active ? (pro ? "pro" : "starter") : "free", subscription_status: active ? "active" : "none", limits } } };
    if (path === "/v1/watchlist") return { json: { watchlists: [wl], limits, total_tools: wl.items.length } };
    if (path === "/v1/watchlist/41/items") {
      wl.items.push({ domain: body.domain, tool_name: body.domain, compliance_status: "unrated", last_checked_at: null, custom_policy_url: null, added_at: "2026-12-27" });
      return { json: { ok: true } };
    }
    if (path === "/v1/watchlist/41/test-webhook") return { json: { ok: true, message: "Test sent. Check Slack." } };
    if (path === "/v1/watchlist/41") {
      Object.assign(wl, { webhook_type: body.webhook_type, webhook_url: body.webhook_url });
      return { json: { ok: true, watchlist: wl } };
    }
    if (path === "/v1/account/api-keys" && method === "GET") return { json: { ok: true, max_active: 5, keys } };
    if (path === "/v1/account/api-keys") {
      const key = { id: keys.length + 1, label: body.label, masked_key: "pp_live_Ab3-...", created_at: "2026-12-27T10:00:00Z", last_used_at: null, revoked_at: null };
      keys.unshift(key);
      return { status: 201, json: { ok: true, api_key: `pp_live_Ab3-${"x".repeat(39)}`, key } };
    }
    throw new Error(`unexpected ${method} ${path}`);
  };
  return { api, wl };
}
const signIn = () => sessionStorage.setItem("policypeek:session:v1", "test-session-token-000000");
const states = (page) => page.$$eval("[data-ob-step]:not([hidden])", (els) => els.map((el) => `${el.dataset.obStep}: ${el.querySelector("[data-ob-state]").textContent}`));

for (const width of [375, 1280]) {
  for (const colorScheme of ["light", "dark"]) {
    test(`${width}px ${colorScheme}: every new section fits, is readable and logs no error`, { skip }, async () => {
      const check = async (path, roots, { prepare, ...opts } = {}) => {
        const { page, errors } = await open(path, { width, colorScheme, ...opts });
        await prepare?.(page);
        assert.ok((await sideways(page)) <= 0, `${path} scrolls sideways`);
        for (const [i, root] of roots.entries()) {
          assert.ok(await page.isVisible(root), `${path} ${root} is visible`);
          assert.deepEqual(await lowContrast(page, root), [], `${path} ${root}`);
          await shot(page, root, `${path.replace(/\W+/g, "_").slice(0, 24)}-${i}-${width}-${colorScheme}`);
        }
        assert.deepEqual(errors, [], path);
        await page.context().close();
      };
      await check("/slack/", ["main"]);
      await check("/", [".path", ".code-tools"]);
      await check("/pricing/", ["#pt-alert"]);
      await check("/pricing/?tab=proof", ["#pt-proof"], { prepare: (page) => page.click("#pt-tab-proof") });
      await check("/tools/cursor.com/", ["[data-monitor-cta]"]);
      await check("/tools/openai.com/", ["[data-monitor-cta]"]);
      await check(STACK, ["[data-monitor-cta]", "[data-board]", "[data-sample-pbom]"], {
        prepare: async (page) => {
          await downloadBoard(page);
          await page.click("[data-sample-load]");
          await page.waitForSelector("[data-sample-pbom]:visible");
          await page.click("[data-sample-pbom] summary");
        },
      });
      await check("/watchlist/?checkout=success", ["[data-wl-onboard]"], {
        api: account({ items: ["openai.com"] }).api, init: signIn,
        prepare: (page) => page.waitForSelector("[data-wl-onboard]:visible"),
      });
    });

    test(`${width}px ${colorScheme}: the board summary file fits the screen and one printed page`, { skip }, async () => {
      const { page } = await open(STACK, { width, colorScheme });
      await page.fill("[data-board-company]", "Smith & Co");
      const { name, html } = await downloadBoard(page);
      assert.equal(name, "AI-PRIVACY-BOARD-SUMMARY.html");
      const doc = await (await browser.newContext({ viewport: { width, height: 900 }, colorScheme })).newPage();
      const errors = [];
      doc.on("console", (m) => m.type() === "error" && errors.push(m.text()));
      await doc.setContent(html);
      assert.ok((await sideways(doc)) <= 0);
      assert.equal(await doc.locator("script").count(), 0);
      assert.deepEqual(await lowContrast(doc, "body"), []);
      assert.equal(await doc.evaluate(() => document.fonts.ready.then(() => document.fonts.check('16px "Geist"') && document.fonts.size)), 1);
      assert.match(await doc.textContent(".meta"), /^Smith & Co · 5 AI vendors · Judged on Consumer \/ free terms/);
      assert.deepEqual(await doc.$$eval(".cards b", (els) => els.map((e) => Number(e.textContent)).reduce((a, b) => a + b)), 5);
      if (SHOTS) await doc.screenshot({ path: join(SHOTS, `board-file-${width}-${colorScheme}.png`), fullPage: true });
      assert.equal(pages(await doc.pdf({ format: "A4" })), 1);
      assert.deepEqual(errors, []);
      await doc.context().close();
      await page.context().close();
    });
  }
}
const pages = (pdf) => (pdf.toString("latin1").match(/\/Type\s*\/Page\b(?!s)/g) ?? []).length;

test("the longest possible board summary still prints on one page, A4 or Letter", { skip }, async () => {
  const long = "A vendor with an extremely long product name indeed";
  const { page } = await open("/stack/", {
    evaluations: (data) => {
      const statuses = ["not_compliant", "compliant_with_caveats", "compliant_with_caveats", "compliant_with_caveats", "unrated", "compliant"];
      for (const [plan, list] of Object.entries(data.contexts)) {
        list.forEach((e, i) => Object.assign(e, {
          name: `${i} ${long}`, tier_verified: true, effective_status: plan === "business_team" ? "compliant" : statuses[i % 6 === 0 && i > 0 ? 5 : i % 6],
          opt_out_method: "Open the settings page and look for a switch ".repeat(6), opt_out_url: `https://${"long-subdomain-name.".repeat(3)}example.com/${"path/".repeat(30)}`,
        }));
      }
    },
  });
  const all = await page.$$eval("[data-pick-domain]", (els) => els.map((e) => e.dataset.pickDomain));
  await page.evaluate((list) => localStorage.setItem("policypeek:stack:v1", JSON.stringify(list)), all);
  await page.reload();
  await page.fill("[data-board-company]", "Company name of the longest kind ".repeat(3).slice(0, 60));
  const { html } = await downloadBoard(page);
  const doc = await browser.newPage();
  await doc.setContent(html);
  await doc.evaluate(() => document.fonts.ready);
  assert.ok((await doc.locator("tbody tr").count()) === MAX_ACTIONS && (await doc.locator(".vendors li").count()) === MAX_LISTED);
  for (const format of ["A4", "Letter"]) {
    const pdf = await doc.pdf({ format, ...(SHOTS && format === "A4" ? { path: join(SHOTS, "board-worst.pdf") } : {}) });
    assert.equal(pages(pdf), 1, format);
  }
  await doc.close();
  await page.context().close();
});

test("board summary: follows the plan, and hostile input or vendor text runs nothing", { skip }, async () => {
  const evil = `"></title></style><img src=x onerror="window.pwned=1"><script>window.pwned=1</script>`;
  const { page, errors, calls } = await open(STACK, {
    evaluations: (data) => {
      for (const list of Object.values(data.contexts)) for (const e of list) Object.assign(e, { name: evil, opt_out_method: evil, opt_out_url: "javascript:window.pwned=1" });
    },
  });
  await page.fill("[data-board-company]", evil);
  const { html } = await downloadBoard(page);
  assert.match(await page.textContent("[data-board-status]"), /^AI-PRIVACY-BOARD-SUMMARY\.html downloaded\./);
  for (const content of [html, html.replace(/<meta http-equiv[^>]*>/, "")]) {
    const doc = await browser.newPage();
    await doc.setContent(content);
    await doc.waitForTimeout(100);
    assert.deepEqual(await doc.evaluate(() => [window.pwned, document.querySelectorAll("img, script, [onerror], a:not([href^='https://'])").length]), [undefined, 0]);
    assert.ok((await doc.textContent("tbody")).includes(`"></title></style><img src=x`), "shown as text");
    await doc.close();
  }
  await page.check('input[name="stack-context"][value="api_sdk"]');
  await page.waitForFunction(() => document.querySelector("[data-board-status]").textContent === "");
  assert.match((await downloadBoard(page)).html, /Judged on API \/ SDK terms/);
  assert.equal(await page.evaluate(() => window.pwned), undefined);
  assert.ok(!(await page.evaluate(() => JSON.stringify([{ ...localStorage }, location.href]))).includes("onerror"), "what was typed isn't saved");
  assert.deepEqual([errors, calls], [[], []]);
  await page.click("[data-clear-stack]");
  assert.equal(await page.isVisible("[data-board]"), false);
  await page.context().close();
});

test("the stack goes from /stack/ and a tool page through /pricing/ to checkout", { skip }, async () => {
  const api = () => ({ status: 503, json: { error: "stripe_not_configured" } });
  const { page, calls, errors } = await open("/stack/?tools=claude.com,openai.com", { api });
  assert.equal(await text(page, "[data-monitor-note]"), "Your 2 tools will be selected on the pricing page.");
  await page.click("[data-monitor-go]");
  await page.waitForURL("**/pricing/");
  assert.match(await text(page, "[data-stack-banner-text]"), /has 2 tools selected/);

  await page.goto(`${SITE}/tools/notion.com/`);
  assert.equal(await text(page, "[data-monitor-note]"), "This adds Notion AI to the 2 tools saved in this browser and selects all 3 on the pricing page.");
  assert.deepEqual(await saved(page), ["claude.com", "openai.com"], "looking at a tool saves nothing");
  await page.click("[data-monitor-go]");
  await page.waitForURL("**/pricing/");
  assert.match(await text(page, "[data-stack-banner-text]"), /has 3 tools selected/);
  await page.click('[data-select-plan="starter"]');
  await page.waitForSelector("[data-checkout-panel]:visible");
  const checkout = calls.find((c) => c.path === "/v1/billing/checkout");
  assert.deepEqual(checkout.body.domains, ["claude.com", "notion.com", "openai.com"]);
  assert.deepEqual(errors.filter((e) => !/503/.test(e)), []);

  await page.goto(`${SITE}/tools/notion.com/`);
  assert.equal(await text(page, "[data-monitor-note]"), "Notion AI is in your saved stack. All 3 tools will be selected on the pricing page.");
  await page.context().close();
});

test("a customer who already pays goes from checkout to the billing portal, not the checkout error", { skip }, async () => {
  const PORTAL = "https://billing.stripe.com/p/session/test_123";
  const api = (portal) => (_method, path) =>
    path === "/v1/billing/checkout" ? { status: 409, json: { error: "existing_subscription" } } : path === "/v1/billing/portal" ? portal : { status: 404, json: {} };

  const ok = await open("/pricing/", { api: api({ json: { portal_url: PORTAL } }) });
  await Promise.all([ok.page.waitForRequest(PORTAL), ok.page.click('[data-select-plan="pro"]')]);
  assert.deepEqual(ok.calls.filter((c) => c.path.startsWith("/v1/billing")).map((c) => c.path), ["/v1/billing/checkout", "/v1/billing/portal"]);
  await ok.page.context().close();

  for (const portal of [{ status: 404, json: { error: "no_billing_profile" } }, { json: { portal_url: "https://evil.example/" } }]) {
    const { page, calls } = await open("/pricing/", { api: api(portal) });
    await page.click('[data-select-plan="starter"]');
    await page.getByText("We couldn't open the Stripe billing portal").waitFor();
    assert.equal(await page.locator("[data-checkout-panel]").isVisible(), false);
    assert.equal(await page.locator('[data-select-plan="starter"]').isEnabled(), true);
    assert.ok(!calls.some((c) => c.path.startsWith("https://evil")));
    await page.context().close();
  }
});

test("any other checkout error offers a retry and our email, and hostile input runs nothing", { skip }, async () => {
  const evil = "<img src=x onerror=window.pwned=1>";
  const init = () => localStorage.setItem("policypeek:stack:v1", JSON.stringify(["openai.com", "<img src=x onerror=window.pwned=1>"]));
  const CHECKOUT = "https://checkout.stripe.com/c/pay/cs_test_123";
  const failures = [
    { status: 503, json: { error: "stripe_not_configured" } },
    { status: 502, json: { error: evil, message: evil } },
    { status: 400, json: { error: "invalid_plan_or_interval" } },
    { json: { checkout_url: "https://evil.example/" } },
    { json: { checkout_url: "javascript:window.pwned=1" } },
  ];
  for (const failure of failures) {
    let answer = failure;
    const { page, calls } = await open("/pricing/", { init, api: () => answer });
    await page.click('[data-select-plan="pro"]');
    await page.waitForSelector("[data-checkout-panel]:visible");
    const panel = await text(page, "[data-checkout-panel]");
    assert.match(panel, /Checkout didn't open\s*Nothing was charged\. Try again, or email hello@getpolicypeek\.com/);
    assert.match(panel, /Pro \/ Agency/);
    assert.doesNotMatch(await text(page, "main"), /not yet enabled|stripe_|on this environment/i);
    assert.equal(await page.locator("[data-checkout-panel] img").count(), 0);
    assert.match(await page.getAttribute("[data-cp-mailto]", "href"), /^mailto:hello@getpolicypeek\.com\?/);
    await page.click("[data-cp-retry]");
    await page.getByText("That didn't work either").waitFor();
    assert.equal(await text(page, "[data-cp-retry]"), "Try again");
    answer = { json: { checkout_url: CHECKOUT } };
    await Promise.all([page.waitForRequest(CHECKOUT), page.click("[data-cp-retry]")]);
    assert.deepEqual(calls.filter((c) => c.path === "/v1/billing/checkout").map((c) => c.body.plan), ["pro", "pro", "pro"]);
    assert.ok(!calls.some((c) => c.path.startsWith("https://evil")));
    await page.context().close();
  }
  // A 409 with an unreadable body still goes to the portal, never to the error panel.
  const { page } = await open("/pricing/", { init, api: (_m, path) => (path === "/v1/billing/checkout" ? { status: 409 } : { status: 502, json: {} }) });
  await page.click('[data-select-plan="starter"]');
  await page.getByText("We couldn't open the Stripe billing portal").waitFor();
  assert.equal(await page.isVisible("[data-checkout-panel]"), false);
  assert.equal(await page.evaluate(() => window.pwned), undefined);
  await page.context().close();
});

test("the /pricing/ samples are two tabs, by mouse and keyboard", { skip }, async () => {
  const { page, errors } = await open("/pricing/");
  const shown = () => page.$$eval("[data-pt-panel]:not([hidden])", (els) => els.map((e) => e.id));
  assert.deepEqual(await shown(), ["pt-alert"]);
  await page.focus("#pt-tab-alert");
  await page.keyboard.press("ArrowRight");
  assert.deepEqual(await shown(), ["pt-proof"]);
  assert.equal(await page.evaluate(() => document.activeElement.id), "pt-tab-proof");
  await page.click("#pt-tab-alert");
  assert.deepEqual(await shown(), ["pt-alert"]);
  assert.equal(await page.getAttribute("#pt-tab-alert", "aria-selected"), "true");
  assert.deepEqual(errors, []);
  await page.context().close();
});

test("sample AI-PBOM: checked, labelled as a sample everywhere, and the visitor's stack is untouched", { skip }, async () => {
  const { page, errors, calls } = await open("/stack/?tools=zoom.com");
  await page.click("[data-sample-load]");
  await page.waitForSelector("[data-sample-pbom]:visible");
  assert.match(await text(page, "[data-sample-pbom]"), /Illustrative sample.*just checked its Ed25519 signature.*company isn't real.*isn't PolicyPeek's.*Pro \(\$89 a month\)/);
  const doc = JSON.parse(await page.textContent("[data-sample-json]"));
  assert.equal(doc.attestation.alg, "EdDSA");
  assert.equal(await page.isVisible("[data-verify]"), false, "never in the box that vouches for real files");
  assert.equal(await page.isVisible("[data-open-signed]"), false);

  await page.click("[data-sample-report]");
  await page.waitForSelector("[data-report]:visible");
  assert.equal(await page.textContent("[data-report-title]"), "Sample Verified AI Privacy Trust Report");
  assert.equal(await page.textContent("[data-report-status-title]"), "Illustrative sample, not a real report");
  assert.equal(await page.getAttribute("[data-report-status]", "data-state"), "sample");
  assert.match(await text(page, "[data-report-meta]"), /Illustrative sample \(not a real company\)/);
  assert.equal(await page.isVisible("[data-report-link]"), false, "no link that would fail for its reader");
  assert.ok(await page.isVisible("[data-report-cta]"));
  assert.equal(await page.locator("[data-report-body] tr").count(), 5);
  await page.emulateMedia({ media: "print" });
  assert.ok(await page.isVisible("[data-report-status]"), "the label is printed too");
  await page.emulateMedia({ media: "screen" });
  await shot(page, "[data-report]", "sample-report");

  await page.click("[data-report-back]");
  assert.deepEqual(await saved(page), ["zoom.com"]);
  // The visitor's own report is an ordinary one again, with its link.
  await page.click("[data-open-report]");
  await page.waitForFunction(() => document.querySelector("[data-report-title]").textContent === "AI Privacy Trust Report");
  assert.ok(await page.isVisible("[data-report-link]"));
  await page.click("[data-report-back]");
  await page.click("[data-sample-close]");
  assert.equal(await page.isVisible("[data-sample-pbom]"), false);

  // Dropped in like a real file, it isn't accepted as one.
  await page.route(`${API}/**`, (r) => r.fulfill({ headers: { "access-control-allow-origin": SITE }, json: { keys: [] } }));
  await page.fill("[data-import-text]", JSON.stringify(doc));
  await page.click("[data-import-run]");
  await page.waitForSelector('[data-verify][data-state="unknown_key"]');
  assert.equal(await page.isVisible("[data-open-signed]"), false);
  assert.deepEqual([errors, calls], [[], []]);
  await page.context().close();
});

test("checklist: a new Pro customer ticks off all three steps, then dismisses it for good", { skip }, async () => {
  const { api } = account();
  const { page, errors } = await open("/watchlist/?checkout=success", { api, init: signIn });
  await page.waitForSelector("[data-wl-onboard]:visible");
  assert.match(await text(page, "[data-wl-banner-text]"), /^Thanks for subscribing\. Finish setting up below/);
  assert.equal(new URL(page.url()).search, "", "handled once");
  assert.deepEqual(await states(page), ["tools: To do", "channel: To do", "key: To do"]);
  assert.match(await text(page, "[data-ob-channel]"), /Email alerts already go to ops@acme\.example/);

  await page.fill("[data-wl-domain]", "openai.com");
  await page.click("[data-wl-add-form] button[type=submit]");
  await page.waitForFunction(() => document.querySelector("[data-ob-progress]").textContent === "1 of 3 steps done.");

  await page.selectOption("[data-wl-hook-type]", "slack");
  await page.fill("[data-wl-hook-url]", "https://hooks.slack.com/services/T00000000/B00000000/abcdefghijklmnop");
  await page.click("[data-wl-settings-form] button[type=submit]");
  await page.waitForFunction(() => document.querySelector("[data-ob-channel]").textContent.includes("Now use Send test alert"));
  assert.deepEqual(await states(page), ["tools: Done", "channel: To do", "key: To do"]);
  await page.click("[data-wl-hook-test]");
  await page.waitForFunction(() => document.querySelector("[data-ob-progress]").textContent === "2 of 3 steps done.");

  await page.fill("#key-label", "CI");
  await page.click("[data-key-create]");
  await page.waitForFunction(() => document.querySelector("[data-ob-progress]").textContent.startsWith("You're set up."));
  assert.deepEqual(await states(page), ["tools: Done", "channel: Done", "key: Done"]);
  const flags = await page.evaluate(() => JSON.stringify({ ...localStorage }));
  assert.doesNotMatch(flags, /pp_live_|acme|hooks\.slack/, "only flags are stored");

  await page.click("[data-ob-dismiss]");
  assert.equal(await page.isVisible("[data-wl-onboard]"), false);
  await page.reload();
  await page.waitForSelector("[data-wl-user-plan]:visible");
  assert.equal(await page.isVisible("[data-wl-onboard]"), false);
  assert.deepEqual(errors, []);
  await page.context().close();
});

test("checklist: Starter sees two steps, dismissing lasts, and a customer who is set up never sees it", { skip }, async () => {
  const starter = await open("/watchlist/", { api: account({ pro: false }).api, init: signIn });
  await starter.page.waitForSelector("[data-wl-onboard]:visible");
  assert.deepEqual(await states(starter.page), ["tools: To do", "channel: To do"]);
  await starter.page.click("[data-ob-dismiss]");
  await starter.page.reload();
  await starter.page.waitForSelector("[data-wl-user-plan]:visible");
  assert.equal(await starter.page.isVisible("[data-wl-onboard]"), false);
  await starter.page.context().close();

  const done = await open("/watchlist/", { api: account({ pro: false, items: ["openai.com"], hook: "https://hooks.slack.com/services/saved" }).api, init: signIn });
  await done.page.waitForSelector("[data-wl-user-plan]:visible");
  assert.equal(await done.page.isVisible("[data-wl-onboard]"), false);
  await done.page.context().close();
});

test("checklist: free or signed-out visitors don't get it, whatever the address says", { skip }, async () => {
  const free = await open("/watchlist/?checkout=success", { api: account({ active: false }).api, init: signIn });
  await free.page.waitForSelector("[data-wl-banner]:visible");
  assert.match(await text(free.page, "[data-wl-banner-text]"), /isn't active here yet.*Reload/);
  assert.equal(await free.page.isVisible("[data-wl-onboard]"), false);
  assert.equal(new URL(free.page.url()).search, "?checkout=success", "a reload checks again");
  await free.page.context().close();

  const out = await open("/watchlist/?checkout=success");
  assert.match(await text(out.page, "[data-wl-banner-text]"), /Sign in with the email you used at checkout/);
  assert.equal(await out.page.isVisible("[data-wl-onboard]"), false);
  assert.ok(await out.page.isVisible("[data-wl-signed-out]"));
  await out.page.context().close();
});

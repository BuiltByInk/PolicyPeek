// The board summary, the sample signed AI-PBOM, the monitoring card, the set-up
// checklist and /slack/. Reads dist/ (build first). Real-browser checks are in
// conversion-suite.browser.test.mjs.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { aupGroup } from "../src/lib/aup.ts";
import { boardFacts, boardHtml, MAX_ACTIONS, MAX_LISTED, shownActions } from "../src/lib/boardSummary.ts";
import { MAX_MONITORED, monitorNote } from "../src/lib/monitorNote.ts";
import { onboardingSteps, remember, remembered, shouldOpen } from "../src/lib/onboarding.ts";
import { SAMPLE_ISSUER, SAMPLE_KID } from "../src/lib/samplePbom.ts";
import { PBOM_ISSUER, verifyStackPbom } from "../src/lib/stackImport.ts";
import { SLACK_APP_RELEASED } from "../src/lib/slackCommand.ts";

const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8");
const dist = (path) => read(`../dist/${path}`);
const prose = (html) => html.replace(/<(script|style)[\s\S]*?<\/\1>/g, "");
const main = (path) => prose(dist(path)).match(/<main[\s\S]*<\/main>/)[0].replace(/ data-astro-cid-\w+/g, "");

// --- Board summary ---------------------------------------------------------
const entry = (domain, status, over = {}) => ({
  domain, name: domain.split(".")[0], effective_status: status, tier_verified: true, opt_out_method: null, opt_out_url: null,
  source_urls: [], last_verified_at: "2026-12-01T10:00:00Z", ...over,
});
const board = (entries, { plan = "consumer_free", business = [], ...over } = {}) => ({
  domains: entries.map((e) => e.domain), plan, created: "2026-12-27", data: { snapshot_date: null, contexts: { business_team: business, [plan]: entries } }, ...over,
});

test("board counts use the policy generator's groups, and an unchecked plan is never green", () => {
  const entries = [
    entry("g.com", "compliant"), entry("a.com", "compliant_with_caveats"), entry("r.com", "not_compliant"), entry("u.com", "unrated"),
    entry("s.com", "shared_domain_unverified", { tier_verified: false }), entry("x.com", "compliant", { tier_verified: false }),
  ];
  const input = board(entries);
  input.domains.push("missing.com", "g.com");
  assert.deepEqual(boardFacts(input).counts, { green: 1, amber: 1, red: 1, unchecked: 4 });
  const real = JSON.parse(dist("stack/evaluations.json"));
  for (const plan of Object.keys(real.contexts)) {
    const domains = real.contexts[plan].map((e) => e.domain);
    const { counts } = boardFacts({ domains, plan, data: real });
    const want = (g) => real.contexts[plan].filter((e) => aupGroup(e) === g).length;
    assert.deepEqual(counts, { green: want("approved"), amber: want("opt_out"), red: want("restricted"), unchecked: want("pending") }, plan);
  }
});

test("actions come worst first, and an upgrade is only suggested when the business terms were checked", () => {
  const entries = [
    entry("green.com", "compliant"),
    entry("amber.com", "compliant_with_caveats", { opt_out_method: "Turn it off in Settings.", opt_out_url: "https://amber.com/opt" }),
    entry("red.com", "not_compliant"), entry("red2.com", "not_compliant"), entry("unclear.com", "unrated"),
  ];
  const business = [entry("red.com", "compliant"), entry("red2.com", "compliant", { tier_verified: false })];
  const { actions } = boardFacts(board(entries, { business }));
  assert.deepEqual(actions.map((a) => [a.vendor, a.posture]), [["red", "red"], ["red2", "red"], ["amber", "amber"], ["unclear", "unchecked"]]);
  assert.match(actions[0].text, /^Move to a business or team plan/);
  assert.match(actions[1].text, /^Keep customer and confidential data out/);
  assert.match(actions[2].text, /^To opt out: Turn it off in Settings\.$/);
  assert.deepEqual(actions[2].link, { text: "Opt-out page", href: "https://amber.com/opt" });
  assert.equal(boardFacts(board([entry("x.com", "compliant", { name: "Grok Build desktop app (formerly Cursor)" })])).vendors[0].name, "Grok Build desktop app");
  // Already on business: moving to it isn't advice.
  assert.doesNotMatch(boardHtml(board([entry("red.com", "not_compliant")], { plan: "api_sdk", business })), /Move to/);
});

test("dates: none is claimed for a plan we didn't check", () => {
  const facts = boardFacts(board([entry("a.com", "compliant"), entry("b.com", "compliant", { last_verified_at: "2026-11-01" }), entry("c.com", "compliant", { tier_verified: false, last_verified_at: "2026-01-01" })]));
  assert.deepEqual([facts.oldest, facts.newest], ["2026-11-01", "2026-12-01"]);
  assert.equal(facts.vendors.find((v) => v.name === "c").checked, null);
});

test("what doesn't fit is counted, and the row standing for many vendors is always kept", () => {
  const entries = [...Array(9)].map((_, i) => entry(`r${i}.com`, "not_compliant")).concat([...Array(30)].map((_, i) => entry(`u${i}.com`, "unrated")));
  const input = board(entries);
  const shown = shownActions(boardFacts(input).actions);
  assert.equal(shown.length, MAX_ACTIONS);
  assert.equal(shown.at(-1).vendor, "30 vendors");
  const html = boardHtml(input);
  assert.match(html, /5 more action items aren't shown/);
  assert.ok(html.includes(`${39 - MAX_LISTED} more vendors aren't listed. All 39 are in the counts above.`));
});

test("board headline agrees with the counts", () => {
  const line = (entries) => boardHtml(board(entries)).match(/class="headline">([^<]*)/)[1];
  assert.equal(line([entry("a.com", "not_compliant"), entry("b.com", "compliant"), entry("c.com", "unrated")]), "1 of 3 AI vendors trains on customer data by default on Consumer / free terms. 1 could not be confirmed.");
  assert.equal(line([entry("b.com", "compliant"), entry("c.com", "compliant")]), "2 of 2 AI vendors don&#39;t train on customer data by default on Consumer / free terms.");
  assert.equal(line([entry("b.com", "unrated")]), "We could not confirm the training terms of this AI vendor on Consumer / free terms.");
});

test("hostile text is escaped, only https links get through, and there is no script", () => {
  const evil = `</title></style><script>x()</script><img src=x onerror="x()">\u202e`;
  const html = boardHtml(board([entry("a.com", "compliant_with_caveats", { name: evil, opt_out_method: evil, opt_out_url: "javascript:x()" }), entry("b.com", "compliant_with_caveats", { opt_out_url: `https://b.com/"onclick="x()` })], { company: evil, font: `x"}</style><script>` }));
  assert.doesNotMatch(html, /<script|<img|javascript:|onclick="|\u202e/);
  assert.equal(html.match(/<\/style>/g).length, 1);
  assert.match(html, /default-src 'none'/);
  assert.match(html, /@page\{/);
});

test("the board summary makes no certificate, audit or compliance claim", () => {
  const html = boardHtml(board([entry("a.com", "compliant")]));
  assert.doesNotMatch(html, /\bcompliant\b|certified|attest|audit-ready|guarantee/i);
  assert.match(html, /Not a certificate and not legal advice/);
});

// --- Sample AI-PBOM --------------------------------------------------------
test("the built sample verifies with its own key, and is never taken for PolicyPeek's", async () => {
  const text = dist("stack/sample-pbom.json");
  const { document: doc, keys } = JSON.parse(text);
  assert.equal((await verifyStackPbom(doc, keys, true)).state, "verified");
  assert.equal((await verifyStackPbom(doc, { keys: [] }, false)).state, "unknown_key");
  assert.equal((await verifyStackPbom(doc, keys, false)).state, "invalid", "its issuer isn't PolicyPeek");
  assert.notEqual(SAMPLE_ISSUER, PBOM_ISSUER);
  assert.deepEqual([doc.attestation.kid, doc.attestation.issuer], [SAMPLE_KID, SAMPLE_ISSUER]);
  assert.match(doc.payload.project.name, /Illustrative sample/);
  assert.ok(!("d" in keys.keys[0]) && !/"d":/.test(text), "no private key");
  const changed = structuredClone(doc);
  changed.payload.vendors[0].dpa_available = "no";
  changed.payload.vendors[0].name = "x";
  assert.equal((await verifyStackPbom(changed, keys, true)).state, "invalid");
});

test("the Pro price beside the sample is the one on /pricing/", () => {
  const price = main("stack/index.html").match(/Pro \(\$(\d+) a month\)/)[1];
  assert.ok(dist("pricing/index.html").includes(`data-price-monthly="$${price}"`));
});

// --- Monitoring card -------------------------------------------------------
test("the card says which tools go along, and its limit is the backend's", () => {
  const limits = [...read("../../backend/src/customerAuth.ts").matchAll(/maxTools: (\d+)/g)].map((m) => Number(m[1]));
  assert.equal(MAX_MONITORED, Math.max(...limits));
  assert.match(monitorNote(0), /^Add your tools first/);
  assert.equal(monitorNote(1), "Your 1 tool will be selected on the pricing page.");
  assert.equal(monitorNote(76), "Your 76 tools will be selected on the pricing page. The largest plan monitors up to 75.");
  assert.equal(monitorNote(0, "Cursor"), "This saves Cursor to your stack in this browser and selects it on the pricing page.");
  assert.equal(monitorNote(2, "Cursor"), "This adds Cursor to the 2 tools saved in this browser and selects all 3 on the pricing page.");
  assert.equal(monitorNote(1, "Cursor", true), "Cursor is in your saved stack. It will be selected on the pricing page.");
  assert.equal(monitorNote(3, "Cursor", true), "Cursor is in your saved stack. All 3 tools will be selected on the pricing page.");
});

test("the card is on /stack/ and every AI tool page once, but not on the page of a site that isn't AI", () => {
  const tools = JSON.parse(read("../data/tools.json"));
  const boxes = (html) => html.split("data-monitor-cta").length - 1;
  assert.equal(boxes(main("stack/index.html")), 1);
  for (const t of tools) {
    const html = main(`tools/${t.domain}/index.html`);
    assert.equal(boxes(html), t.compliance_status === "not_ai_tool" ? 0 : 1, t.domain);
    assert.ok(!html.includes('data-contextual-cta="watchlist"'), `${t.domain}: two cards would say the same`);
  }
  const stack = main("stack/index.html");
  const order = ['data-score ', "data-export-csv", 'id="aup"', "data-monitor-cta"].map((s) => stack.indexOf(s));
  assert.ok(order.every((n) => n > 0) && order.join() === [...order].sort((a, b) => a - b).join(), "below the scorecard, CSV and policy");
});

test("new wording keeps to what the product does", () => {
  for (const page of ["stack/index.html", "tools/openai.com/index.html", "watchlist/index.html", "slack/index.html"]) {
    const html = main(page);
    // The alerts are about the verdict we publish. A vendor doesn't publish a verdict.
    assert.doesNotMatch(html, /vendor changes its (?:published )?verdict|instant(?:ly)? (?:alert|notif)|real-?time|nightly|clause diff|all-?clear|audit[- ](?:ready|pack|trail)|attestation|tamper-?proof|guarantee/i, page);
  }
  for (const page of ["stack/index.html", "tools/openai.com/index.html"]) assert.match(main(page), /email, Slack, Microsoft Teams, Discord or webhook alerts when a tool's published verdict changes\. Alerts go out once a day/);
});

// --- Set-up checklist ------------------------------------------------------
const state = (over = {}) => ({ monitoringActive: true, apiKeys: true, totalTools: 0, webhookSaved: false, testSent: false, activeKeys: 0, ...over });

test("checklist steps: Starter has two, Pro three, and each needs the real thing", () => {
  const done = (over) => onboardingSteps(state(over)).map((s) => `${s.id}:${s.done}`);
  assert.deepEqual(done(), ["tools:false", "channel:false", "key:false"]);
  assert.deepEqual(done({ apiKeys: false, totalTools: 1 }), ["tools:true", "channel:false"]);
  assert.deepEqual(done({ webhookSaved: true }), ["tools:false", "channel:false", "key:false"], "a test has to be sent too");
  assert.deepEqual(done({ testSent: true, activeKeys: null }), ["tools:false", "channel:false", "key:false"]);
  assert.deepEqual(done({ totalTools: 3, webhookSaved: true, testSent: true, activeKeys: 1 }), ["tools:true", "channel:true", "key:true"]);
});

test("checklist opens for new customers only, and stays dismissed until the next checkout", () => {
  const open = (over, opts = {}) => shouldOpen(state(over), { dismissed: false, fromCheckout: false, ...opts });
  assert.equal(open(), true);
  assert.equal(open({}, { dismissed: true }), false);
  assert.equal(open({}, { dismissed: true, fromCheckout: true }), true);
  assert.equal(open({ monitoringActive: false }, { fromCheckout: true }), false, "not on the free plan");
  assert.equal(open({ totalTools: 2, webhookSaved: true, activeKeys: 1 }), false, "already set up");
  assert.equal(open({ totalTools: 2, webhookSaved: true, activeKeys: null }), false, "keys not loaded yet");
  assert.equal(open({ totalTools: 2, webhookSaved: true, apiKeys: false }), false);
});

test("the browser remembers two flags per account, and survives bad storage", () => {
  const data = {};
  const store = { getItem: (k) => data[k] ?? null, setItem: (k, v) => void (data[k] = v) };
  remember(store, 7, { tested: true });
  remember(store, 7, { dismissed: true });
  assert.deepEqual(remembered(store, 7), { dismissed: true, tested: true });
  assert.deepEqual(remembered(store, 8), { dismissed: false, tested: false });
  assert.equal(Object.values(data)[0], '{"7":{"dismissed":true,"tested":true}}');
  for (const bad of ["{", "[]", "null", '{"7":1}', '{"7":{"dismissed":"yes"}}']) assert.deepEqual(remembered({ getItem: () => bad }, 7), { dismissed: false, tested: false }, bad);
  const refuses = { getItem() { throw new Error("no"); }, setItem() { throw new Error("no"); } };
  remember(refuses, 7, { tested: true });
  assert.deepEqual(remembered(refuses, 7), { dismissed: false, tested: false });
});

// --- /slack/ ---------------------------------------------------------------
test("/slack/ says it is coming soon, offers no install, and is linked and in the sitemap", () => {
  const html = main("slack/index.html");
  assert.equal(SLACK_APP_RELEASED, false);
  assert.match(html, /<strong>Coming soon\.<\/strong> There is no PolicyPeek Slack app to install yet/);
  assert.doesNotMatch(html, /add to slack|slack\.com\/oauth|slack\.com\/apps\/A/i);
  assert.match(html, /\/v2\/slack\/command/);
  assert.match(html, /answers 503 until its <code>SLACK_SIGNING_SECRET<\/code> is set/);
  assert.match(html, /blob\/main\/backend\/src\/v2\/slackCommand\.ts/);
  assert.doesNotMatch(html, /in review|\/pull\/\d+/);
  assert.match(dist("sitemap-0.xml"), /<loc>https:\/\/getpolicypeek\.com\/slack\/<\/loc>/);
  for (const page of ["stack/index.html", "watchlist/index.html"]) assert.match(main(page), /<a href="\/slack\/"[^>]*>[^<]*<\/a>[^<]*coming soon|<a href="\/slack\/"[^>]*>[^<]*coming soon/, page);
});

test("the example on /slack/ is today's catalog answer", () => {
  const data = JSON.parse(dist("stack/evaluations.json"));
  const e = data.contexts.api_sdk.find((x) => x.domain === "openai.com");
  const shown = main("slack/index.html").match(/<figure[\s\S]*<\/figure>/)[0];
  assert.ok(shown.includes(e.last_verified_at.slice(0, 10)));
  assert.equal(/<dt[^>]*>Trains by default<\/dt><dd[^>]*>No</.test(shown), e.tier_verified && e.trains_by_default === "no");
});

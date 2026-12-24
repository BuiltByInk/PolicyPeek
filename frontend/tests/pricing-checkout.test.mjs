import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { DEV_TOOLS_RELEASED } from "../src/devtools.ts";

const HERE = dirname(fileURLToPath(import.meta.url));
const DIST_PRICING = resolve(HERE, "../dist/pricing/index.html");
const SRC_PRICING = resolve(HERE, "../src/pages/pricing.astro");

test("pricing page renders Free, Starter, and Pro tiers with Stripe checkout and magic-link controls", () => {
  const html = readFileSync(DIST_PRICING, "utf8");
  assert.match(html, /Starter/);
  assert.match(html, /Pro \/ Agency/);
  assert.match(html, /\$29/);
  assert.match(html, /\$89/);
  assert.match(html, /data-select-plan="starter"/);
  assert.match(html, /data-select-plan="pro"/);
  assert.match(html, /data-magic-form/);
  assert.match(html, /data-portal-btn/);
});

test("pricing page source wires /v1/billing/checkout without unsafe innerHTML sinks", () => {
  const src = readFileSync(SRC_PRICING, "utf8");
  assert.match(src, /\/v1\/billing\/checkout/);
  assert.match(src, /\/v1\/billing\/portal/);
  assert.match(src, /\/v1\/auth\/magic-link/);
  assert.match(src, /\/v1\/auth\/verify/);
  assert.match(src, /checkout\.stripe\.com/);
  assert.match(src, /billing\.stripe\.com/);
  assert.doesNotMatch(src, /checkout_url\.startsWith\("https:\/\/"\)/);
  assert.doesNotMatch(src, /portal_url\.startsWith\("https:\/\/"\)/);
  assert.doesNotMatch(src, /\.innerHTML\s*=/);
});

test("pricing lists the Privacy-as-Code features and tags the unreleased ones", () => {
  const html = readFileSync(DIST_PRICING, "utf8");
  for (const s of ["For Security &amp; Legal Teams", "Compare plans", "Signed AI-PBOM certificates", "Verified Trust Report", "Self-serve API keys", "Verdict-change alerts", "Save private DPA links", "not monitored", "published verdict changes", "Up to 5 active", "Up to 25"]) assert.ok(html.includes(s), s);
  const rows = [...html.matchAll(/<tr[^>]*>[\s\S]*?<\/tr>/g)].map((m) => m[0]);
  for (const feature of ["Self-serve API keys", "Signed AI-PBOM", "Verified Trust Report"]) {
    assert.equal(rows.find((r) => r.includes(feature)).includes("At launch"), !DEV_TOOLS_RELEASED, feature);
  }
  assert.equal(html.includes("At launch"), !DEV_TOOLS_RELEASED);
  // A signature shows that a file was changed. It can't prevent the change.
  assert.doesNotMatch(html, /tamper-?proof/i);
});

// watchlistAlerts.ts sends the old and new verdict only, and watchlist.ts just stores the DPA link.
test("pricing doesn't promise clause diffs, nightly checks or DPA monitoring", () => {
  const html = readFileSync(DIST_PRICING, "utf8");
  assert.doesNotMatch(html, /clause diff|exact (?:clause|words)|nightly|time machine alert|instant (?:<strong>)?(?:change |email|alert)/i);
  assert.doesNotMatch(html, /DPA (?:URL|link)s?(?:<\/strong>)? monitoring/i);
});

test("the plan limits shown match the backend", () => {
  const html = readFileSync(DIST_PRICING, "utf8");
  const backend = (f) => readFileSync(resolve(HERE, "../../backend/src", f), "utf8");
  const [pro, starter] = [...backend("customerAuth.ts").matchAll(/maxTools: (\d+),\s+maxWatchlists: (\d+)/g)].map((m) => m.slice(1));
  const keys = backend("apiKeys.ts").match(/MAX_ACTIVE_API_KEYS = (\d+)/)[1];
  const cells = (feature) => [...html.slice(html.indexOf(`>${feature}`, html.indexOf("compare-h"))).split("</tr>")[0].matchAll(/<td[^>]*>([^<]*)/g)].map((m) => m[1].trim());
  assert.deepEqual(cells("Monitored tools"), ["None", `Up to ${starter[0]}`, `Up to ${pro[0]}`]);
  assert.deepEqual(cells("Watchlists"), ["None", starter[1], `Up to ${pro[1]}`]);
  assert.deepEqual(cells("Self-serve API keys"), ["No", "No", `Up to ${keys} active`]);
});

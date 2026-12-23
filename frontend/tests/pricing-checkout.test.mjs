import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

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

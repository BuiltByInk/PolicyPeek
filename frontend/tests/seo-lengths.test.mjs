// SEO follow-up (2026-11-04): every built page's <title> <= 60 chars and
// meta description <= 160 chars. Runs against dist/ (build first).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync, existsSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const dist = fileURLToPath(new URL("../dist/", import.meta.url));
const pages = [];
const walk = (d) => { for (const f of readdirSync(d)) { const p = join(d, f); if (statSync(p).isDirectory()) walk(p); else if (f === "index.html") pages.push(p); } };
const unesc = (s) => s.replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#39;|&#x27;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">");

test("built pages exist", () => { assert.ok(existsSync(dist), "run npm run build first"); walk(dist); assert.ok(pages.length > 50); });
test("every <title> is 60 characters or fewer, including tool pages", () => {
  const bad = pages.map((p) => [p, unesc(readFileSync(p, "utf8").match(/<title>([^<]*)<\/title>/)?.[1] ?? "")]).filter(([, t]) => t.length > 60);
  assert.deepEqual(bad, []);
});
test("every meta description is 160 characters or fewer", () => {
  const bad = pages.map((p) => [p, unesc(readFileSync(p, "utf8").match(/<meta name="description" content="([^"]*)"/)?.[1] ?? "")]).filter(([, d]) => d.length > 160);
  assert.deepEqual(bad, []);
});
test("openai and claude titles ask the question, include the Opt-Out & GDPR hook, keep the PolicyPeek suffix, and omit the checked-month", () => {
  // CTR-focused titles generated from the card for every tool (22 Dec 2026).
  for (const [d, want] of [["openai.com", "Does ChatGPT train on your data? Opt-Out & GDPR · PolicyPeek"], ["claude.com", "Does Claude train on your data? Opt-Out & GDPR · PolicyPeek"]]) {
    const t = unesc(readFileSync(join(dist, "tools", d, "index.html"), "utf8").match(/<title>([^<]*)<\/title>/)[1]);
    assert.equal(t, want);
    assert.ok(t.length <= 60, t);
  }
});
test("thin tool pages have the catalog Q&A section", () => {
  for (const d of ["meshy.ai", "kimi.com", "invideo.io", "elevenlabs.io", "bolt.new"]) {
    const h = readFileSync(join(dist, "tools", d, "index.html"), "utf8");
    assert.match(h, /Common questions about/, d);
    assert.match(h, /How long does .+ keep my data\?/, d);
  }
});

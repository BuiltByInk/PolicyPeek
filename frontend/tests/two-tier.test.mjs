// Two-tier cards (src/tiers.ts). Builds the preview fixture, a variant of it and
// the default (flag off) site, each into its own temp folder.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { ASTRO_BIN, runAstroBuild } from "./_helpers.mjs";
import { rowToTierCard } from "../../scripts/tiers-json-rows.mjs";

const FRONTEND = fileURLToPath(new URL("..", import.meta.url));
const tools = JSON.parse(readFileSync(join(FRONTEND, "data/tools.json"), "utf8"));
const fixture = JSON.parse(readFileSync(join(FRONTEND, "tests/fixtures/tiers-preview.json"), "utf8"));
const SNAP = "https://web.archive.org/web/20261215000000/https://example.com/policy";
const tmp = mkdtempSync(join(tmpdir(), "pp-tier-test-"));
const build = (name, extra) => {
  const env = { ...process.env, ...extra }; delete env.PUBLIC_CF_BEACON_TOKEN; if (!extra.TWO_TIER_UI) delete env.TWO_TIER_UI;
  runAstroBuild(join(tmp, name), { cwd: FRONTEND, env });
};
const read = (site, p) => readFileSync(join(tmp, site, p), "utf8");
const main = (h) => h.match(/<main[\s\S]*<\/main>/)[0].replace(/<style[\s\S]*?<\/style>/g, "");
const text = (h) => h.replace(/<[^>]+>/g, " ").replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/\s+/g, " ").trim();
const row = (site, d) => read(site, "tools/index.html").match(new RegExp(`<li class="row"[^>]*data-domain="${d}"[\\s\\S]*?</li>`))[0];
const badges = (h) => [...h.matchAll(/<span class="badge [^"]*"[^>]*>([^<]*)</g)].map((m) => m[1].replace(/&#39;/g, "'"));

before(() => {
  const v = structuredClone(fixture);
  const o = v.find((c) => c.domain === "openai.com");
  Object.assign(o, { proof_label: "Verified snapshot", proof_url: SNAP });
  Object.assign(o.tiers[1], { status: "not_compliant", varies: true, rows: [{ ...o.tiers[1].rows[0], plans: "Team", status: "not_compliant" }, o.tiers[1].rows[0]] });
  v.find((c) => c.domain === "writesonic.com").tiers[0].status = "not_compliant"; // no longer matches its headline badge
  writeFileSync(join(tmp, "variant.json"), JSON.stringify(v));
  build("off", {});
  build("preview", { TWO_TIER_UI: "preview" });
  build("variant", { TWO_TIER_UI: "preview", TWO_TIER_PREVIEW_FILE: join(tmp, "variant.json") });
});
after(() => rmSync(tmp, { recursive: true, force: true }));

test("flag off: no tier markup anywhere", () => {
  assert.doesNotMatch(read("off", "tools/index.html"), /data-tiers|class="proof"/);
  for (const t of tools) assert.doesNotMatch(read("off", `tools/${t.domain}/index.html`), /class="evidence"|Verdict: Personal/, t.domain);
});

test("flag off: none of the tier CSS ships, so stylesheet names and the CSP match a build without this feature", () => {
  const shipped = (site) => [...readdirSync(join(tmp, site, "_astro")).filter((f) => f.endsWith(".css")).map((f) => read(site, `_astro/${f}`)), read(site, "tools/index.html"), read(site, "tools/openai.com/index.html")].join("\n");
  const tierCss = /\.slab\.tier-k|\.row\s+\.tiers\b|>\s*\.proof|section\.evidence|tr\.tier/;
  assert.match(shipped("preview"), tierCss, "the check itself works: the styles are there when the flag is on");
  assert.doesNotMatch(shipped("off"), tierCss);
  // Page and component <style> blocks are bundled even when the flag is off.
  for (const f of ["src/pages/tools/index.astro", "src/pages/tools/[...card].astro"]) {
    const css = [...readFileSync(join(FRONTEND, f), "utf8").matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map((m) => m[1]).join("\n");
    assert.doesNotMatch(css, tierCss, `${f}: tier styles belong in src/two-tier.css`);
  }
});

test("tools without approved tiers keep today's card and page exactly", () => {
  const split = new Set(fixture.map((c) => c.domain));
  for (const t of tools) {
    if (split.has(t.domain)) continue;
    assert.equal(row("preview", t.domain), row("off", t.domain), t.domain);
    assert.equal(main(read("preview", `tools/${t.domain}/index.html`)), main(read("off", `tools/${t.domain}/index.html`)), t.domain);
  }
});

test("split card: today's badge once per tier, labels, check date and vendor link", () => {
  const r = row("preview", "openai.com");
  assert.deepEqual(badges(r), ["Trains by default, you can opt out", "Doesn't train on your data"]);
  assert.match(text(r), /Personal Trains by default.*Business and API Doesn't train on your data/);
  assert.match(text(r), /Verdict checked 28 October 2026 · Vendor policy/);
  assert.doesNotMatch(r, /Verified snapshot/);
  const w = row("preview", "writesonic.com");
  assert.deepEqual(badges(w), ["Doesn't train on your data"]);
  assert.match(text(w), /Every plan Doesn't train/);
});

test("split page: a verdict block per tier with its own quote, and the evidence table", () => {
  const h = main(read("preview", "tools/openai.com/index.html"));
  assert.deepEqual([...h.matchAll(/class="verdict v-(\w+)"/g)].map((m) => m[1]), ["caveat", "green"]);
  for (const t of fixture[0].tiers) for (const q of t.rows) assert.ok(text(h).includes(`"${q.quote}"`), q.quote);
  assert.match(text(h), /Conversations you give feedback on may still be used\./, "the rest of the card's reason is kept");
  const ev = h.match(/<section class="evidence"[\s\S]*?<\/section>/)[0];
  assert.match(ev, /<table class="verdict-summary"/);
  assert.ok(ev.includes(fixture[0].policy_sha256_hash));
  assert.doesNotMatch(ev, /Verified snapshot/);
});

test("plan groups are separated by semicolons, because v0's plan names contain commas", () => {
  const v0 = fixture.find((c) => c.domain === "v0.app");
  assert.deepEqual(v0.tiers[0].rows.map((r) => r.plans), ["Hobby, trial Pro", "paid Pro"]);
  assert.equal(v0.tiers[0].plans, "Hobby, trial Pro; paid Pro");
  const heads = (d) => [...main(read("preview", `tools/${d}/index.html`)).matchAll(/<h3 class="slab tier-k"[^>]*>([\s\S]*?)<\/h3>/g)].map((m) => [...m[1].matchAll(/<span class="k"[^>]*>([^<]*)</g)].map((x) => x[1]));
  assert.deepEqual(heads("v0.app"), [["Personal", "Hobby, trial Pro; paid Pro"], ["Business and API", "Enterprise"]]);
  assert.deepEqual(heads("openai.com"), [["Personal", "Free, Plus, Pro"], ["Business and API", "Business, Enterprise, Edu, API"]], "commas inside one group stay as they are");
  const h = text(main(read("preview", "tools/v0.app/index.html")));
  assert.match(h, /Hobby, trial Pro: Trains by default, you can opt out\./);
  assert.match(h, /paid Pro: Doesn't train on your data\./);
});

test("Verified snapshot appears only when the export says so", () => {
  assert.match(text(row("variant", "openai.com")), /· Verified snapshot/);
  assert.ok(row("variant", "openai.com").includes(`href="${SNAP}"`));
  assert.match(main(read("variant", "tools/openai.com/index.html")), /Verified snapshot<\/th>/);
});

test("plans that differ inside a tier: least protective badge, marked, each plan listed", () => {
  assert.match(text(row("variant", "openai.com")), /Business and API Trains on your data, no opt-out Varies by plan/);
  assert.match(text(main(read("variant", "tools/openai.com/index.html"))), /Team: Trains on your data, no opt-out\./);
});

test("a headline badge that no longer matches its tiers falls back to today's layout", () => {
  assert.equal(row("variant", "writesonic.com"), row("off", "writesonic.com"));
  assert.equal(main(read("variant", "tools/writesonic.com/index.html")), main(read("off", "tools/writesonic.com/index.html")));
});

test("a preview build refuses to write to frontend/dist, and a mistyped flag fails", () => {
  for (const v of ["preview", "yes"]) assert.notEqual(spawnSync(process.execPath, [ASTRO_BIN, "build"], { cwd: FRONTEND, env: { ...process.env, ASTRO_TELEMETRY_DISABLED: "1", TWO_TIER_UI: v } }).status, 0, v);
});

test("export mapping: rejects an unknown label and rows that contradict the view", () => {
  const r = { domain: "x.com", tier_relation: "personal_only", proof_label: "Vendor policy", consumer_verdict: "trains_opt_out", consumer_plans: "Free",
    plan_rows: JSON.stringify([{ tier: "consumer", plans: "Free", trains: "yes", opt_out: "yes", quote: "q", scope_quote: null, url: "https://x.com/p" }]) };
  assert.equal(rowToTierCard(r).tiers[0].status, "compliant_with_caveats");
  assert.throws(() => rowToTierCard({ ...r, proof_label: "Verified" }), /proof_label/);
  assert.throws(() => rowToTierCard({ ...r, consumer_verdict: "doesnt_train" }), /the view says/);
  const two = [["Hobby, trial Pro", "yes", "yes"], ["paid Pro", "no", "not_applicable"]].map(([plans, trains, opt_out]) => ({ tier: "consumer", plans, trains, opt_out, quote: "q", scope_quote: null, url: "https://x.com/p" }));
  const v0 = { ...r, consumer_varies: 1, plan_rows: JSON.stringify(two) };
  assert.equal(rowToTierCard({ ...v0, consumer_plans: "Hobby, trial Pro; paid Pro" }).tiers[0].plans, "Hobby, trial Pro; paid Pro");
  assert.throws(() => rowToTierCard({ ...v0, consumer_plans: "Hobby, trial Pro, paid Pro" }), /expected "Hobby, trial Pro; paid Pro"/, "a view that still joins with commas");
  assert.throws(() => rowToTierCard({ ...r, plan_rows: "[]" }), /no approved rows/);
});

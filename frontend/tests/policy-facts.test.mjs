// Structured policy facts (Phase 1, 30 Nov 2026). Sourcing guard in the same
// spirit as tool-template-v2 / aeo-tool-pages: every fact on a page must come
// from a vendor quote we hold word for word (or a reviewed card fact), with
// the vendor URL and the date it was read. Builds its own dist.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { loadInputs, buildAll, buildOne, toCsv, CSV_COLUMNS, withoutEvidence } from "../../scripts/build-policy-facts.mjs";
import { runAstroBuild } from "./_helpers.mjs";

const FRONTEND = fileURLToPath(new URL("..", import.meta.url));
const REPO = join(FRONTEND, "..");
const tools = JSON.parse(readFileSync(join(FRONTEND, "data/tools.json"), "utf8"));
const EVIDENCE = JSON.parse(readFileSync(join(FRONTEND, "data/policy-facts-evidence.json"), "utf8"));
const decode = (s) => s.replace(/&amp;/g, "&").replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, "<").replace(/&gt;/g, ">");
const text = (h) => decode(h.replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ").trim();
const TODAY = new Date().toISOString().slice(0, 10);

let ctx, built, dist;
before(async () => {
  ctx = await loadInputs();
  built = buildAll(ctx);
  dist = mkdtempSync(join(tmpdir(), "pp-pf-test-"));
  const env = { ...process.env }; delete env.PUBLIC_CF_BEACON_TOKEN;
  runAstroBuild(dist, { cwd: FRONTEND, env, stdio: "pipe" });
});
after(() => dist && rmSync(dist, { recursive: true, force: true }));

test("every quote in facts.source.mjs is found word for word in stored vendor text", () => {
  assert.deepEqual(built.errors, []);
});

test("tools.json policy_facts and the evidence file are exactly what the checked source builds (no hand edits)", () => {
  for (const r of built.rows) {
    assert.deepEqual(tools.find((t) => t.domain === r.tool.domain).policy_facts, withoutEvidence(r.facts), r.tool.domain);
    assert.deepEqual(EVIDENCE[r.tool.domain], r.facts.evidence, r.tool.domain);
  }
  assert.deepEqual(Object.keys(EVIDENCE).sort(), tools.map((t) => t.domain).sort());
});

test("every non-unclear value has evidence: a vendor quote or a reviewed card fact, a cited URL and a date", () => {
  for (const t of tools) {
    const f = { ...t.policy_facts, evidence: EVIDENCE[t.domain] };
    assert.ok(t.policy_facts, `${t.domain}: policy_facts`);
    assert.ok(t.source_urls.includes(f.source_url), `${t.domain}: source_url is cited on the card`);
    assert.match(f.last_verified_at, /^\d{4}-\d{2}-\d{2}$/);
    assert.ok(f.last_verified_at <= TODAY, t.domain);
    const needs = {
      trains_by_default: f.trains_by_default !== "unclear",
      retention_period: f.retention_period != null,
      zero_data_retention_offered: f.zero_data_retention_offered !== "unclear",
      business_plan_differs: f.business_plan_differs !== "unclear",
      opt_out_method: f.opt_out_method != null && !f.opt_out_method.startsWith("Not applicable"),
      opt_out_available_on: !["unclear", "not_applicable"].includes(f.opt_out_available_on),
    };
    for (const [k, required] of Object.entries(needs)) {
      if (!required) continue;
      const e = f.evidence[k];
      assert.ok(e, `${t.domain}.${k}: evidence`);
      assert.ok(e.quote || e.origin.startsWith("catalog-fact:"), `${t.domain}.${k}: quote or reviewed card fact`);
      assert.ok(e.url.length && e.url.every((u) => t.source_urls.includes(u) && u.startsWith("https://")), `${t.domain}.${k}: vendor URL cited on the card`);
      assert.match(e.checked, /^\d{4}-\d{2}-\d{2}$/, `${t.domain}.${k}: checked date`);
      if (e.origin === "catalog-summary-quote") assert.ok(t.summary.includes(e.quote), `${t.domain}.${k}: quote in summary`);
    }
    // Values only come from the allowed sets; "unclear" is never upgraded by the badge for unrated cards.
    if (["unrated", "shared_domain_unverified", "not_ai_tool"].includes(t.compliance_status)) assert.equal(f.trains_by_default, "unclear", t.domain);
    if (f.trains_by_default === "no") assert.equal(f.opt_out_available_on, "not_applicable", t.domain);
    if (f.retention_days != null) assert.ok(Number.isInteger(f.retention_days) && f.retention_period, t.domain);
  }
});

test("a quote that isn't in the stored text is rejected (no inferred facts)", () => {
  const t = tools.find((x) => x.domain === "openai.com");
  const r = buildOne(t, { t: "We never train on anything you type." }, ctx);
  assert.ok(r.errors.some((e) => /quote not found/.test(e)));
  const r2 = buildOne(t, { z: ["yes", "zero data retention"] }, ctx);
  assert.ok(r2.errors.some((e) => /quote not found/.test(e)));
});

test("proposed CSV covers every tool, one row each, columns in order", () => {
  const csv = readFileSync(join(REPO, "data-updates/2026-11-30-structured-facts/proposed-policy-facts.csv"), "utf8").replace(/\r\n/g, "\n");
  assert.equal(csv, toCsv(built.rows));
  assert.equal(csv.split("\n")[0], CSV_COLUMNS.join(","));
});

test("tool page: Policy facts block shows each value with its source link and checked date", () => {
  for (const t of tools) {
    const h = readFileSync(join(dist, `tools/${t.domain}/index.html`), "utf8");
    const sec = h.match(/<section class="pf"[\s\S]*?<\/section>/)?.[0];
    if (t.compliance_status === "not_ai_tool") { assert.equal(sec, undefined, `${t.domain}: no facts block`); continue; }
    assert.ok(sec, `${t.domain}: facts block`);
    assert.doesNotMatch(sec, /<table|<blockquote/, `${t.domain}: plain dl, no table or blockquote`);
    assert.doesNotMatch(text(sec), /\bcompliant\b/i, `${t.domain}: no legal wording`);
    const f = { ...t.policy_facts, evidence: EVIDENCE[t.domain] };
    const rows = [...sec.matchAll(/<div data-fact="([a-z_]+)"[^>]*>([\s\S]*?)<\/div>/g)];
    assert.deepEqual(rows.map((m) => m[1]), ["trains_by_default", "opt_out_method", "opt_out_available_on", "retention_period", "zero_data_retention_offered", "business_plan_differs"], t.domain);
    const val = (k) => text(rows.find((m) => m[1] === k)[2].match(/<span class="pf-v"[^>]*>([\s\S]*?)<\/span>/)[1]);
    assert.equal(val("trains_by_default"), { yes: "Yes", no: "No", unclear: "Unclear from policy" }[f.trains_by_default], t.domain);
    for (const [k, e] of Object.entries(f.evidence)) {
      const row = rows.find((m) => m[1] === k);
      if (!row) continue;
      for (const u of e.url) assert.ok(row[2].includes(`href="${new URL(u).href.replaceAll("&", "&amp;")}"`), `${t.domain}.${k}: source link`);
      assert.ok(row[2].includes(`datetime="${e.checked}"`), `${t.domain}.${k}: checked date`);
      if (e.quote) assert.ok(decode(row[2]).includes(e.quote), `${t.domain}.${k}: vendor wording shown verbatim`);
    }
    assert.ok(sec.includes(`datetime="${f.last_verified_at}"`), `${t.domain}: last verified`);
  }
});

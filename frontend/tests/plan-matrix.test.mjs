// "Verdict by Plan" on tool pages and /compare/: verdicts come from the shared
// evaluator, unchecked plans never get one, and vendor text can't inject markup.
import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { cpSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { evaluateContext } from "../../packages/core/src/index.ts";
import { snapshotTools } from "../../packages/cli/src/catalog.ts";
import { hasPlanChecks, planRows } from "../src/planMatrix.ts";
import { VERDICTS } from "../src/verdicts.ts";
import { FRONTEND_DIR, runAstroBuild } from "./_helpers.mjs";

const tools = JSON.parse(readFileSync(join(FRONTEND_DIR, "data/tools.json"), "utf8"));
const facts = new Map(snapshotTools().map((t) => [t.domain, t.tier_facts]));
// A shared-domain card never shows plan verdicts, even with plan facts (Atlassian, Vercel).
const withTiers = tools.filter((t) => t.compliance_status !== "shared_domain_unverified" && Object.keys(facts.get(t.domain) ?? {}).length > 0);
const CONTEXTS = ["consumer_free", "paid_personal", "business_team", "api_sdk"];
const label = (s) => VERDICTS.find((v) => v.status === s).label;
const text = (h) => h.replace(/<[^>]+>/g, " ").replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, "&").replace(/\s+/g, " ").trim();
const matrix = (h) => h.match(/<section class="plan-matrix"[\s\S]*?<\/section>/)?.[0];
const planRow = (h, c) => h.match(new RegExp(`<tr data-plan="${c}"[^>]*>([\\s\\S]*?)</tr>`))[1];

const HOSTILE = `we train</q></td></table><script>window.pwned=1</script><img src=x onerror="window.pwned=1">" onmouseover="window.pwned=1`;
const env = { ...process.env };
delete env.PUBLIC_CF_BEACON_TOKEN;
let dist, copyRoot, badDist;
before(() => {
  dist = mkdtempSync(join(tmpdir(), "pp-plans-"));
  runAstroBuild(dist, { env });

  // A throwaway copy of the site whose vendor data is hostile (same approach as
  // vendor-feedback.test.mjs). The real files are never touched.
  copyRoot = mkdtempSync(join(FRONTEND_DIR, ".tmp-plans-src-"));
  const site = join(copyRoot, "frontend");
  for (const p of ["core/src", "cli/src"]) cpSync(join(FRONTEND_DIR, "../packages", p), join(copyRoot, "packages", p), { recursive: true });
  for (const f of readdirSync(FRONTEND_DIR)) if (!["node_modules", "dist", ".astro"].includes(f) && !f.startsWith(".tmp-")) cpSync(join(FRONTEND_DIR, f), join(site, f), { recursive: true });
  const snapPath = join(copyRoot, "packages/cli/src/data/catalog-snapshot.json");
  const snap = JSON.parse(readFileSync(snapPath, "utf8"));
  const tiers = snap.tools.find((t) => t.domain === "openai.com").tier_facts;
  for (const f of Object.values(tiers)) f.evidence.trains_by_default.quote = HOSTILE;
  tiers.api_sdk.source_url = "javascript:window.pwned=1";
  tiers.business_team.source_url = `https://vendor.example/"><script>window.pwned=1</script>`;
  // Every real comparison now has plan facts for at least one side, so the "no facts, no table" case is made here.
  for (const t of snap.tools) if (["ahrefs.com", "semrush.com"].includes(t.domain)) t.tier_facts = {};
  writeFileSync(snapPath, JSON.stringify(snap));
  const evPath = join(site, "data/policy-facts-evidence.json");
  const ev = JSON.parse(readFileSync(evPath, "utf8"));
  ev["openai.com"].trains_by_default.quote = HOSTILE;
  writeFileSync(evPath, JSON.stringify(ev));
  badDist = mkdtempSync(join(tmpdir(), "pp-plans-bad-"));
  runAstroBuild(badDist, { cwd: site, env });
});
after(() => {
  for (const d of [dist, copyRoot, badDist]) if (d) rmSync(d, { recursive: true, force: true });
});

test("the table is on every tool page with approved plan facts, and no other", () => {
  assert.ok(withTiers.length > 10);
  for (const t of tools) {
    const h = matrix(readFileSync(join(dist, "tools", t.domain, "index.html"), "utf8"));
    assert.equal(Boolean(h), withTiers.includes(t), t.domain);
  }
});

test("each plan shows the evaluator's verdict with source and date, or nothing at all", () => {
  let unchecked = 0;
  for (const t of withTiers) {
    const h = matrix(readFileSync(join(dist, "tools", t.domain, "index.html"), "utf8"));
    assert.match(h, /<caption/);
    for (const c of CONTEXTS) {
      const row = planRow(h, c);
      const at = `${t.domain} ${c}`;
      assert.match(row, /<th scope="row"/, at);
      if (c !== "consumer_free" && !facts.get(t.domain)[c]) {
        unchecked++;
        assert.match(text(row), /Not checked separately$/, at);
        assert.doesNotMatch(row, /class="badge|<a |<time/, `${at}: no verdict, source or date`);
        continue;
      }
      const ev = evaluateContext({ ...t, tier_facts: facts.get(t.domain) }, c);
      assert.ok(text(row).includes(label(ev.effective_status)), at);
      assert.match(row, /<a href="https?:\/\//, at);
      assert.ok(row.includes(`datetime="${ev.last_verified_at.slice(0, 10)}"`), at);
    }
    assert.ok(text(planRow(h, "consumer_free")).includes(label(t.compliance_status)), `${t.domain}: matches the page's badge`);
  }
  assert.ok(unchecked > 10);
});

test("a shared-domain or non-AI card never gets a plan verdict, even with plan facts", () => {
  const openai = snapshotTools().find((t) => t.domain === "openai.com");
  const shared = { ...openai, compliance_status: "shared_domain_unverified" };
  assert.deepEqual(planRows(shared).map((r) => r.verdict?.status ?? null), ["shared_domain_unverified", null, null, null]);
  assert.equal(planRows(shared)[0].verdict.quote, null);
  assert.equal(hasPlanChecks(shared), false);
  assert.equal(hasPlanChecks({ ...openai, compliance_status: "not_ai_tool" }), false);
  assert.equal(hasPlanChecks(openai), true);
});

test("/compare/ shows both tools per plan, in the page and its Markdown twin", () => {
  const html = readFileSync(join(dist, "compare/chatgpt-vs-claude/index.html"), "utf8");
  for (const c of ["business_team", "api_sdk"]) assert.equal(planRow(html, c).match(/Doesn&#39;t train on your data|Doesn't train on your data/g).length, 2, c);
  assert.equal(planRow(html, "paid_personal").match(/Not checked separately/g).length, 2);
  const md = readFileSync(join(dist, "compare/chatgpt-vs-claude.md"), "utf8");
  assert.match(md, /## Verdict by Plan[\s\S]*\| Paid Personal \| Not checked separately \| Not checked separately \|/);
  assert.doesNotMatch(readFileSync(join(badDist, "compare/ahrefs-vs-semrush/index.html"), "utf8"), /Verdict by Plan/);
  assert.match(readFileSync(join(dist, "compare/ahrefs-vs-semrush/index.html"), "utf8"), /Verdict by Plan/);
  assert.match(readFileSync(join(dist, "compare/index.html"), "utf8"), /Verdict by Plan/);
});

test("hostile vendor quotes and links are escaped or dropped", () => {
  const files = ["tools/openai.com", "compare", "compare/chatgpt-vs-claude"].map((p) => readFileSync(join(badDist, p, "index.html"), "utf8"));
  for (const h of files) {
    assert.doesNotMatch(h, /<script>window\.pwned/);
    assert.doesNotMatch(h, /<img src=x/);
    assert.doesNotMatch(h, /<[^>]*\sonmouseover=/);
    assert.doesNotMatch(h, /href="\s*javascript:/i);
  }
  const m = matrix(files[0]);
  assert.equal(m.match(/&lt;script&gt;window\.pwned=1&lt;\/script&gt;/g).length, 3, "the wording is still shown, as text, for all three plans");
  assert.equal((m.match(/<tr data-plan=/g) ?? []).length, 4, "the table is intact");
});

test("plan and badge code never writes raw HTML", () => {
  for (const f of ["planMatrix.ts", "planData.ts", "components/PlanMatrix.astro", "components/PlanVerdictCell.astro", "lib/stackBadge.ts", "pages/compare/[slug].astro", "pages/compare/index.astro", "pages/tools/[...card].astro"]) {
    assert.doesNotMatch(readFileSync(join(FRONTEND_DIR, "src", f), "utf8"), /set:html|innerHTML|outerHTML|insertAdjacentHTML|document\.write/, f);
  }
});

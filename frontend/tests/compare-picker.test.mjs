// The "compare any 2 tools" picker on /compare/: matching, share links, and the
// data behind it. The browser side is in compare-picker.browser.test.mjs.
import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { FRONTEND_DIR, runAstroBuild } from "./_helpers.mjs";
import { COMPARE_PLANS, comparePickerPath, exactTool, findTool, optionText, pageFor, parseCompareQuery } from "../src/comparePicker.ts";
import { PLANS, planRows } from "../src/planMatrix.ts";
import { snapshotTools } from "../../packages/cli/src/catalog.ts";

const tools = JSON.parse(readFileSync(join(FRONTEND_DIR, "data/tools.json"), "utf8"));
const tiers = new Map(snapshotTools().map((t) => [t.domain, t.tier_facts ?? {}]));
let dist, data;
before(() => {
  dist = mkdtempSync(join(tmpdir(), "pp-picker-"));
  runAstroBuild(dist);
  data = JSON.parse(readFileSync(join(dist, "compare/tools.json"), "utf8"));
});
after(() => dist && rmSync(dist, { recursive: true, force: true }));
const get = (d) => data.tools.find((t) => t.domain === d);

test("the picker's plans are the same as Verdict by Plan", () => assert.deepEqual(COMPARE_PLANS, PLANS));

test("every catalogue tool is in the data and in the searchable list, once", () => {
  assert.deepEqual(data.tools.map((t) => t.domain), tools.map((t) => t.domain));
  const html = readFileSync(join(dist, "compare/index.html"), "utf8");
  const list = html.match(/<datalist id="cmp-tools"[^>]*>([\s\S]*?)<\/datalist>/)[1];
  assert.equal((list.match(/<option /g) ?? []).length, tools.length);
  assert.equal(new Set(data.tools.map(optionText)).size, tools.length);
  assert.deepEqual([...html.matchAll(/<option value="([a-z_]+)"[^>]*>/g)].map((m) => m[1]), COMPARE_PLANS.map((p) => p.context));
});

test("a plan has a verdict only if it was checked, and it matches Verdict by Plan", () => {
  let checked = 0, unchecked = 0;
  for (const t of tools) {
    const { plans } = get(t.domain);
    if (t.compliance_status === "not_ai_tool") {
      assert.equal(plans.consumer_free.status, "not_ai_tool");
      for (const p of ["paid_personal", "business_team", "api_sdk"]) assert.equal(plans[p], null, t.domain);
      continue;
    }
    assert.equal(plans.consumer_free.status, t.compliance_status, `${t.domain}: Consumer Free is the card's badge`);
    const facts = tiers.get(t.domain) ?? {};
    for (const row of planRows({ ...t, tier_facts: facts })) {
      const cell = plans[row.context];
      if (row.context !== "consumer_free" && (!facts[row.context] || t.shared_domain)) {
        assert.equal(cell, null, `${t.domain} ${row.context}: nobody checked it`);
        unchecked++;
        continue;
      }
      assert.equal(cell.status, row.verdict.status, `${t.domain} ${row.context}`);
      assert.equal(cell.verified, row.verdict.verified, `${t.domain} ${row.context}`);
      if (row.context !== "consumer_free") {
        assert.deepEqual(cell.sources, row.verdict.source ? [row.verdict.source.href] : [], `${t.domain} ${row.context}: only the page that plan was checked against`);
        checked++;
      }
    }
  }
  assert.ok(checked > 100 && unchecked > 100, `${checked} checked, ${unchecked} not`);
});

test("trains, DPA and retention are what we hold, with gaps marked", () => {
  const DPA = { yes: "Yes", no: "No", enterprise_only: "Enterprise plans only", not_applicable: "Not applicable", unclear: "Not on file" };
  for (const t of tools.filter((x) => !["not_ai_tool", "shared_domain_unverified"].includes(x.compliance_status))) {
    for (const [plan, f] of Object.entries(tiers.get(t.domain) ?? {})) {
      const cell = get(t.domain).plans[plan];
      const want = { yes: /^Yes/, no: /^No,/ }[f.trains_by_default] ?? /^Unclear/;
      assert.match(cell.trains, want, `${t.domain} ${plan}`);
      assert.equal(cell.dpa, DPA[f.dpa_available], `${t.domain} ${plan}`);
      if (f.retention_days !== null && plan !== "consumer_free") assert.match(cell.retention, new RegExp(`^${f.retention_days} days?`), `${t.domain} ${plan}`);
    }
    const period = t.policy_facts?.retention_period;
    if (period) assert.equal(get(t.domain).plans.consumer_free.retention, period, t.domain);
  }
  const shared = get(tools.find((t) => t.compliance_status === "shared_domain_unverified").domain).plans;
  assert.deepEqual([shared.consumer_free.optOut, shared.api_sdk], ["Not verified for this product", null]);
});

test("every link in the data is http(s)", () => {
  for (const t of data.tools) for (const c of Object.values(t.plans)) for (const u of c ? [...c.sources, c.dpaUrl].filter(Boolean) : []) assert.match(u, /^https?:\/\//, t.domain);
});

test("tools are found by list entry, name, domain, link or old name, and never guessed", () => {
  const find = (q) => findTool(data.tools, q)?.domain ?? null;
  for (const q of ["ChatGPT (openai.com)", "chatgpt", "openai.com", "https://www.openai.com/policies?x=1", "chatgpt.com", " OpenAI.com "]) assert.equal(find(q), "openai.com", q);
  assert.equal(find("Cursor"), "cursor.com");
  assert.equal(find("claude.ai"), "claude.com");
  assert.equal(find("tabni"), "tabnine.com");
  for (const q of ["", "a", "ai", "no such tool", "<script>alert(1)</script>", "__proto__", "constructor"]) assert.equal(find(q), null, q);
  assert.equal(exactTool(data.tools, "tabni"), null);
});

test("share links round-trip, and a bad plan falls back to Consumer Free", () => {
  assert.equal(comparePickerPath("openai.com", "claude.com", "api_sdk"), "/compare/?a=openai.com&b=claude.com&plan=api_sdk");
  assert.deepEqual(parseCompareQuery("?a=openai.com&b=claude.com&plan=api_sdk"), { a: "openai.com", b: "claude.com", plan: "api_sdk" });
  for (const plan of ["", "enterprise", "__proto__", "<b>"]) assert.equal(parseCompareQuery(`?a=x&b=y&plan=${encodeURIComponent(plan)}`).plan, "consumer_free");
  assert.equal(parseCompareQuery(`?a=${"x".repeat(5000)}`).a.length, 100);
});

test("a pair with its own page is found either way round", () => {
  assert.equal(pageFor(data, "claude.com", "openai.com").slug, "chatgpt-vs-claude");
  assert.equal(pageFor(data, "openai.com", "claude.com").slug, "chatgpt-vs-claude");
  assert.equal(pageFor(data, "openai.com", "tabnine.com"), null);
});

test("nothing in the picker writes markup from a string", () => {
  for (const f of ["pages/compare/_Picker.astro", "comparePicker.ts", "comparePickerData.ts"]) {
    assert.doesNotMatch(readFileSync(join(FRONTEND_DIR, "src", f), "utf8"), /innerHTML|outerHTML|insertAdjacentHTML|document\.write|set:html|createContextualFragment|DOMParser/, f);
  }
});

// CT-07 (Moat #4): Live "State of AI Policies" Benchmark Page (/benchmarks/).
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { runAstroBuild, toFileUrl } from "./_helpers.mjs";

const FRONTEND = fileURLToPath(new URL("..", import.meta.url));
const tools = JSON.parse(readFileSync(join(FRONTEND, "data/tools.json"), "utf8"));

const TOOLS_PATH = join(FRONTEND, "data/tools.json");

const ts = (file, expr) =>
  JSON.parse(
    execFileSync(
      process.execPath,
      [
        "--experimental-strip-types",
        "--no-warnings",
        "--input-type=module",
        "-e",
        `import { readFileSync } from "node:fs"; const tools = JSON.parse(readFileSync(${JSON.stringify(TOOLS_PATH)}, "utf8")); const m = await import(${JSON.stringify(toFileUrl(join(FRONTEND, file)))}); console.log(JSON.stringify(${expr}));`,
      ],
      { encoding: "utf8" }
    )
  );

let dist;
before(() => {
  dist = mkdtempSync(join(tmpdir(), "pp-benchmarks-test-"));
  const env = { ...process.env, ASTRO_TELEMETRY_DISABLED: "1" };
  delete env.PUBLIC_CF_BEACON_TOKEN;
  runAstroBuild(dist, { cwd: FRONTEND, env, stdio: "pipe" });
});
after(() => dist && rmSync(dist, { recursive: true, force: true }));

test("computeBenchmarks computes exact, consistent counts and valid 0-100 percentages on tools.json", () => {
  const stats = ts("src/benchmarks.ts", `m.computeBenchmarks(tools)`);
  const aiTools = tools.filter((t) => t.compliance_status !== "not_ai_tool");

  assert.equal(stats.totalTools, aiTools.length);
  assert.ok(stats.totalTools > 0, "catalog has AI tools");
  assert.match(stats.latestCheckedDate, /^\d{4}-\d{2}-\d{2}$/);

  assert.equal(
    stats.trainsByDefault.count,
    stats.noOptOut.count + stats.optOutAvailable.count,
    "trainsByDefault = noOptOut + optOutAvailable"
  );
  assert.equal(
    stats.trainsByDefault.count + stats.doesNotTrain.count + stats.unclearOrShared.count,
    stats.totalTools,
    "verdict buckets sum to totalTools"
  );

  for (const [name, metric] of Object.entries({
    trainsByDefault: stats.trainsByDefault,
    noOptOut: stats.noOptOut,
    optOutAvailable: stats.optOutAvailable,
    doesNotTrain: stats.doesNotTrain,
    unclearOrShared: stats.unclearOrShared,
    businessPlanDiffers: stats.businessPlanDiffers,
  })) {
    assert.ok(Number.isFinite(metric.pct), `${name}.pct is finite`);
    assert.ok(metric.pct >= 0 && metric.pct <= 100, `${name}.pct in 0..100`);
    assert.ok(metric.count >= 0 && metric.count <= stats.totalTools, `${name}.count in 0..totalTools`);
  }

  assert.ok(stats.categories.length > 0, "has categories");
  for (const cat of stats.categories) {
    assert.ok(Number.isFinite(cat.trainsByDefaultPct) && cat.trainsByDefaultPct >= 0 && cat.trainsByDefaultPct <= 100);
    assert.ok(Number.isFinite(cat.doesNotTrainPct) && cat.doesNotTrainPct >= 0 && cat.doesNotTrainPct <= 100);
    assert.ok(cat.trainsByDefaultCount + cat.doesNotTrainCount <= cat.total);
  }
});

test("computeBenchmarks excludes not_ai_tool, handles empty input, and buildBenchmarkCitation includes canonical URL", () => {
  const fixture = [
    { name: "A", domain: "openai.com", compliance_status: "not_compliant", last_checked_at: "2026-12-01T00:00:00Z", policy_facts: { business_plan_differs: "yes" } },
    { name: "B", domain: "claude.com", compliance_status: "compliant_with_caveats", last_checked_at: "2026-12-10T12:00:00Z", policy_facts: { business_plan_differs: "yes" } },
    { name: "C", domain: "duckduckgo.com", compliance_status: "compliant", last_checked_at: "2026-12-05T00:00:00Z", policy_facts: { business_plan_differs: "no" } },
    { name: "D", domain: "example.com", compliance_status: "unrated", last_checked_at: "2026-11-20T00:00:00Z" },
    { name: "E", domain: "notai.example", compliance_status: "not_ai_tool", last_checked_at: "2026-12-31T00:00:00Z", policy_facts: { business_plan_differs: "yes" } },
  ];

  const stats = ts("src/benchmarks.ts", `m.computeBenchmarks(${JSON.stringify(fixture)})`);
  assert.equal(stats.totalTools, 4, "not_ai_tool excluded");
  assert.equal(stats.latestCheckedDate, "2026-12-10", "ignores not_ai_tool date");
  assert.equal(stats.trainsByDefault.count, 2);
  assert.equal(stats.trainsByDefault.pct, 50);
  assert.equal(stats.noOptOut.count, 1);
  assert.equal(stats.noOptOut.pct, 25);
  assert.equal(stats.optOutAvailable.count, 1);
  assert.equal(stats.optOutAvailable.pct, 25);
  assert.equal(stats.doesNotTrain.count, 1);
  assert.equal(stats.doesNotTrain.pct, 25);
  assert.equal(stats.unclearOrShared.count, 1);
  assert.equal(stats.unclearOrShared.pct, 25);
  assert.equal(stats.businessPlanDiffers.count, 2);
  assert.equal(stats.businessPlanDiffers.pct, 50);

  const citation = ts("src/benchmarks.ts", `m.buildBenchmarkCitation(m.computeBenchmarks(${JSON.stringify(fixture)}))`);
  assert.ok(citation.includes("https://getpolicypeek.com/benchmarks/"), "includes canonical URL");
  assert.ok(citation.includes("CC BY 4.0"), "includes CC BY 4.0");
  assert.doesNotMatch(citation, /\bcompliant\b/i, "no forbidden wording");

  const empty = ts("src/benchmarks.ts", `m.computeBenchmarks([])`);
  assert.equal(empty.totalTools, 0);
  assert.equal(empty.trainsByDefault.pct, 0);
  assert.equal(empty.doesNotTrain.pct, 0);
});

test("built /benchmarks/index.html renders headline stats, categories, JSON-LD, CC BY 4.0 citation, and zero inline handlers/styles", () => {
  const pagePath = join(dist, "benchmarks", "index.html");
  assert.ok(existsSync(pagePath), "benchmarks/index.html is generated");
  const html = readFileSync(pagePath, "utf8");
  const stats = ts("src/benchmarks.ts", `m.computeBenchmarks(tools)`);

  assert.match(html, /<title>State of AI Privacy: live report on AI tool policies<\/title>/);
  assert.match(html, new RegExp(`<p[^>]*>${stats.totalTools}</p>`), "renders totalTools headline stat");
  assert.ok(html.includes(`${stats.trainsByDefault.pct}%`), "renders trainsByDefault pct");
  assert.ok(html.includes(`${stats.noOptOut.pct}%`), "renders noOptOut pct");
  assert.ok(html.includes(`${stats.doesNotTrain.pct}%`), "renders doesNotTrain pct");
  assert.ok(html.includes(`${stats.businessPlanDiffers.pct}%`), "renders businessPlanDiffers pct");

  for (const cat of stats.categories) {
    assert.ok(html.includes(`href="/categories/${cat.slug}/"`), `links category ${cat.slug}`);
  }

  assert.match(html, /"@type":"Article"/, "includes Article JSON-LD");
  assert.match(html, /"@type":"Dataset"/, "includes Dataset JSON-LD");
  assert.match(html, /CC BY 4\.0/, "includes CC BY 4.0");
  assert.match(html, /https:\/\/getpolicypeek\.com\/benchmarks\//, "includes canonical URL");
  assert.match(html, /<textarea[^>]*\breadonly\b/, "has readonly citation snippet");
  assert.match(html, /href="\/data\/"/, "links /data/");
  assert.match(html, /href="\/methodology\/"/, "links /methodology/");

  // Strict CSP hygiene: no inline event handlers or inline style="" attributes.
  assert.doesNotMatch(html, /\bonclick\s*=/i, "zero inline onclick");
  assert.doesNotMatch(html, /\bstyle\s*=/i, "zero inline style attributes");

  // Discoverability from /data/
  const dataHtml = readFileSync(join(dist, "data", "index.html"), "utf8");
  assert.match(dataHtml, /href="\/benchmarks\/"/, "/data/ links to /benchmarks/");
});

test("plan contrast compares the same tools on both plans, and only plans that were checked", () => {
  const PRE = `const { snapshotTools } = await import(${JSON.stringify(toFileUrl(join(FRONTEND, "../packages/cli/src/catalog.ts")))}); const tiers = new Map(snapshotTools().map((t) => [t.domain, t.tier_facts])); const records = tools.map((t) => ({ ...t, tier_facts: tiers.get(t.domain) ?? {} }));`;
  const plans = ts("src/planContrast.ts", `await (async () => { ${PRE} return m.computePlanContrast(records); })()`);
  const sum = (s) => s.noOptOut + s.optOut + s.doesNotTrain + s.unclear;
  const tiers = ts("../packages/cli/src/catalog.ts", `m.snapshotTools().map((t) => [t.domain, Object.keys(t.tier_facts ?? {})])`);
  const eligible = new Set(tools.filter((t) => !["not_ai_tool", "shared_domain_unverified"].includes(t.compliance_status) && !t.shared_domain).map((t) => t.domain));
  for (const p of plans) {
    assert.equal(p.total, tiers.filter(([d, k]) => eligible.has(d) && k.includes(p.context)).length, `${p.context} total`);
    assert.equal(sum(p.consumer), p.total);
    assert.equal(sum(p.plan), p.total);
  }
  assert.deepEqual(ts("src/planContrast.ts", `m.computePlanContrast([])`).map((p) => p.total), [0, 0]);
  // With no plan checks at all, nothing is claimed about plans.
  const none = ts("src/benchmarks.ts", `m.buildSnippets(m.computeBenchmarks(tools), [])`);
  assert.ok(none.every((s) => !s.text.includes("Plan matters")));
});

test("every number in the snippets and the category split comes from the stats", () => {
  const { stats, snippets } = ts("src/benchmarks.ts", `(() => { const stats = m.computeBenchmarks(tools); return { stats, snippets: m.buildSnippets(stats, []) }; })()`);
  const { trainsByDefault: t, noOptOut, optOutAvailable, doesNotTrain, unclearOrShared } = stats;
  const known = new Set([stats.totalTools, ...[t, noOptOut, optOutAvailable, doesNotTrain, unclearOrShared].flatMap((m) => [m.count, m.pct])].map(String));
  for (const s of snippets) {
    const text = s.text.replace(/https:\S+|CC BY 4\.0|\d{4}-\d{2}-\d{2}/g, "");
    for (const n of text.match(/\d+/g)) assert.ok(known.has(n), `${s.id}: ${n}`);
    assert.ok(s.text.includes("https://getpolicypeek.com/benchmarks/"), s.id);
    assert.doesNotMatch(s.text, /\bcompliant\b|undefined|NaN/i, s.id);
  }
  assert.ok(snippets.find((s) => s.id === "cite-hn").text.split("\n")[0].length <= 80, "HN titles stop at 80 characters");
  for (const c of stats.categories) assert.equal(c.split.noOptOut + c.split.optOut + c.split.doesNotTrain + c.split.unclear, c.total, c.slug);
});

test("share images exist at the size the pages declare", () => {
  const html = readFileSync(join(dist, "benchmarks", "index.html"), "utf8");
  assert.match(html, /og:image" content="https:\/\/getpolicypeek\.com\/og-state-of-ai-privacy\.png"/);
  assert.match(readFileSync(join(dist, "index.html"), "utf8"), /og:image" content="https:\/\/getpolicypeek\.com\/og-image\.png"/);
  for (const f of ["og-image.png", "og-state-of-ai-privacy.png"]) {
    const png = readFileSync(join(dist, f));
    assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [1200, 630], f);
  }
});

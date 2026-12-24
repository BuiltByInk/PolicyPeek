// Public change history (Phase 2, 30 Nov 2026): /changes/, RSS + Atom feeds,
// per-tool "Policy history", and the watcher export/approve helpers.
// Builds twice: once with the real (empty) data, once with a test-only
// fixture passed through PP_CHANGES_TEST (same pattern as PP_PRODUCTS_TEST).
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, readdirSync, rmSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { rowToChange, rowsToChanges, approveSql, PUBLIC_HISTORY_SQL, MAX_EXCERPT } from "../../scripts/policy-changes-lib.mjs";
import { runAstroBuild, toFileUrl } from "./_helpers.mjs";

const FRONTEND = fileURLToPath(new URL("..", import.meta.url));
const REPO = join(FRONTEND, "..");
const decode = (s) => s.replace(/&amp;/g, "&").replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, "<").replace(/&gt;/g, ">");
const text = (h) => decode(h.replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ").trim();
const tools = JSON.parse(readFileSync(join(FRONTEND, "data/tools.json"), "utf8"));
const DOMAINS = new Set(tools.map((t) => t.domain));

const row = (over = {}) => ({
  id: 7, detected_at: "2026-12-01T02:00:00Z", approved_at: "2026-12-02T09:00:00Z", tool_slug: "openai.com", tool_name: "ChatGPT",
  policy_url: "https://help.openai.com/en/articles/5722486-how-your-data-is-used-to-improve-model-performance",
  summary: "Opt-out steps reworded.", verdict_direction_changed: 0,
  old_excerpt: "To opt out, turn off Improve the model for everyone.", new_excerpt: "To opt out, switch off Improve the model for everyone.",
  verdict_before: "trains_opt_out", verdict_after: "trains_opt_out", ...over,
});

test("export: only approved, sourced rows with short excerpts become public changes", () => {
  assert.ok(rowToChange(row(), DOMAINS).change);
  assert.match(rowToChange(row({ approved_at: null }), DOMAINS).error, /not approved/);
  assert.match(rowToChange(row({ policy_url: "http://x.example/" }), DOMAINS).error, /https/);
  assert.match(rowToChange(row({ tool_slug: "nope.example" }), DOMAINS).error, /not in tools.json/);
  assert.match(rowToChange(row({ new_excerpt: "x".repeat(MAX_EXCERPT + 1) }), DOMAINS).error, /excerpt/);
  assert.match(rowToChange(row({ new_excerpt: null }), DOMAINS).error, /both old and new/);
  assert.match(rowToChange(row({ verdict_after: "compliant" }), DOMAINS).error, /unknown verdict/);
  assert.match(rowToChange(row({ verdict_direction_changed: 1 }), DOMAINS).error, /distinct/);
  const c = rowToChange(row({ verdict_direction_changed: 1, verdict_after: "trains_no_opt_out" }), DOMAINS).change;
  assert.equal(c.verdictBefore, "compliant_with_caveats");
  assert.equal(c.verdictAfter, "not_compliant");
  assert.equal(c.date, "2026-12-02");
  const { changes, skipped } = rowsToChanges([row(), row({ id: 8, approved_at: null })], DOMAINS);
  assert.equal(changes.length, 1);
  assert.equal(skipped.length, 1);
});

test("export reads only the published view, never proposals or the review queue", () => {
  assert.match(PUBLIC_HISTORY_SQL, /^SELECT [^;]+ FROM v_public_change_history /);
  assert.doesNotMatch(PUBLIC_HISTORY_SQL, /proposed_publishes|elliot_queue|INSERT|UPDATE|DELETE/i);
  const src = readFileSync(join(REPO, "scripts/export-policy-changes.mjs"), "utf8");
  assert.match(src, /"policypeek-watcher"/);
  assert.doesNotMatch(src, /policypeek-db"/);
  const view = readFileSync(join(REPO, "workers/policy-watcher/migrations/0004_public_change_history.sql"), "utf8");
  assert.match(view, /WHERE approved_at IS NOT NULL\s+AND publishable = 1\s+AND \(verdict_direction_changed = 0 OR elliot_approved = 1\)/);
});

test("approve helper validates, and only prints SQL for change_log", () => {
  const sql = approveSql({ id: 3, oldExcerpt: "a", newExcerpt: "b", before: "trains_opt_out", after: "trains_no_opt_out", directionChanged: true, now: "2026-12-02T00:00:00Z" });
  assert.match(sql, /UPDATE change_log SET elliot_approved = 1, publishable = 1, approved_at = '2026-12-02T00:00:00Z'/);
  assert.match(sql, /WHERE id = 3 AND verdict_direction_changed = 1;/);
  assert.doesNotMatch(sql, /\btools\b|proposed_publishes|DELETE/);
  assert.throws(() => approveSql({ id: 3, oldExcerpt: "a", newExcerpt: "x".repeat(301), before: "trains_opt_out", after: "trains_opt_out" }));
  assert.throws(() => approveSql({ id: 3, oldExcerpt: "a", newExcerpt: "b", before: "trains_opt_out", after: "trains_opt_out", directionChanged: true }));
  assert.throws(() => approveSql({ id: 3, oldExcerpt: "it's", newExcerpt: "b", before: "x", after: "trains_opt_out" }));
  assert.match(approveSql({ id: 4, oldExcerpt: "it's", newExcerpt: "b", before: "doesnt_train", after: "doesnt_train" }), /old_excerpt = 'it''s'/);
});

// --- builds ---
const FIXTURE = [
  rowToChange(row(), DOMAINS).change,
  rowToChange(row({ id: 9, tool_slug: "claude.com", tool_name: "Claude", policy_url: "https://www.anthropic.com/legal/privacy", approved_at: "2026-12-03T10:00:00Z", summary: "Training default changed.", verdict_direction_changed: 1, verdict_before: "trains_opt_out", verdict_after: "trains_no_opt_out", old_excerpt: "unless you opt out through your account settings.", new_excerpt: "to train and improve Anthropic AI models." }), DOMAINS).change,
  // Hostile vendor wording: must reach every page as text.
  rowToChange(row({ id: 5, tool_slug: "claude.com", tool_name: "Claude", policy_url: "https://www.anthropic.com/legal/privacy", approved_at: "2026-12-01T10:00:00Z", summary: "Markup <b>test</b>.", old_excerpt: "Read the terms today.", new_excerpt: `Read <script>alert("pp")</script> <img src=x onerror=alert(1)> today.` }), DOMAINS).change,
  // Must never appear: a direction change without Elliot's approval, and an over-long excerpt.
  { id: "proposal-1", date: "2026-12-04", toolName: "Cursor", toolDomain: "cursor.com", summary: "PROPOSAL-NOT-APPROVED", sourceUrl: "https://cursor.com/data-use", verdictDirectionChanged: true, elliotApproved: false, verdictBefore: "compliant_with_caveats", verdictAfter: "not_compliant" },
  { id: "too-long-1", date: "2026-12-04", toolName: "Figma", toolDomain: "figma.com", summary: "TOO-LONG-EXCERPT", sourceUrl: "https://www.figma.com/legal/privacy/", verdictDirectionChanged: false, oldExcerpt: "a", newExcerpt: "x".repeat(301) },
];

let realDist, fxDist;
const build = (env) => {
  const dir = mkdtempSync(join(tmpdir(), "pp-chg-test-"));
  const e = { ...process.env, ...env }; delete e.PUBLIC_CF_BEACON_TOKEN;
  runAstroBuild(dir, { cwd: FRONTEND, env: e, stdio: "pipe" });
  return dir;
};
before(() => { realDist = build({}); fxDist = build({ PP_CHANGES_TEST: JSON.stringify(FIXTURE) }); });
after(() => { for (const d of [realDist, fxDist]) if (d) rmSync(d, { recursive: true, force: true }); });
const read = (dist, p) => readFileSync(join(dist, p), "utf8");

test("real data: no history sections, empty but valid feeds, feed autodiscovery on /changes/", () => {
  for (const t of tools) assert.doesNotMatch(read(realDist, `tools/${t.domain}/index.html`), /id="policy-history"/, t.domain);
  const atom = read(realDist, "changes/atom.xml");
  assert.match(atom, /^<\?xml version="1.0" encoding="UTF-8"\?>\n<feed xmlns="http:\/\/www.w3.org\/2005\/Atom"/);
  assert.doesNotMatch(atom, /<entry>/);
  assert.match(atom, /<link rel="self" type="application\/atom\+xml" href="https:\/\/getpolicypeek.com\/changes\/atom.xml"\/>/);
  const h = read(realDist, "changes/index.html");
  assert.match(h, /<link rel="alternate" type="application\/rss\+xml"[^>]*href="https:\/\/getpolicypeek.com\/changes\/rss.xml"/);
  assert.match(h, /<link rel="alternate" type="application\/atom\+xml"[^>]*href="https:\/\/getpolicypeek.com\/changes\/atom.xml"/);
});

test("fixture: /changes/ lists only published entries with before/after wording, verdicts and source", () => {
  const h = read(fxDist, "changes/index.html");
  const ids = [...h.matchAll(/data-change-id="([^"]+)"/g)].map((m) => m[1]);
  assert.deepEqual(ids, ["watcher-change-9", "watcher-change-7", "watcher-change-5"], "newest first, proposals and over-long excerpts dropped");
  assert.doesNotMatch(h, /PROPOSAL-NOT-APPROVED|TOO-LONG-EXCERPT/);
  const claude = h.match(/<article[^>]*data-change-id="watcher-change-9"[\s\S]*?<\/article>/)[0];
  assert.ok(text(claude).includes("Before unless you opt out through your account settings."));
  assert.ok(text(claude).includes("After to train and improve Anthropic AI models."));
  assert.ok(text(claude).includes("Verdict: Trains by default, you can opt out → Trains on your data, no opt-out"));
  assert.ok(claude.includes('href="https://www.anthropic.com/legal/privacy"'));
  assert.ok(claude.includes('href="/tools/claude.com/"'));
  const openai = h.match(/<article[^>]*data-change-id="watcher-change-7"[\s\S]*?<\/article>/)[0];
  assert.ok(text(openai).includes("Verdict unchanged: Trains by default, you can opt out"));
});

test("fixture: tool pages get a Policy history section only for their own published changes", () => {
  const c = read(fxDist, "tools/claude.com/index.html");
  const sec = c.match(/<section class="history" id="policy-history"[\s\S]*?<\/section>/)[0];
  assert.deepEqual([...sec.matchAll(/data-change-id="([^"]+)"/g)].map((m) => m[1]), ["watcher-change-9", "watcher-change-5"]);
  assert.doesNotMatch(sec, /<blockquote|<table/);
  assert.doesNotMatch(read(fxDist, "tools/cursor.com/index.html"), /id="policy-history"/, "unapproved proposal never shows");
  assert.doesNotMatch(read(fxDist, "tools/figma.com/index.html"), /id="policy-history"/);
  assert.doesNotMatch(read(fxDist, "tools/abacus.ai/index.html"), /id="policy-history"/);
});

test("fixture: RSS and Atom carry the same published entries with before/after text", () => {
  const rss = read(fxDist, "changes/rss.xml");
  assert.deepEqual([...rss.matchAll(/<guid isPermaLink="false">([^<]+)<\/guid>/g)].map((m) => m[1]), ["watcher-change-9", "watcher-change-7", "watcher-change-5"]);
  assert.match(rss, /Before: &quot;unless you opt out through your account settings.&quot;/);
  assert.doesNotMatch(rss, /PROPOSAL-NOT-APPROVED|TOO-LONG-EXCERPT/);
  const atom = read(fxDist, "changes/atom.xml");
  const entries = [...atom.matchAll(/<entry>([\s\S]*?)<\/entry>/g)].map((m) => m[1]);
  assert.equal(entries.length, 3);
  assert.match(atom, /<updated>2026-12-03T00:00:00Z<\/updated>/);
  for (const e of entries) {
    assert.match(e, /<id>https:\/\/getpolicypeek.com\/changes\/#watcher-change-\d+<\/id>/);
    assert.match(e, /<link rel="alternate" type="text\/html" href="https:\/\/getpolicypeek.com\/tools\/[^"]+\/#policy-history"\/>/);
    assert.match(e, /<link rel="related" href="https:\/\/[^"]+"\/>/);
  }
  assert.match(atom, /Verdict: Trains by default, you can opt out -&gt; Trains on your data, no opt-out\./);
});

test("changePath / isPublishable: encodes IDs and rejects unsafe route IDs", () => {
  const res = JSON.parse(execFileSync(process.execPath, [
    "--experimental-strip-types", "--no-warnings", "--input-type=module", "-e",
    `const m = await import(${JSON.stringify(toFileUrl(join(FRONTEND, "src/policyChanges.ts")))});
     const base = { id: "watcher-change-7", date: "2026-12-02", toolName: "ChatGPT", toolDomain: "openai.com", summary: "Reworded.", sourceUrl: "https://openai.com/privacy", verdictDirectionChanged: false };
     console.log(JSON.stringify({
       path: m.changePath("watcher-change-7"),
       url: m.changeUrl("watcher-change-7"),
       encoded: m.changePath("id with space"),
       ok: m.isPublishable(base),
       emptyId: m.isPublishable({ ...base, id: "" }),
       traversal: m.isPublishable({ ...base, id: "../etc" }),
       slash: m.isPublishable({ ...base, id: "a/b" }),
     }));`,
  ], { encoding: "utf8" }));
  assert.equal(res.path, "/changes/watcher-change-7/");
  assert.equal(res.url, "https://getpolicypeek.com/changes/watcher-change-7/");
  assert.equal(res.encoded, "/changes/id%20with%20space/");
  assert.equal(res.ok, true);
  assert.equal(res.emptyId, false);
  assert.equal(res.traversal, false);
  assert.equal(res.slash, false);
});

test("fixture: shareable receipt pages (/changes/[id]/) exist only for publishable changes", () => {
  assert.equal(existsSync(join(realDist, "changes/watcher-change-9/index.html")), false);
  assert.equal(existsSync(join(fxDist, "changes/watcher-change-9/index.html")), true);
  assert.equal(existsSync(join(fxDist, "changes/watcher-change-7/index.html")), true);
  assert.equal(existsSync(join(fxDist, "changes/proposal-1/index.html")), false, "unapproved verdict flip must not generate a receipt");
  assert.equal(existsSync(join(fxDist, "changes/too-long-1/index.html")), false, "over-long excerpt must not generate a receipt");

  const r9 = read(fxDist, "changes/watcher-change-9/index.html");
  assert.match(r9, /<link rel="canonical" href="https:\/\/getpolicypeek\.com\/changes\/watcher-change-9\/"/);
  assert.ok(r9.includes('href="/tools/claude.com/"'));
  assert.ok(r9.includes('href="https://www.anthropic.com/legal/privacy" rel="nofollow noopener noreferrer"'));
  assert.ok(text(r9).includes("2026-12-03"));
  assert.ok(text(r9).includes("2026-12-01"));
  assert.ok(text(r9).includes("Training default changed."));
  assert.ok(text(r9).includes("Before unless you opt out through your account settings."));
  assert.ok(text(r9).includes("After to train and improve Anthropic AI models."));
  assert.ok(text(r9).includes("Verdict: Trains by default, you can opt out → Trains on your data, no opt-out"));
  assert.ok(r9.includes('value="https://getpolicypeek.com/changes/watcher-change-9/"'));
  assert.ok(r9.includes("PolicyPeek receipt: https://getpolicypeek.com/changes/watcher-change-9/"));

  const ldBlocks = [...r9.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)]
    .flatMap((m) => { const v = JSON.parse(m[1]); return Array.isArray(v) ? v : [v]; });
  const article = ldBlocks.find((b) => b["@type"] === "Article");
  assert.ok(article, "receipt page emits Article JSON-LD");
  assert.equal(article.url, "https://getpolicypeek.com/changes/watcher-change-9/");
  assert.equal(article.datePublished, "2026-12-03");
  assert.equal(article.isBasedOn, "https://www.anthropic.com/legal/privacy");

  const r7 = read(fxDist, "changes/watcher-change-7/index.html");
  assert.ok(text(r7).includes("Verdict unchanged: Trains by default, you can opt out"));
});

test("fixture: PolicyChangeEntry includes Share receipt permalink on /changes/ and tool pages", () => {
  const logHtml = read(fxDist, "changes/index.html");
  assert.ok(logHtml.includes('href="/changes/watcher-change-9/"'));
  assert.ok(logHtml.includes('href="/changes/watcher-change-7/"'));
  assert.ok(logHtml.includes("Share receipt →"));

  const toolHtml = read(fxDist, "tools/claude.com/index.html");
  const sec = toolHtml.match(/<section class="history" id="policy-history"[\s\S]*?<\/section>/)[0];
  assert.ok(sec.includes('href="/changes/watcher-change-9/"'));
  assert.ok(sec.includes("Share receipt →"));
});

const json = (dist, p) => JSON.parse(read(dist, p));

test("redline: only the changed words are marked, on the log, the receipt and the Markdown copy", () => {
  for (const p of ["changes/index.html", "changes/watcher-change-7/index.html", "tools/openai.com/index.html"]) {
    const h = read(fxDist, p);
    assert.match(h, /<del[^>]*>turn<\/del><ins[^>]*>switch<\/ins>/, p);
  }
  assert.ok(read(fxDist, "changes/watcher-change-7.md").includes("~~turn~~**switch**"));
});

test("XSS: markup in vendor wording is escaped wherever the change appears", () => {
  for (const p of ["changes/index.html", "changes/watcher-change-5/index.html", "tools/claude.com/index.html"]) {
    const h = read(fxDist, p);
    // Quoted attributes (meta description) may hold a literal "<"; the page body may not.
    assert.doesNotMatch(h.match(/<main[\s\S]*<\/main>/)[0], /<script>alert|<img src=x|<b>test/, p);
    const redline = [...h.matchAll(/<p class="redline"[\s\S]*?<\/p>/g)].map((m) => m[0]).find((r) => r.includes("onerror"));
    assert.ok(redline.includes("&lt;"), p);
    assert.deepEqual([...new Set([...redline.matchAll(/<\/?([a-z]+)/g)].map((m) => m[1]))].sort(), ["del", "ins", "p", "span"], p);
  }
  const src = ["components/RedlineDiff.astro", "components/PolicyChangeEntry.astro", "components/DriftPulse.astro", "pages/changes/index.astro", "pages/changes/[id].astro"];
  for (const f of src) assert.doesNotMatch(readFileSync(join(FRONTEND, "src", f), "utf8"), /set:html=|innerHTML/, f);
});

test("pulse: counts come from published changes only", () => {
  const count = (h, k) => Number(h.match(new RegExp(`data-drift="${k}"[\\s\\S]*?class="n"[^>]*>(\\d+)<`))[1]);
  const fx = read(fxDist, "changes/index.html");
  assert.deepEqual(["tightening", "loosening", "wording_only"].map((k) => count(fx, k)), [0, 1, 2], "the unapproved flip is not counted");
  const pulse = fx.match(/<section class="pulse"[\s\S]*?<\/section>/)[0];
  assert.deepEqual([...pulse.matchAll(/href="([^"]+)"/g)].map((m) => m[1]), ["/tools/claude.com/#policy-history", "/tools/openai.com/#policy-history"]);
  const real = read(realDist, "changes/index.html");
  assert.deepEqual(["tightening", "loosening", "wording_only"].map((k) => count(real, k)), [0, 0, 0]);
  assert.doesNotMatch(real, /Recently updated/);
});

test("JSON feeds: one overall, one for every catalog tool, published changes only", () => {
  const all = json(fxDist, "changes/index.json");
  assert.deepEqual(all.changes.map((c) => c.id), ["watcher-change-9", "watcher-change-7", "watcher-change-5"]);
  assert.deepEqual(all.counts, { tightening: 0, loosening: 1, undirected: 0, wording_only: 2 });
  const claude = json(fxDist, "changes/by-tool/claude.com.json");
  assert.deepEqual(claude.changes.map((c) => c.id), ["watcher-change-9", "watcher-change-5"]);
  assert.equal(claude.changes[0].drift, "loosening");
  assert.equal(claude.changes[0].verdict_after_label, "Trains on your data, no opt-out");
  assert.deepEqual(json(fxDist, "changes/by-tool/cursor.com.json").changes, []);
  assert.deepEqual(readdirSync(join(realDist, "changes/by-tool")).sort(), tools.map((t) => `${t.domain}.json`).sort());
  assert.deepEqual(json(realDist, "changes/index.json").changes, []);
  for (const t of tools) assert.equal(json(realDist, `changes/by-tool/${t.domain}.json`).tool.domain, t.domain);
});

test("feeds and history are linked from tool pages and /developers/", () => {
  assert.ok(read(realDist, "tools/claude.com/index.html").includes('href="/changes/by-tool/claude.com.json"'));
  assert.doesNotMatch(read(realDist, "tools/claude.com/index.html"), /href="#policy-history"/, "no link to a section that isn't there");
  assert.match(read(fxDist, "tools/claude.com/index.html"), /<a href="#policy-history"[^>]*>2 published changes<\/a>/);
  const dev = read(realDist, "developers/index.html");
  assert.ok(dev.includes('href="/changes/index.json"') && dev.includes('href="/changes/by-tool/openai.com.json"'));
  assert.match(read(realDist, "_headers"), /^\/changes\/\*\.json\n  Content-Type: application\/json; charset=utf-8\n  Access-Control-Allow-Origin: \*$/m);
});

test("receipt timeline lists the tool's own changes, oldest first, only when there are several", () => {
  const nav = read(fxDist, "changes/watcher-change-9/index.html").match(/<nav class="timeline"[\s\S]*?<\/nav>/)[0];
  assert.deepEqual([...nav.matchAll(/href="([^"]+)"/g)].map((m) => m[1]), ["/changes/watcher-change-5/", "/changes/watcher-change-9/"]);
  assert.match(nav, /href="\/changes\/watcher-change-9\/" aria-current="page"/);
  assert.doesNotMatch(read(fxDist, "changes/watcher-change-7/index.html"), /class="timeline"/);
});

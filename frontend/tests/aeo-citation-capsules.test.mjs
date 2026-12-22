// AEO Citation Capsules, Tool JSON-LD (dateModified, FAQPage, Dataset), and
// Category/Comparison static HTML tables. Builds its own dist.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

import { BADGE_LABEL } from "../integrations/catalog-counts-core.mjs";

const FRONTEND = fileURLToPath(new URL("..", import.meta.url));
const tools = JSON.parse(readFileSync(join(FRONTEND, "data/tools.json"), "utf8"));
const categoriesSrc = readFileSync(join(FRONTEND, "src/categories.ts"), "utf8");
const categorySlugs = [...categoriesSrc.matchAll(/slug: "([a-z0-9-]+)"/g)].map((m) => m[1]);

const decode = (s) =>
  s
    .replace(/&amp;/g, "&")
    .replace(/&#39;|&#x27;/g, "'")
    .replace(/&quot;|&#34;/g, '"')
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">");
const text = (h) => decode(h.replace(/<[^>]+>/g, "")).replace(/\s+/g, " ").trim();
const words = (s) => s.split(/\s+/).filter((w) => /[A-Za-z0-9]/.test(w)).length;
const ldBlocks = (h) =>
  [...h.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].flatMap((m) => {
    const v = JSON.parse(m[1]);
    return Array.isArray(v) ? v : [v];
  });

const PROHIBITED = /\b(it|its|it's|the platform|the tool|the service|this tool|this platform|they|their|them|compliant)\b/i;

let dist;
const read = (p) => readFileSync(join(dist, p), "utf8");

before(() => {
  dist = mkdtempSync(join(tmpdir(), "pp-aeo-capsules-"));
  const env = { ...process.env };
  delete env.PUBLIC_CF_BEACON_TOKEN;
  execFileSync("npx", ["astro", "build", "--outDir", dist], { cwd: FRONTEND, env, stdio: "pipe", shell: process.platform === "win32" });
});
after(() => dist && rmSync(dist, { recursive: true, force: true }));

test("every tool page renders a 40-60 word, answer-first Citation Capsule with full named entities and no pronouns", () => {
  for (const t of tools) {
    const h = read(`tools/${t.domain}/index.html`);
    const headStart = h.indexOf('<header class="detail-head"');
    const head = h.slice(headStart, h.indexOf("</header>", headStart));
    const aside = head.match(/<aside class="citation-capsule"[^>]*data-citation-capsule[^>]*>([\s\S]*?)<\/aside>/);
    assert.ok(aside, `${t.domain}: missing citation capsule`);

    const p = aside[1].match(/<p class="capsule-text"[^>]*>([\s\S]*?)<\/p>/);
    assert.ok(p, `${t.domain}: missing capsule text`);
    const capsule = text(p[1]);
    const wc = words(capsule);
    assert.ok(wc >= 40 && wc <= 60, `${t.domain}: expected 40-60 words, got ${wc}: ${capsule}`);
    assert.doesNotMatch(capsule, PROHIBITED, `${t.domain}: prohibited pronoun/word in capsule: ${capsule}`);
    assert.ok(capsule.includes(t.name), `${t.domain}: capsule must include full tool name`);

    const badge = BADGE_LABEL[t.compliance_status];
    assert.ok(capsule.includes(badge), `${t.domain}: capsule must include deterministic verdict "${badge}"`);

    const expectedIso = t.policy_facts?.last_verified_at ?? t.last_checked_at?.slice(0, 10);
    if (expectedIso) {
      assert.ok(aside[1].includes(`datetime="${expectedIso}"`), `${t.domain}: capsule missing verified <time datetime="${expectedIso}">`);
      const formatted = new Date(`${expectedIso}T00:00:00Z`).toLocaleDateString("en-GB", {
        day: "numeric",
        month: "long",
        year: "numeric",
        timeZone: "UTC",
      });
      assert.ok(capsule.startsWith(`As of ${formatted}, ${t.name}`), `${t.domain}: capsule must start answer-first with date + entity: ${capsule}`);
    }
  }
});

function assertValidDatasetNode(ds, label) {
  assert.equal(ds?.["@type"], "Dataset", `${label}: @type must be Dataset`);
  assert.ok(typeof ds.name === "string" && ds.name.trim().length > 0, `${label}: Dataset missing name`);
  assert.ok(typeof ds.description === "string" && ds.description.trim().length >= 50, `${label}: Dataset description must be >= 50 chars`);
  assert.equal(ds.license, "https://creativecommons.org/licenses/by/4.0/", `${label}: Dataset missing license`);
  assert.equal(ds.creator?.["@type"], "Organization", `${label}: Dataset missing creator`);
  assert.ok(ds.creator?.name, `${label}: Dataset creator missing name`);
}

test("every AI tool page outputs clean JSON-LD with WebPage dateModified, FAQPage (with dateModified & high-intent Q&As), and Dataset", () => {
  for (const t of tools) {
    const h = read(`tools/${t.domain}/index.html`);
    const blocks = ldBlocks(h);
    const wp = blocks.find((b) => b["@type"] === "WebPage");
    assert.ok(wp, `${t.domain}: WebPage JSON-LD`);
    assert.ok(wp.dateModified, `${t.domain}: WebPage dateModified`);

    const faqs = blocks.filter((b) => b["@type"] === "FAQPage");
    const datasets = blocks.filter((b) => b["@type"] === "Dataset");

    if (t.compliance_status === "not_ai_tool") {
      assert.equal(faqs.length, 0, `${t.domain}: not_ai_tool should not emit FAQPage`);
      assert.equal(datasets.length, 0, `${t.domain}: not_ai_tool should not emit Dataset`);
      continue;
    }

    assert.equal(faqs.length, 1, `${t.domain}: expected 1 FAQPage`);
    assert.ok(faqs[0].dateModified, `${t.domain}: FAQPage dateModified`);
    assert.ok(faqs[0].mainEntity.length >= 3, `${t.domain}: FAQPage should have >= 3 Q&As`);
    const qNames = faqs[0].mainEntity.map((q) => q.name);
    assert.ok(qNames.includes(`Does ${t.name} train on your data?`), `${t.domain}: primary training Q&A`);

    if (t.policy_facts) {
      assert.equal(datasets.length, 1, `${t.domain}: expected 1 Dataset JSON-LD`);
      const ds = datasets[0];
      assertValidDatasetNode(ds, t.domain);
      assert.equal(ds.dateModified, t.policy_facts.last_verified_at, t.domain);
      assertValidDatasetNode(ds.isPartOf, `${t.domain} isPartOf`);
      assert.ok(Array.isArray(ds.variableMeasured) && ds.variableMeasured.length >= 6, t.domain);
    }
  }
});

test("every category page renders a static HTML comparison table of tools, training defaults, and last-verified dates", () => {
  for (const slug of categorySlugs) {
    const h = read(`categories/${slug}/index.html`);
    const table = h.match(/<table class="cat-table"[^>]*data-category-table[^>]*>([\s\S]*?)<\/table>/);
    assert.ok(table, `categories/${slug}: missing static comparison table`);
    for (const col of ["Tool", "Verdict", "Trains by default?", "Opt-out available?", "Last verified"]) {
      assert.ok(table[0].includes(`>${col}</th>`), `categories/${slug}: missing column ${col}`);
    }
    assert.match(table[0], /<time datetime="\d{4}-\d{2}-\d{2}"[^>]*>/, `categories/${slug}: missing <time> last-verified date`);
    const blocks = ldBlocks(h);
    const cp = blocks.find((b) => b["@type"] === "CollectionPage");
    assert.ok(cp?.dateModified, `categories/${slug}: CollectionPage dateModified`);
    const ds = blocks.find((b) => b["@type"] === "Dataset");
    assert.ok(ds?.dateModified, `categories/${slug}: Dataset JSON-LD`);
    assertValidDatasetNode(ds, `categories/${slug}`);
    assertValidDatasetNode(ds.isPartOf, `categories/${slug} isPartOf`);
  }
});

test("compare index page renders a static HTML comparison table with training defaults and last-verified dates", () => {
  const h = read("compare/index.html");
  const table = h.match(/<table class="cmp-index-table"[^>]*data-comparison-index-table[^>]*>([\s\S]*?)<\/table>/);
  assert.ok(table, "compare/index.html: missing static comparison table");
  for (const col of ["Comparison", "Tool A (trains by default?)", "Tool B (trains by default?)", "Last verified"]) {
    assert.ok(table[0].includes(`>${col}</th>`), `compare/index.html: missing column ${col}`);
  }
  assert.match(table[0], /<time datetime="\d{4}-\d{2}-\d{2}"[^>]*>/, "compare/index.html: missing <time> last-verified date");
});

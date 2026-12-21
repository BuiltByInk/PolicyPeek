// descVerdict overrides (13 Dec 2026, PR #108): steward-approved verdict sentences
// for tool page meta descriptions where the page answer is narrower than the badge
// (Slack: recommendation models only; VEED and Windsurf: rated on the Free plan;
// Perplexity: past training data can't be deleted). The date and length rules of
// the generated descriptions still apply. Builds its own dist.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { readToolPage, checkToolPage } from "../integrations/tool-seo-check-core.mjs";
import { runAstroBuild } from "./_helpers.mjs";

const FRONTEND = fileURLToPath(new URL("..", import.meta.url));
const src = readFileSync(join(FRONTEND, "src/toolOverrides.ts"), "utf8").replace(/\r\n/g, "\n");
const tools = JSON.parse(readFileSync(join(FRONTEND, "data/tools.json"), "utf8"));
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const checked = (d) => { const x = new Date(tools.find((t) => t.domain === d).last_checked_at); return `Checked ${x.getUTCDate()} ${MONTHS[x.getUTCMonth()]} ${x.getUTCFullYear()}.`; };

// Every descVerdict in toolOverrides.ts, keyed by domain (read from source, no TS import needed).
const overrides = new Map();
for (const m of src.matchAll(/"([a-z0-9.-]+\.[a-z]+)": \{\n((?:(?!\n  \},?\n)[\s\S])*)/g)) {
  const v = m[2].match(/descVerdict: "((?:[^"\\]|\\.)*)"/);
  if (v) overrides.set(m[1], JSON.parse(`"${v[1]}"`));
}

let dist;
before(() => {
  dist = mkdtempSync(join(tmpdir(), "pp-desc-verdict-"));
  const env = { ...process.env };
  delete env.PUBLIC_CF_BEACON_TOKEN;
  runAstroBuild(dist, { cwd: FRONTEND, env, stdio: "pipe" });
});
after(() => dist && rmSync(dist, { recursive: true, force: true }));
const page = (d) => readToolPage(readFileSync(join(dist, `tools/${d}/index.html`), "utf8"));

test("the five expected descVerdict overrides exist, and no others", () => {
  assert.deepEqual([...overrides.keys()].sort(), ["cursor.com", "perplexity.ai", "slack.com", "veed.io", "windsurf.com"]);
});

test("each override is used as written, then the generated Checked date; length 120-155; no em dashes", () => {
  for (const [d, v] of overrides) {
    const p = page(d);
    assert.ok(p.description.startsWith(v), `${d}: ${p.description}`);
    assert.ok(p.description.endsWith(checked(d)), `${d}: ${p.description}`);
    assert.ok(p.description.length >= 120 && p.description.length <= 155, `${d}: ${p.description.length}`);
    assert.doesNotMatch(v, /—/, d);
    assert.deepEqual(checkToolPage(`/tools/${d}/`, p), [], d);
  }
});

test("the overrides keep the page answer's limits", () => {
  assert.match(page("slack.com").description, /^Yes, for recommendation models only\./);
  assert.match(page("veed.io").description, /^Yes, on the Free plan\./);
  assert.match(page("windsurf.com").description, /^Yes, on the Free plan, with no opt-out there\..*paid plans can turn off Allow training/);
  assert.match(page("perplexity.ai").description, /past training data cannot be deleted/);
  // Cursor (15 Dec 2026, Policy unclear): the training-with-Privacy-Mode-off point and the unstated individual default.
  assert.match(page("cursor.com").description, /^Unclear\. Cursor may train on your code when Privacy Mode is off, but its pages don't say if it starts on for individual users\./);
});

test("Cursor uses its seoName; Gemini keeps the generated company-wide wording", () => {
  // 15 Dec 2026: Policy unclear. The seoName keeps its "(Cursor)" (the suffix is dropped first).
  assert.equal(page("cursor.com").title, "Does Grok Build (Cursor) train on your data? Unclear");
  assert.match(page("google.com").description, /^Unclear\. The only policy we found covers the whole company, not Gemini itself\./);
});

// generate-tools-json.mjs row mapping (bug fix, 29 Nov 2026): the D1 SELECT
// must include opt_out_available so a regenerate keeps Midjourney's
// committed `false` instead of silently dropping it.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { TOOLS_SELECT_SQL, rowToTool, rowsToTools, escapeNonAscii } from "../../scripts/tools-json-rows.mjs";

const committed = JSON.parse(readFileSync(new URL("../data/tools.json", import.meta.url), "utf8"));

const d1Row = (over = {}) => ({
  name: "Midjourney", domain: "midjourney.com", compliance_status: "not_compliant",
  summary: "s", data_retention: null, trains_on_user_data: 1, gdpr_mentioned: 1,
  opt_out_available: 0, source_urls: '["https://docs.midjourney.com/"]',
  verified: 1, auto_published: 0, shared_domain: 0, last_checked_at: "2026-11-05T00:00:00.000Z", ...over,
});

test("the D1 SELECT includes opt_out_available", () => {
  assert.match(TOOLS_SELECT_SQL, /\bopt_out_available\b/);
  // Every field tools.json carries is selected (source_urls is parsed, the rest map 1:1).
  for (const k of Object.keys(committed.find((t) => t.domain === "midjourney.com"))) {
    assert.match(TOOLS_SELECT_SQL, new RegExp(`\\b${k}\\b`), k);
  }
});

test("opt_out_available keeps false, true and null (0 is not dropped)", () => {
  assert.equal(rowToTool(d1Row({ opt_out_available: 0 })).opt_out_available, false);
  assert.equal(rowToTool(d1Row({ opt_out_available: 1 })).opt_out_available, true);
  assert.equal(rowToTool(d1Row({ opt_out_available: null })).opt_out_available, null);
});

test("a regenerated Midjourney row matches the committed one, key order included", () => {
  const mj = committed.find((t) => t.domain === "midjourney.com");
  const pf = Object.fromEntries(Object.entries(mj.policy_facts).map(([k, v]) => [`pf_${k}`, v]));
  const gen = rowToTool(d1Row({ summary: mj.summary, data_retention: mj.data_retention, source_urls: JSON.stringify(mj.source_urls), last_checked_at: mj.last_checked_at, ...pf }));
  assert.deepEqual(Object.keys(gen), Object.keys(mj));
  assert.equal(escapeNonAscii(JSON.stringify(gen)), escapeNonAscii(JSON.stringify(mj)));
});

test("rows sort case-insensitively by name, as the committed file does", () => {
  const out = rowsToTools([d1Row({ name: "v0", domain: "vercel.com" }), d1Row({ name: "Windsurf", domain: "windsurf.com" }), d1Row({ name: "Stability AI", domain: "stability.ai" })]);
  assert.deepEqual(out.map((t) => t.name), ["Stability AI", "v0", "Windsurf"]);
});

// Structured policy facts (30 Nov 2026): LEFT JOIN of tool_policy_facts.
test("policy_facts: null without a facts row; fields only (evidence stays in its own file)", () => {
  assert.equal(rowToTool(d1Row()).policy_facts, null);
  const t = rowToTool(d1Row({ pf_trains_by_default: "yes", pf_source_url: "https://x.example/", pf_last_verified_at: "2026-11-30" }));
  assert.equal(t.policy_facts.trains_by_default, "yes");
  assert.equal(t.policy_facts.evidence, undefined);
  assert.match(TOOLS_SELECT_SQL, /LEFT JOIN tool_policy_facts AS policy_facts/);
});

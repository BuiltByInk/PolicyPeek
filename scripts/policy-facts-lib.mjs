// Structured policy facts (Phase 1, 30 Nov 2026): pure helpers shared by
// scripts/build-policy-facts.mjs, scripts/tools-json-rows.mjs and the tests.
// No network, no D1.

export const TRAINS = ["yes", "no", "unclear"];
export const AVAILABLE_ON = ["free", "paid", "business", "none", "not_applicable", "unclear"];
export const YNU = ["yes", "no", "unclear"];

// Field order is the order the facts appear in tools.json, the CSV and the page.
export const FACT_FIELDS = [
  "trains_by_default",
  "opt_out_method",
  "opt_out_url",
  "opt_out_available_on",
  "retention_period",
  "retention_days",
  "zero_data_retention_offered",
  "business_plan_differs",
  "business_plan_note",
  "source_url",
  "last_verified_at",
];

// Columns of tool_policy_facts SELECTed into tools.json. The table's `evidence`
// column (quotes, per-field URLs and dates) is NOT copied into tools.json: it
// lives in frontend/data/policy-facts-evidence.json, written by
// build-policy-facts.mjs from the same checked source. Keeping tools.json lean
// matters: two existing tests pass the whole catalog through a process argv,
// which has a hard 128 KiB limit (see DECISIONS_NEEDED.md, 30 Nov 2026).
export const DB_COLUMNS = [...FACT_FIELDS];

const QUOTE_FOLD = { "‘": "'", "’": "'", "“": '"', "”": '"' };
/** Same length as the input: curly quotes fold to straight, whitespace to a space. */
export function fold(s) {
  return s.replace(/[‘’“”]/g, (c) => QUOTE_FOLD[c]).replace(/\s/g, " ");
}

/** Index of `needle` inside a quoted span of `summary` ("..." or “...”), or -1. */
export function findInQuotedSpan(summary, needle) {
  if (!summary || !needle) return -1;
  const raw = summary;
  const h = fold(summary);
  const n = fold(needle);
  let from = 0;
  for (;;) {
    const i = h.indexOf(n, from);
    if (i < 0) return -1;
    const before = raw.slice(0, i);
    const straight = (before.match(/"/g) || []).length;
    const open = (before.match(/“/g) || []).length;
    const close = (before.match(/”/g) || []).length;
    if (straight % 2 === 1 || open > close) return i;
    from = i + 1;
  }
}

export const day = (iso) => (typeof iso === "string" && /^\d{4}-\d{2}-\d{2}/.test(iso) ? iso.slice(0, 10) : null);

/** D1 row -> tools.json policy_facts object (null when the tool has no facts row). */
export function rowToPolicyFacts(r) {
  if (!r || r.pf_source_url == null) return null;
  const out = {};
  for (const k of FACT_FIELDS) out[k] = r[`pf_${k}`] ?? null;
  return out;
}

// Pure helpers for generate-tools-json.mjs (split out 29 Nov 2026 so the
// row mapping can be tested without a live D1).
//
// Bug fixed here: the SELECT used to omit opt_out_available, so a
// regenerate silently dropped Midjourney's committed `false` (the only
// tools.json row that carried it). The column is now selected and every
// row gets the field, after last_checked_at (the position Midjourney's
// row already uses). NULL stays null.

import { DB_COLUMNS, rowToPolicyFacts } from "./policy-facts-lib.mjs";

const BASE_COLUMNS = "tools.name, tools.domain, tools.compliance_status, tools.summary, tools.data_retention, tools.trains_on_user_data, tools.gdpr_mentioned, tools.opt_out_available, tools.source_urls, tools.verified, tools.auto_published, tools.shared_domain, tools.last_checked_at";

// Structured policy facts (30 Nov 2026) come from the linked tool_policy_facts
// table (migrations/2026-11-30-add-tool-policy-facts.sql), aliased
// policy_facts, each column prefixed pf_. A tool with no facts row gets
// policy_facts: null.
export const TOOLS_SELECT_SQL =
  `SELECT ${BASE_COLUMNS}, ${DB_COLUMNS.map((c) => `policy_facts.${c} AS pf_${c}`).join(", ")} FROM tools LEFT JOIN tool_policy_facts AS policy_facts ON policy_facts.tool_id = tools.id;`;

// Used only when the live D1 doesn't have tool_policy_facts yet (migration not
// applied): every row then gets policy_facts: null.
export const TOOLS_SELECT_SQL_NO_FACTS = `SELECT ${BASE_COLUMNS} FROM tools;`;

export function toBool01(v) {
  return v === null || v === undefined ? null : Boolean(v);
}

export function rowToTool(r) {
  return {
    name: r.name,
    domain: r.domain,
    compliance_status: r.compliance_status,
    summary: r.summary,
    data_retention: r.data_retention,
    trains_on_user_data: toBool01(r.trains_on_user_data),
    gdpr_mentioned: toBool01(r.gdpr_mentioned),
    source_urls: JSON.parse(r.source_urls),
    verified: toBool01(r.verified),
    auto_published: toBool01(r.auto_published),
    shared_domain: toBool01(r.shared_domain),
    last_checked_at: r.last_checked_at ?? null,
    opt_out_available: toBool01(r.opt_out_available),
    policy_facts: rowToPolicyFacts(r),
  };
}

export function rowsToTools(rows) {
  return rows.map(rowToTool).sort((a, b) => a.name.localeCompare(b.name, "en", { sensitivity: "base" }));
}

// The existing tools.json escapes every non-ASCII character (em-dashes,
// curly quotes) as a \uXXXX sequence rather than writing raw UTF-8 bytes --
// matches an ensure_ascii=True-style JSON writer, not JS's JSON.stringify
// default. Replicate that character-by-character so a diff against the
// current file doesn't show spurious raw-vs-escaped noise.
export function escapeNonAscii(jsonString) {
  let out = "";
  for (let i = 0; i < jsonString.length; i++) {
    const code = jsonString.charCodeAt(i);
    out += code > 126 ? "\\u" + code.toString(16).padStart(4, "0") : jsonString[i];
  }
  return out;
}

// Optional vendor-feedback line on tool cards (2 Dec 2026). OFF by default:
// generate-tools-json.mjs only runs this when PP_VENDOR_FEEDBACK=1. It reads
// the private challenge_log table (backend migration 2026-12-02) and copies
// exactly two things per tool: the latest outcome, if it is "confirmed" or
// "corrected", and that outcome's date. Questions, addresses, notes, disputed
// and no-reply entries never leave the table, and nothing here goes into the
// open dataset (openDataset.ts builds its rows from a fixed column list).
export const VENDOR_FEEDBACK_SQL =
  "SELECT id, tool_key, outcome, outcome_date FROM challenge_log WHERE outcome IN ('confirmed', 'corrected') AND outcome_date IS NOT NULL;";

/** Latest confirmed/corrected entry per catalogue key (by outcome_date, then id). */
export function latestVendorFeedback(rows) {
  const best = new Map();
  for (const r of rows) {
    if (r.outcome !== "confirmed" && r.outcome !== "corrected") continue;
    if (typeof r.outcome_date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(r.outcome_date)) continue;
    const cur = best.get(r.tool_key);
    if (!cur || r.outcome_date > cur.outcome_date || (r.outcome_date === cur.outcome_date && r.id > cur.id)) best.set(r.tool_key, r);
  }
  return new Map([...best].map(([k, r]) => [k, { outcome: r.outcome, date: r.outcome_date }]));
}

/** Adds vendor_feedback only to tools that have one; every other row is returned unchanged. */
export function attachVendorFeedback(tools, feedback) {
  return tools.map((t) => (feedback.has(t.domain) ? { ...t, vendor_feedback: feedback.get(t.domain) } : t));
}

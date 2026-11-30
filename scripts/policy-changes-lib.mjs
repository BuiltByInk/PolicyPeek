// Public change history (Phase 2, 30 Nov 2026): pure helpers shared by
// export-policy-changes.mjs, approve-policy-change.mjs and the tests.
// No network, no D1.

/** Watcher verdict directions (workers/policy-watcher/src/gate.ts) -> catalog status. */
export const DIRECTION_TO_STATUS = {
  doesnt_train: "compliant",
  trains_opt_out: "compliant_with_caveats",
  trains_no_opt_out: "not_compliant",
  policy_unclear: "unrated",
  company_wide: "shared_domain_unverified",
  not_ai_tool: "not_ai_tool",
};
export const DIRECTIONS = Object.keys(DIRECTION_TO_STATUS);

/** Short quoted excerpts only. Mirrors the CHECK in 0004_public_change_history.sql. */
export const MAX_EXCERPT = 300;

export const PUBLIC_HISTORY_SQL =
  "SELECT id, detected_at, approved_at, tool_slug, tool_name, policy_url, summary, verdict_direction_changed, old_excerpt, new_excerpt, verdict_before, verdict_after FROM v_public_change_history ORDER BY approved_at, id;";

const isHttps = (u) => { try { return new URL(u).protocol === "https:"; } catch { return false; } };
const okExcerpt = (s) => s == null || (typeof s === "string" && s.trim().length > 0 && s.length <= MAX_EXCERPT);

/**
 * One v_public_change_history row -> the PolicyChange shape in
 * frontend/src/policyChanges.ts, or { error } when the row isn't fit to show.
 * The view already filters to published rows; this re-checks, so a widened
 * view can't leak a proposal.
 */
export function rowToChange(r, catalogDomains) {
  const id = `watcher-change-${r.id}`;
  if (!r.approved_at) return { error: `${id}: not approved` };
  if (!isHttps(r.policy_url)) return { error: `${id}: source URL is not https` };
  if (catalogDomains && !catalogDomains.has(r.tool_slug)) return { error: `${id}: ${r.tool_slug} is not in tools.json` };
  if (!okExcerpt(r.old_excerpt) || !okExcerpt(r.new_excerpt)) return { error: `${id}: excerpt empty or over ${MAX_EXCERPT} characters` };
  if ((r.old_excerpt == null) !== (r.new_excerpt == null)) return { error: `${id}: needs both old and new wording, or neither` };
  for (const v of [r.verdict_before, r.verdict_after]) if (v != null && !DIRECTIONS.includes(v)) return { error: `${id}: unknown verdict ${v}` };
  const directionChanged = Boolean(r.verdict_direction_changed);
  if (directionChanged && (!r.verdict_before || !r.verdict_after || r.verdict_before === r.verdict_after)) return { error: `${id}: direction change without distinct before/after verdicts` };
  return {
    change: {
      id,
      date: String(r.approved_at).slice(0, 10),
      detectedAt: String(r.detected_at).slice(0, 10),
      toolName: r.tool_name || r.tool_slug,
      toolDomain: r.tool_slug,
      summary: r.summary,
      sourceUrl: r.policy_url,
      verdictDirectionChanged: directionChanged,
      elliotApproved: true,
      oldExcerpt: r.old_excerpt ?? null,
      newExcerpt: r.new_excerpt ?? null,
      verdictBefore: r.verdict_before ? DIRECTION_TO_STATUS[r.verdict_before] : null,
      verdictAfter: r.verdict_after ? DIRECTION_TO_STATUS[r.verdict_after] : null,
    },
  };
}

export function rowsToChanges(rows, catalogDomains) {
  const changes = [];
  const skipped = [];
  for (const r of rows) {
    const out = rowToChange(r, catalogDomains);
    if (out.error) skipped.push(out.error);
    else changes.push(out.change);
  }
  changes.sort((a, b) => b.date.localeCompare(a.date) || a.toolDomain.localeCompare(b.toolDomain) || a.id.localeCompare(b.id));
  return { changes, skipped };
}

const sq = (v) => (v == null ? "NULL" : `'${String(v).replace(/'/g, "''")}'`);

/** The UPDATE Elliot runs to publish one change_log row. Validates first. */
export function approveSql({ id, oldExcerpt, newExcerpt, before, after, directionChanged, now = new Date().toISOString() }) {
  if (!Number.isInteger(id) || id < 1) throw new Error("--id must be a change_log id");
  if (!okExcerpt(oldExcerpt) || !okExcerpt(newExcerpt) || oldExcerpt == null || newExcerpt == null) throw new Error(`--old and --new are required, 1-${MAX_EXCERPT} characters, copied word for word`);
  for (const v of [before, after]) if (!DIRECTIONS.includes(v)) throw new Error(`verdict must be one of ${DIRECTIONS.join(", ")}`);
  if (directionChanged && before === after) throw new Error("a direction change needs different before/after verdicts");
  const approve = directionChanged ? "elliot_approved = 1, " : "";
  return `-- Publish change_log #${id} to the public history (policypeek-watcher only).
UPDATE change_log SET ${approve}publishable = 1, approved_at = ${sq(now)}, old_excerpt = ${sq(oldExcerpt)}, new_excerpt = ${sq(newExcerpt)}, verdict_before = ${sq(before)}, verdict_after = ${sq(after)}
WHERE id = ${id} AND verdict_direction_changed = ${directionChanged ? 1 : 0};
SELECT id, tool_slug, approved_at FROM v_public_change_history WHERE id = ${id};
`;
}

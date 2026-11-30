// Change stats (Phase 4, 30 Nov 2026): queries + pure aggregation for the
// monthly report. No page. Read-only. See scripts/change-stats.mjs.
//
// Three sources, kept apart because they measure different things:
//   A. policypeek-watcher `changes`: every detected vendor policy-text change
//      (raw, includes changes nobody has reviewed). Internal stats only.
//   B. policypeek-watcher `v_public_change_history`: published changes only
//      (Phase 2 migration 0004_public_change_history). Use this for anything quoted publicly.
//   C. policypeek-db `compliance_changelog`: PolicyPeek's own verdict history.
//      Includes PolicyPeek's corrections and methodology rulings, so it is NOT
//      a measure of vendors changing their policies.

export const SQL = {
  watcherChanges: "SELECT tool_slug, policy_url, detected_at FROM changes ORDER BY tool_slug, detected_at;",
  watcherPublished: "SELECT tool_slug, approved_at AS at, verdict_before AS before, verdict_after AS after FROM v_public_change_history WHERE verdict_direction_changed = 1 ORDER BY approved_at;",
  catalogVerdicts: "SELECT t.domain AS tool_slug, c.old_status AS before, c.new_status AS after, c.changed_at AS at FROM compliance_changelog c JOIN tools t ON t.id = c.tool_id WHERE c.old_status IS NOT NULL AND c.old_status <> c.new_status ORDER BY c.changed_at;",
};

// "Trains by default" in both vocabularies (watcher directions, catalog statuses).
const TRAINS_DEFAULT = new Set(["trains_opt_out", "trains_no_opt_out", "compliant_with_caveats", "not_compliant"]);
export const isTrainsByDefault = (v) => TRAINS_DEFAULT.has(v);

const DAY = 86_400_000;
export function median(xs) {
  if (!xs.length) return null;
  const s = [...xs].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}
export const month = (iso) => String(iso).slice(0, 7);
export function quarter(iso) {
  const [y, m] = String(iso).slice(0, 7).split("-").map(Number);
  return `${y}-Q${Math.ceil(m / 3)}`;
}

/** A: changes per vendor + days between consecutive detected changes (per vendor and overall). */
export function policyUpdateStats(rows) {
  const byTool = new Map();
  for (const r of rows) {
    if (!byTool.has(r.tool_slug)) byTool.set(r.tool_slug, []);
    byTool.get(r.tool_slug).push(Date.parse(r.detected_at));
  }
  const perVendor = [];
  const allGaps = [];
  for (const [tool, times] of byTool) {
    times.sort((a, b) => a - b);
    const gaps = times.slice(1).map((t, i) => (t - times[i]) / DAY);
    allGaps.push(...gaps);
    perVendor.push({ tool_slug: tool, changes: times.length, median_days_between: gaps.length ? round1(median(gaps)) : null });
  }
  perVendor.sort((a, b) => b.changes - a.changes || a.tool_slug.localeCompare(b.tool_slug));
  return { total_changes: rows.length, vendors: perVendor.length, median_days_between_updates: allGaps.length ? round1(median(allGaps)) : null, gaps_measured: allGaps.length, per_vendor: perVendor };
}
const round1 = (x) => Math.round(x * 10) / 10;

/**
 * B/C: tools that moved INTO "trains by default" (from any other verdict),
 * per month and per quarter. Same-day duplicate rows for one tool and one
 * transition count once (compliance_changelog has some, from its two triggers).
 */
export function movedToTrainsByDefault(rows) {
  const seen = new Set();
  const moves = [];
  for (const r of rows) {
    if (!r.before || !r.after || !isTrainsByDefault(r.after) || isTrainsByDefault(r.before)) continue;
    const key = `${r.tool_slug}|${r.before}|${r.after}|${String(r.at).slice(0, 10)}`;
    if (seen.has(key)) continue;
    seen.add(key);
    moves.push({ tool_slug: r.tool_slug, before: r.before, after: r.after, date: String(r.at).slice(0, 10) });
  }
  const tally = (fn) => Object.entries(moves.reduce((acc, m) => { const k = fn(m.date); (acc[k] ??= new Set()).add(m.tool_slug); return acc; }, {}))
    .sort(([a], [b]) => a.localeCompare(b)).map(([period, s]) => ({ period, tools: s.size, list: [...s].sort() }));
  return { moves, per_month: tally(month), per_quarter: tally(quarter) };
}

export function renderMarkdown({ generatedAt, a, b, c }) {
  const L = [`# PolicyPeek change stats (${generatedAt.slice(0, 10)})`, ""];
  L.push("## A. Vendor policy-text changes detected by the watcher (raw, internal)", "");
  if (!a) L.push("_Not run._", "");
  else if (!a.total_changes) L.push("No changes recorded yet.", "");
  else {
    L.push(`${a.total_changes} changes across ${a.vendors} vendors. Median days between policy updates: ${a.median_days_between_updates ?? "n/a"} (from ${a.gaps_measured} gaps).`, "", "| Vendor | Changes | Median days between |", "|---|---:|---:|");
    for (const v of a.per_vendor) L.push(`| ${v.tool_slug} | ${v.changes} | ${v.median_days_between ?? "n/a"} |`);
    L.push("");
  }
  const moved = (title, x) => {
    L.push(title, "");
    if (!x) { L.push("_Not run._", ""); return; }
    if (!x.moves.length) { L.push("None.", ""); return; }
    L.push("| Quarter | Tools | Which |", "|---|---:|---|");
    for (const q of x.per_quarter) L.push(`| ${q.period} | ${q.tools} | ${q.list.join(", ")} |`);
    L.push("", "| Month | Tools | Which |", "|---|---:|---|");
    for (const m of x.per_month) L.push(`| ${m.period} | ${m.tools} | ${m.list.join(", ")} |`);
    L.push("");
  };
  moved("## B. Moved to \"trains by default\": published vendor changes (watcher)", b);
  moved("## C. Moved to \"trains by default\": PolicyPeek verdict history (includes our own corrections, not only vendor changes)", c);
  return L.join("\n");
}

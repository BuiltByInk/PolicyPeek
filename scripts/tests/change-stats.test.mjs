// Change stats (Phase 4 prep, 30 Nov 2026): aggregation on synthetic data,
// read-only queries, and the committed sample reproduces from its inputs.
import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { SQL, policyUpdateStats, movedToTrainsByDefault, median, quarter, renderMarkdown } from "../change-stats-lib.mjs";

const REPO = join(dirname(fileURLToPath(import.meta.url)), "../..");

test("queries are single read-only SELECTs, and B reads only published changes", () => {
  for (const [k, sql] of Object.entries(SQL)) {
    assert.match(sql, /^SELECT /, k);
    assert.doesNotMatch(sql, /\b(INSERT|UPDATE|DELETE|DROP|ALTER|CREATE)\b/i, k);
    assert.equal(sql.split(";").filter((s) => s.trim()).length, 1, k);
  }
  assert.match(SQL.watcherPublished, /FROM v_public_change_history/);
  assert.doesNotMatch(Object.values(SQL).join(" "), /proposed_publishes|elliot_queue/);
});

test("median and quarter", () => {
  assert.equal(median([]), null);
  assert.equal(median([5, 1, 3]), 3);
  assert.equal(median([4, 1, 3, 2]), 2.5);
  assert.equal(quarter("2026-11-30"), "2026-Q4");
  assert.equal(quarter("2027-01-02"), "2027-Q1");
});

test("A: changes per vendor and median days between policy updates", () => {
  const rows = [
    { tool_slug: "a.com", detected_at: "2026-12-01T00:00:00Z" },
    { tool_slug: "a.com", detected_at: "2026-12-11T00:00:00Z" },
    { tool_slug: "a.com", detected_at: "2026-12-31T00:00:00Z" },
    { tool_slug: "b.com", detected_at: "2026-12-05T00:00:00Z" },
    { tool_slug: "b.com", detected_at: "2026-12-09T00:00:00Z" },
    { tool_slug: "c.com", detected_at: "2026-12-07T00:00:00Z" },
  ];
  const s = policyUpdateStats(rows);
  assert.equal(s.total_changes, 6);
  assert.equal(s.vendors, 3);
  assert.deepEqual(s.per_vendor.map((v) => [v.tool_slug, v.changes, v.median_days_between]), [["a.com", 3, 15], ["b.com", 2, 4], ["c.com", 1, null]]);
  assert.equal(s.gaps_measured, 3); // 10, 20, 4
  assert.equal(s.median_days_between_updates, 10);
});

test("B/C: moves INTO trains-by-default only, deduped, per month and quarter", () => {
  const rows = [
    { tool_slug: "x.com", before: "doesnt_train", after: "trains_opt_out", at: "2026-12-02T10:00:00Z" },
    { tool_slug: "x.com", before: "doesnt_train", after: "trains_opt_out", at: "2026-12-02T10:00:01Z" }, // duplicate
    { tool_slug: "y.com", before: "trains_opt_out", after: "trains_no_opt_out", at: "2026-12-03T00:00:00Z" }, // already trains: not a move
    { tool_slug: "z.com", before: "compliant_with_caveats", after: "unrated", at: "2027-01-03T00:00:00Z" }, // moves out
    { tool_slug: "w.com", before: "unrated", after: "not_compliant", at: "2027-01-04T00:00:00Z" },
  ];
  const m = movedToTrainsByDefault(rows);
  assert.deepEqual(m.moves.map((x) => x.tool_slug), ["x.com", "w.com"]);
  assert.deepEqual(m.per_month.map((x) => [x.period, x.tools]), [["2026-12", 1], ["2027-01", 1]]);
  assert.deepEqual(m.per_quarter.map((x) => [x.period, x.tools]), [["2026-Q4", 1], ["2027-Q1", 1]]);
  const md = renderMarkdown({ generatedAt: "2026-12-31T00:00:00Z", a: null, b: m, c: null });
  assert.match(md, /\| 2027-Q1 \| 1 \| w.com \|/);
});

test("committed sample output reproduces from its saved inputs", () => {
  const dir = join(REPO, "research/change-stats/2026-11-30-sample");
  const out = execFileSync(process.execPath, [join(REPO, "scripts/change-stats.mjs"), "--from", dir], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] });
  const saved = readFileSync(join(dir, "sample-output.md"), "utf8").replace(/\r\n/g, "\n").replace(/^<!--[\s\S]*?-->\n/, "");
  const strip = (s) => s.replace(/^# PolicyPeek change stats \(\d{4}-\d{2}-\d{2}\)$/m, "").trim();
  assert.equal(strip(out), strip(saved));
});

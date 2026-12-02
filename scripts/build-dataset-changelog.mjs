#!/usr/bin/env node
// Dataset changelog for /data/ (1 Dec 2026). Rebuilds
// frontend/data/dataset-changelog.json from the git history of
// frontend/data/tools.json on the current branch's first-parent line, so every
// entry is a real recorded change. Nothing is typed in by hand.
//
// One entry per UTC day on which the catalogue changed: tools added or removed,
// tools whose catalogue key moved (same tool, new domain; see pairMoves),
// verdict changes, tools whose structured policy facts changed, and the counts
// at the end of that day. Days where only wording outside these changed are
// left out.
//
// Usage (repo root):  node scripts/build-dataset-changelog.mjs [--check]
//   --check  exit 1 if the committed file is out of date (used by tests/CI).
// Needs full history: a shallow clone gives a short changelog, so it refuses.
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const PATH = "frontend/data/tools.json";
const OUT = join(ROOT, "frontend/data/dataset-changelog.json");
const git = (...a) => execFileSync("git", a, { cwd: ROOT, encoding: "utf8", maxBuffer: 64 * 1024 * 1024, env: { ...process.env, TZ: "UTC" } });

// A catalogue key (domain) can change while the tool stays the same: Bolt.new
// on 18 Aug 2026, v0 (vercel.com -> v0.app) on 2 Dec 2026. Without this the
// day showed the tool as both removed and added. A removed key and an added
// key are paired as a move when they carry the same tool name (case and
// surrounding spaces ignored) and that name matches exactly one removed and
// one added row that day, so an ambiguous pair is never guessed. A move is
// listed under `moved`, not added/removed; a verdict change across the move
// is listed under verdict_changes like any other.
export function pairMoves(removedRows, addedRows) {
  const key = (t) => String(t.name ?? t.domain).trim().toLowerCase();
  const group = (rows) => { const m = new Map(); for (const t of rows) m.set(key(t), [...(m.get(key(t)) ?? []), t]); return m; };
  const r = group(removedRows);
  const a = group(addedRows);
  const pairs = [];
  for (const [k, olds] of r) {
    const news = a.get(k);
    if (olds.length === 1 && news?.length === 1) pairs.push([olds[0], news[0]]);
  }
  return pairs;
}

export function diffDay(prev, next) {
  const byDomain = (rows) => new Map(rows.map((t) => [t.domain, t]));
  const p = byDomain(prev);
  const n = byDomain(next);
  const name = (t) => t.name ?? t.domain;
  const addedRows = [...n.values()].filter((t) => !p.has(t.domain));
  const removedRows = [...p.values()].filter((t) => !n.has(t.domain));
  const pairs = pairMoves(removedRows, addedRows);
  const movedOld = new Set(pairs.map(([o]) => o.domain));
  const movedNew = new Set(pairs.map(([, t]) => t.domain));
  const added = addedRows.filter((t) => !movedNew.has(t.domain)).map(name).sort();
  const removed = removedRows.filter((t) => !movedOld.has(t.domain)).map(name).sort();
  const moved = pairs.map(([o, t]) => ({ tool: name(t), from: o.domain, to: t.domain })).sort((x, y) => x.tool.localeCompare(y.tool));
  // Same tool on both sides: existing keys, plus the old -> new key of each move.
  const same = [...[...n].filter(([d]) => p.has(d)).map(([d, t]) => [p.get(d), t]), ...pairs];
  const verdict_changes = [];
  let facts_updated = 0;
  let facts_added = 0;
  for (const [o, t] of same) {
    if (o.compliance_status !== t.compliance_status) verdict_changes.push({ tool: name(t), from: o.compliance_status, to: t.compliance_status });
    if (o.policy_facts && t.policy_facts && JSON.stringify(o.policy_facts) !== JSON.stringify(t.policy_facts)) facts_updated++;
    if (t.policy_facts && !o.policy_facts) facts_added++;
  }
  verdict_changes.sort((a, b) => a.tool.localeCompare(b.tool));
  return { added, removed, moved, verdict_changes, facts_added, facts_updated };
}

export function counts(rows) {
  const rated = rows.filter((t) => t.compliance_status !== "not_ai_tool");
  const by_verdict = {};
  for (const t of rated) by_verdict[t.compliance_status] = (by_verdict[t.compliance_status] ?? 0) + 1;
  return { rated_tools: rated.length, by_verdict: Object.fromEntries(Object.entries(by_verdict).sort()) };
}

export function buildChangelog() {
  if (git("rev-parse", "--is-shallow-repository").trim() !== "false") {
    throw new Error("shallow clone: run `git fetch --unshallow` (or a deep fetch) first, or the changelog would be cut short");
  }
  const commits = git("log", "--first-parent", "--reverse", "--format=%H %cd", "--date=format-local:%Y-%m-%d", "--", PATH)
    .trim().split("\n").filter(Boolean).map((l) => { const [sha, date] = l.split(" "); return { sha, date }; });
  // Last state of each day.
  const lastOfDay = new Map();
  for (const c of commits) lastOfDay.set(c.date, c);
  let prev = [];
  const entries = [];
  for (const [date, c] of lastOfDay) {
    let rows;
    try {
      rows = JSON.parse(git("show", `${c.sha}:${PATH}`));
    } catch {
      continue; // file absent or unparsable at that commit
    }
    if (!Array.isArray(rows)) continue;
    const d = diffDay(prev, rows);
    prev = rows;
    if (!d.added.length && !d.removed.length && !d.moved.length && !d.verdict_changes.length && !d.facts_added && !d.facts_updated) continue;
    entries.push({ date, commit: c.sha.slice(0, 7), ...d, counts: counts(rows) });
  }
  return entries.reverse(); // newest first
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const json = JSON.stringify(buildChangelog(), null, 2) + "\n";
  if (process.argv.includes("--check")) {
    const cur = existsSync(OUT) ? readFileSync(OUT, "utf8") : "";
    if (cur !== json) {
      console.error("frontend/data/dataset-changelog.json is out of date: run node scripts/build-dataset-changelog.mjs");
      process.exit(1);
    }
    console.log("dataset changelog up to date");
  } else {
    writeFileSync(OUT, json);
    console.log(`wrote ${OUT}`);
  }
}

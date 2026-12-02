#!/usr/bin/env node
// Dataset changelog for /data/ (1 Dec 2026). Rebuilds
// frontend/data/dataset-changelog.json from the git history of
// frontend/data/tools.json on the current branch's first-parent line, so every
// entry is a real recorded change. Nothing is typed in by hand.
//
// One entry per UTC day on which the catalogue changed: tools added or removed,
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

export function diffDay(prev, next) {
  const byDomain = (rows) => new Map(rows.map((t) => [t.domain, t]));
  const p = byDomain(prev);
  const n = byDomain(next);
  const name = (t) => t.name ?? t.domain;
  const added = [...n.values()].filter((t) => !p.has(t.domain)).map(name).sort();
  const removed = [...p.values()].filter((t) => !n.has(t.domain)).map(name).sort();
  const verdict_changes = [];
  let facts_updated = 0;
  for (const [d, t] of n) {
    const o = p.get(d);
    if (!o) continue;
    if (o.compliance_status !== t.compliance_status) verdict_changes.push({ tool: name(t), from: o.compliance_status, to: t.compliance_status });
    if (o.policy_facts && t.policy_facts && JSON.stringify(o.policy_facts) !== JSON.stringify(t.policy_facts)) facts_updated++;
  }
  const facts_added = [...n.values()].filter((t) => t.policy_facts && p.has(t.domain) && !p.get(t.domain).policy_facts).length;
  verdict_changes.sort((a, b) => a.tool.localeCompare(b.tool));
  return { added, removed, verdict_changes, facts_added, facts_updated };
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
    if (!d.added.length && !d.removed.length && !d.verdict_changes.length && !d.facts_added && !d.facts_updated) continue;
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

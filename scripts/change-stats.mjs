// Monthly change stats (Phase 4 prep, 30 Nov 2026). Read-only SELECTs only.
//
//   node scripts/change-stats.mjs                 # all three sources via wrangler (--remote, SELECT only)
//   node scripts/change-stats.mjs --json          # machine-readable instead of Markdown
//   node scripts/change-stats.mjs --from <dir>    # offline: read changes.json, published.json,
//                                                 # catalog.json (each the `results` array) from <dir>
//
// Sources and what they mean: see scripts/change-stats-lib.mjs. B needs the
// Phase 2 watcher migration (0004_public_change_history); if the view is missing, B is reported as
// not run rather than failing the whole report.
import { readFileSync, existsSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { SQL, policyUpdateStats, movedToTrainsByDefault, renderMarkdown } from "./change-stats-lib.mjs";

const REPO = join(dirname(fileURLToPath(import.meta.url)), "..");
const args = process.argv.slice(2);
const from = args.includes("--from") ? args[args.indexOf("--from") + 1] : null;

function select(db, sql) {
  const out = execFileSync("npx", ["wrangler", "d1", "execute", db, "--remote", "--json", "--command", sql], { cwd: join(REPO, "backend"), encoding: "utf8", maxBuffer: 50_000_000 });
  return JSON.parse(out)[0].results;
}
function load(name, db, sql) {
  try {
    if (from) { const f = join(from, `${name}.json`); return existsSync(f) ? JSON.parse(readFileSync(f, "utf8")) : null; }
    return select(db, sql);
  } catch (e) {
    console.warn(`${name}: not run (${String(e.message).split("\n")[0]})`);
    return null;
  }
}

const changes = load("changes", "policypeek-watcher", SQL.watcherChanges);
const published = load("published", "policypeek-watcher", SQL.watcherPublished);
const catalog = load("catalog", "policypeek-db", SQL.catalogVerdicts);
const report = {
  generatedAt: new Date().toISOString(),
  a: changes && policyUpdateStats(changes),
  b: published && movedToTrainsByDefault(published),
  c: catalog && movedToTrainsByDefault(catalog),
};
console.log(args.includes("--json") ? JSON.stringify(report, null, 2) : renderMarkdown(report));

// Weekly PolicyPeek Triage Brief: which unknown domains to research next, and which
// watched policy URLs need a person to look at them. Read-only: it reads saved JSON
// files and prints Markdown. No network, no D1, no file writes.
//
//   node scripts/weekly-triage-report.mjs --demand demand.json --url-health url-health.json
//   node scripts/weekly-triage-report.mjs --fixture      # smoke test on made-up data
//
// Either file can be left out. Where they come from:
//   --demand      the body of GET /v1/admin/unknown-demand?limit=100 (X-Admin-Token header),
//                 or `wrangler d1 execute policypeek-db --local --json` on unknown_tool_demand
//   --url-health  `url-health.ts <db.sqlite> --json` (workers/policy-watcher/scripts), or
//                 `wrangler d1 execute policypeek-watcher --local --json` on url_health_alert
//
// Exit code: 0 done, 1 an input could not be read (the brief says which), 2 bad arguments.
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { InputError, decodeText, extractRows, rankDemand, rankUrlHealth, renderBrief } from "./weekly-triage-lib.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const REPO = join(HERE, "..");
const FIXTURES = join(HERE, "tests/fixtures/weekly-triage");
const USAGE = "Usage: node scripts/weekly-triage-report.mjs [--demand <file.json>] [--url-health <file.json>] | --fixture";

function usage(message) {
  console.error(message ? `${message}\n${USAGE}` : USAGE);
  process.exit(message ? 2 : 0);
}

let args;
try {
  args = parseArgs({
    options: { demand: { type: "string" }, "url-health": { type: "string" }, fixture: { type: "boolean" }, help: { type: "boolean", short: "h" } },
  }).values;
} catch (e) {
  usage(e.message);
}
if (args.help) usage();
if (args.fixture && (args.demand || args["url-health"])) usage("--fixture uses its own data, so it can't be combined with an input file.");
if (!args.fixture && !args.demand && !args["url-health"]) usage("Nothing to report on.");

/** The same Public Suffix List parser the watcher uses, from backend/node_modules. */
function loadParseHost() {
  try {
    return createRequire(join(REPO, "backend/package.json"))("tldts").parse;
  } catch {
    console.error("Candidate URLs are withheld: run `npm ci` in backend/ so their domains can be checked.");
    return null;
  }
}

function load(label, file, keys, rank) {
  if (!file) return {};
  try {
    let bytes;
    try {
      bytes = readFileSync(file);
    } catch (e) {
      throw new InputError(`could not read the file (${e.code})`);
    }
    return { data: rank(extractRows(decodeText(bytes), keys)) };
  } catch (e) {
    if (!(e instanceof InputError)) throw e;
    console.error(`${label}: ${e.message}`);
    process.exitCode = 1;
    return { error: e.message };
  }
}

const catalogDomains = () =>
  args.fixture ? ["in-catalog.example"] : JSON.parse(readFileSync(join(REPO, "frontend/data/tools.json"), "utf8")).map((t) => t.domain);

const demand = load("--demand", args.fixture ? join(FIXTURES, "demand.json") : args.demand, ["domains"], (rows) =>
  rankDemand(rows, { catalog: new Set(catalogDomains()) }));
const health = load("--url-health", args.fixture ? join(FIXTURES, "url-health.json") : args["url-health"], ["url_health_alerts", "open_alerts", "troubled_urls"], (rows) =>
  rankUrlHealth(rows, { parseHost: loadParseHost() }));

const date = args.fixture ? "2026-12-28" : new Date().toISOString().slice(0, 10);
process.stdout.write(renderBrief({ date, demand, health, fixture: args.fixture }));

// Exports the PUBLISHED public change history from the watcher's own D1
// (policypeek-watcher, view v_public_change_history from
// workers/policy-watcher/migrations/0003_public_change_history.sql) into
// frontend/data/policy-changes.json, which /changes/, its feeds and each
// tool page's "Policy history" read at build time.
//
//   node scripts/export-policy-changes.mjs            # read-only SELECT, writes the JSON
//   node scripts/export-policy-changes.mjs --dry-run  # prints it, writes nothing
//
// Runs from backend/ (where wrangler is installed); policypeek-watcher is found
// by name. Read-only: one SELECT via wrangler. Never writes either D1 and never reads
// proposed_publishes or elliot_queue (raw proposals stay private).

import { readFileSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { PUBLIC_HISTORY_SQL, rowsToChanges } from "./policy-changes-lib.mjs";
import { escapeNonAscii } from "./tools-json-rows.mjs";

const REPO = join(dirname(fileURLToPath(import.meta.url)), "..");
const OUT = join(REPO, "frontend/data/policy-changes.json");
const dry = process.argv.includes("--dry-run");

const raw = execFileSync("npx", ["wrangler", "d1", "execute", "policypeek-watcher", "--remote", "--json", "--command", PUBLIC_HISTORY_SQL], {
  cwd: join(REPO, "backend"), encoding: "utf8", maxBuffer: 20_000_000,
});
const domains = new Set(JSON.parse(readFileSync(join(REPO, "frontend/data/tools.json"), "utf8")).map((t) => t.domain));
const { changes, skipped } = rowsToChanges(JSON.parse(raw)[0].results, domains);
for (const s of skipped) console.warn(`skipped ${s}`);
const json = escapeNonAscii(JSON.stringify(changes, null, 2)) + "\n";
if (dry) console.log(json);
else writeFileSync(OUT, json);
console.log(`${changes.length} published change(s)${dry ? " (dry run, nothing written)" : ` written to ${OUT}`}; ${skipped.length} skipped.`);

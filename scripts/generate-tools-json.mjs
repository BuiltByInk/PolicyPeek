// Regenerates frontend/data/tools.json from real D1 -- D1 is the source
// of truth (see DECISIONS_NEEDED.md, Phase 2.5g). Mechanical propagation
// only: reads every published tools row, converts D1's storage shapes
// (0/1 integers, a JSON-string source_urls column) into the plain
// booleans/arrays tools.json already uses, and writes them out sorted the
// same way the existing file is (case-insensitive by name -- confirmed by
// inspecting the current file's order: "Stability AI" < "v0" < "Windsurf"
// only holds case-insensitively).
//
// Run from the repo root: node scripts/generate-tools-json.mjs [outputPath]
// Defaults to writing frontend/data/tools.generated.json so the caller can
// diff before replacing the real file -- this script never overwrites
// tools.json directly.

import { writeFileSync } from "node:fs";
import { execSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import {
  TOOLS_SELECT_SQL, TOOLS_SELECT_SQL_NO_FACTS, VENDOR_FEEDBACK_SQL, rowsToTools, escapeNonAscii, latestVendorFeedback, attachVendorFeedback,
} from "./tools-json-rows.mjs";

const REPO = join(dirname(fileURLToPath(import.meta.url)), "..");
const outputPath = process.argv[2] ?? join(REPO, "frontend/data/tools.generated.json");

// Row mapping and escaping live in tools-json-rows.mjs (tested in
// frontend/tests/generate-tools-json.test.mjs). That module's SELECT now
// includes opt_out_available (bug fix, 29 Nov 2026).
const select = (sql) => execSync(
  `npx wrangler d1 execute policypeek-db --remote --json --command "${sql}"`,
  { cwd: join(REPO, "backend"), encoding: "utf8", maxBuffer: 50_000_000, stdio: ["ignore", "pipe", "pipe"] }
);
let raw;
try {
  raw = select(TOOLS_SELECT_SQL);
} catch (e) {
  // tool_policy_facts not created on this D1 yet (2026-11-30 migration pending).
  if (!/no such table: tool_policy_facts/.test(String(e.stdout) + String(e.stderr) + e.message)) throw e;
  console.warn("tool_policy_facts not found: writing policy_facts: null for every tool.");
  raw = select(TOOLS_SELECT_SQL_NO_FACTS);
}
let tools = rowsToTools(JSON.parse(raw)[0].results);

// Optional "Vendor confirmed on <date>" / "Corrected after vendor feedback on
// <date>" line (2 Dec 2026). Off unless PP_VENDOR_FEEDBACK=1; see
// tools-json-rows.mjs for exactly what is copied out of challenge_log.
if (process.env.PP_VENDOR_FEEDBACK === "1") {
  const feedback = latestVendorFeedback(JSON.parse(select(VENDOR_FEEDBACK_SQL))[0].results);
  tools = attachVendorFeedback(tools, feedback);
  console.log(`PP_VENDOR_FEEDBACK=1: vendor_feedback on ${feedback.size} tool(s).`);
}

writeFileSync(outputPath, escapeNonAscii(JSON.stringify(tools, null, 2)) + "\n");
console.log(`Wrote ${tools.length} tools to ${outputPath}`);

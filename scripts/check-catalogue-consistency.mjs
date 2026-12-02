#!/usr/bin/env node
// Reports contradictions in frontend/data/tools.json (see scripts/lib/catalogue-consistency.mjs).
// Read-only: never changes card data, never touches D1.
//
// Usage (repo root):
//   node scripts/check-catalogue-consistency.mjs          exit 1 if anything is found
//   node scripts/check-catalogue-consistency.mjs --warn   report only, exit 0
//   node scripts/check-catalogue-consistency.mjs --json   machine-readable findings
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import { checkCatalogue, formatFindings } from "./lib/catalogue-consistency.mjs";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const tools = JSON.parse(readFileSync(join(ROOT, "frontend/data/tools.json"), "utf8"));
const findings = checkCatalogue(tools);
if (process.argv.includes("--json")) console.log(JSON.stringify(findings, null, 2));
else console.log(formatFindings(findings));
const n = new Set(findings.map((f) => f.domain)).size;
console.error(`${findings.length} finding(s) across ${n} tool(s) of ${tools.length}.${findings.length && process.argv.includes("--warn") ? " --warn: not failing." : ""}`);
process.exit(findings.length && !process.argv.includes("--warn") ? 1 : 0);

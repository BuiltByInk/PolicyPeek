#!/usr/bin/env node
// Fails on cards that contradict themselves (2 Dec 2026). Reads
// frontend/data/tools.json only: no build, no network, no D1, and it never
// changes data. The checks are described in catalogue-consistency-lib.mjs.
//
//   node scripts/check-catalogue-consistency.mjs          exit 1 on any contradiction
//   node scripts/check-catalogue-consistency.mjs --warn   report them, exit 0
//   node scripts/check-catalogue-consistency.mjs --json   machine-readable list
//
// --warn exists so the contradictions already in the catalogue (listed in the
// PR that added this) don't block deploys while they're fixed one by one.
// Once the list is empty, drop --warn from CI and the deploy runbook.
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { checkCatalogue } from "./catalogue-consistency-lib.mjs";

const PATH = fileURLToPath(new URL("../frontend/data/tools.json", import.meta.url));
const tools = JSON.parse(readFileSync(PATH, "utf8"));
const issues = checkCatalogue(tools);
const warn = process.argv.includes("--warn");

if (process.argv.includes("--json")) {
  console.log(JSON.stringify(issues, null, 2));
} else {
  const byCode = new Map();
  for (const i of issues) byCode.set(i.code, [...(byCode.get(i.code) ?? []), i]);
  for (const [code, list] of byCode) {
    console.log(`${code} (${list.length})`);
    for (const i of list) console.log(`  ${i.domain} (${i.name}): ${i.detail}`);
  }
  const tools_ = new Set(issues.map((i) => i.domain)).size;
  console.log(
    issues.length
      ? `${issues.length} contradiction(s) across ${tools_} tool(s) in ${tools.length} catalogue entries.${warn ? " --warn: not failing." : ""}`
      : `No contradictions in ${tools.length} catalogue entries.`
  );
}
process.exit(issues.length && !warn ? 1 : 0);

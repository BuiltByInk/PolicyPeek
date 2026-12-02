#!/usr/bin/env node
// Builds frontend/data/vendor-feedback.json from Elliot's private challenge-log
// CSV export (GET /v1/admin/challenge-log?format=csv, saved locally). 2 Dec 2026.
//
// Keeps ONLY, per card: the latest "confirmed" or "corrected" outcome and its
// date. Questions, notes, change descriptions, contact addresses, and
// disputed / no_reply / open challenges are dropped. Only cards that are in
// frontend/data/tools.json are kept. Reads a local file; never touches D1.
//
// The tool-page line stays hidden until SHOW_VENDOR_FEEDBACK is turned on in
// frontend/src/vendorFeedback.ts.
//
// Usage (repo root): node scripts/vendor-feedback-from-csv.mjs <export.csv>
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";

const ROOT = fileURLToPath(new URL("..", import.meta.url));

export function parseCsv(text) {
  const rows = [];
  let row = [], field = "", quoted = false;
  const s = text.replace(/^﻿/, "");
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (quoted) {
      if (c === '"' && s[i + 1] === '"') { field += '"'; i++; }
      else if (c === '"') quoted = false;
      else field += c;
    } else if (c === '"' && field === "") quoted = true;
    else if (c === ",") { row.push(field); field = ""; }
    else if (c === "\r" && s[i + 1] === "\n") continue;
    else if (c === "\n") { row.push(field); rows.push(row); row = []; field = ""; }
    else field += c;
  }
  if (field !== "" || row.length) { row.push(field); rows.push(row); }
  return rows.filter((r) => !(r.length === 1 && r[0] === ""));
}

export function feedbackFromCsv(text, liveDomains) {
  const [header, ...body] = parseCsv(text);
  const col = (n) => header.indexOf(n);
  for (const n of ["tool_key", "outcome", "outcome_date"]) if (col(n) < 0) throw new Error(`CSV has no ${n} column`);
  const out = {};
  for (const r of body) {
    const key = r[col("tool_key")]?.trim().toLowerCase();
    const outcome = r[col("outcome")]?.trim();
    const date = r[col("outcome_date")]?.trim();
    if (!liveDomains.has(key) || (outcome !== "confirmed" && outcome !== "corrected") || !/^\d{4}-\d{2}-\d{2}$/.test(date ?? "")) continue;
    if (!out[key] || date >= out[key].date) out[key] = { outcome, date };
  }
  return Object.fromEntries(Object.entries(out).sort(([a], [b]) => a.localeCompare(b)));
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const file = process.argv[2];
  if (!file) { console.error("usage: node scripts/vendor-feedback-from-csv.mjs <challenge-log export.csv>"); process.exit(2); }
  const tools = JSON.parse(readFileSync(join(ROOT, "frontend/data/tools.json"), "utf8"));
  const fb = feedbackFromCsv(readFileSync(file, "utf8"), new Set(tools.map((t) => t.domain)));
  writeFileSync(join(ROOT, "frontend/data/vendor-feedback.json"), JSON.stringify(fb, null, 2) + "\n");
  console.log(`wrote frontend/data/vendor-feedback.json: ${Object.keys(fb).length} card(s)`);
}

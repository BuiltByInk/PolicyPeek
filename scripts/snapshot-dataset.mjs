#!/usr/bin/env node
// Dated dataset snapshots (1 Dec 2026). Builds the site into a temp folder and
// copies the latest /data/policypeek.json and .csv to
// frontend/public/data/policypeek-<version>.json and .csv, where <version> is
// the dataset's own version date (latest verified / first-published date in
// the data, never today's date). Committed snapshots are never rewritten: if
// one already exists for this version with different bytes, the data changed
// without a new version date, and this stops so a person can look.
//
// Usage (repo root): node scripts/snapshot-dataset.mjs
// Run after any change to frontend/data/tools.json, then commit the new files.
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync, existsSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const FRONTEND = fileURLToPath(new URL("../frontend/", import.meta.url));
const ASTRO_BIN = join(FRONTEND, "node_modules/astro/bin/astro.mjs");
const dist = mkdtempSync(join(tmpdir(), "pp-snapshot-"));
try {
  const env = { ...process.env };
  delete env.PUBLIC_CF_BEACON_TOKEN;
  execFileSync(process.execPath, [ASTRO_BIN, "build", "--outDir", dist], { cwd: FRONTEND, env, stdio: "inherit" });
  const json = readFileSync(join(dist, "data/policypeek.json"), "utf8");
  const csv = readFileSync(join(dist, "data/policypeek.csv"), "utf8");
  const version = JSON.parse(json).version;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(version)) throw new Error(`bad version ${version}`);
  for (const [ext, body] of [["json", json], ["csv", csv]]) {
    const out = join(FRONTEND, "public/data", `policypeek-${version}.${ext}`);
    if (existsSync(out)) {
      if (readFileSync(out, "utf8") === body) { console.log(`unchanged: ${out}`); continue; }
      throw new Error(`${out} exists with different content: the data changed but its version date (${version}) didn't. Not overwriting a published snapshot.`);
    }
    writeFileSync(out, body);
    console.log(`wrote ${out}`);
  }
} finally {
  rmSync(dist, { recursive: true, force: true });
}

// Optional vendor-feedback line on tool pages (2 Dec 2026). Off by default; the
// private challenge log never reaches any public file. Builds its own dist(s).
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync, readdirSync, statSync, cpSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { feedbackFromCsv } from "../../scripts/vendor-feedback-from-csv.mjs";
import { runAstroBuild } from "./_helpers.mjs";

const FRONTEND = fileURLToPath(new URL("..", import.meta.url));
const tools = JSON.parse(readFileSync(join(FRONTEND, "data/tools.json"), "utf8"));
const walk = (d) => readdirSync(d).flatMap((f) => (statSync(join(d, f)).isDirectory() ? walk(join(d, f)) : [join(d, f)]));
const build = (cwd, out) => {
  const env = { ...process.env }; delete env.PUBLIC_CF_BEACON_TOKEN;
  runAstroBuild(out, { cwd, env, stdio: "pipe" });
};

let dist, tmpRoot, onDir, onDist;
before(() => {
  dist = mkdtempSync(join(tmpdir(), "pp-vf-off-"));
  build(FRONTEND, dist);
  // A throwaway copy of the site with the flag ON and a fixture feedback file,
  // to check the line renders as specified. Never touches the real files.
  // Created inside FRONTEND so Node/Vite resolves ../node_modules without a symlink (Windows/sandbox safe).
  // The site imports ../packages, so the copy gets those sources beside it.
  tmpRoot = mkdtempSync(join(FRONTEND, ".tmp-vf-on-src-"));
  onDir = join(tmpRoot, "frontend");
  for (const p of ["core/src", "cli/src"]) cpSync(join(FRONTEND, "../packages", p), join(tmpRoot, "packages", p), { recursive: true });
  for (const f of readdirSync(FRONTEND)) if (!["node_modules", "dist", ".astro"].includes(f) && !f.startsWith(".tmp-")) cpSync(join(FRONTEND, f), join(onDir, f), { recursive: true });
  const vf = join(onDir, "src/vendorFeedback.ts");
  writeFileSync(vf, readFileSync(vf, "utf8").replace("export const SHOW_VENDOR_FEEDBACK = false;", "export const SHOW_VENDOR_FEEDBACK = true;"));
  writeFileSync(join(onDir, "data/vendor-feedback.json"), JSON.stringify({ "jasper.ai": { outcome: "confirmed", date: "2026-12-01" }, "canva.com": { outcome: "corrected", date: "2026-11-28" } }));
  onDist = mkdtempSync(join(tmpdir(), "pp-vf-on-"));
  build(onDir, onDist);
});
after(() => {
  for (const d of [dist, tmpRoot, onDist]) if (d) rmSync(d, { recursive: true, force: true });
});

test("the flag is off by default and the feedback file is empty", () => {
  assert.match(readFileSync(join(FRONTEND, "src/vendorFeedback.ts"), "utf8"), /export const SHOW_VENDOR_FEEDBACK = false;/);
  assert.deepEqual(JSON.parse(readFileSync(join(FRONTEND, "data/vendor-feedback.json"), "utf8")), {});
  for (const t of tools.slice(0, 80)) {
    const h = readFileSync(join(dist, "tools", t.domain, "index.html"), "utf8");
    assert.ok(!h.includes("data-vendor-feedback") && !/Vendor confirmed on|Corrected after vendor feedback/.test(h), `${t.domain}: no feedback line while off`);
  }
});

test("with the flag on, the line reads exactly as specified, and only where there is feedback", () => {
  const page = (d) => readFileSync(join(onDist, "tools", d, "index.html"), "utf8").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");
  assert.ok(page("jasper.ai").includes("Vendor feedback Vendor confirmed on 1 December 2026"));
  assert.ok(page("canva.com").includes("Vendor feedback Corrected after vendor feedback on 28 November 2026"));
  assert.ok(!page("notion.com").includes("Vendor feedback"));
});

test("nothing from the private challenge log reaches any public file", () => {
  for (const f of walk(dist)) {
    if (!/\.(html|json|csv|txt|xml|js)$/.test(f)) continue;
    const s = readFileSync(f, "utf8");
    assert.ok(!/challenge_log|contacted_role_address|challenge-log/.test(s), `${f} mentions the challenge log`);
  }
});

test("the converter keeps only the latest confirmed/corrected outcome and its date, for live cards", () => {
  const csv = [
    "id,tool_key,date_raised,question,contacted_role_address,outcome,outcome_date,change_made,notes,created_at,updated_at",
    '1,jasper.ai,2026-11-01,"Secret question?",legal@jasper.ai,confirmed,2026-11-05,,private note,t,t',
    "2,jasper.ai,2026-11-20,Q2,legal@jasper.ai,corrected,2026-11-25,Fixed wording,,t,t",
    "3,canva.com,2026-11-20,Q3,privacy@canva.com,disputed,2026-11-26,,,t,t",
    "4,notion.com,2026-11-20,Q4,privacy@notion.com,no_reply,2026-12-01,,,t,t",
    "5,zoom.com,2026-11-20,Q5,privacy@zoom.us,,,,,t,t",
    "6,unknown.ai,2026-11-20,Q6,privacy@unknown.ai,confirmed,2026-11-21,,,t,t",
  ].join("\r\n");
  const live = new Set(tools.map((t) => t.domain));
  const fb = feedbackFromCsv(csv, live);
  assert.deepEqual(fb, { "jasper.ai": { outcome: "corrected", date: "2026-11-25" } });
  assert.ok(!JSON.stringify(fb).includes("Secret") && !JSON.stringify(fb).includes("@"));
});

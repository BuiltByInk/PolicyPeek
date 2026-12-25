import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const DIST_WATCHLIST = resolve(HERE, "../dist/watchlist/index.html");
const SRC_WATCHLIST = resolve(HERE, "../src/pages/watchlist.astro");
const SRC_AUDIT = resolve(HERE, "../src/lib/auditPack.ts");

test("watchlist dashboard builds cleanly with sign-in, alert settings, and audit export controls", () => {
  const html = readFileSync(DIST_WATCHLIST, "utf8");
  assert.match(html, /Your AI Policy Watchlist/);
  assert.match(html, /data-wl-magic-form/);
  assert.match(html, /data-wl-add-form/);
  assert.match(html, /data-wl-settings-form/);
  assert.match(html, /data-wl-export-csv/);
  assert.match(html, /data-wl-print/);
  assert.match(html, /data-wl-portal/);
});

test("watchlist dashboard avoids unsafe innerHTML sinks and wires /v1/watchlist API", () => {
  const src = readFileSync(SRC_WATCHLIST, "utf8");
  assert.match(src, /\/v1\/watchlist/);
  assert.match(src, /\/v1\/billing\/portal/);
  assert.match(src, /\/v1\/auth\/magic-link/);
  assert.match(src, /billing\.stripe\.com/);
  assert.doesNotMatch(src, /portal_url\.startsWith\("https:\/\/"\)/);
  assert.doesNotMatch(src, /\.innerHTML\s*=/);
});

import { VERDICTS } from "../src/verdicts.ts";
import { csvCell, buildAuditPackCsv, safeAuditFilename, verdictText } from "../src/lib/auditPack.ts";

test("auditPack.ts neutralizes CSV formula injection and builds RFC-4180 CSV", () => {
  assert.equal(csvCell("=HYPERLINK(\"http://evil\")"), "\"'=HYPERLINK(\"\"http://evil\"\")\"");
  assert.equal(csvCell("+SUM(A1:A2)"), "'+SUM(A1:A2)");
  assert.equal(csvCell("-1+1"), "'-1+1");
  assert.equal(csvCell("@cmd"), "'@cmd");
  assert.equal(csvCell("\r=1+1"), "' =1+1");
  assert.equal(csvCell("\n=HYPERLINK(\"https://evil.test\")"), "\"' =HYPERLINK(\"\"https://evil.test\"\")\"");
  assert.equal(csvCell(" =SUM(A1)"), "' =SUM(A1)");
  assert.equal(csvCell("Acme, Inc."), '"Acme, Inc."');

  const csv = buildAuditPackCsv({
    watchlistName: "Acme Stack",
    accountEmail: "ops@acme.io",
    plan: "starter",
    generatedAt: "2026-12-22T21:00:00Z",
    items: [
      {
        domain: "openai.com",
        tool_name: "ChatGPT",
        compliance_status: "compliant_with_caveats",
        last_checked_at: "2026-12-20T00:00:00Z",
        custom_policy_url: null,
        added_at: "2026-12-22T00:00:00Z",
      },
    ],
  });
  assert.match(csv, /,tool_name,verdict,compliance_status,last_checked_at,/);
  assert.equal(verdictText(null), "Not in the catalog yet");
  assert.match(csv, /^watchlist_name,account_email,plan,/);
  assert.match(csv, /Acme Stack,ops@acme\.io,starter,2026-12-22T21:00:00Z,openai\.com,ChatGPT,"Trains by default, you can opt out",compliant_with_caveats,/);
  assert.equal(safeAuditFilename("Acme Client #1!", "2026-12-22T21:00:00Z"), "policypeek-watchlist-acme-client-1-2026-12-22.csv");
});

// The export is a list of verdicts and dates, alerts go out from a daily job, and the monthly
// message only says which verdict changes were recorded.
test("/watchlist/ and /stack/ don't promise attestations, audit packs or instant alerts", () => {
  for (const page of ["watchlist", "stack"]) {
    const html = readFileSync(resolve(HERE, `../dist/${page}/index.html`), "utf8").replace(/<script[\s\S]*?<\/script>/g, "");
    assert.doesNotMatch(html, /all-?clear|compliance attestation|audit[- ](?:pack|csv|pdf|ready|trail)|evidence pack|instant (?:notification|alert)/i, page);
  }
  assert.match(readFileSync(DIST_WATCHLIST, "utf8"), /Monthly Verdict-Change Summary/);
  // "Once a day" holds because the daily cron sends the alerts.
  const index = readFileSync(resolve(HERE, "../../backend/src/index.ts"), "utf8");
  assert.match(index, /case "due-rechecks":[\s\S]*?dispatchWatchlistChangeAlerts\(env[\s\S]*?return;/);
});

test("customer emails and the CSV use the badge wording for every status", () => {
  const src = readFileSync(resolve(HERE, "../../backend/src/verdictLabels.ts"), "utf8");
  const block = src.match(/VERDICT_LABELS[^=]*= \{([\s\S]*?)\n\};/)[1];
  const backend = Object.fromEntries([...block.matchAll(/^\s*(\w+): "(.*)",$/gm)].map((m) => [m[1], m[2]]));
  assert.deepEqual(backend, Object.fromEntries(VERDICTS.map((v) => [v.status, v.label])));
  for (const v of VERDICTS) assert.equal(verdictText(v.status), v.label);
});

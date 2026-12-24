// Trust Report data and share links (src/lib/trustReport.ts).
import { test } from "node:test";
import assert from "node:assert/strict";
import { deflateRawSync } from "node:zlib";
import { coverageText, MAX_REPORT_HASH, NOT_ON_FILE, packDocument, reportRows, unpackDocument } from "../src/lib/trustReport.ts";

const entry = (over = {}) => ({
  domain: "a.com", name: "A", effective_status: "compliant", tier_verified: true, zero_data_retention: "unclear", retention_days: null,
  dpa_available: "unclear", dpa_url: null, eu_data_residency: "unclear", source_urls: ["https://a.com/privacy"], last_verified_at: "2026-12-01", ...over,
});
const labels = { compliant: "Doesn't train on your data" };
const row = (over) => reportRows([entry(over)], labels)[0];

test("unknown facts say so, and never look like a pass", () => {
  const r = row();
  assert.deepEqual([r.dpa, r.retention, r.eu], [NOT_ON_FILE, NOT_ON_FILE, NOT_ON_FILE]);
  assert.equal(row({ dpa_available: "made-up" }).dpa, NOT_ON_FILE);
  assert.match(coverageText([r, row({ dpa_available: "yes", retention_days: 30 })]), /DPA status for 1 of 2 and retention for 1 of 2 tools/);
});

test("words each fact, and marks plans that were not checked", () => {
  assert.equal(row({ dpa_available: "enterprise_only" }).dpa, "Enterprise plans only");
  assert.equal(row({ retention_days: 30, zero_data_retention: "enterprise_only" }).retention, "30 days. Zero retention on enterprise plans");
  assert.equal(row({ retention_days: 0 }).retention, "0 days");
  assert.equal(row({ tier_verified: false }).verdict, "Doesn't train on your data *");
  assert.equal(row({ tier_verified: false, effective_status: "unknown" }).verdict, "Not in our catalog");
});

test("links only to https pages", () => {
  const r = row({ dpa_url: "javascript:alert(1)", source_urls: ["http://a.com", "javascript:alert(1)"] });
  assert.deepEqual([r.dpaUrl, r.sourceUrl], [null, null]);
});

test("packs a document into a link and back, and refuses damaged or oversized ones", async () => {
  const doc = { payload: { name: "Zoë <b>" }, attestation: { kid: "k" } };
  const packed = await packDocument(doc);
  assert.match(packed, /^[A-Za-z0-9_-]+$/);
  assert.deepEqual(JSON.parse(await unpackDocument(packed)), doc);

  const noise = Array.from({ length: 20_000 }, (_, i) => ((i * 7919) % 104729).toString(36)).join("");
  assert.equal(await packDocument({ noise }), null, "too long for a link");
  for (const bad of ["", "!!", packed.slice(0, -4), "A".repeat(MAX_REPORT_HASH + 1)]) assert.equal(await unpackDocument(bad), null, bad.slice(0, 10));
  const bomb = deflateRawSync(Buffer.alloc(5_000_000)).toString("base64url");
  assert.ok(bomb.length < MAX_REPORT_HASH);
  assert.equal(await unpackDocument(bomb), null, "unpacks to too much");
});

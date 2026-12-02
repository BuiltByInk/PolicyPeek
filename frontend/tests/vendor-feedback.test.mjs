// Optional vendor-feedback line (2 Dec 2026). Off by default: tools.json only
// gets vendor_feedback when generate-tools-json.mjs runs with
// PP_VENDOR_FEEDBACK=1, and then only the outcome (confirmed/corrected) and
// its date leave the private challenge_log.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { VENDOR_FEEDBACK_SQL, latestVendorFeedback, attachVendorFeedback } from "../../scripts/tools-json-rows.mjs";

const read = (p) => readFileSync(new URL(p, import.meta.url), "utf8");
const committed = JSON.parse(read("../data/tools.json"));

test("only the outcome and its date are selected, and only confirmed/corrected", () => {
  assert.match(VENDOR_FEEDBACK_SQL, /^SELECT id, tool_key, outcome, outcome_date FROM challenge_log WHERE outcome IN \('confirmed', 'corrected'\)/);
  assert.doesNotMatch(VENDOR_FEEDBACK_SQL, /question|contacted_role_address|notes|change_made|\*/);
});

test("latest confirmed/corrected entry per tool wins; disputed, no_reply and bad dates are ignored", () => {
  const fb = latestVendorFeedback([
    { id: 1, tool_key: "v0.app", outcome: "confirmed", outcome_date: "2026-12-01" },
    { id: 2, tool_key: "v0.app", outcome: "corrected", outcome_date: "2026-12-03" },
    { id: 3, tool_key: "v0.app", outcome: "disputed", outcome_date: "2026-12-05" },
    { id: 4, tool_key: "kimi.com", outcome: "no_reply", outcome_date: null },
    { id: 5, tool_key: "otter.ai", outcome: "confirmed", outcome_date: "3 Dec" },
    { id: 6, tool_key: "slack.com", outcome: "confirmed", outcome_date: "2026-12-02" },
    { id: 7, tool_key: "slack.com", outcome: "corrected", outcome_date: "2026-12-02" },
  ]);
  assert.deepEqual([...fb], [
    ["v0.app", { outcome: "corrected", date: "2026-12-03" }],
    ["slack.com", { outcome: "corrected", date: "2026-12-02" }],
  ]);
});

test("attach adds the field only where there is feedback and leaves other rows untouched", () => {
  const tools = [{ domain: "v0.app", name: "v0" }, { domain: "a.com", name: "A" }];
  const out = attachVendorFeedback(tools, new Map([["v0.app", { outcome: "confirmed", date: "2026-12-02" }]]));
  assert.deepEqual(out[0].vendor_feedback, { outcome: "confirmed", date: "2026-12-02" });
  assert.equal(out[1], tools[1]);
  assert.deepEqual(attachVendorFeedback(tools, new Map()), tools);
});

test("flag is off by default: the generator only reads challenge_log when PP_VENDOR_FEEDBACK=1, and tools.json has no such field", () => {
  const gen = read("../../scripts/generate-tools-json.mjs");
  const at = gen.indexOf("select(VENDOR_FEEDBACK_SQL)");
  assert.ok(at > 0);
  assert.equal(gen.split("VENDOR_FEEDBACK_SQL").length - 1, 2, "imported once, used once (inside the flag)");
  assert.match(gen.slice(0, at), /if \(process\.env\.PP_VENDOR_FEEDBACK === "1"\) \{\s*const feedback = latestVendorFeedback\(JSON\.parse\($/);
  assert.ok(committed.every((t) => !("vendor_feedback" in t)));
});

test("the open dataset never carries vendor feedback", () => {
  const src = read("../src/openDataset.ts");
  assert.doesNotMatch(src, /vendor_feedback|challenge/);
  const built = new URL("../dist/data/policypeek.json", import.meta.url);
  if (existsSync(built)) assert.doesNotMatch(readFileSync(built, "utf8"), /vendor_feedback|challenge/);
  const page = new URL("../dist/tools/openai.com/index.html", import.meta.url);
  if (existsSync(page)) assert.doesNotMatch(readFileSync(page, "utf8"), /data-vendor-feedback|Vendor feedback/);
});

// ElevenLabs + Grammarly opt-out flag (2 Dec 2026, Elliot's request after #105).
// Both vendors' own pages describe a real opt-out, so the cards keep "Trains by
// default, you can opt out" and the opt_out_available flag is set to match.
// See data-updates/2026-12-02-elevenlabs-grammarly-optout/README.md.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import { checkCatalogue, expectedVerdict } from "../lib/catalogue-consistency.mjs";

const ROOT = fileURLToPath(new URL("../..", import.meta.url));
const tools = JSON.parse(readFileSync(join(ROOT, "frontend/data/tools.json"), "utf8"));
const card = (d) => tools.find((t) => t.domain === d);

test("both cards: opt-out flag set, verdict unchanged and now what the rules give", () => {
  for (const d of ["elevenlabs.io", "grammarly.com"]) {
    const t = card(d);
    assert.equal(t.opt_out_available, true, d);
    assert.equal(t.compliance_status, "compliant_with_caveats", d);
    assert.equal(t.trains_on_user_data, true, d);
    assert.equal(expectedVerdict(t), "compliant_with_caveats", d);
    assert.deepEqual(checkCatalogue([t]).filter((f) => f.check === "verdict_disagrees_with_training"), [], d);
  }
});

test("plans: Grammarly and ElevenLabs both have opt_out_available_on = 'free' after the 30 Dec consistency audit", () => {
  assert.equal(card("grammarly.com").policy_facts.opt_out_available_on, "free");
  assert.equal(card("elevenlabs.io").policy_facts.opt_out_available_on, "free");
  assert.deepEqual(checkCatalogue([card("elevenlabs.io"), card("grammarly.com")]), []);
});

test("facts and dates are at or after the 2 Dec snapshot", () => {
  assert.ok(card("elevenlabs.io").last_checked_at >= "2026-10-15T16:02:55.792Z");
  assert.ok(card("elevenlabs.io").policy_facts.last_verified_at >= "2026-10-15");
  assert.ok(card("grammarly.com").last_checked_at >= "2026-11-09T11:53:00.000Z");
  assert.ok(card("grammarly.com").policy_facts.last_verified_at >= "2026-11-09");
});

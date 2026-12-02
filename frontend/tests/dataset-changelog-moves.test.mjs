// Dataset changelog: a moved catalogue key (same tool, new domain) shows as a
// move, not removed + added (2 Dec 2026). scripts/build-dataset-changelog.mjs.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { diffDay, pairMoves } from "../../scripts/build-dataset-changelog.mjs";

const row = (name, domain, compliance_status = "compliant", policy_facts = null) => ({ name, domain, compliance_status, policy_facts });

test("a key change for the same tool is a move, with its verdict change", () => {
  const prev = [row("v0", "vercel.com", "shared_domain_unverified"), row("Jasper", "jasper.ai", "unrated")];
  const next = [row("v0", "v0.app", "compliant_with_caveats"), row("Jasper", "jasper.ai", "compliant_with_caveats"), row("Descript", "descript.com")];
  const d = diffDay(prev, next);
  assert.deepEqual(d.added, ["Descript"]);
  assert.deepEqual(d.removed, []);
  assert.deepEqual(d.moved, [{ tool: "v0", from: "vercel.com", to: "v0.app" }]);
  assert.deepEqual(d.verdict_changes, [
    { tool: "Jasper", from: "unrated", to: "compliant_with_caveats" },
    { tool: "v0", from: "shared_domain_unverified", to: "compliant_with_caveats" },
  ]);
});

test("a move with the same verdict has no verdict change; facts compare across the move", () => {
  const d = diffDay([row("Bolt.new", "stackblitz.com", "compliant", { a: 1 })], [row("bolt.new ", "bolt.new", "compliant", { a: 2 })]);
  assert.deepEqual(d.moved, [{ tool: "bolt.new ", from: "stackblitz.com", to: "bolt.new" }]);
  assert.deepEqual([d.added, d.removed, d.verdict_changes, d.facts_updated], [[], [], [], 1]);
});

test("different names, or an ambiguous name, are never paired", () => {
  assert.deepEqual(pairMoves([row("A", "a.com")], [row("B", "b.com")]), []);
  assert.deepEqual(pairMoves([row("X", "x1.com")], [row("X", "x2.com"), row("X", "x3.com")]), []);
  const d = diffDay([row("A", "a.com")], [row("B", "b.com")]);
  assert.deepEqual([d.added, d.removed, d.moved], [["B"], ["A"], []]);
});

test("the committed changelog shows Bolt.new (18 Aug) and v0 (2 Dec) as moves", () => {
  const log = JSON.parse(readFileSync(new URL("../data/dataset-changelog.json", import.meta.url), "utf8"));
  const day = (d) => log.find((e) => e.date === d);
  assert.deepEqual(day("2026-12-02").moved, [{ tool: "v0", from: "vercel.com", to: "v0.app" }]);
  assert.ok(!day("2026-12-02").added.includes("v0") && !day("2026-12-02").removed.includes("v0"));
  assert.deepEqual(day("2026-08-18").moved, [{ tool: "Bolt.new", from: "stackblitz.com", to: "bolt.new" }]);
  assert.ok(!day("2026-08-18").added.includes("Bolt.new") && !day("2026-08-18").removed.includes("Bolt.new"));
});

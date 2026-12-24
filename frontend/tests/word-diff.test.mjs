// Redline tokenizer and diff (src/wordDiff.ts), and the drift counts in src/policyChanges.ts.
import { test } from "node:test";
import assert from "node:assert/strict";
import { MAX_TOKENS, tokenize, wordDiff } from "../src/wordDiff.ts";
import { driftOf, driftPulse, isPublishable } from "../src/policyChanges.ts";

const join = (segs, side) => segs.filter((s) => s.type === "equal" || s.type === side).map((s) => s.text).join("");
const show = (segs) => segs.map((s) => ({ equal: s.text, removed: `[-${s.text}-]`, added: `{+${s.text}+}` })[s.type]).join("");

test("tokenize keeps words whole, splits punctuation and loses nothing", () => {
  assert.deepEqual(tokenize("We don't opt-out at claude.com."), ["We", " ", "don't", " ", "opt-out", " ", "at", " ", "claude.com", "."]);
  assert.deepEqual(tokenize(""), []);
  for (const s of ["  a\n\tb  ", "café naïve", "cafe\u0301", "日本語 😀👍🏽", "<b>&amp;</b>", "a--b…"]) assert.equal(tokenize(s).join(""), s);
});

test("wordDiff marks only the words that changed", () => {
  assert.equal(show(wordDiff("To opt out, turn off Improve.", "To opt out, switch off Improve.")), "To opt out, [-turn-]{+switch+} off Improve.");
  assert.equal(show(wordDiff("We may use data.", "We may use your data.")), "We may use {+your +}data.");
  assert.equal(show(wordDiff("We never sell data.", "We sell data.")), "We [-never -]sell data.");
  assert.equal(show(wordDiff("use red cars now", "use blue vans now")), "use [-red cars-]{+blue vans+} now", "a rewritten phrase is one edit");
  assert.equal(show(wordDiff("your content to train", "your content, including uploads, to train")), "your content{+, including uploads,+} to train", "an inserted phrase is one edit");
  assert.deepEqual(wordDiff("same", "same"), [{ type: "equal", text: "same" }]);
  assert.deepEqual(wordDiff("", ""), []);
  assert.deepEqual(wordDiff("", "new"), [{ type: "added", text: "new" }]);
});

test("wordDiff always rebuilds both texts exactly, and is deterministic", () => {
  const words = ["we", "We", "train", "not", ",", ".", " ", "  ", "\n", "data", "<b>", "&", "é", "😀"];
  let seed = 7;
  const rand = (n) => (seed = (seed * 48271) % 2147483647) % n;
  const text = () => Array.from({ length: rand(30) }, () => words[rand(words.length)]).join("");
  for (let i = 0; i < 2000; i++) {
    const [a, b] = [text(), text()];
    const d = wordDiff(a, b);
    assert.equal(join(d, "removed"), a);
    assert.equal(join(d, "added"), b);
    assert.ok(d.every((s) => s.text.length > 0));
    assert.deepEqual(wordDiff(a, b), d);
  }
});

test("very long input falls back to a whole replacement", () => {
  const long = "a ".repeat(MAX_TOKENS);
  assert.deepEqual(wordDiff(long, "b"), [{ type: "removed", text: long }, { type: "added", text: "b" }]);
  assert.deepEqual(wordDiff(long, long), [{ type: "equal", text: long }]);
});

test("markup in policy text stays plain text in the segments", () => {
  const evil = `ok <script>alert("x")</script> <img src=x onerror=alert(1)> &lt;b&gt;`;
  const d = wordDiff("ok then", evil);
  assert.equal(join(d, "added"), evil, "not decoded, stripped or pre-escaped");
  for (const s of d) assert.deepEqual(Object.keys(s).sort(), ["text", "type"]);
});

const change = (over) => ({ id: "c1", date: "2026-12-01", toolName: "A", toolDomain: "a.com", summary: "s", sourceUrl: "https://a.com/p", verdictDirectionChanged: false, ...over });
const flip = (verdictBefore, verdictAfter, over) => change({ verdictDirectionChanged: true, elliotApproved: true, verdictBefore, verdictAfter, ...over });

test("driftOf uses the verdict order only", () => {
  assert.equal(driftOf(flip("not_compliant", "compliant_with_caveats")), "tightening");
  assert.equal(driftOf(flip("compliant", "compliant_with_caveats")), "loosening");
  assert.equal(driftOf(flip("unrated", "not_compliant")), "undirected");
  assert.equal(driftOf(change({ verdictBefore: "compliant", verdictAfter: "compliant" })), "wording_only");
});

test("driftPulse ignores rows that aren't publishable, and lists each tool once", () => {
  const p = driftPulse([
    flip("not_compliant", "compliant", { id: "a1", date: "2026-12-01" }),
    change({ id: "a2", date: "2026-12-03" }),
    flip("compliant", "not_compliant", { id: "b1", toolName: "B", toolDomain: "b.com", date: "2026-12-02" }),
    flip("compliant", "not_compliant", { id: "x1", toolName: "X", toolDomain: "x.com", date: "2026-12-09", elliotApproved: false }),
  ]);
  assert.deepEqual(p.counts, { tightening: 1, loosening: 1, undirected: 0, wording_only: 1 });
  assert.equal(p.total, 3);
  assert.deepEqual(p.recent.map((r) => [r.toolDomain, r.date]), [["a.com", "2026-12-03"], ["b.com", "2026-12-02"]]);
  assert.equal(driftPulse([]).total, 0);
});

test("a row whose verdicts differ without the verdict-change flag is not publishable", () => {
  assert.equal(isPublishable(change({ verdictBefore: "compliant", verdictAfter: "not_compliant", elliotApproved: true })), false);
});

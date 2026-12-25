// The scorecard picture behind /stack/. The panel is tested in github-repo.browser.test.mjs.
import { test } from "node:test";
import assert from "node:assert/strict";
import { buildScorecard } from "../src/lib/scorecard.ts";

const tool = (name, status, unverified = false) => ({ name, status, unverified });
const build = (tools, extra = {}) => buildScorecard({ tools, plan: "api_sdk", asOf: "2026-12-23", ...extra });
const stack = [tool("A", "not_compliant"), tool("B", "compliant_with_caveats"), tool("C", "compliant"), tool("D", "unrated"), tool("E", "shared_domain_unverified")];

test("shows the count, breakdown, plan, date and source, and makes no compliance claim", () => {
  const { svg, alt } = build(stack);
  assert.equal(alt, "AI Privacy Scorecard: 5 vendors on API / SDK terms. Trains, no opt-out: 1. Trains, opt-out available: 1. Doesn't train by default: 1. Unclear or not checked: 2. Policy data from PolicyPeek, 2026-12-23");
  for (const text of ["Judged on API / SDK terms", "Policy data from PolicyPeek · 2026-12-23", ">5</text>", "Doesn&#39;t train by default"]) assert.ok(svg.includes(text), text);
  assert.doesNotMatch(svg, /compliant|certified|verified/i);
  assert.doesNotMatch(svg.replace('xmlns="http://www.w3.org/2000/svg"', ""), /https?:|href/, "self-contained");
  assert.equal(build([]), null);
});

test("a plan we didn't check is never shown as the consumer verdict", () => {
  assert.match(build([tool("A", "compliant", true)]).alt, /Doesn't train by default: 0\. Unclear or not checked: 1/);
});

test("a repo card says when the scan was partial or found unrated vendors", () => {
  const { svg, alt } = build(stack, { repo: { name: "a/b", partial: true, unrated: 2 } });
  assert.ok(svg.includes("a/b (partial scan)") && svg.includes("2 more found, not rated yet"));
  assert.match(alt, /for a\/b \(partial scan\).*2 more found, not rated yet/);
  assert.doesNotMatch(build(stack, { repo: { name: "a/b", partial: false, unrated: 0 } }).svg, /partial|more found/);
});

test("long lists end in a count, so no vendor is dropped silently", () => {
  const { svg } = build(Array.from({ length: 9 }, (_, i) => tool(`Vendor ${i}`, "compliant")));
  assert.ok(svg.includes("Vendor 4") && !svg.includes("Vendor 5") && svg.includes("+ 4 more"));
});

test("hostile names, plans, dates and fonts can't add markup or break the XML", () => {
  const bad = `</text></svg><script>alert(1)</script><img src=x onerror="alert(1)">'&\u0000\u202e\ud800\uffff`;
  for (const evil of [bad, bad.slice(13), `]]><!--`, `" onload="alert(1)`, `&lt;script&gt;`]) {
    const { svg } = buildScorecard({ tools: [tool(evil, "compliant"), tool("ok", evil)], plan: evil, asOf: evil, repo: { name: evil, partial: false, unrated: 0 }, font: `${evil}` });
    const tags = new Set([...svg.matchAll(/<\/?([^\s>/]+)/g)].map((m) => m[1]));
    assert.deepEqual([...tags].sort(), ["clipPath", "g", "rect", "svg", "text", "title"], evil);
    assert.doesNotMatch(svg.replace(/"[^"]*"/g, '""'), /<[^>]*\son\w+=/, "no event handlers");
    assert.doesNotMatch(svg, /[\u0000-\u0008\u200b-\u200f\u202a-\u202e\uffff]/);
    assert.ok(svg.isWellFormed());
    assert.doesNotMatch(svg, /&(?!(?:amp|lt|gt|quot|#39);)/, "every & is an entity");
  }
});

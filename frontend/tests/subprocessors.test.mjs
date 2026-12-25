// AI-SUBPROCESSORS.md and its HTML twin (src/lib/subprocessors.ts). People publish
// these on their own sites, so hostile vendor data must stay inert in both.
import { test } from "node:test";
import assert from "node:assert/strict";
import { markdownToHtml } from "satteri"; // Astro's own Markdown renderer, GFM on
import { ATTRIBUTION, disclosureHtml, disclosureMarkdown, mdText } from "../src/lib/subprocessors.ts";

const labels = { compliant: "Doesn't train on your data", compliant_with_caveats: "Trains by default, you can opt out", shared_domain_unverified: "Company-wide policy" };
const entry = (over = {}) => ({
  domain: "a.com", name: "Acme", effective_status: "compliant", tier_verified: true, trains_by_default: "no", opt_out_available: "not_applicable", opt_out_url: null,
  zero_data_retention: "unclear", retention_days: null, dpa_available: "yes", dpa_url: "https://a.com/dpa", eu_data_residency: "unclear",
  source_urls: ["https://a.com/privacy"], last_verified_at: "2026-12-01", ...over,
});
const input = (entries, plan = "business_team") => ({ domains: entries.map((e) => e.domain), plan, labels, created: "2026-12-25", data: { snapshot_date: "2026-12-24", contexts: { [plan]: entries } } });
const lastRow = (md) => md.split("\n").filter((l) => l.startsWith("| ")).at(-1);

test("lists each picked vendor with plan, verdict, facts, sources, date and attribution", () => {
  const i = input([entry(), entry({ domain: "b.com", name: "Not picked" })]);
  i.domains = ["a.com"];
  const md = disclosureMarkdown(i);
  assert.equal(lastRow(md), "| Acme (a.com) | Business / team | Doesn't train on your data | No | Not applicable | [Yes](https://a.com/dpa) | [a.com](https://a.com/privacy) | 2026-12-01 |");
  assert.ok(md.startsWith("# AI Subprocessors\n"));
  assert.ok(md.includes("data last checked 2026-12-24"));
  assert.equal(ATTRIBUTION, "Policy data from PolicyPeek (getpolicypeek.com)");
  const html = disclosureHtml(i);
  for (const text of [md, html]) {
    assert.ok(text.includes(ATTRIBUTION));
    assert.doesNotMatch(text, /Not picked|undefined|null/);
  }
  assert.ok(html.includes('<th scope="row">Acme (a.com)</th>'));
  assert.ok(html.includes('<a href="https://a.com/dpa" rel="noopener">Yes</a>'));
});

test("a plan that wasn't checked never gets the consumer answers as its own", () => {
  const row = lastRow(disclosureMarkdown(input([entry({ tier_verified: false, effective_status: "compliant_with_caveats", trains_by_default: "yes", opt_out_available: "yes", opt_out_url: "https://a.com/opt" })])));
  assert.ok(row.includes("| Not checked for this plan. Consumer verdict: Trains by default, you can opt out | Not checked for this plan | Not checked for this plan |"), row);
  assert.ok(row.endsWith("| 2026-12-01 (consumer terms) |"), row);
  const shared = lastRow(disclosureMarkdown(input([entry({ tier_verified: false, effective_status: "shared_domain_unverified", trains_by_default: "unclear", opt_out_available: "unclear" })])));
  assert.ok(shared.includes("| Company-wide policy | Unclear | Unclear |"), shared);
});

test("missing facts say so", () => {
  const row = lastRow(disclosureMarkdown(input([entry({ dpa_available: "unclear", dpa_url: null, source_urls: [], last_verified_at: null })])));
  assert.ok(row.endsWith("| Not on file | Not on file | Not on file |"), row);
});

const HOSTILE = [
  `<script>alert(1)</script>`, `"><img src=x onerror=alert(1)>`, `' onmouseover='alert(1)`, `](javascript:alert(1))`, `[x](javascript:alert(1))`, `![x](https://evil.example/t.png)`,
  `a | b | c`, `a\n\n# Heading\n\n<iframe src=x>`, `\`code\` **bold** ~~gone~~`, `<https://evil.example>`, `https://evil.example/ www.evil.example me@evil.example`, `\\](javascript:alert(1))`, `&lt;script&gt; &#60;b&#62;`, `\u202Egnp.exe\u200B\u0000`,
];
const BAD_URLS = ["javascript:alert(1)", "data:text/html,<script>alert(1)</script>", "http://a.com/", "https://openai.com@evil.example/", " ", null, "https://a.com/x)[y](javascript:alert(1))|<b>`\"'>"];
const hostile = (s) => entry({ name: s, last_verified_at: s, opt_out_available: "yes", opt_out_url: BAD_URLS[0], dpa_url: BAD_URLS[1], source_urls: BAD_URLS });

/** Every tag in the HTML must be one we wrote, with attributes we wrote. */
function assertInert(html, note) {
  for (const [tag] of html.matchAll(/<[^>]*>/g)) {
    assert.match(tag, /^<\/?(section|h1|h2|p|div|table|thead|tbody|tr|th|td|a|small|sub)(\s(aria-label|scope|style|href|rel|id)="[^"<>]*")*>$/, `${note}: ${tag}`);
  }
  for (const [, href] of html.matchAll(/href="([^"]*)"/g)) assert.match(href, /^https:\/\/(a\.com|getpolicypeek\.com)\//, `${note}: ${href}`);
}

test("hostile values stay inert in the HTML", () => {
  for (const s of HOSTILE) {
    const i = input([hostile(s)]);
    i.labels = { compliant: s };
    const html = disclosureHtml(i);
    assertInert(html, s);
    assert.equal((html.match(/<t[dh][ >]/g) ?? []).length, 16, "same number of cells");
    assert.doesNotMatch(html, /[\u202E\u200B\u0000]/);
  }
});

test("hostile values stay inert in the Markdown, once a real GFM renderer has read it", async () => {
  for (const s of HOSTILE) {
    const i = input([hostile(s)]);
    i.labels = { compliant: s };
    // <sub> is ours; the rest of the raw HTML would pass through this renderer.
    const out = await markdownToHtml(disclosureMarkdown(i), { features: { gfm: true } });
    const code = typeof out === "string" ? out : out.html;
    assertInert(code, s);
    assert.equal((code.match(/<t[dh][ >]/g) ?? []).length, 16, `${s}: same number of cells`);
    assert.equal((code.match(/<h1/g) ?? []).length, 1);
  }
  assert.equal(mdText("a_b|c"), "a\\_b\\|c");
});

test("a hostile plan can't reach the text or the link", () => {
  const bad = `"><script>alert(1)</script>`;
  assertInert(disclosureHtml(input([entry()], bad)), "plan");
  assert.ok(disclosureMarkdown(input([entry()], bad)).includes("(https://getpolicypeek.com/stack/?tools=a.com)"));
});

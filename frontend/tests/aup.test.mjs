// AI-ACCEPTABLE-USE-POLICY.md and .html (src/lib/aup.ts). Companies adopt these, so
// a plan we didn't check must never look approved, and hostile input must stay inert.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { markdownToHtml } from "satteri"; // Astro's own Markdown renderer, GFM on
import { evaluateContext } from "../../packages/core/src/index.ts";
import { DEFAULT_COMPANY, DEFAULT_CONTACT, DISCLAIMER, aupCounts, aupEmail, aupGroup, aupHtml, aupMarkdown } from "../src/lib/aup.ts";

const entry = (over = {}) => ({
  domain: "a.com", name: "Acme", effective_status: "compliant", tier_verified: true, opt_out_available: "not_applicable", opt_out_method: null, opt_out_url: null,
  source_urls: ["https://a.com/privacy"], last_verified_at: "2026-12-01", ...over,
});
const input = (entries, over = {}) => ({
  domains: entries.map((e) => e.domain), plan: "business_team", created: "2026-12-25", data: { snapshot_date: "2026-12-24", contexts: { business_team: entries } }, ...over,
});
const caveat = { effective_status: "compliant_with_caveats", opt_out_available: "yes" };
const render = async (md) => {
  const out = await markdownToHtml(md, { features: { gfm: true } });
  return typeof out === "string" ? out : out.html;
};
/** The text of section `n`, in either format. */
const section = (text, n) => text.split(/^(?:## |<h2>)/m).find((s) => s.startsWith(`${n}. `));

test("each verdict on the chosen plan goes to its own section", () => {
  const i = input([
    entry({ domain: "ok.com", name: "Okay" }),
    entry({ domain: "opt.com", name: "Optout", ...caveat, opt_out_method: "Email privacy_team@opt.com to opt out", opt_out_url: "https://opt.com/a(b)?x=1&y=2" }),
    entry({ domain: "bad.com", name: "Badtool", effective_status: "not_compliant" }),
    entry({ domain: "unclear.com", name: "Unclear", effective_status: "unrated" }),
    entry({ domain: "shared.com", name: "Shared", effective_status: "shared_domain_unverified", tier_verified: false }),
    entry({ domain: "later.com", name: "Unchecked", tier_verified: false }),
  ], { company: "Smith & Co", email: "it_help@smith.example" });
  i.domains.push("gone.com", "ok.com");
  const [md, html] = [aupMarkdown(i), aupHtml(i)];
  for (const text of [md, html]) {
    for (const [name, n] of [["Okay", 2], ["Optout", 3], ["Badtool", 4], ["Unclear", 5], ["Shared", 5], ["Unchecked", 5], ["gone.com", 5]]) {
      for (const s of [2, 3, 4, 5]) assert.equal(section(text, s).includes(`${name}`), s === n, `${name} in section ${s}`);
    }
    for (const heading of ["Approved for Work Data", "Approved Only With Training Opt-Out Enabled", "Restricted — Do Not Input Customer or Confidential Data", "Pending Security Review", "How to Request a New AI Tool"]) assert.ok(text.includes(heading), heading);
    assert.ok(text.replace(/&#39;/g, "'").includes(DISCLAIMER));
    assert.ok(text.includes("Policy data from PolicyPeek (getpolicypeek.com)"));
    assert.ok(text.includes("https://getpolicypeek.com/tools/"));
    assert.ok(text.includes("Business / team"));
    assert.ok(text.includes("data last checked 2026-12-24"));
    assert.doesNotMatch(text, /undefined|null|\[object/);
  }
  assert.ok(md.includes("`privacy_team@opt.com`"), "an address in the method stays exact");
  assert.ok(md.includes("[Opt-out page](https://opt.com/a%28b%29?x=1&y=2)"));
  assert.ok(html.includes('<a href="https://opt.com/a(b)?x=1&amp;y=2">Opt-out page</a>'));
  assert.ok(html.includes("Smith &amp; Co") && html.includes('<a href="mailto:it_help@smith.example">it_help@smith.example</a>'));
  assert.ok(md.includes("**Company:** Smith & Co\n") && md.includes("## 7. Review & Monitoring Cadence"), "reads well as plain text");
  assert.deepEqual(aupCounts(i), { approved: 1, opt_out: 1, restricted: 1, pending: 4 });
});

test("a plan that wasn't checked is pending and never shows anything from the consumer verdict", () => {
  for (const status of ["compliant", "compliant_with_caveats", "not_compliant"]) {
    const i = input([entry({ effective_status: status, tier_verified: false, opt_out_method: "SECRET-METHOD", opt_out_url: "https://a.com/secret" })]);
    for (const text of [aupMarkdown(i), aupHtml(i)]) {
      assert.ok(section(text, 5).includes("The Business / team terms have not been checked separately"));
      assert.ok(section(text, 5).includes("Not checked for this plan"));
      assert.doesNotMatch(text, /SECRET|\/secret|2026-12-01|[Cc]onsumer/);
      for (const n of [2, 3, 4]) assert.ok(section(text, n).includes("No tools in this group."));
    }
  }
});

test("across the real catalog, no fallback verdict gets out of the pending group", () => {
  const tools = JSON.parse(readFileSync(new URL("../data/tools.json", import.meta.url), "utf8"));
  for (const plan of ["consumer_free", "business_team", "api_sdk"]) {
    for (const t of tools) {
      const e = evaluateContext(t, plan); // no tier facts here, so only the consumer plan is checked
      const want = plan === "consumer_free" ? { compliant: "approved", compliant_with_caveats: "opt_out", not_compliant: "restricted" }[e.effective_status] ?? "pending" : "pending";
      assert.equal(aupGroup(e), t.compliance_status === "not_ai_tool" ? "pending" : want, `${t.domain} on ${plan}`);
    }
  }
  assert.equal(aupGroup(undefined), "pending");
  assert.equal(aupGroup(entry({ effective_status: "brand_new_status" })), "pending");
});

test("an opt-out we have no steps for says so", () => {
  const row = section(aupMarkdown(input([entry(caveat)])), 3);
  assert.ok(row.includes("No opt-out steps on file"), row);
});

test("empty input gives the placeholders and an empty stack still makes a whole policy", async () => {
  for (const over of [{}, { company: "  ", email: "" }]) {
    const i = input([], over);
    assert.ok(aupHtml(i).includes(DEFAULT_COMPANY) && aupHtml(i).includes(DEFAULT_CONTACT));
    const out = await render(aupMarkdown(i));
    assert.ok(out.includes(DEFAULT_COMPANY) && out.includes(DEFAULT_CONTACT));
  }
});

const HOSTILE = [
  `<script>alert(1)</script>`, `"><img src=x onerror=alert(1)>`, `' onmouseover='alert(1)`, `](javascript:alert(1))`, `[x](javascript:alert(1))`, `![x](https://evil.example/t.png)`,
  `a | b | c`, `a\n\n# Heading\n\n<iframe src=x>`, `\`code\` **bold** ~~gone~~`, `<https://evil.example>`, `https://evil.example/ www.evil.example me@evil.example`, `\\](javascript:alert(1))`,
  `&lt;script&gt; &#60;b&#62;`, `\u202Egnp.exe\u200B\u0000`, `</title></style><script>alert(1)</script>`, `--><svg onload=alert(1)>`, `\`x@evil.example\`<img src=x>`,
];
const BAD_URLS = ["javascript:alert(1)", "data:text/html,<script>alert(1)</script>", "http://a.com/", "https://openai.com@evil.example/", " ", null, "https://a.com/x)[y](javascript:alert(1))|<b>`\"'>"];

test("only a plain email address is accepted", () => {
  for (const ok of ["security@company.com", " it.help+ai@sub.example.co.uk ", "a_b-c@x.io"]) assert.equal(aupEmail(ok), ok.trim());
  for (const bad of [...HOSTILE, undefined, "", "a@b", "a@b.com?bcc=x@evil.example", "a@b.com,c@d.com", `"a b"@c.com`, "a@b.com\nBcc: c@d.com", "javascript:a@b.com", "a@b.com)", `${"a".repeat(300)}@b.com`]) assert.equal(aupEmail(bad), null, String(bad));
});

/** Every tag must be one we wrote, with attributes we wrote. */
function assertInert(html, note) {
  for (const [tag] of html.matchAll(/<[^>]*>/g)) {
    assert.match(tag, /^<\/?(h1|h2|p|ul|ol|li|table|thead|tbody|tr|th|td|a|strong|code)(\s(scope|href|id)="[^"<>]*")*>$/, `${note}: ${tag}`);
  }
  for (const [, href] of html.matchAll(/href="([^"]*)"/g)) assert.match(href, /^https:\/\/(a\.com|getpolicypeek\.com)\//, `${note}: ${href}`);
  assert.doesNotMatch(html, /[\u202E\u200B\u0000]/);
}
const hostileInput = (s, status) =>
  input([entry({ name: s, effective_status: status, last_verified_at: s, opt_out_method: s, opt_out_url: BAD_URLS[0], source_urls: BAD_URLS })], { company: s, email: s, font: `x") } </style><script>` });

test("hostile company, email and vendor values stay inert in both formats", async () => {
  for (const s of HOSTILE) {
    for (const status of ["compliant", "compliant_with_caveats", "not_compliant", s]) {
      const i = hostileInput(s, status);
      const html = aupHtml(i);
      const [head, body] = html.split("</head>");
      assertInert(body.replace(/<\/?(body|html)>/g, ""), s);
      assert.equal((head.match(/<\/?(title|style|meta|script)/g) ?? []).length, 7, "nothing breaks out of the head");
      assert.ok(html.includes("default-src 'none'"));
      assert.doesNotMatch(html, /<script|\son\w+="/i);

      const out = await render(aupMarkdown(i));
      assertInert(out, `Markdown: ${s}`);
      for (const [text, what] of [[body, "HTML"], [out, "Markdown"]]) {
        assert.equal((text.match(/<h1/g) ?? []).length, 1, what);
        assert.equal((text.match(/<h2/g) ?? []).length, 8, what);
        assert.equal((text.match(/<t[dh][ >]/g) ?? []).length, 8, `${what}: same number of cells for ${s}`);
      }
    }
  }
});

test("a hostile plan or date can't reach the text", () => {
  const bad = `"><script>alert(1)</script>`;
  const i = input([entry()], { plan: bad, created: bad });
  i.data.snapshot_date = bad;
  assert.doesNotMatch(aupHtml(i) + aupMarkdown(i), /alert/);
});

// The "Share / embed badge" builder behind /stack/. The panel itself is tested
// in a real browser in pro-keys-and-report.browser.test.mjs.
import { test } from "node:test";
import assert from "node:assert/strict";
import { badgeHtml, badgeMarkdown, buildStackBadge } from "../src/lib/stackBadge.ts";

const tool = (domain, status, extra = {}) => ({ name: domain, domain, status, href: `/tools/${domain}/`, unverified: false, ...extra });
const build = (tools, plan = "consumer_free", asOf = "2026-12-23") => buildStackBadge({ tools, plan, asOf });
const stack = [tool("a.com", "not_compliant"), tool("b.com", "compliant_with_caveats"), tool("c.com", "compliant"), tool("d.com", "unrated"), tool("e.com", "shared_domain_unverified")];

test("counts every verdict in words, with the date, and makes no compliance claim", () => {
  const b = build(stack);
  assert.ok(b.svg.includes("1 no opt-out · 1 opt-out available · 1 doesn&#39;t train · 2 unclear · 2026-12-23"));
  assert.match(b.svg, /role="img" aria-label="AI Privacy Stack, 5 tools: /);
  assert.doesNotMatch(b.svg, /compliant|certified|verified|<script|\son\w+=/i);
  assert.doesNotMatch(b.svg.replace('xmlns="http://www.w3.org/2000/svg"', ""), /https?:/, "self-contained");
  assert.equal(build([]), null);
});

test("the least favourable result sets the colour", () => {
  const fill = (...s) => build(s.map((x, i) => tool(`t${i}.com`, x))).svg.match(/fill="(#(?!111318)\w{6})"/)[1];
  assert.equal(fill("compliant", "compliant"), "#1e7a34");
  assert.equal(fill("compliant", "compliant_with_caveats"), "#12586f");
  assert.equal(fill("compliant", "compliant_with_caveats", "unrated"), "#92600a");
  assert.equal(fill("compliant", "unrated", "not_compliant"), "#b3261e");
});

test("a plan we didn't check is counted as not checked, never as the consumer verdict", () => {
  const b = build([tool("a.com", "compliant"), tool("b.com", "compliant", { unverified: true })], "api_sdk");
  assert.ok(b.svg.includes("AI Privacy Stack (API)"));
  assert.ok(b.svg.includes("1 doesn&#39;t train · 1 not checked"));
  assert.ok(!b.svg.includes("#1e7a34"), "not green");
  assert.equal(b.link, "https://getpolicypeek.com/stack/?tools=a.com,b.com&view=report&plan=api_sdk");
});

test("snippets link to the stack and, if asked, to each card", () => {
  const b = build(stack.slice(0, 2));
  const url = "https://getpolicypeek.com/stack/?tools=a.com,b.com";
  assert.equal(b.link, url);
  const md = badgeMarkdown(b, stack.slice(0, 2), false);
  assert.ok(md.startsWith("[![AI Privacy Stack, 2 tools: ") && md.endsWith(`](ai-privacy-badge.svg)](${url})`), md);
  assert.ok(badgeMarkdown(b, stack.slice(0, 2), true).includes("\n- [a.com](https://getpolicypeek.com/tools/a.com/)\n"));
  assert.ok(badgeHtml(b, stack.slice(0, 2), false).startsWith(`<a href="${url}"><img src="ai-privacy-badge.svg" alt="`));
  assert.ok(badgeHtml(b, stack.slice(0, 2), true).includes('<li><a href="https://getpolicypeek.com/tools/b.com/">b.com</a></li>'));
});

test("hostile names, links, plans and dates can't break out", () => {
  const bad = [tool("x.com", "compliant", { name: `](javascript:alert(1)) <img src=x onerror="alert(1)">`, href: "javascript:alert(1)" })];
  const b = build(bad, `"><script>alert(1)</script>`, `"><script>alert(1)</script>`);
  assert.doesNotMatch(b.svg + b.link, /script|alert/);
  const html = badgeHtml(b, bad, true);
  assert.doesNotMatch(html, /<img src=x|href="javascript/);
  assert.match(html, /&lt;img src=x onerror=&quot;/);
  const md = badgeMarkdown(b, bad, true);
  assert.ok(md.endsWith(`- [\\](javascript:alert(1)) \\<img src=x onerror="alert(1)"\\>](https://getpolicypeek.com/tools/)`), md);
});

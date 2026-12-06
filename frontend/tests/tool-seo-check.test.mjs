// Build-time title/description check for tool pages (CTR pass, 6 Dec 2026).
// The check only warns; these tests pin what it warns about.
import { test } from "node:test";
import assert from "node:assert/strict";
import { checkToolPage, readMarkdownTwin } from "../integrations/tool-seo-check-core.mjs";

const good = {
  title: "Does Kimi train on your data? Yes, opt out · PolicyPeek",
  description: "Yes, by default. Kimi's published policy says it may train on your data, but you can opt out. Source: kimi.com. Checked 9 Nov 2026.",
  noindex: false,
};
const mirror = (p) => ({ ...p, ogTitle: p.title, twitterTitle: p.title, ldName: p.title, ogDescription: p.description, twitterDescription: p.description, ldDescription: p.description });

test("a page with a verdict and checked date passes", () => {
  assert.deepEqual(checkToolPage("/tools/kimi.com/", mirror(good), { title: good.title, description: good.description }), []);
});

test("warns when the title has no verdict", () => {
  const w = checkToolPage("/tools/kimi.com/", mirror({ ...good, title: "Does Kimi train on your data? · PolicyPeek" }));
  assert.ok(w.some((x) => /title has no verdict/.test(x)), w.join("\n"));
});

test("warns when the description has no checked date or verdict", () => {
  const w = checkToolPage("/tools/kimi.com/", mirror({ ...good, description: "Kimi may train on your data unless you email support to opt out of this, according to the published policy we read and recorded here." }));
  assert.ok(w.some((x) => /no "Checked d Mon yyyy\." date/.test(x)));
  assert.ok(w.some((x) => /doesn't start with a verdict/.test(x)));
});

test("warns when og:, twitter:, JSON-LD or the Markdown twin drift", () => {
  const w = checkToolPage("/tools/kimi.com/", { ...mirror(good), ogTitle: "Old title", ldDescription: "Old" }, { title: "Old", description: good.description });
  assert.ok(w.some((x) => /og:title/.test(x)));
  assert.ok(w.some((x) => /JSON-LD WebPage description/.test(x)));
  assert.ok(w.some((x) => /Markdown twin title/.test(x)));
});

test("warns when title and description verdicts disagree", () => {
  const w = checkToolPage("/tools/x/", mirror({ ...good, title: "Does X train on your data? No · PolicyPeek" }));
  assert.ok(w.some((x) => /disagree/.test(x)));
});

test("noindex (not-an-AI-tool) pages are skipped", () => {
  assert.deepEqual(checkToolPage("/tools/hancocyber.com/", { title: "hancocyber.com: not an AI tool · PolicyPeek", description: "x", noindex: true }), []);
});

test("reads the Markdown twin's front matter", () => {
  assert.deepEqual(readMarkdownTwin(`---\ntitle: "A · PolicyPeek"\ndescription: "B"\nurl: x\n---\n\nbody`), { title: "A · PolicyPeek", description: "B" });
});

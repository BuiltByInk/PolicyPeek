// Regressions found in the live QA of 26 Dec 2026.
import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { runAstroBuild } from "./_helpers.mjs";
import { matchesSearch, searchNeedle } from "../src/lib/liveCheck.ts";

const tools = JSON.parse(readFileSync(new URL("../data/tools.json", import.meta.url), "utf8"));
let dir;
before(() => {
  dir = mkdtempSync(join(tmpdir(), "pp-qa-"));
  runAstroBuild(dir);
});
after(() => rmSync(dir, { recursive: true, force: true }));
const page = (path) => readFileSync(join(dir, path, "index.html"), "utf8");

test("both searches find a vendor by the address people use", () => {
  const home = [...page("").matchAll(/data-tool-search="([^"]+)"/g)].map((m) => m[1]);
  const list = [...page("tools").matchAll(/<li[^>]*data-domain="[^"]+"[^>]*>/g)].map(([li]) =>
    ["name", "domain", "aliases"].map((k) => li.match(new RegExp(`data-${k}="([^"]*)"`))?.[1] ?? "").join(" "));
  for (const texts of [home, list]) {
    assert.equal(texts.length, tools.length);
    const find = (q) => texts.filter((t) => matchesSearch(t, searchNeedle(q)));
    for (const [q, card] of [
      ["chatgpt.com", "openai.com"], ["https://chatgpt.com/c/1", "openai.com"], ["claude.ai", "claude.com"], ["anthropic", "claude.com"],
      ["gemini.google.com", "google.com"], ["chat.openai.com", "openai.com"], ["groq", "groq.com"],
    ]) assert.ok(find(q).some((t) => t.includes(card)), `${q} -> ${card}`);
    for (const q of ["fake-ai-xyz.example", "notchatgpt.com"]) assert.deepEqual(find(q), [], q);
  }
});

test("company-wide cards never show PolicyPeek's own sentence as the vendor's words", () => {
  const shared = tools.filter((t) => t.compliance_status === "shared_domain_unverified");
  assert.ok(shared.length > 0);
  for (const t of shared) {
    const html = page(`tools/${t.domain}`);
    assert.doesNotMatch(html, /word for word/, t.domain);
    assert.doesNotMatch(html, /What we recorded from the policy/, t.domain);
  }
  assert.match(page("tools/openai.com"), /word for word/);
});

test("Permissions-Policy names no feature browsers warn about", () => {
  assert.doesNotMatch(readFileSync(join(dir, "_headers"), "utf8"), /interest-cohort/);
});

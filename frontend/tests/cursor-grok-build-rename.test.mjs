// Cursor -> Grok Build rename (2 Dec 2026, Elliot's request). Name and title
// only: the card stays at /tools/cursor.com/ (no redirect), the sources moved
// 13 Dec, the badge was Policy unclear from 15 Dec and compliant from 30 Dec, and "cursor" still finds it in /tools/ search.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { runAstroBuild } from "./_helpers.mjs";

const FRONTEND = fileURLToPath(new URL("..", import.meta.url));
const NAME = "Grok Build desktop app (formerly Cursor)";
const tools = JSON.parse(readFileSync(join(FRONTEND, "data/tools.json"), "utf8"));
const card = tools.find((t) => t.domain === "cursor.com");

test("catalog: renamed, same domain; compliant from 30 Dec 2026, on the terms' opt-in promise", () => {
  assert.equal(card.name, NAME);
  assert.equal(tools.filter((t) => t.name === "Cursor").length, 0);
  // Elliot, 30 Dec 2026 (data-updates/2026-12-30-consistency-and-unrated-audit): the terms and privacy policy
  // rule out training unless the user explicitly agrees. This reverses the 13 Dec Policy unclear decision.
  assert.equal(card.compliance_status, "compliant");
  assert.equal(card.trains_on_user_data, false);
  assert.equal(card.opt_out_available, false);
  assert.equal(card.last_checked_at, "2026-12-30T10:00:00.000Z");
  assert.equal(card.policy_facts.trains_by_default, "no");
  assert.match(card.summary, /UNLESS YOU’VE EXPLICITLY AGREED/);
  // The card still says how to check the setting, and what isn't stated.
  assert.match(card.summary, /Grok Build Settings/);
  assert.match(card.summary, /No page we read says whether Privacy Mode starts on for individual accounts/);
  assert.doesNotMatch(card.summary, /cursor\.com\/help|Cursor Settings|\u2014/);
  assert.deepEqual(card.source_urls, ["https://cursor.com/terms-of-service", "https://cursor.com/privacy", "https://cursor.com/data-use", "https://docs.grok.com/build/agents-window/help/security-and-privacy/privacy"]);
});

test("catalog stays in the generator's name order", () => {
  const sorted = [...tools].sort((a, b) => a.name.localeCompare(b.name, "en", { sensitivity: "base" }));
  assert.deepEqual(tools.map((t) => t.domain), sorted.map((t) => t.domain));
});

let dist;
const read = (p) => readFileSync(join(dist, p), "utf8");

before(() => {
  dist = mkdtempSync(join(tmpdir(), "pp-grok-build-"));
  const env = { ...process.env };
  delete env.PUBLIC_CF_BEACON_TOKEN;
  runAstroBuild(dist, { cwd: FRONTEND, env, stdio: "pipe" });
});
after(() => rmSync(dist, { recursive: true, force: true }));

test("/tools/cursor.com/ still builds, with the new name and title", () => {
  assert.ok(existsSync(join(dist, "tools/cursor.com/index.html")));
  const h = read("tools/cursor.com/index.html");
  const title = h.match(/<title>([^<]*)<\/title>/)[1].replace(/&amp;/g, "&");
  // CTR-focused since 22 Dec 2026; " · PolicyPeek" dropped to stay within 60.
  assert.equal(title, "Does Grok Build (Cursor) train on your data? Policy & GDPR");
  assert.ok(title.length <= 60);
  assert.match(h, /<h1[^>]*>[^<]*Grok Build desktop app \(formerly Cursor\)/);
  assert.match(h, /<link rel="canonical" href="https:\/\/getpolicypeek\.com\/tools\/cursor\.com\/"/);
});

test("no redirect takes /tools/cursor.com/ away", () => {
  const redirects = read("_redirects").split("\n").filter((l) => l.trim() && !l.startsWith("#"));
  assert.equal(redirects.filter((l) => l.split(/\s+/)[0].startsWith("/tools/cursor.com")).length, 0);
});

test("/tools/ search: the row carries the old name as an alias", () => {
  const h = read("tools/index.html");
  const row = h.match(/<li[^>]*data-domain="cursor\.com"[^>]*>/)[0];
  assert.match(row, /data-name="grok build desktop app \(formerly cursor\)"/);
  assert.match(row, /data-aliases="cursor"/);
  // Rows without aliases don't get an empty attribute.
  assert.doesNotMatch(h.match(/<li[^>]*data-domain="groq\.com"[^>]*>/)[0], /data-aliases/);
});

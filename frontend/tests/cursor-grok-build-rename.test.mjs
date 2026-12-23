// Cursor -> Grok Build rename (2 Dec 2026, Elliot's request). Name and title
// only: the card stays at /tools/cursor.com/ (no redirect), the sources moved
// 13 Dec, the badge became Policy unclear 15 Dec, and "cursor" still finds it in /tools/ search.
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

test("catalog: renamed, same domain; sources moved 13 Dec 2026; Policy unclear from 15 Dec 2026", () => {
  assert.equal(card.name, NAME);
  assert.equal(tools.filter((t) => t.name === "Cursor").length, 0);
  // Elliot, 13 Dec 2026 (data-updates/2026-12-13-cursor-policy-unclear): the individual default isn't stated,
  // so the badge is Policy unclear; the opt-out (Privacy Mode) stays.
  assert.equal(card.compliance_status, "unrated");
  assert.equal(card.trains_on_user_data, null);
  assert.equal(card.opt_out_available, true);
  assert.equal(card.last_checked_at, "2026-12-15T12:00:00.000Z");
  assert.equal(card.policy_facts.trains_by_default, "unclear");
  assert.match(card.summary, /Grok Build Settings/);
  assert.doesNotMatch(card.summary, /cursor\.com\/help|Cursor Settings|\u2014/);
  assert.match(card.summary, /re-read 13 December 2026/);
  // 13 Dec 2026: the cursor.com help page 302s to Grok Build docs, so the card cites that page (data-updates/2026-12-13-cursor-sources).
  assert.deepEqual(card.source_urls, ["https://docs.grok.com/build/agents-window/help/security-and-privacy/privacy", "https://cursor.com/data-use"]);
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
  assert.doesNotMatch(h.match(/<li[^>]*data-domain="openai\.com"[^>]*>/)[0], /data-aliases/);
});

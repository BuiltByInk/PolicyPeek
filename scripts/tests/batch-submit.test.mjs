import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const REPO = join(dirname(fileURLToPath(import.meta.url)), "../..");
const SOURCES = JSON.parse(readFileSync(join(REPO, "research/tool_sources.json"), "utf8"));

test("batch-submit.mjs dry run: zero host mismatches, zero duplicate eligible domains, all held tools skipped", () => {
  const out = execFileSync(process.execPath, [join(REPO, "scripts/batch-submit.mjs")], {
    cwd: REPO,
    encoding: "utf8",
  }).replace(/\r\n/g, "\n");

  assert.match(out, /^DRY RUN against /);
  assert.match(out, /Dry run only\. Nothing sent\./);
  assert.doesNotMatch(out, /^\[WARN\]/m, "no eligible tool may fail host/domain matching");
  assert.doesNotMatch(out, /not in tool_sources\.json/, "every PLAN slug must exist in research/tool_sources.json");

  const sendLines = out.split("\n").filter((l) => l.startsWith("[send] "));
  assert.ok(sendLines.length >= 38, `expected at least 38 eligible Wave-1 tools, got ${sendLines.length}`);

  const domains = new Set();
  const bySlug = new Map();
  for (const line of sendLines) {
    const m = line.match(/^\[send\]\s+(\S+)\s+(\S+)\s+(https:\/\/\S+)$/);
    assert.ok(m, `unexpected [send] line format: ${line}`);
    const [, slug, domain, url] = m;
    assert.ok(!domains.has(domain), `duplicate eligible domain ${domain} (slug ${slug})`);
    domains.add(domain);
    bySlug.set(slug, { domain, url });
    assert.ok(SOURCES[slug], `slug ${slug} must exist in tool_sources.json`);
  }

  // Subdomain policy overrides must register under their root product domains.
  assert.equal(bySlug.get("retool")?.domain, "retool.com");
  assert.equal(bySlug.get("make")?.domain, "make.com");
  assert.equal(bySlug.get("rippling")?.domain, "rippling.com");
  assert.equal(bySlug.get("spellbook")?.domain, "spellbook.com");

  // All known held/parked tools must be skipped by default with HELD reason.
  for (const held of ["adobe-firefly", "devin", "suno", "character-ai", "coda", "loom", "box", "postman"]) {
    assert.match(
      out,
      new RegExp(`^\\[skip\\]\\s+${held}\\b[\\s\\S]*?\\n\\s+HELD:`, "m"),
      `${held} must be skipped with HELD reason by default`
    );
  }
});

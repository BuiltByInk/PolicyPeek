// CT-06 (Moat #3): Shareable /stack Audit Link + Clean Print/PDF Report.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { runAstroBuild, toFileUrl } from "./_helpers.mjs";

const FRONTEND = fileURLToPath(new URL("..", import.meta.url));

const ts = (file, expr) =>
  JSON.parse(
    execFileSync(
      process.execPath,
      [
        "--experimental-strip-types",
        "--no-warnings",
        "--input-type=module",
        "-e",
        `const m = await import(${JSON.stringify(toFileUrl(join(FRONTEND, file)))}); console.log(JSON.stringify(${expr}));`,
      ],
      { encoding: "utf8" }
    )
  );

let dist;
before(() => {
  dist = mkdtempSync(join(tmpdir(), "pp-stack-share-test-"));
  const env = { ...process.env, ASTRO_TELEMETRY_DISABLED: "1" };
  delete env.PUBLIC_CF_BEACON_TOKEN;
  runAstroBuild(dist, { cwd: FRONTEND, env, stdio: "pipe" });
});
after(() => dist && rmSync(dist, { recursive: true, force: true }));

test("encodeStackParam deduplicates, normalizes, sorts, rejects invalid strings, and caps at 100", () => {
  const encoded = ts(
    "src/lib/stackShare.ts",
    `m.encodeStackParam(["WWW.OpenAI.com", "claude.com", "openai.com", "<script>alert(1)</script>", "", "not a domain", "notion.com"])`
  );
  assert.equal(encoded, "claude.com,notion.com,openai.com");

  const capped = ts(
    "src/lib/stackShare.ts",
    `m.encodeStackParam(Array.from({ length: 130 }, (_, i) => "tool" + String(i).padStart(3, "0") + ".example")).split(",").length`
  );
  assert.equal(capped, 100);
});

test("parseStackParam strictly filters to allowedDomains and rejects XSS/unknown payloads", () => {
  const parsed = ts(
    "src/lib/stackShare.ts",
    `m.parseStackParam(
      "?tools=WWW.OpenAI.com,%3Cscript%3Ealert(1)%3C/script%3E,javascript:alert(1),evil.example,claude.com,openai.com",
      new Set(["openai.com", "claude.com", "notion.com"])
    )`
  );
  assert.deepEqual(parsed, ["claude.com", "openai.com"]);

  const xssOnly = ts(
    "src/lib/stackShare.ts",
    `m.parseStackParam("?tools=<script>alert(1)</script>,<img>,foo.bar", new Set(["openai.com"]))`
  );
  assert.deepEqual(xssOnly, []);

  const missing = ts(
    "src/lib/stackShare.ts",
    `m.parseStackParam("?other=openai.com", new Set(["openai.com"]))`
  );
  assert.deepEqual(missing, []);
});

test("buildShareUrl produces clean /stack/?tools=... URLs and sanitizes invalid origins", () => {
  const prodUrl = ts(
    "src/lib/stackShare.ts",
    `m.buildShareUrl("https://getpolicypeek.com", ["openai.com", "claude.com"])`
  );
  assert.equal(prodUrl, "https://getpolicypeek.com/stack/?tools=claude.com,openai.com");

  const localUrl = ts(
    "src/lib/stackShare.ts",
    `m.buildShareUrl("http://localhost:4321", ["openai.com"])`
  );
  assert.equal(localUrl, "http://localhost:4321/stack/?tools=openai.com");

  const badOrigin = ts(
    "src/lib/stackShare.ts",
    `m.buildShareUrl("javascript:alert(1)", ["openai.com"])`
  );
  assert.equal(badOrigin, "https://getpolicypeek.com/stack/?tools=openai.com");

  const emptyUrl = ts(
    "src/lib/stackShare.ts",
    `m.buildShareUrl("https://getpolicypeek.com", [])`
  );
  assert.equal(emptyUrl, "https://getpolicypeek.com/stack/");
});

test("buildStackMarkdownSummary builds a clean, neutral Slack/Jira/email-ready Markdown summary", () => {
  const md = ts(
    "src/lib/stackShare.ts",
    `m.buildStackMarkdownSummary(
      [
        { name: "Claude", domain: "claude.com", label: "Trains by default, you can opt out", href: "/tools/claude.com/" },
        { name: "Linear", domain: "linear.app", label: "Doesn't train on your data", href: "/tools/linear.app/" }
      ],
      "https://getpolicypeek.com/stack/?tools=claude.com,linear.app"
    )`
  );
  assert.match(md, /## PolicyPeek AI Stack Audit \(2 tools\)/);
  assert.match(md, /- Trains by default, you can opt out: 1/);
  assert.match(md, /- Doesn't train on your data: 1/);
  assert.match(md, /\| Claude \| claude\.com \| Trains by default, you can opt out \| https:\/\/getpolicypeek\.com\/tools\/claude\.com\/ \|/);
  assert.match(md, /Shareable audit link: https:\/\/getpolicypeek\.com\/stack\/\?tools=claude\.com,linear\.app/);
  assert.doesNotMatch(md, /\bcompliant\b|GDPR certified/i);
});

test("built /stack/index.html includes share link, copy summary, print/PDF controls, and @media print styles", () => {
  const html = readFileSync(join(dist, "stack/index.html"), "utf8");
  assert.ok(html.includes("data-copy-share-link"), "missing Copy share link button");
  assert.ok(html.includes("data-copy-summary"), "missing Copy summary button");
  assert.ok(html.includes("data-print-report"), "missing Print / Save PDF button");
  assert.ok(html.includes("data-shared-banner"), "missing shared stack banner");
  assert.ok(html.includes("data-print-date"), "missing print date placeholder");
  assert.ok(html.includes("PolicyPeek — AI Tool Privacy Stack Audit"), "missing print-only report header");
  assert.doesNotMatch(html, /\sonclick\s*=/i, "no inline onclick handlers");
  assert.doesNotMatch(html, /\sstyle\s*=/i, "no inline style attributes");

  // Collect inline styles + any linked stylesheets emitted by Astro for /stack/.
  let combinedCss = html;
  for (const match of html.matchAll(/<link[^>]+rel="stylesheet"[^>]+href="([^"]+)"/g)) {
    const cssPath = join(dist, match[1].replace(/^\//, ""));
    combinedCss += "\n" + readFileSync(cssPath, "utf8");
  }
  assert.match(combinedCss, /@media\s+print/, "missing @media print stylesheet");
  assert.match(combinedCss, /\.print-header/, "missing .print-header print rules");
});

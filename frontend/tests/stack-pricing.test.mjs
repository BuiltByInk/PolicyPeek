import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const FRONTEND = fileURLToPath(new URL("..", import.meta.url));
let out;

before(() => {
  out = mkdtempSync(join(tmpdir(), "pp-stack-pricing-"));
  execFileSync("npx", ["astro", "build", "--outDir", out], {
    cwd: FRONTEND,
    env: { ...process.env, ASTRO_TELEMETRY_DISABLED: "1" },
    shell: process.platform === "win32",
    stdio: "pipe",
  });
});

after(() => out && rmSync(out, { recursive: true, force: true }));

test("/stack/ renders interactive AI stack builder with embedded catalog and presets", () => {
  const html = readFileSync(join(out, "stack/index.html"), "utf8");
  assert.match(html, /Check your company(&#39;|')s AI stack/);
  assert.match(html, /id="stack-catalog"/);
  assert.match(html, /data-preset="/);
  assert.match(html, /data-pick-domain="openai\.com"/);
  assert.match(html, /href="\/pricing\/"/);
});

test("/pricing/ renders Free, Starter, and Pro plans with billing interval toggle", () => {
  const html = readFileSync(join(out, "pricing/index.html"), "utf8");
  assert.match(html, /Never get caught by a silent AI policy change/);
  assert.match(html, /data-price-monthly="\$29"/);
  assert.match(html, /data-price-monthly="\$89"/);
  assert.match(html, /data-interval="annual"/);
  assert.match(html, /data-select-plan="starter"/);
  assert.match(html, /data-select-plan="pro"/);
});

test("tool pages render per-tool Watch CTA and nav links to /stack/ and /pricing/", () => {
  const html = readFileSync(join(out, "tools/openai.com/index.html"), "utf8");
  assert.match(html, /data-watch-domain="openai\.com"/);
  const nav = html.match(/<nav class="site"[\s\S]*?<\/nav>/)[0];
  assert.match(nav, /href="\/stack\/"/);
  assert.match(nav, /href="\/pricing\/"/);
});

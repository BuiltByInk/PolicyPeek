// CT-05 (Moat #2): Embeddable Vendor Trust Badges for `compliant` tools.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { runAstroBuild, toFileUrl } from "./_helpers.mjs";

const FRONTEND = fileURLToPath(new URL("..", import.meta.url));
const tools = JSON.parse(readFileSync(join(FRONTEND, "data/tools.json"), "utf8"));
const compliantTools = tools.filter((t) => t.compliance_status === "compliant");
const nonCompliantTools = tools.filter((t) => t.compliance_status !== "compliant");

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
  dist = mkdtempSync(join(tmpdir(), "pp-badges-test-"));
  const env = { ...process.env };
  delete env.PUBLIC_CF_BEACON_TOKEN;
  runAstroBuild(dist, { cwd: FRONTEND, env, stdio: "pipe" });
});
after(() => dist && rmSync(dist, { recursive: true, force: true }));

test("static SVG badges exist ONLY for compliant tools and never for other statuses", () => {
  assert.ok(compliantTools.length > 0, "catalog has at least one compliant tool");
  const seenStatuses = new Set(nonCompliantTools.map((t) => t.compliance_status));
  for (const status of ["not_compliant", "compliant_with_caveats", "unrated", "shared_domain_unverified", "not_ai_tool"]) {
    assert.ok(seenStatuses.has(status), `catalog has at least one ${status} tool`);
  }

  const badgeDir = join(dist, "badges");
  const generatedFiles = readdirSync(badgeDir).filter((f) => f.endsWith(".svg"));
  assert.equal(generatedFiles.length, compliantTools.length, "exact 1:1 SVG count for compliant tools");

  for (const t of compliantTools) {
    assert.ok(existsSync(join(badgeDir, `${t.domain}.svg`)), `${t.domain}: expected /badges/${t.domain}.svg`);
  }
  for (const t of nonCompliantTools) {
    assert.ok(
      !existsSync(join(badgeDir, `${t.domain}.svg`)),
      `${t.domain} (${t.compliance_status}): must NOT generate /badges/${t.domain}.svg`
    );
  }
});

test("generated SVGs are self-contained, XML-safe, script-free, and use neutral canonical wording", () => {
  for (const t of compliantTools) {
    const svg = readFileSync(join(dist, "badges", `${t.domain}.svg`), "utf8");
    assert.ok(svg.startsWith("<svg "), `${t.domain}: starts with <svg`);
    assert.ok(svg.includes("PolicyPeek"), `${t.domain}: contains PolicyPeek`);
    assert.ok(svg.includes("Doesn&#39;t train on your data"), `${t.domain}: uses canonical neutral verdict label`);
    assert.doesNotMatch(svg, /\bcompliant\b|GDPR certified/i, `${t.domain}: no legal/compliant wording`);
    assert.doesNotMatch(svg, /<script/i, `${t.domain}: no <script> tag`);
    assert.doesNotMatch(svg, /\son[a-z]+\s*=/i, `${t.domain}: no inline event handlers`);
    const strippedXmlns = svg.replace(/xmlns="http:\/\/www\.w3\.org\/2000\/svg"/g, "");
    assert.doesNotMatch(strippedXmlns, /https?:\/\//i, `${t.domain}: no external URLs in SVG`);
    assert.match(svg, /width="\d+" height="\d+"/, `${t.domain}: safe numeric width/height`);
  }
});

test("SVG builder XML-escapes special characters cleanly", () => {
  const { svg } = ts(
    "src/vendorBadge.ts",
    `{ svg: m.buildVendorBadgeSvg({ name: '<script>alert("x")</script> & \\'Acme\\'', domain: 'acme.example' }) }`
  );
  assert.ok(svg.startsWith("<svg "));
  assert.doesNotMatch(svg, /<script/i);
  assert.ok(svg.includes("&lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt; &amp; &#39;Acme&#39;"));
});

test("compliant tool pages render the embed section with canonical badge URL; non-compliant pages do not", () => {
  for (const t of compliantTools) {
    const html = readFileSync(join(dist, "tools", t.domain, "index.html"), "utf8");
    assert.ok(html.includes("data-vendor-badge"), `${t.domain}: missing embed section`);
    assert.ok(html.includes(`<img src="/badges/${t.domain}.svg"`), `${t.domain}: missing badge preview`);
    // Both snippets use the live badge, the address in our vendor emails. The static file is only the preview.
    assert.equal(html.split(`https://api.getpolicypeek.com/v2/badge/${t.domain}.svg`).length - 1, 2, `${t.domain}: live badge URL in both snippets`);
    assert.ok(!html.includes(`https://getpolicypeek.com/badges/${t.domain}.svg`), `${t.domain}: static badge URL in a snippet`);
    assert.match(html, /This preview is a static copy/, `${t.domain}: says which badge is static`);
    assert.ok(
      html.includes(`https://getpolicypeek.com/tools/${t.domain}/`),
      `${t.domain}: missing canonical tool URL`
    );
    assert.doesNotMatch(html, /\sonclick\s*=/i, `${t.domain}: no inline onclick`);
  }

  for (const t of nonCompliantTools) {
    const html = readFileSync(join(dist, "tools", t.domain, "index.html"), "utf8");
    assert.ok(!html.includes("data-vendor-badge"), `${t.domain} (${t.compliance_status}): must not render embed section`);
    assert.ok(!html.includes(`/badges/${t.domain}.svg`), `${t.domain} (${t.compliance_status}): must not reference badge SVG`);
  }
});

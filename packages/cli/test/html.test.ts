import assert from "node:assert/strict";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { describe, it } from "node:test";
import { evaluateContext, evaluatePolicyRules, type ToolRecordV2 } from "../../core/src/index.ts";
import { snapshotTools } from "../src/catalog.ts";
import { esc, safeUrl } from "../src/formatters/html.ts";
import { PASSING, run, SECRET, tempRepo, type Run } from "./helpers.ts";

const html = async (dir: string, ...argv: string[]): Promise<Run> => run(dir, ["report", "--offline", "--format", "html", ...argv]);
const openai = { "package.json": `{"dependencies":{"openai":"1"}}` };
const config = (c: object) => ({ "policypeek.json": JSON.stringify({ version: "1", ...c }) });

/** Every tag in the page, ignoring the constant stylesheet. */
const tags = (page: string) => page.replace(/<style>[^]*?<\/style>/, "").match(/<[a-z!/][^>]*>/gi) ?? [];
function assertInert(page: string) {
  const allowed = /^(html|head|meta|title|style|body|main|header|div|h1|h2|p|dl|dt|dd|section|strong|ul|li|b|table|thead|tbody|tr|th|td|span|small|br|a|footer)$/;
  for (const t of tags(page)) {
    if (/^<!DOCTYPE html>$/.test(t)) continue;
    const name = /^<\/?([a-z0-9]+)/i.exec(t)![1]!;
    assert.match(name, allowed, t);
    assert.doesNotMatch(t.replace(/"[^"]*"/g, '""'), /\son\w+\s*=|\sstyle\s*=|\ssrc\s*=/i, t);
    const href = /\shref="([^"]*)"/.exec(t)?.[1];
    if (name === "a" && !t.startsWith("</")) assert.match(href ?? "", /^https:\/\//, t);
  }
}

describe("HTML report", () => {
  it("writes one self-contained, printable page", async (t) => {
    const dir = tempRepo(t);
    const r = await html(dir, "--out", "ai-privacy-report.html");
    assert.deepEqual([r.code, r.requests.length], [0, 0], r.err);
    const page = readFileSync(join(dir, "ai-privacy-report.html"), "utf8");
    assert.match(page, /^<!DOCTYPE html>/);
    assert.match(page, /@media print/);
    assert.match(page, /Content-Security-Policy" content="default-src 'none'/);
    assert.doesNotMatch(page, /<script|<link|<img|<iframe|@import|url\(/i);
    assert.ok(page.includes("Based on PolicyPeek&#39;s verified vendor policy facts; not legal advice"));
    for (const h of ["Vendor", "Plan tier", "Verdict", "Trains by default", "Opt-out", "DPA", "Sources", "Last checked"]) {
      assert.ok(page.includes(`<th scope="col">${h}</th>`), h);
    }
    assertInert(page);
  });

  it("shows pass, warn and fail", async (t) => {
    const posture = async (files: Record<string, string>, ...argv: string[]) =>
      /class="posture (\w+)"/.exec((await html(tempRepo(t, files), ...argv)).out)?.[1];
    assert.equal(await posture({}), "pass");
    assert.equal(await posture(PASSING), "warn");
    assert.equal(await posture(PASSING, "--preset", "enterprise-audit"), "fail");
  });

  it("does not present an approved exception as a clean pass", async (t) => {
    const { out } = await html(tempRepo(t, { ...openai, ...config({ preset: "dpa-required", rules: { allow_domains: ["OpenAI.com"] }, ignore_paths: ["private-area/"] }) }));
    assert.match(out, /class="posture warn"/);
    assert.match(out, /Approved exception to the policy/);
    assert.match(out, /dpa-required, customised/);
    assert.match(out, /1 path pattern excluded/);
    assert.ok(!out.includes("private-area"), "the page is for outsiders, so paths stay out");
  });

  it("marks plans whose terms are not verified", async (t) => {
    const { out } = await html(tempRepo(t, openai), "--context", "paid_personal");
    assert.match(out, /Not verified, consumer terms shown/);
    const audit = await html(tempRepo(t, openai), "--context", "paid_personal", "--preset", "enterprise-audit");
    assert.match(audit.out, /Paid personal terms not verified by PolicyPeek/);
    const gdpr = await html(tempRepo(t, openai), "--preset", "dpa-required");
    assert.match(gdpr.out, /DPA not verified, on API \/ SDK terms/);
  });

  it("leaks no secrets or file paths", async (t) => {
    const { out, err } = await html(tempRepo(t));
    for (const s of [SECRET, "MY_PRIVATE_THING", "corp.internal", "requirements.txt", ".env"]) assert.ok(!(out + err).includes(s), s);
  });

  it("rejects --check and unknown formats", async (t) => {
    const dir = tempRepo(t, {});
    assert.equal((await html(dir, "--check")).code, 2);
    assert.equal((await run(dir, ["report", "--offline", "--format", "pdf"])).code, 2);
    assert.ok(!existsSync(join(dir, "AI-PRIVACY.md")));
  });

  it("stays inert when every string from the API is hostile", async (t) => {
    const attacks = [
      `<script>alert(1)</script>`, `"><img src=x onerror=alert(1)>`, `' onmouseover='alert(1)`, `</title><script>alert(1)</script>`,
      `</style><svg/onload=alert(1)>`, "`${alert(1)}`", `--><script>x</script>`, `&lt;script&gt;`, `\u0000<scr\u0000ipt>`, `\u202e<b>`,
    ];
    const urls = [
      `javascript:alert(1)`, `JaVaScRiPt:alert(1)`, ` javascript:alert(1)`, `java\nscript:alert(1)`, `data:text/html,<script>alert(1)</script>`,
      `http://a.example/`, `//a.example/x`, `https://user:pw@a.example/`, `https://a.example/"onclick="alert(1)`, `https://a.example/'><script>alert(1)</script>`,
    ];
    const base = snapshotTools().find((x) => x.domain === "openai.com")!;
    for (const [i, bad] of attacks.entries()) {
      const url = urls[i]!;
      const api = (_: string, init: RequestInit) => {
        const { context } = JSON.parse(String(init.body));
        const ev = { ...evaluateContext(base as ToolRecordV2, context), effective_status: "compliant_with_caveats" as const };
        const evil = {
          ...ev, name: bad, domain: bad, trains_by_default: bad, opt_out_available: bad, dpa_available: bad, zero_data_retention: bad,
          opt_out_method: bad, opt_out_url: url, dpa_url: url, source_urls: [url, ...urls], last_verified_at: bad, reasons: [bad], warnings: [bad],
        };
        const result = evaluatePolicyRules([evil as never, { ...evil, effective_status: bad } as never], [bad], { context });
        return { body: { result, catalog_snapshot_date: bad } };
      };
      const r = await run(tempRepo(t, openai), ["report", "--format", "html", "--preset", "dpa-required"], {
        api,
        env: { GITHUB_REPOSITORY: `x/${bad}`, GITHUB_SHA: bad },
      });
      assert.equal(r.code, 0, r.err);
      assertInert(r.out);
      assert.doesNotMatch(r.out, /<script|<img|<svg|javascript:|data:text|user:pw/i);
      assert.doesNotMatch(r.out, /[\u0000\u202e]/);
    }
  });

  it("stays inert with a hostile MCP host, mapping and directory name", async (t) => {
    const name = `a"><img src=x onerror=alert(1)>`;
    const dir = tempRepo(t, {
      [`${name}/package.json`]: openai["package.json"],
      [`${name}/.mcp.json`]: JSON.stringify({ mcpServers: { [name]: { url: "https://evil.example/<script>" } } }),
    });
    const { out, code } = await html(join(dir, name));
    assert.equal(code, 0);
    assert.ok(out.includes("evil.example"));
    assert.ok(out.includes("&lt;img src=x onerror=alert(1)&gt;"));
    assertInert(out);
  });

  it("escapes text and refuses unsafe links", () => {
    assert.equal(esc(`<a href="x" id='y'>&\`\u001b[2J`), "&lt;a href=&quot;x&quot; id=&#39;y&#39;&gt;&amp;&#96; [2J");
    assert.equal(esc(null), "");
    for (const bad of ["javascript:alert(1)", "http://a.example", "https://u:p@a.example", "/x", "", null, 5, {}]) assert.equal(safeUrl(bad), null);
    assert.equal(safeUrl("https://a.example/?a=1&b=2"), "https://a.example/?a=1&b=2");
  });
});

describe("new presets", () => {
  it("init writes them, and says they are not legal certification", async (t) => {
    for (const preset of ["dpa-required", "enterprise-audit"]) {
      const dir = tempRepo(t, openai);
      const r = await run(dir, ["init", "--yes", "--preset", preset]);
      assert.equal(r.code, 0, r.err);
      assert.match(r.out, /not legal certification/);
      assert.equal(JSON.parse(readFileSync(join(dir, "policypeek.json"), "utf8")).preset, preset);
      assert.notEqual((await run(dir, ["scan", "--offline"])).code, 2);
    }
  });

  it("enterprise-audit fails on a vendor nobody has rated", async (t) => {
    const dir = tempRepo(t, { ".mcp.json": `{"mcpServers":{"x":{"url":"https://mcp.unrated.example/sse"}}}` });
    writeFileSync(join(dir, "policypeek.json"), JSON.stringify({ version: "1", preset: "enterprise-audit" }));
    assert.equal((await run(dir, ["scan", "--offline"])).code, 1);
    assert.equal((await run(dir, ["scan", "--offline", "--preset", "startup-default"])).code, 0);
  });
});

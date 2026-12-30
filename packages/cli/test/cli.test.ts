import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { describe, it } from "node:test";
import { promisify } from "node:util";
import {
  evaluateContext,
  evaluatePolicyRules,
  generateEd25519KeyPair,
  signPbomPayload,
  type AiPbomDocument,
  type UsageContext,
} from "../../core/src/index.ts";
import { offlineCatalog, snapshotTools } from "../src/catalog.ts";
import { workflowYaml } from "../src/commands/init.ts";
import { resolveVendor } from "../src/resolve.ts";
import { PASSING, run, SECRET, tempRepo } from "./helpers.ts";

/** Stands in for /v2/audit, using the same evaluators. */
const auditApi = (_: string, init: RequestInit) => {
  const { domains, context } = JSON.parse(String(init.body)) as { domains: string[]; context: UsageContext };
  const known = snapshotTools().filter((t) => domains.includes(t.domain));
  const unknown = domains.filter((d) => !known.some((t) => t.domain === d));
  const result = evaluatePolicyRules(known.map((t) => evaluateContext(t, context)), unknown, { context });
  return { body: { result, catalog_snapshot_date: "2026-12-23" } };
};

describe("scan", () => {
  it("gives the same answer every time offline, with no network and no secrets in any format", async (t) => {
    const dir = tempRepo(t);
    for (const format of ["pretty", "json", "pbom", "sarif", "markdown"]) {
      const a = await run(dir, ["scan", "--offline", "--format", format]);
      const b = await run(dir, ["scan", "--offline", "--format", format]);
      const steady = (s: string) => s.replace(/"generated_at": "[^"]+"/, "");
      assert.equal(steady(a.out), steady(b.out), format);
      assert.equal(a.requests.length, 0);
      for (const s of [SECRET, "MY_PRIVATE_THING", "corp.internal"]) assert.ok(!(a.out + a.err).includes(s), `${format} leaks ${s}`);
    }
  });

  it("sends the API only registry domains and the plan", async (t) => {
    const { requests, code } = await run(tempRepo(t, PASSING), ["scan", "--api-key", "pp-key"], { api: auditApi });
    assert.equal(code, 0);
    assert.equal(requests.length, 1);
    const body = JSON.parse(String(requests[0]!.init.body));
    assert.deepEqual(Object.keys(body).sort(), ["context", "domains"]);
    assert.ok(body.domains.includes("openai.com"));
    assert.ok(!body.domains.includes("mcp.unrated.example"), "an unlisted MCP host may be private");
    assert.equal(new Headers(requests[0]!.init.headers).get("X-Api-Key"), null);
    assert.ok(!JSON.stringify(requests).includes(SECRET));
  });

  it("exits 0, 1 and 2 for passed, failed and could not run", async (t) => {
    const dir = tempRepo(t, PASSING);
    const code = async (...argv: string[]) => (await run(dir, argv)).code;
    assert.equal(await code("scan", "--offline"), 0);
    assert.equal(await code("scan", "--offline", "--preset", "api-zero-training"), 1);
    assert.equal(await code("scan", "--offline", "--preset", "api-zero-training", "--no-fail"), 0);
    for (const bad of [["scan"], ["scan", "--offline", "--preset", "x"], ["scan", "--offline", "--format", "x"], ["scan", "missing"], ["nope"], ["scan", "--wat"], ["scan", "--config", "none.json"], ["scan", "--api-base", "http://example.com"], ["scan", "--offline", "--sign"], []]) {
      assert.equal(await code(...bad), 2, bad.join(" "));
    }
  });

  it("explains a missing API instead of quietly passing", async (t) => {
    const r = await run(tempRepo(t), ["scan"], { api: () => ({ status: 404, body: { error: "not_found" } }) });
    assert.equal(r.code, 2);
    assert.match(r.err, /--offline/);
  });

  it("reads policypeek.json and refuses a misspelled rule", async (t) => {
    const dir = tempRepo(t, { "package.json": `{"dependencies":{"openai":"1"}}` });
    const config = (c: object) => writeFileSync(join(dir, "policypeek.json"), JSON.stringify({ version: "1", ...c }));
    config({ preset: "strict-gdpr", rules: { allow_domains: ["openai.com"] } });
    const r = await run(dir, ["scan", "--offline", "--format", "pbom"]);
    assert.equal(r.code, 0);
    assert.equal(JSON.parse(r.out).payload.policy_preset, "custom");
    config({ rules: { fail_on_statuses: [] } });
    const bad = await run(dir, ["scan", "--offline"]);
    assert.deepEqual([bad.code, bad.err.includes("fail_on_statuses")], [2, true]);
  });

  it("writes SARIF 2.1.0 with real locations", async (t) => {
    const dir = tempRepo(t);
    const { out } = await run(dir, ["scan", "--offline", "--format", "sarif", "--preset", "strict-gdpr"]);
    const sarif = JSON.parse(out);
    assert.equal(sarif.version, "2.1.0");
    const { tool, results } = sarif.runs[0];
    assert.ok(results.length > 0);
    for (const r of results) {
      assert.equal(tool.driver.rules[r.ruleIndex].id, r.ruleId);
      assert.ok(["error", "warning"].includes(r.level));
      assert.ok(r.message.text);
      for (const { physicalLocation: p } of r.locations) {
        assert.ok(existsSync(join(dir, decodeURIComponent(p.artifactLocation.uri))), p.artifactLocation.uri);
        assert.ok(Number.isInteger(p.region.startLine) && p.region.startLine >= 1);
      }
    }
    const openai = results.find((r: { message: { text: string } }) => r.message.text.startsWith("ChatGPT"));
    assert.equal(openai.locations[0].physicalLocation.artifactLocation.uri, ".env.example");
  });

  it("strips terminal control codes that come from outside", async (t) => {
    const dir = tempRepo(t, { "package.json": `{"dependencies":{"openai":"1"}}`, "\u001b[2Jx/requirements.txt": "openai\n" });
    const { out } = await run(dir, ["scan", "--offline"]);
    assert.ok(!out.includes("\u001b"));
  });
});

describe("sign and verify", () => {
  it("signs with a key, verifies offline, and fails after a change", async (t) => {
    const dir = tempRepo(t, PASSING);
    const pair = await generateEd25519KeyPair("k1");
    writeFileSync(join(dir, "jwks.json"), JSON.stringify({ keys: [pair.publicJwk] }));
    const requests: string[] = [];
    const argv = ["scan", "--sign", "--format", "pbom", "--out", "pbom.json"];
    // main() is async, so the signature is prepared from the first, unsigned run.
    const unsigned = JSON.parse((await run(dir, ["scan", "--offline", "--format", "pbom"])).out) as AiPbomDocument;
    const signed = await signPbomPayload(unsigned.payload, { privateJwk: pair.privateJwk, kid: "k1" });
    const r = await run(dir, argv, {
      env: { POLICYPEEK_API_KEY: "pp-key" },
      api: (path, init) => {
        requests.push(`${path} ${new Headers(init.headers).get("X-Api-Key")}`);
        return path === "/v2/audit" ? auditApi(path, init) : { body: { document: signed } };
      },
    });
    assert.equal(r.code, 0, r.err);
    assert.deepEqual(requests, ["/v2/audit null", "/v2/attestations/sign pp-key"]);

    const ok = await run(dir, ["verify", "pbom.json", "--jwks", "jwks.json"]);
    assert.equal(ok.code, 0);
    for (const s of ["k1", "https://api.getpolicypeek.com", signed.attestation!.payload_sha256, "PASS"]) assert.ok(ok.out.includes(s), s);

    const viaApi = await run(dir, ["verify", "pbom.json"], { api: () => ({ body: { keys: [pair.publicJwk] } }) });
    assert.equal(viaApi.code, 0);

    const fails = async (change: (d: AiPbomDocument) => void) => {
      const doc = structuredClone(signed);
      change(doc);
      writeFileSync(join(dir, "bad.json"), JSON.stringify(doc));
      const res = await run(dir, ["verify", "bad.json", "--jwks", "jwks.json"]);
      assert.deepEqual([res.code, /FAIL/.test(res.out)], [1, true]);
    };
    await fails((d) => { d.payload.policy_passed = !d.payload.policy_passed; });
    await fails((d) => { d.attestation!.kid = "other"; });
    await fails((d) => { d.attestation!.signature = `A${d.attestation!.signature.slice(1)}B`; });
    await fails((d) => { delete d.attestation; });
    await fails((d) => { d.attestation!.issued_at = "2020-01-01T00:00:00.000Z"; });
  });

  it("refuses a signature by a different issuer", async (t) => {
    const dir = tempRepo(t, {});
    const pair = await generateEd25519KeyPair("k1");
    const doc = await signPbomPayload({} as never, { privateJwk: pair.privateJwk, kid: "k1", issuer: "https://evil.example" });
    writeFileSync(join(dir, "p.json"), JSON.stringify(doc));
    writeFileSync(join(dir, "jwks.json"), JSON.stringify({ keys: [pair.publicJwk] }));
    assert.equal((await run(dir, ["verify", "p.json", "--jwks", "jwks.json"])).code, 1);
  });

  it("needs a key to sign, and does not echo it", async (t) => {
    const none = await run(tempRepo(t), ["scan", "--sign", "--format", "pbom"], { api: auditApi });
    assert.deepEqual([none.code, /POLICYPEEK_API_KEY/.test(none.err)], [2, true]);
    const refused = await run(tempRepo(t), ["scan", "--sign", "--format", "pbom", "--api-key", "pp-secret-key"], {
      api: (p, i) => (p === "/v2/audit" ? auditApi(p, i) : { status: 403, body: { error: "pro_key_required" } }),
    });
    assert.equal(refused.code, 2);
    assert.ok(!(refused.out + refused.err).includes("pp-secret-key"));
  });
});

describe("report", () => {
  it("writes AI-PRIVACY.md and notices when it goes stale", async (t) => {
    const dir = tempRepo(t);
    assert.equal((await run(dir, ["report", "--offline", "--check"])).code, 1);
    assert.equal((await run(dir, ["report", "--offline", "--out", "AI-PRIVACY.md"])).code, 0);
    assert.equal((await run(dir, ["report", "--offline", "--check"])).code, 0);
    const text = readFileSync(join(dir, "AI-PRIVACY.md"), "utf8");
    assert.match(text, /not legal advice/);
    assert.match(text, /\/badges\/notion\.com\.svg/);
    assert.doesNotMatch(text, /\bcompliant\b/i);
    writeFileSync(join(dir, "Gemfile"), `gem "gemini-ai"\n`);
    assert.equal((await run(dir, ["report", "--offline", "--check"])).code, 1);
  });

  it("cannot be broken by a hostile file name", async (t) => {
    const dir = tempRepo(t, { "a`|](x)<img>/requirements.txt": "openai\n" });
    const { out } = await run(dir, ["report", "--offline"]);
    const rows = out.split("\n").filter((l) => l.startsWith("| [ChatGPT]"));
    assert.equal(rows.length, 1);
    assert.equal((rows[0]!.match(/`/g) ?? []).length, 2);
  });
});

describe("init", () => {
  it("writes a config that scan accepts, and does not overwrite it", async (t) => {
    const dir = tempRepo(t);
    assert.equal((await run(dir, ["init", "--yes", "--preset", "strict-gdpr", "--workflow"])).code, 0);
    assert.equal(JSON.parse(readFileSync(join(dir, "policypeek.json"), "utf8")).preset, "strict-gdpr");
    assert.equal(readFileSync(join(dir, ".github/workflows/policypeek.yml"), "utf8"), workflowYaml("api_sdk", "strict-gdpr"));
    assert.equal((await run(dir, ["scan", "--offline"])).code, 1);
    assert.equal((await run(dir, ["init", "--yes"])).code, 2);
  });
  it("asks when there is someone to ask", async (t) => {
    const dir = tempRepo(t, {});
    assert.equal((await run(dir, ["init"])).code, 2);
    assert.equal((await run(dir, ["init"], { answers: ["4", "", "n"] })).code, 0);
    const config = JSON.parse(readFileSync(join(dir, "policypeek.json"), "utf8"));
    assert.deepEqual([config.context, config.preset], ["business_team", "startup-default"]);
    assert.ok(!existsSync(join(dir, ".github")));
  });
});

describe("verify", () => {
  it("points to --jwks, not --offline, when the API can't be reached", async (t) => {
    const dir = tempRepo(t, { "pbom.json": '{"payload":{}}' });
    const r = await run(dir, ["verify", "pbom.json"], { api: () => { throw new Error("down"); } });
    assert.equal(r.code, 2);
    assert.match(r.err, /Could not reach .*--jwks <file>/);
    assert.doesNotMatch(r.err, /--offline/);
  });
});

describe("lookup", () => {
  it("accepts domains, packages, key names, MCP servers and product names", () => {
    const cases: Record<string, string | null> = {
      "openai.com": "openai.com",
      "https://platform.openai.com/docs": "openai.com",
      "@anthropic-ai/sdk": "claude.com",
      "langchain-mistralai": "mistral.ai",
      GEMINI_API_KEY: "google.com",
      "@notionhq/notion-mcp-server": "notion.com",
      chatgpt: "openai.com",
      "chatgpt.com": "openai.com",
      "https://claude.ai/new": "claude.com",
      "notchatgpt.com": "notchatgpt.com",
      otter: "otter.ai",
      "never-rated.example": "never-rated.example",
      "some random text": null,
    };
    for (const [q, want] of Object.entries(cases)) assert.equal(resolveVendor(q), want, q);
    assert.equal(resolveVendor("chatgpt.com", { aliases: false }), "chatgpt.com");
  });
  it("shows the evidence, and says which plans are not verified", async (t) => {
    const r = await run(tempRepo(t, {}), ["lookup", "@anthropic-ai/sdk", "--offline"]);
    assert.equal(r.code, 0);
    assert.match(r.out, /unless you opt out/);
    assert.match(r.out, /API \/ SDK\s+Doesn't train on your data/);
    assert.match(r.out, /Paid personal\s+not separately verified/);
    assert.equal((await run(".", ["lookup", "never-rated.example", "--offline"])).code, 1);
    const tool = await offlineCatalog.lookup("openai.com");
    const live = await run(".", ["lookup", "openai.com", "--format", "json"], { api: () => ({ body: { tool } }) });
    assert.equal(JSON.parse(live.out).tool.domain, "openai.com");
  });
});

describe("published package", () => {
  const cwd = join(import.meta.dirname, "..");
  const exec = promisify(execFile);
  it("runs from the bundle alone, and packs only dist and docs", async (t) => {
    await exec("node", ["build.mjs"], { cwd });
    const dir = tempRepo(t, PASSING);
    const { stdout } = await exec("node", [join(cwd, "dist/cli.js"), "scan", "--offline", "--format", "json"], { cwd: dir, env: { PATH: process.env.PATH } });
    assert.equal(JSON.parse(stdout).passed, true);
    assert.match(readFileSync(join(cwd, "dist/cli.js"), "utf8"), /^#!\/usr\/bin\/env node\n/);
    const { stdout: pack } = await exec("npm", ["pack", "--dry-run", "--json", "--ignore-scripts"], { cwd });
    const files = (JSON.parse(pack)[0].files as { path: string }[]).map((f) => f.path).sort();
    assert.deepEqual(files, ["CHANGELOG.md", "README.md", "dist/cli.js", "dist/index.js", "package.json"]);
  });
});

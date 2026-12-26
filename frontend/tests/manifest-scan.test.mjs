// Reading project files on /stack/ (src/lib/manifestScan.ts, stackImport.ts).
// The page itself is tested in manifest-scan.browser.test.mjs.
import { test } from "node:test";
import assert from "node:assert/strict";
import { hasSecretValues, isSecretEnvName, kindFromContent, MAX_FILE_BYTES, mergeVendors } from "../src/lib/manifestScan.ts";
import { importStackFile } from "../src/lib/stackImport.ts";

const FILES = {
  "package.json": ['{"dependencies":{"openai":"4","react":"19"}}', ["openai.com"]],
  "requirements.txt": ["# deps\r\n-r base.txt\r\nopenai>=1.0\r\nanthropic[bedrock]==0.40 ; python_version > '3.9'\r\nflask\r\n", ["claude.com", "openai.com"]],
  "pyproject.toml": ['[project]\nname = "x"\ndependencies = [\n  "openai>=1",\n  "flask",\n]\n', ["openai.com"]],
  "go.mod": ["module example.com/x\n\ngo 1.23\n\nrequire (\n\tgithub.com/openai/openai-go/v3 v3.0.0\n\tgithub.com/x/y v1.0.0\n)\n", ["openai.com"]],
  "Cargo.toml": ['[package]\nname = "x"\n\n[dependencies]\nasync-openai = "0.27"\nserde = "1"\n', ["openai.com"]],
  ".env.example": ["# keys\nDATABASE_URL=\nexport OPENAI_API_KEY=your-key\nANTHROPIC_API_KEY=\n", ["claude.com", "openai.com"]],
  Dockerfile: ["FROM node:22\nENV OPENAI_API_KEY=x \\\n  ANTHROPIC_API_KEY=y\nRUN npm install cohere-ai\n", ["claude.com", "cohere.com", "openai.com"]],
  ".mcp.json": ['{"mcpServers":{"n":{"command":"npx","args":["-y","@notionhq/notion-mcp-server"]}}}', ["notion.com"]],
};
const domains = (r) => r.value.vendors.map((v) => v.domain).sort();

for (const [name, [text, expected]] of Object.entries(FILES)) {
  test(`finds the vendors in ${name}, dropped or pasted`, () => {
    assert.deepEqual(domains(importStackFile(text, name)), expected);
    assert.deepEqual(domains(importStackFile(text)), expected);
    if (!name.endsWith(".json")) assert.equal(kindFromContent(text), name);
  });
}

test("refuses every .env name except templates", () => {
  for (const n of [".env", ".env.local", ".env.production", ".ENV", ".env.example.local", ".env.dockerfile", ".env-prod", ".env (1)", ".envrc", "env", "_env", "env.local", "env.txt", "prod.env", "prod.env.txt", ".dev.vars", " .env", "\u202e.env", "\u200b.env"]) {
    assert.equal(isSecretEnvName(n), true, JSON.stringify(n));
    const r = importStackFile("OPENAI_API_KEY=s3cret", n);
    assert.deepEqual([r.ok, r.secret], [false, true], n);
    assert.ok(!r.error.includes("s3cret"));
  }
  for (const n of [".env.example", ".env.sample", ".env.template", "env.example", "example.env", "package.json", "environment.txt", "envoy.toml", "Dockerfile.dev"]) assert.equal(isSecretEnvName(n), false, n);
});

test("refuses pasted text with real secret values, not placeholders", () => {
  const value = "a1b2c3d4".repeat(4);
  for (const bad of [`OPENAI_API_KEY=${value}`, `A=1\nexport DB_PASSWORD="${value}"`, `DATABASE_URL=postgres://u:hunter2@db/x`, `CERT="-----BEGIN ${"PRIVATE"} KEY-----`]) {
    assert.equal(hasSecretValues(bad), true, bad);
    const r = importStackFile(bad);
    assert.deepEqual([r.ok, r.secret], [false, true]);
    assert.ok(!r.error.includes("a1b2") && !r.error.includes("hunter2"));
  }
  for (const ok of ["OPENAI_API_KEY=", "OPENAI_API_KEY=your-openai-api-key-1234", "API_TOKEN=<token from step 12 of setup>", "PORT=3000", "SITE_URL=https://a.com/v1/x"]) assert.equal(hasSecretValues(ok), false, ok);
});

test("finds pasted secrets before working out the file type", () => {
  const value = "a1b2c3d4".repeat(4);
  const pem = `-----BEGIN ${"PRIVATE"} KEY-----`;
  for (const bad of [
    `${pem}\nMIIE+/${value}==\n`,
    `sk-${"proj"}-${value}`,
    `flask\nsk-${value}`,
    `OPENAI_API_KEY: ${value}`,
    `my-key: "${value}"`,
    `=== prod ===\nOPENAI_API_KEY=${value}`,
    `A=1\n# OPENAI_API_KEY=${value}`,
    `FROM node\nENV OPENAI_API_KEY=${value}`,
    `{"OPENAI_API_KEY":"${value}"}`,
    `{"a":1,"aws":{"secretAccessKey"\n:\n"${value}"}}`,
    `{"private_key":"${pem}\\nMIIE"}`,
    `{"mcpServers":{"a":{"command":"npx","env":{"OPENAI_API_KEY":"${value}"}}}}`,
    `{"mcpServers":{"a":{"url":"https://a.com","headers":{"Authorization":"Bearer ${value}"}}}}`,
    `{"broken": "OPENAI_API_KEY": "${value}"`,
  ]) {
    const r = importStackFile(bad);
    assert.deepEqual([r.ok, r.secret], [false, true], bad);
    assert.ok(!r.error.includes("a1b2"));
  }
});

test("dependency names, placeholders and signed AI-PBOMs are not taken for secrets", () => {
  const hex = "a1b2c3d4".repeat(8);
  for (const fine of [
    '{"dependencies":{"openai":"4","jsonwebtoken":"npm:@acme/jsonwebtoken@9.0.0","monkey":"github:acme/monkey1234567890"}}',
    "openai==1.0\ntokenizers==0.19.1.post20240101 --hash=sha256:" + hex,
    "[package]\nname = \"x\"\n[dependencies]\nasync-openai = \"0.27\"\njsonwebtoken = \"9\"\n",
    '{"mcpServers":{"n":{"command":"npx","args":["-y","@notionhq/notion-mcp-server"],"env":{"NOTION_TOKEN":"${NOTION_TOKEN_V2_2025}"}}}}',
    "OPENAI_API_KEY=sk-your-openai-api-key-1234",
    JSON.stringify({ payload: { vendors: [{ domain: "openai.com" }] }, attestation: { kid: "policypeek-2026-12-key-1", payload_sha256: hex, signature: hex } }),
  ]) assert.equal(importStackFile(fine).ok, true, fine);
  // A dropped .mcp.json is still read: only its key names are used.
  assert.equal(importStackFile(`{"mcpServers":{"a":{"command":"npx","env":{"OPENAI_API_KEY":"${hex}"}}}}`, ".mcp.json").ok, true);
});

test("never returns a value, or a name that isn't in the registry", () => {
  for (const [name, text] of [
    [".env.example", "OPENAI_API_KEY=s3cret\nMY_S3CRET_THING=s3cret"],
    ["Dockerfile", "FROM registry.example/s3cret\nENV OPENAI_API_KEY=s3cret S3CRET=1"],
    ["package.json", '{"dependencies":{"openai":"git+https://s3cret@x","s3cret":"1"}}'],
  ]) {
    const r = importStackFile(text, name);
    assert.deepEqual(domains(r), ["openai.com"]);
    assert.doesNotMatch(JSON.stringify(r), /s3cret/i);
  }
});

test("caps files at 256 KB, counted in bytes", () => {
  const body = "openai\n";
  assert.equal(importStackFile(body + "#".repeat(MAX_FILE_BYTES - body.length), "requirements.txt").ok, true);
  assert.match(importStackFile(body + "#".repeat(MAX_FILE_BYTES), "requirements.txt").error, /256 KB/);
  assert.match(importStackFile(`${body}#${"é".repeat(MAX_FILE_BYTES / 2)}`, "requirements.txt").error, /256 KB/);
});

test("hostile content gives no vendors and no markup", () => {
  const xss = "<img src=x onerror=alert(1)>";
  assert.equal(importStackFile(xss).ok, false);
  assert.equal(importStackFile("\0\x01\x02", "logo.png").ok, false);
  assert.deepEqual(domains(importStackFile(`{"dependencies":{"${xss}":"1","__proto__":{"openai":"1"},"constructor":"1","toString":"1"}}`, "package.json")), []);
  assert.deepEqual(domains(importStackFile(`${xss}\nopenai${xss}==1`, "requirements.txt")), ["openai.com"]);
  const pbom = importStackFile(JSON.stringify({ payload: { vendors: [{ domain: `\u202e${xss}${"a".repeat(500)}` }] } }));
  assert.ok(pbom.value.unknown[0].length <= 100 && !pbom.value.unknown[0].includes("\u202e"));
});

test("a file built to be slow is still read quickly", () => {
  const fill = (line) => line.repeat(Math.floor((MAX_FILE_BYTES - 10) / line.length));
  const cases = [
    ["Cargo.toml", fill(`[${" ".repeat(3990)}\n`)],
    ["pyproject.toml", fill(`[project${" ".repeat(3900)}x\n`)],
    ["requirements.txt", fill("openai\n")],
    ["go.mod", fill(`require ${" ".repeat(3900)}\n`)],
    ["Dockerfile", `ENV ${fill(`"' \\\n`)}`],
    [".env.example", fill(`${" ".repeat(3900)}export\n`)],
    ["package.json", `{"dependencies":{${Array.from({ length: 20_000 }, (_, i) => `"p${i}":""`).join()}}}`],
  ];
  for (const [name, text] of cases) {
    for (const as of [name, ""]) {
      const start = performance.now();
      importStackFile(text, as);
      const ms = performance.now() - start;
      assert.ok(ms < 3000, `${name} ${as ? "dropped" : "pasted"}: ${Math.round(ms)} ms`);
    }
  }
});

test("merges files without repeating a source", () => {
  const a = importStackFile(FILES["package.json"][0], "package.json").value.vendors;
  const b = importStackFile(FILES["requirements.txt"][0], "requirements.txt").value.vendors;
  const merged = mergeVendors(mergeVendors(a, b), b);
  assert.deepEqual(merged.map((v) => [v.domain, v.sources.length]).sort(), [["claude.com", 1], ["openai.com", 2]]);
});

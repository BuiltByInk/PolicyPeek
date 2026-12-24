import assert from "node:assert/strict";
import { symlinkSync } from "node:fs";
import { join } from "node:path";
import { describe, it } from "node:test";
import { isIgnored, parseIgnore } from "../src/scanner/ignore.ts";
import { scanDirectory } from "../src/scanner/index.ts";
import { parseCargoToml, parseComposerJson, parseGemfile, parsePyprojectToml, stripJsonComments } from "../src/scanner/manifests.ts";
import { REPO, SECRET, tempRepo } from "./helpers.ts";

describe("scanDirectory", () => {
  it("finds vendors across languages, with exact files and lines", (t) => {
    const { vendors, warnings } = scanDirectory(tempRepo(t));
    const found = Object.fromEntries(vendors.map((v) => [v.domain, v.sources.map((s) => `${s.ecosystem}:${s.identifier}@${s.file_path}:${s.line}`)]));
    assert.deepEqual(warnings, []);
    assert.deepEqual(found, {
      "claude.com": ["pypi:anthropic@services/api/requirements.txt:2"],
      "cohere.com": ["pypi:cohere@services/ml/pyproject.toml:4"],
      "deepl.com": ["env:DEEPL_AUTH_KEY@wrangler.toml:2"],
      "deepseek.com": ["env:DEEPSEEK_API_KEY@.env.example:3"],
      "elevenlabs.io": ["pypi:elevenlabs@services/ml/pyproject.toml:9"],
      "figma.com": ["host:mcp.figma.com@.cursor/mcp.json:3"],
      "mcp.unrated.example": ["mcp:mcp.unrated.example@.mcp.json:15"],
      "mistral.ai": ["env:MISTRAL_API_KEY@docker-compose.yml:5", "npm:@mistralai/mistralai@package.json:11"],
      "notion.com": ["mcp:@notionhq/notion-mcp-server@.mcp.json:7", "env:NOTION_TOKEN@.mcp.json:11"],
      "openai.com": [
        "env:OPENAI_API_KEY@.env.example:2",
        "npm:openai@package.json:7",
        "pypi:langchain_openai@services/api/requirements.txt:3",
        "go:github.com/openai/openai-go@worker/go.mod:6",
      ],
      "perplexity.ai": ["env:PERPLEXITY_API_KEY@docker-compose.yml:4"],
      "stability.ai": ["host:api.stability.ai@src/client.py:2"],
    });
  });

  it("never returns a secret value, an unknown key name, or anything from .env", (t) => {
    const text = JSON.stringify(scanDirectory(tempRepo(t)));
    for (const s of [SECRET, "MY_PRIVATE_THING", "REPLIT_SECRET", "corp.internal"]) assert.ok(!text.includes(s), s);
    assert.ok(!text.includes('".env"'));
  });

  it("keeps file content out of warnings when a file is broken", (t) => {
    const { warnings } = scanDirectory(tempRepo(t, { "package.json": `{"x": ${SECRET}` }));
    assert.deepEqual(warnings, ["package.json: could not be read, skipped"]);
  });

  it("does not follow symbolic links", (t) => {
    const outside = tempRepo(t);
    const dir = tempRepo(t, { "README.md": "" });
    symlinkSync(outside, join(dir, "link"));
    symlinkSync(join(outside, "package.json"), join(dir, "package.json"));
    assert.deepEqual(scanDirectory(dir).vendors, []);
  });

  it("honours ignore_paths and custom mappings, and survives prototype names", (t) => {
    const dir = tempRepo(t, {
      ...REPO,
      "package.json": JSON.stringify({ dependencies: { "@acme/llm": "1", constructor: "1", toString: "1" } }),
    });
    const { vendors } = scanDirectory(dir, {
      ignorePaths: ["services/", "worker", ".*", "src/**", "*.yml", "*.toml"],
      customMappings: { "@acme/llm": "acme.example" },
    });
    assert.deepEqual(vendors.map((v) => v.domain), ["acme.example"]);
  });

  it("stays fast on hostile input", (t) => {
    const dir = tempRepo(t, {
      "package.json": `{"a":1}${"/*".repeat(300_000)}`,
      "Cargo.toml": `[${" ".repeat(400_000)}\n`,
      ".vscode/mcp.json": `{"a":[1${",  ".repeat(200_000)}`,
      ".gitignore": `${"*a".repeat(200)}\n`,
      [`${"a".repeat(200)}.py`]: `x = "${"api.".repeat(50_000)}"`,
    });
    const start = performance.now();
    scanDirectory(dir);
    assert.ok(performance.now() - start < 3000);
  });
});

describe("parsers", () => {
  it("reads Cargo tables, renames and targets", () => {
    const names = parseCargoToml(`[package]
name = "openai"
[dependencies]
serde = "1"
llm = { package = "async-openai", version = "0.2" }
[dev-dependencies.deepl]
version = "1"
[target.'cfg(unix)'.dependencies]
anthropic = "1"
`).map((f) => f.name);
    assert.deepEqual(names, ["serde", "async-openai", "deepl", "anthropic"]);
  });
  it("reads uv groups and optional dependencies on one line", () => {
    const names = parsePyprojectToml(`[project.optional-dependencies]
ai = ["openai", "mistralai>=1"]
[dependency-groups]
dev = [
  "cohere",
  { include-group = "x" },
]
[tool.uv]
dev-dependencies = ["deepl"]
`).map((f) => f.name);
    assert.deepEqual(names.filter((n) => n !== "x"), ["openai", "mistralai", "cohere", "deepl"]);
  });
  it("reads Gemfile and composer.json", () => {
    assert.deepEqual(parseGemfile(`source "x"\ngem "ruby-openai", "~> 7"\n# gem "deepl-rb"\n`), [{ name: "ruby-openai", line: 2 }]);
    assert.deepEqual(parseComposerJson(`{\n "require": {\n  "openai-php/client": "*"\n }\n}`), [{ name: "openai-php/client", line: 3 }]);
  });
  it("strips comments and trailing commas but not string content", () => {
    const text = `{"a":"// no, /* no */ ,]", /* x, */ "b":[1,2, // y\n], }`;
    assert.deepEqual(JSON.parse(stripJsonComments(text)), { a: "// no, /* no */ ,]", b: [1, 2] });
  });
  it("matches gitignore rules", () => {
    const rules = parseIgnore("*.log\n!keep.log\n/top\nsub/deep/\n**/gen/*.ts\n#c\n[ab].txt\n");
    const ignored = (p: string, dir = false) => isIgnored(rules, p, dir);
    assert.deepEqual(
      ["x/a.log", "x/keep.log", "top", "x/top", "sub/deep", "q/gen/a.ts", "a.txt", "c.txt"].map((p) => ignored(p, p === "sub/deep")),
      [true, false, true, false, true, true, true, false],
    );
    assert.equal(isIgnored(parseIgnore("a.txt", "dir"), "a.txt", false), false);
    assert.equal(isIgnored(parseIgnore("a.txt", "dir"), "dir/x/a.txt", false), true);
  });
});

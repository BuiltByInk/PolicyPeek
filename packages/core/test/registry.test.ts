import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import { DEFAULT_REGISTRY, matchDetections } from "../src/index.ts";
import { CATALOG_REGISTRY, validateRegistry } from "../src/registry/index.ts";

interface CatalogRow {
  domain: string;
  name: string;
  compliance_status: string;
}
const tools = JSON.parse(
  readFileSync(new URL("../../../frontend/data/tools.json", import.meta.url), "utf8"),
) as CatalogRow[];
const aiTools = tools.filter((t) => t.compliance_status !== "not_ai_tool");
const aiDomains = aiTools.map((t) => t.domain);

describe("catalog fingerprint registry", () => {
  it("covers every AI tool in tools.json exactly once, with no unknown or conflicting entry", () => {
    assert.deepEqual(validateRegistry(CATALOG_REGISTRY, aiDomains), []);
    assert.equal(CATALOG_REGISTRY.entries.length, aiTools.length);
  });

  it("is the default registry, so names that were never the vendor's do not match", () => {
    assert.equal(DEFAULT_REGISTRY, CATALOG_REGISTRY);
    const guessed = ["@anthropic-ai/mcp-server", "@openai/mcp-server", "openai-mcp"];
    assert.deepEqual(matchDetections(guessed.map((identifier) => ({ ecosystem: "mcp", identifier, file_path: "x" }))), []);
  });

  it("uses the catalog's own names and leaves not_ai_tool rows out", () => {
    const names = new Map(tools.map((t) => [t.domain, t.name]));
    for (const e of CATALOG_REGISTRY.entries) assert.equal(e.name, names.get(e.domain), e.domain);
    for (const t of tools.filter((x) => x.compliance_status === "not_ai_tool")) {
      assert.ok(!CATALOG_REGISTRY.entries.some((e) => e.domain === t.domain), t.domain);
    }
  });

  it("validateRegistry reports duplicates, conflicts, unknown, missing and malformed entries", () => {
    const base = { name: "X", category: "llm-api" };
    const problems = validateRegistry(
      {
        schema_version: "1.0.0",
        generated_at: "2026-12-24T00:00:00.000Z",
        entries: [
          { ...base, domain: "a.com", npm: ["pkg"], pypi: ["My_Pkg"] },
          { ...base, domain: "a.com" },
          { ...base, domain: "b.com", npm: ["pkg"], pypi: ["my-pkg"], env_keys: ["lower_case"] },
          { ...base, domain: "c.com", category: "nope" },
        ],
      },
      ["a.com", "b.com", "missing.com"],
    ).join("\n");
    for (const expected of [
      "duplicate domain: a.com",
      "npm identifier pkg claimed by both a.com and b.com",
      "pypi identifier my-pkg claimed by both a.com and b.com",
      "malformed env_keys identifier lower_case",
      "domain not in catalog: c.com",
      "unknown category nope",
      "catalog domain missing from registry: missing.com",
    ]) assert.ok(problems.includes(expected), expected);
  });

  it("does not claim look-alike packages that belong to someone else", () => {
    const lookalikes = [
      { ecosystem: "pypi", identifier: "pika" }, // AMQP client
      { ecosystem: "pypi", identifier: "jasper" }, // BDD test framework
      { ecosystem: "pypi", identifier: "descript" }, // descript.ion parser
      { ecosystem: "npm", identifier: "tabnine" }, // npm security holding package
      { ecosystem: "npm", identifier: "@octokit/rest" }, // GitHub REST, not Copilot
      { ecosystem: "npm", identifier: "@azure/openai" }, // Azure terms, not OpenAI's
    ] as const;
    assert.deepEqual(matchDetections(lookalikes.map((l) => ({ ...l, file_path: "x" })), CATALOG_REGISTRY), []);
  });

  it("resolves common SDK, env, host and MCP identifiers", () => {
    const got = matchDetections(
      [
        { ecosystem: "npm", identifier: "@mistralai/mistralai", file_path: "package.json" },
        { ecosystem: "env", identifier: "DEEPSEEK_API_KEY", file_path: ".env.example" },
        { ecosystem: "host", identifier: "generativelanguage.googleapis.com", file_path: "a.ts" },
        { ecosystem: "mcp", identifier: "@notionhq/notion-mcp-server", file_path: ".mcp.json" },
        { ecosystem: "go", identifier: "github.com/cohere-ai/cohere-go/v2", file_path: "go.mod" },
      ],
      CATALOG_REGISTRY,
    ).map((d) => d.domain);
    assert.deepEqual(got, ["cohere.com", "deepseek.com", "google.com", "mistral.ai", "notion.com"]);
  });
});

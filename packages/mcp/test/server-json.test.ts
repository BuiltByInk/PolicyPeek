// server.json is the listing for the official MCP Registry (registry.modelcontextprotocol.io).
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { Validator, type Schema } from "@cfworker/json-schema";
import { describe, expect, it } from "vitest";
import { VERSION } from "../../cli/src/io.ts";
import { SERVER_INFO } from "../src/server.ts";

const root = join(import.meta.dirname, "../../..");
const json = (path: string) => JSON.parse(readFileSync(join(root, path), "utf8"));
const manifest = json("packages/mcp/server.json");
const card = json("workers/mcp-server/src/mcp-card.json");

const SCHEMA_URL = "https://static.modelcontextprotocol.io/schemas/2025-12-11/server.schema.json";

/**
 * NOT a copy of the official file: the limits it sets on the fields we use, written out by hand so
 * the test needs no network. Stricter in one way: unknown fields fail, which catches typos.
 * `mcp-publisher validate` checks against the real one before a release (runbook step 9e).
 */
const input: Schema = {
  type: "object",
  additionalProperties: false,
  required: ["name"],
  properties: {
    name: { type: "string", minLength: 1 },
    description: { type: "string" },
    isRequired: { type: "boolean" },
    isSecret: { type: "boolean" },
  },
};
const schema: Schema = {
  type: "object",
  additionalProperties: false,
  required: ["$schema", "name", "description", "version", "packages", "remotes"],
  properties: {
    $schema: { const: SCHEMA_URL },
    name: { type: "string", minLength: 3, maxLength: 200, pattern: "^[a-zA-Z0-9.-]+/[a-zA-Z0-9._-]+$" },
    title: { type: "string", minLength: 1, maxLength: 100 },
    description: { type: "string", minLength: 1, maxLength: 100 },
    // The registry refuses ranges and "latest".
    version: { type: "string", maxLength: 255, pattern: "^\\d+\\.\\d+\\.\\d+$" },
    websiteUrl: { type: "string", pattern: "^https://" },
    repository: {
      type: "object",
      additionalProperties: false,
      required: ["url", "source"],
      properties: { url: { type: "string", pattern: "^https://" }, source: { const: "github" }, subfolder: { type: "string" } },
    },
    packages: {
      type: "array",
      minItems: 1,
      items: {
        type: "object",
        additionalProperties: false,
        required: ["registryType", "identifier", "version", "transport"],
        properties: {
          registryType: { const: "npm" },
          registryBaseUrl: { const: "https://registry.npmjs.org" },
          identifier: { type: "string" },
          version: { type: "string", pattern: "^\\d+\\.\\d+\\.\\d+$" },
          runtimeHint: { type: "string" },
          transport: { type: "object", additionalProperties: false, required: ["type"], properties: { type: { const: "stdio" } } },
          environmentVariables: { type: "array", items: input },
        },
      },
    },
    remotes: {
      type: "array",
      minItems: 1,
      items: {
        type: "object",
        additionalProperties: false,
        required: ["type", "url"],
        properties: {
          type: { enum: ["streamable-http", "sse"] },
          url: { type: "string", pattern: "^https://[^\\s]+$" },
          headers: { type: "array", items: input },
        },
      },
    },
  },
};
const validator = new Validator(schema, "7", false);
const errors = (doc: unknown) => validator.validate(doc).errors.map((e) => `${e.instanceLocation}: ${e.error}`);

describe("server.json", () => {
  it("fits the registry's schema", () => {
    expect(errors(manifest)).toEqual([]);
  });

  it("the schema check catches the mistakes the registry refuses", () => {
    const [pkg] = manifest.packages;
    for (const bad of [
      { ...manifest, description: "x".repeat(101) },
      { ...manifest, name: "policypeek" },
      { ...manifest, version: "^0.2.0" },
      { ...manifest, status: "active" },
      { ...manifest, packages: [{ ...pkg, version: "latest" }] },
      { ...manifest, packages: [{ ...pkg, registry_type: "npm" }] },
      { ...manifest, remotes: [{ type: "http", url: "https://mcp.getpolicypeek.com/mcp" }] },
    ]) expect(errors(bad)).not.toEqual([]);
  });

  it("matches the npm package, which the registry checks through mcpName", () => {
    const npm = json("packages/mcp/package.json");
    expect(manifest.name).toBe(npm.mcpName);
    expect(manifest.packages.map((p: any) => [p.identifier, p.version, p.transport.type])).toEqual([[npm.name, npm.version, "stdio"]]);
    expect(`git+${manifest.repository.url}.git`).toBe(npm.repository.url);
    expect(manifest.repository.subfolder).toBe(npm.repository.directory);
  });

  it("lists the same hosted server and keys as our own manifest", () => {
    expect(manifest.remotes.map((r: any) => [r.type, r.url, r.headers.map((h: any) => h.name)])).toEqual(
      card.remotes.map((r: any) => [r.type, r.url, r.optionalHeaders.map((h: any) => h.name)]),
    );
    expect(manifest.packages[0].environmentVariables.map((e: any) => e.name)).toEqual(card.packages[0].environment.map((e: any) => e.name));
  });
});

it("every place that states the release version agrees", () => {
  const { version } = json("packages/mcp/package.json");
  const stated = {
    core: json("packages/core/package.json").version,
    cli: json("packages/cli/package.json").version,
    cliLock: json("packages/cli/package-lock.json").packages[""].version,
    mcpLock: json("packages/mcp/package-lock.json").packages[""].version,
    cliSource: VERSION,
    mcpSource: SERVER_INFO.version,
    registry: manifest.version,
    mcpCard: card.version,
    siteManifest: json("frontend/public/.well-known/mcp.json").version,
    siteAgentCard: json("frontend/public/.well-known/agent.json").version,
  };
  expect(stated).toEqual(Object.fromEntries(Object.keys(stated).map((k) => [k, version])));
  for (const dir of ["core", "cli", "mcp"]) {
    expect(readFileSync(join(root, "packages", dir, "CHANGELOG.md"), "utf8"), dir).toContain(`\n## ${version}\n`);
  }
});

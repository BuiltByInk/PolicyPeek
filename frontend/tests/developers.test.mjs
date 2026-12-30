// /developers/, agent discovery files, OpenAPI and the /stack/ additions.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { validateConfig, CONTEXTS, PRESETS } from "../../packages/cli/src/policy.ts";
import { buildTesterRequest } from "../src/lib/apiTester.ts";
import { ACTION_WORKFLOW, API_V2, CONFIG_EXAMPLE, DEV_TOOLS_RELEASED, EDITOR_EXTENSION_RELEASED, MCP_SETUPS, quickstart } from "../src/devtools.ts";
import { runAstroBuild } from "./_helpers.mjs";

let dist;
before(() => {
  dist = mkdtempSync(join(tmpdir(), "pp-developers-test-"));
  runAstroBuild(dist);
});
after(() => dist && rmSync(dist, { recursive: true, force: true }));
const read = (p) => readFileSync(join(dist, p), "utf8");
const json = (p) => JSON.parse(read(p));
const heading = (html, id) => html.match(new RegExp(`<h2 id="${id}"[\\s\\S]*?</h2>`))[0];

test("/developers/ has every client, the CLI, the Action, both API versions and the links", () => {
  const h = read("developers/index.html");
  for (const id of ["claude-code", "cursor", "windsurf", "vscode", "antigravity", "remote"]) assert.ok(h.includes(`id="mcp-${id}"`), id);
  for (const s of ["https://mcp.getpolicypeek.com/mcp", "npx policypeek scan", "BuiltByInk/PolicyPeek/action@main", "upload-sarif", "/v1/lookup?domain=ahrefs.com", ...API_V2.map((e) => e.path), ...PRESETS]) assert.ok(h.includes(s), s);
  for (const href of ["/openapi.json", "/.well-known/mcp.json", "/.well-known/agent.json", "/.well-known/api-catalog", "/policypeek.schema.json", "/llms.txt"]) assert.ok(h.includes(`href="${href}"`), href);
  assert.match(h, /not legal advice/i);
});

test("every place agrees on whether the tools are released", () => {
  const status = DEV_TOOLS_RELEASED ? "released" : "unreleased";
  assert.equal(json(".well-known/mcp.json").status, status);
  assert.equal(json(".well-known/agent.json").status, status);
  const { paths } = json("openapi.json");
  for (const [path, ops] of Object.entries(paths)) {
    for (const op of Object.values(ops)) assert.equal(op["x-status"], path.startsWith("/v1/") || path === "/health" ? undefined : status, path);
  }
  for (const page of ["developers/index.html", "llms.txt", "llms-full.txt"]) assert.equal(read(page).includes("Not released yet."), !DEV_TOOLS_RELEASED, page);
});

test("the quickstart can only run once the tools are released", () => {
  assert.ok(quickstart(false).split("\n").every((l) => l.startsWith("# ")));
  assert.match(quickstart(false), /not released yet/i);
  assert.match(quickstart(true), /^npx policypeek scan\nnpx policypeek report/);
  const h = read("developers/index.html");
  const shown = h.match(/<code data-quickstart[^>]*>([^<]*)<\/code>/)[1].replace(/&#39;/g, "'");
  assert.equal(shown, quickstart(DEV_TOOLS_RELEASED));
  // The editor extension has its own switch: see the next test.
  for (const id of ["quickstart", "mcp", "cli", "action"]) assert.equal(heading(h, id).includes('class="soon"'), !DEV_TOOLS_RELEASED, id);
  assert.equal(h.includes("Not released yet"), !DEV_TOOLS_RELEASED);
});

test("the editor extension is 'Coming soon' until the stores list it, and nothing else is", () => {
  const h = read("developers/index.html");
  assert.equal(/class="soon"[^>]*>Coming soon</.test(heading(h, "editor")), !EDITOR_EXTENSION_RELEASED);
  const section = h.slice(h.indexOf('<h2 id="editor"'), h.indexOf('<h2 id="api"'));
  assert.equal(section.includes("there is nothing to install"), !EDITOR_EXTENSION_RELEASED);
  assert.equal(/marketplace\.visualstudio\.com|open-vsx\.org/.test(section), EDITOR_EXTENSION_RELEASED, "store links appear with the release");
  // Its heading and its entry in the contents list.
  assert.equal(h.split("Coming soon").length - 1, EDITOR_EXTENSION_RELEASED ? 0 : 2);

  const strip = read("index.html").match(/<section class="code-tools"[\s\S]*?<\/section>/)[0];
  const cards = [...strip.matchAll(/<li[\s\S]*?<\/li>/g)].map(([li]) => li);
  for (const [href, soon] of [["/developers/#editor", !EDITOR_EXTENSION_RELEASED], ["/developers/#cli", false], ["/developers/#mcp", false], ["/stack/#scan", false]]) {
    const card = cards.find((li) => li.includes(`href="${href}"`));
    assert.ok(card, href);
    assert.equal(card.includes("Coming soon"), soon, href);
  }
});

test("snippets are valid and the config example passes the CLI's own check", () => {
  for (const s of MCP_SETUPS) if (s.code.startsWith("{")) JSON.parse(s.code);
  // Each client names the hosted address differently.
  const url = "https://mcp.getpolicypeek.com/mcp";
  const hosted = Object.fromEntries(MCP_SETUPS.filter((s) => s.hosted).map((s) => [s.id, s.hosted.startsWith("{") ? JSON.parse(s.hosted) : s.hosted]));
  assert.deepEqual(hosted, {
    "claude-code": `claude mcp add --transport http policypeek ${url}`,
    cursor: { mcpServers: { policypeek: { url } } },
    windsurf: { mcpServers: { policypeek: { serverUrl: url } } },
    vscode: { servers: { policypeek: { type: "http", url } } },
  });
  assert.equal(read("developers/index.html").split("Or use the hosted server.").length - 1, 4);
  const config = JSON.parse(CONFIG_EXAMPLE);
  validateConfig(config);
  assert.equal(config.$schema, json("policypeek.schema.json").$id);
  assert.ok(ACTION_WORKFLOW.includes("${{ steps.policypeek.outputs.sarif-path }}"));
});

test("the JSON Schema lists what the CLI accepts", () => {
  const { properties: p } = json("policypeek.schema.json");
  assert.deepEqual([...p.context.enum].sort(), [...CONTEXTS].sort());
  assert.deepEqual([...p.preset.enum].sort(), [...PRESETS].sort());
  const sample = { boolean: true, array: [] };
  for (const [name, rule] of Object.entries(p.rules.properties)) validateConfig({ version: "1", rules: { [name]: sample[rule.type] ?? 5 } });
  assert.equal(Object.keys(p.rules.properties).length, 13);
});

test("the API spec, the Action, the editor extension and the MCP server name every preset", () => {
  const spec = json("openapi.json").paths["/v2/audit"].post.requestBody.content["application/json"].schema.properties.preset;
  assert.deepEqual([...spec.enum].sort(), [...PRESETS].sort());
  const files = ["action/action.yml", "action/README.md", "docs/action-repo-template/action.yml", "docs/action-repo-template/README.md", "packages/vscode-extension/README.md", "packages/mcp/src/server.ts"];
  for (const f of files) {
    // The one line that lists the presets, so a mention elsewhere in the file doesn't count.
    const lines = readFileSync(new URL(`../../${f}`, import.meta.url), "utf8").split("\n");
    assert.ok(lines.some((l) => PRESETS.every((p) => l.includes(p))), f);
  }
});

test("OpenAPI references resolve and cover the documented endpoints", () => {
  const spec = json("openapi.json");
  for (const [, name] of JSON.stringify(spec).matchAll(/#\/components\/schemas\/(\w+)/g)) assert.ok(spec.components.schemas[name], name);
  for (const { method, path } of [...API_V2, { method: "POST", path: "/v2/attestations/sign" }]) assert.ok(spec.paths[path]?.[method.toLowerCase()], path);
});

test("the MCP manifest matches the one the server serves", () => {
  const { status: _, ...mine } = json(".well-known/mcp.json");
  assert.deepEqual(mine, JSON.parse(readFileSync(new URL("../../workers/mcp-server/src/mcp-card.json", import.meta.url), "utf8")));
});

test("the API tester only builds requests to known endpoints on our API", () => {
  const api = "https://api.getpolicypeek.com";
  assert.equal(buildTesterRequest(api, "/v2/lookup", " Claude.com&x=1 ", "api_sdk").url, `${api}/v2/lookup?domain=claude.com%26x%3D1&context=api_sdk`);
  assert.deepEqual(JSON.parse(buildTesterRequest(api, "/v2/audit", "a.com", "api_sdk").body).domains, ["a.com"]);
  assert.equal(new URL(buildTesterRequest(api, "https://evil.example/", "a.com", "x").url).origin, api);
});

test("/stack/ has the import, plan and export controls, and its plan data matches the badges", () => {
  const h = read("stack/index.html");
  for (const a of ["data-import-text", "data-import-file", "data-import-key", "data-context-toggle", "data-export-pbom", "data-verify"]) assert.ok(h.includes(a), a);
  const { contexts } = json("stack/evaluations.json");
  const tools = JSON.parse(readFileSync(new URL("../data/tools.json", import.meta.url), "utf8")).filter((t) => t.compliance_status !== "not_ai_tool");
  for (const c of ["consumer_free", "business_team", "api_sdk"]) {
    assert.deepEqual(contexts[c].map((e) => [e.domain, e.baseline_status]).sort(), tools.map((t) => [t.domain, t.compliance_status]).sort());
  }
});

// Keeps docs/launch-kit/ in step with the packages, the MCP server, the Action and the extension.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const text = (p) => readFileSync(new URL(`../../${p}`, import.meta.url), "utf8");
const json = (p) => JSON.parse(text(p));
const kit = (p) => text(`docs/launch-kit/${p}`);
const pkg = json("packages/mcp/package.json");
const card = json("workers/mcp-server/src/mcp-card.json");

test("server.json matches the npm package and the remote server", () => {
  const server = JSON.parse(kit("server.json"));
  assert.equal(server.name, pkg.mcpName);
  assert.equal(server.version, pkg.version);
  assert.deepEqual([server.packages[0].identifier, server.packages[0].version], [pkg.name, pkg.version]);
  assert.equal(server.remotes[0].url, card.remotes[0].url);
  assert.equal(server.remotes[0].headers[0].description, card.remotes[0].optionalHeaders[0].description);
  assert.equal(server.description, card.description);
  assert.ok(server.description.length <= 100);
});

test("the directory copy lists every tool, and the Cursor files and link agree", () => {
  const listed = [...kit("mcp-directories.md").matchAll(/^\| `(\w+)`/gm)].map((m) => m[1]).sort();
  assert.deepEqual(listed, card.tools.map((t) => t.name).sort());
  const local = JSON.parse(kit("cursor-plugin/mcp.json")).mcpServers.policypeek;
  assert.deepEqual(local, { command: "npx", args: ["-y", pkg.name] });
  const link = new URL(kit("cursor.md").match(/cursor:\/\/\S+/)[0]);
  assert.deepEqual(JSON.parse(atob(link.searchParams.get("config"))), local);
  assert.equal(JSON.parse(kit("cursor-plugin/plugin.json")).version, pkg.version);
});

test("the extension and Action answers match their manifests", () => {
  const manifest = json("extension/manifest.json");
  const doc = kit("extension-privacy.md");
  assert.equal(manifest.version, "0.3.0");
  assert.deepEqual(manifest.permissions, ["activeTab", "storage", "alarms"]);
  assert.deepEqual(manifest.host_permissions, ["https://api.getpolicypeek.com/*"]);
  assert.deepEqual(manifest.browser_specific_settings.gecko.data_collection_permissions, { required: ["browsingActivity"] });
  assert.ok(doc.includes(`${manifest.content_scripts[0].matches.length} named sites`));
  assert.ok(doc.startsWith(`# Extension ${manifest.version}:`));
  // Every button that sends something is in the privacy answers under its real name.
  for (const label of ["Get DPA and latest facts", "Check this site"]) {
    assert.ok(text("extension/popup.js").includes(label), label);
    assert.ok(doc.includes(`presses "${label}"`), label);
  }
  assert.match(doc, /A team policy pasted into the popup stays on the device/);
  const action = text("action/action.yml");
  assert.match(action, /^ {2}icon: eye\n {2}color: green$/m);
  assert.ok(kit("github-marketplace.md").includes(action.match(/^name: (.*)$/m)[1]));
});

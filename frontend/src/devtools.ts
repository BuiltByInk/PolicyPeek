// Copy-paste setup for the MCP server, CLI, GitHub Action and API v2, used by
// /developers/ and llms.txt.

/**
 * False until the npm packages, the MCP server and API v2 are all live. While it
 * is false the pages say so: anyone could register an unpublished npm name, so
 * nobody should be told to run it yet. Setting it to true also means changing
 * "unreleased" to "released" in public/openapi.json, public/.well-known/mcp.json
 * and public/.well-known/agent.json. tests/developers.test.mjs checks they agree.
 */
export const DEV_TOOLS_RELEASED = true;
/**
 * False until the VS Code Marketplace and Open VSX listings are approved. Until then
 * there is nothing to install, so the site says "Coming soon". Add the store links to
 * /developers/#editor when setting it to true.
 */
export const EDITOR_EXTENSION_RELEASED = false;
export const UNRELEASED_NOTE =
  "Not released yet. The npm packages, the MCP server and API v2 are not published, so don't run these commands until this notice is gone. The v1 lookup API is live.";

export const REMOTE_MCP_URL = "https://mcp.getpolicypeek.com/mcp";

const json = (v: unknown) => JSON.stringify(v, null, 2);
const local = { command: "npx", args: ["-y", "@policypeek/mcp"] };

export interface Snippet {
  id: string;
  label: string;
  where: string;
  code: string;
  /** The same client set up with the hosted server instead. */
  hosted?: string;
}

export const MCP_SETUPS: Snippet[] = [
  { id: "claude-code", label: "Claude Code", where: "Run in a terminal:", code: "claude mcp add policypeek -- npx -y @policypeek/mcp", hosted: `claude mcp add --transport http policypeek ${REMOTE_MCP_URL}` },
  { id: "cursor", label: "Cursor", where: "Add to .cursor/mcp.json in your project, or ~/.cursor/mcp.json:", code: json({ mcpServers: { policypeek: local } }), hosted: json({ mcpServers: { policypeek: { url: REMOTE_MCP_URL } } }) },
  { id: "windsurf", label: "Windsurf", where: "Add to ~/.codeium/windsurf/mcp_config.json:", code: json({ mcpServers: { policypeek: local } }), hosted: json({ mcpServers: { policypeek: { serverUrl: REMOTE_MCP_URL } } }) },
  { id: "vscode", label: "VS Code (Copilot)", where: "Add to .vscode/mcp.json:", code: json({ servers: { policypeek: { type: "stdio", ...local } } }), hosted: json({ servers: { policypeek: { type: "http", url: REMOTE_MCP_URL } } }) },
  { id: "antigravity", label: "Antigravity", where: "In the agent panel, open Manage MCP Servers, then View raw config, and add:", code: json({ mcpServers: { policypeek: local } }) },
  { id: "remote", label: "Remote HTTP", where: "For clients that take a Streamable HTTP address. It can't scan local files:", code: json({ mcpServers: { policypeek: { type: "http", url: REMOTE_MCP_URL } } }) },
];

export const CLI_QUICKSTART = `npx policypeek init                 # write policypeek.json
npx policypeek scan                 # check this repo, exit 1 if it fails
npx policypeek report --out AI-PRIVACY.md
npx policypeek verify ai-pbom.json  # check a signed AI-PBOM`;

const QUICKSTART_COMMANDS = ["npx policypeek scan", "npx policypeek report --out AI-PRIVACY.md"];
/**
 * The copy block at the top of /developers/. Before release every line is a shell
 * comment, so a pasted copy can't run a package name we don't own yet.
 */
export const quickstart = (released: boolean) =>
  released
    ? QUICKSTART_COMMANDS.join("\n")
    : ["# PREVIEW: not released yet. Don't run these until launch.", ...QUICKSTART_COMMANDS.map((c) => `# ${c}`)].join("\n");

/** Shown on /watchlist/ with the customer's new key, or with this placeholder. */
export const KEY_PLACEHOLDER = "pp_live_YOUR_KEY";
export const signSnippet = (key: string) => `POLICYPEEK_API_KEY=${key} npx policypeek scan --format pbom --sign --out ai-pbom.json`;
export const mcpKeySnippet = (key: string) =>
  json({ mcpServers: { policypeek: { ...local, env: { POLICYPEEK_API_KEY: key } } } });

export const PRESETS = [
  { id: "startup-default", text: "Fails on vendors that train on your data with no opt-out." },
  { id: "api-zero-training", text: "Fails on any vendor that trains by default, even with an opt-out." },
  { id: "strict-gdpr", text: "Also fails on unclear, unrated or unverified vendors, no DPA, or retention over 30 days." },
  { id: "dpa-required", text: "Fails on any default training, or no verified DPA on business and API plans." },
  { id: "enterprise-audit", text: "Fails on any default training, unverified plan terms, or vendors not rated yet." },
];

export const CONFIG_EXAMPLE = json({
  $schema: "https://getpolicypeek.com/policypeek.schema.json",
  version: "1",
  context: "api_sdk",
  preset: "startup-default",
  rules: { deny_domains: ["example.com"] },
  ignore_paths: ["examples/"],
});

export const ACTION_WORKFLOW = `name: PolicyPeek
on: pull_request
permissions:
  contents: read
  pull-requests: write
  security-events: write
jobs:
  ai-vendors:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
        with:
          fetch-depth: 0
      - uses: BuiltByInk/PolicyPeek/action@main
        id: policypeek
        with:
          preset: api-zero-training
      - uses: github/codeql-action/upload-sarif@v3
        if: \${{ !cancelled() && steps.policypeek.outputs.sarif-path }}
        with:
          sarif_file: \${{ steps.policypeek.outputs.sarif-path }}`;

export const API_V2 = [
  { method: "GET", path: "/v2/lookup", query: "?domain=claude.com&context=api_sdk", text: "One vendor on one plan, with quotes and sources." },
  { method: "POST", path: "/v2/audit", query: "", text: "Up to 100 domains against a preset. Pass or fail, with reasons." },
  { method: "GET", path: "/v2/registry", query: "", text: "Package names, key names, API hosts and MCP servers for each vendor." },
  { method: "GET", path: "/v2/changes", query: "?limit=5", text: "Published policy and verdict changes, newest first." },
  { method: "GET", path: "/.well-known/policypeek-jwks.json", query: "", text: "Public keys for checking a signed AI-PBOM." },
];

/** Section for llms.txt. */
export const developerSection = (site: string) => `## Agent & Developer Integration (MCP / CLI / API v2 / AI-PBOM)
${DEV_TOOLS_RELEASED ? "" : `- Status: ${UNRELEASED_NOTE}\n`}- [Developer docs](${site}/developers/): setup for every item below
- MCP server: \`npx -y @policypeek/mcp\` (local) or \`${REMOTE_MCP_URL}\` (Streamable HTTP). [Manifest](${site}/.well-known/mcp.json)
- CLI: \`npx policypeek scan\` finds the AI vendors in a repo. Source code and secret values never leave the machine
- API v2: \`GET https://api.getpolicypeek.com/v2/lookup?domain={domain}&context={consumer_free|paid_personal|business_team|api_sdk}\`. [OpenAPI](${site}/openapi.json)
- AI-PBOM: a JSON list of the AI vendors in a project, with verdicts and sources. A signed one can be checked at [/stack/](${site}/stack/) or with \`npx policypeek verify\`
- \`tier_verified: false\` in an answer means that plan was not checked separately and the consumer verdict is shown. Say so when you repeat it
`;

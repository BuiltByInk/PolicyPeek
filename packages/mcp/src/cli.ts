import { parseArgs } from "node:util";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { CliError } from "../../cli/src/errors.ts";
import { apiAdapter, offlineAdapter } from "./adapter.ts";
import { localScanner } from "./local.ts";
import { createPolicyPeekMcpServer, SERVER_INFO } from "./server.ts";

const HELP = `policypeek-mcp ${SERVER_INFO.version}
PolicyPeek MCP server over stdio.

  --offline           use the bundled catalog, no network
  --read-only         leave out submit_tool_check and issue_pbom_attestation
  --api-base <url>    another PolicyPeek API

POLICYPEEK_API_KEY    Pro key, needed only to sign
`;

// stdout carries the protocol, so everything for people goes to stderr.
try {
  const { values } = parseArgs({
    options: {
      offline: { type: "boolean" },
      "read-only": { type: "boolean" },
      "api-base": { type: "string" },
      help: { type: "boolean", short: "h" },
      version: { type: "boolean", short: "v" },
    },
  });
  if (values.help || values.version) process.stderr.write(values.help ? HELP : `${SERVER_INFO.version}\n`);
  else {
    const adapter = values.offline ? offlineAdapter() : apiAdapter({ base: values["api-base"], apiKey: process.env.POLICYPEEK_API_KEY });
    const server = createPolicyPeekMcpServer(adapter, { readOnly: values["read-only"], scanLocal: localScanner(process.cwd()) });
    await server.connect(new StdioServerTransport());
  }
} catch (err) {
  process.stderr.write(`error: ${err instanceof CliError || err instanceof TypeError ? err.message : "could not start"}\n`);
  process.exitCode = 2;
}

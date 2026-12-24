import { isRecord, lineAt, parseJsonc } from "./manifests.ts";
import { hostOf, parseMcpConfig, type McpScan } from "./mcp.ts";
import { named, providerId } from "./names.ts";

/** .cursor/mcp.json is already covered by its file name, see mcp.ts. */
const AGENT_CONFIG = /(?:^|\/)(?:\.claude\/settings\.json|\.continue\/config\.json|\.cline\/(?:cline_)?mcp_settings\.json)$/;
export const isAgentConfig = (path: string) => AGENT_CONFIG.test(path);

const MODEL_SECTIONS = ["models", "tabAutocompleteModel", "embeddingsProvider", "reranker"];

/**
 * MCP servers, as in any MCP config, plus env key names, server names that are an AI
 * provider's, and Continue's model providers. API keys, headers and env values are
 * never read into a detection.
 */
export function parseAgentConfig(text: string, path: string): McpScan {
  const scan = parseMcpConfig(text, path);
  const doc = parseJsonc(text);
  if (!isRecord(doc)) return scan;
  const lineOf = (pattern: string, from = 0) => {
    const at = text.indexOf(pattern, from);
    return at === -1 ? 1 : lineAt(text, at);
  };

  // .claude/settings.json: variables for the whole session.
  if (isRecord(doc.env)) {
    for (const key of Object.keys(doc.env)) scan.detections.push({ ecosystem: "env", identifier: key, file_path: path, line: lineOf(JSON.stringify(key)) });
  }
  const servers = [
    ...(isRecord(doc.mcpServers) ? Object.keys(doc.mcpServers) : []),
    ...(Array.isArray(doc.enabledMcpjsonServers) ? doc.enabledMcpjsonServers : []),
  ];
  for (const name of servers) {
    const id = typeof name === "string" && providerId(name);
    if (id) scan.detections.push(named("provider", id, path, lineOf(JSON.stringify(name))));
  }

  for (const section of MODEL_SECTIONS) {
    let from = Math.max(0, text.indexOf(`"${section}"`));
    for (const model of [doc[section]].flat()) {
      if (!isRecord(model)) continue;
      const provider = typeof model.provider === "string" ? model.provider : typeof model.name === "string" && section === "reranker" ? model.name : "";
      const id = provider.toLowerCase() === "azure" ? "azure-openai" : providerId(provider);
      const base = typeof model.apiBase === "string" && model.apiBase.length <= 2000 ? model.apiBase : "";
      const at = provider ? text.indexOf(JSON.stringify(provider), from) : -1;
      // "openai" with another address is a different service that speaks the same API.
      if (id && !(id === "openai" && base)) scan.detections.push(named("provider", id, path, at === -1 ? 1 : lineAt(text, at)));
      else {
        const host = hostOf(base);
        if (host) {
          const line = lineOf(base, from);
          scan.detections.push({ ecosystem: "host", identifier: host, file_path: path, line });
          scan.remoteHosts.push({ host, line });
        }
      }
      if (at !== -1) from = at + 1;
    }
  }
  return scan;
}

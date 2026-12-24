import type { DetectionInput } from "../../../core/src/index.ts";
import { isRecord, parseJsonc } from "./manifests.ts";

const NAMES = new Set([".mcp.json", "mcp.json", "claude_desktop_config.json", "mcp_config.json"]);
export const isMcpConfig = (fileName: string) => NAMES.has(fileName);

export interface McpScan {
  detections: DetectionInput[];
  /** Hosts of remote servers. Host only: paths and queries of MCP URLs can hold keys. */
  remoteHosts: { host: string; line: number }[];
}

/**
 * Reads server packages, remote hosts and env key names. Header values, env
 * values and unrecognised arguments are never copied out of this function's
 * caller: the scanner keeps only identifiers found in the public registry.
 */
export function parseMcpConfig(text: string, path: string): McpScan {
  const doc = parseJsonc(text);
  const scan: McpScan = { detections: [], remoteHosts: [] };
  if (!isRecord(doc)) return scan;
  const lineOf = (needle: string) => {
    const at = text.indexOf(needle);
    return at === -1 ? 1 : text.slice(0, at).split("\n").length;
  };
  const add = (ecosystem: DetectionInput["ecosystem"], identifier: string, needle: string) =>
    scan.detections.push({ ecosystem, identifier, file_path: path, line: lineOf(needle) });

  const nested = isRecord(doc.mcp) ? doc.mcp.servers : undefined;
  // Continue has a list, with the command inside "transport".
  const listed = isRecord(doc.experimental) ? doc.experimental.modelContextProtocolServers : undefined;
  for (const group of [doc.mcpServers, doc.servers, nested, listed]) {
    if (!isRecord(group) && !Array.isArray(group)) continue;
    for (const item of Object.values(group)) {
      const server = isRecord(item) && isRecord(item.transport) ? item.transport : item;
      if (!isRecord(server)) continue;
      const args = Array.isArray(server.args) ? server.args : [];
      const words = [server.command, ...args, server.url, server.serverUrl, server.httpUrl];
      for (const word of words) {
        if (typeof word !== "string" || word.length > 2000) continue;
        const host = hostOf(word);
        if (host) {
          scan.remoteHosts.push({ host, line: lineOf(word) });
          add("host", host, word);
          continue;
        }
        const name = packageName(word);
        // Some vendors ship the server inside their SDK package or CLI.
        if (name) for (const eco of ["mcp", "npm", "pypi"] as const) add(eco, name, word);
      }
      if (isRecord(server.env)) for (const key of Object.keys(server.env)) add("env", key, `"${key}"`);
    }
  }
  return scan;
}

export function hostOf(word: string): string | null {
  if (!/^https?:\/\//i.test(word)) return null;
  try {
    return new URL(word).hostname.toLowerCase();
  } catch {
    return null;
  }
}

/** "@notionhq/notion-mcp-server@latest" and "elevenlabs-mcp==1.0" without the version. */
function packageName(word: string): string | null {
  return /^(@[a-z0-9][\w.-]*\/[a-z0-9][\w.-]*|[a-z0-9][a-z0-9._-]*?)(?:@[^/]*|[=<>~!]=.*)?$/i.exec(word)?.[1] ?? null;
}

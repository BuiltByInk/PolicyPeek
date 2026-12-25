import { matchDetections, type DetectedVendor, type DetectionInput } from "../../core/src/index.ts";
import { CATALOG_REGISTRY } from "../../core/src/registry/index.ts";
import { parseEnvNames } from "../../cli/src/scanner/env.ts";
import { isPublicHost } from "../../cli/src/scanner/index.ts";
import { isManifest, parseManifest } from "../../cli/src/scanner/manifests.ts";
import { parseMcpConfig } from "../../cli/src/scanner/mcp.ts";
import { isWatchedFile } from "./files.ts";

export interface FileScan {
  detections: DetectionInput[];
  remoteHosts: { host: string; file_path: string; line: number }[];
  /** `line:identifier` to its start and end column. The line's text can hold a value, so it isn't kept. */
  columns: Map<string, [number, number]>;
}

/** Where the name sits on its line, or the whole line when it was normalised. */
function columnsOf(row: string, identifier: string): [number, number] {
  const at = row.toLowerCase().indexOf(identifier.toLowerCase());
  return at === -1 ? [row.length - row.trimStart().length, row.trimEnd().length] : [at, at + identifier.length];
}

const GO_MODULES = new Set(CATALOG_REGISTRY.entries.flatMap((e) => e.go ?? []).map((m) => m.toLowerCase()));

/** Names, hosts and positions in one file. Throws when a JSON file doesn't parse. */
export function scanText(path: string, text: string): FileScan {
  const scan = parse(path, text);
  const rows = text.split(/\r?\n/);
  const ids = [...scan.detections.map((d) => [d.line ?? 1, d.identifier] as const), ...scan.remoteHosts.map((r) => [r.line, r.host] as const)];
  return { ...scan, columns: new Map(ids.map(([line, id]) => [`${line}:${id}`, columnsOf(rows[line - 1] ?? "", id)])) };
}

function parse(path: string, text: string): Omit<FileScan, "columns"> {
  if (!isWatchedFile(path)) throw new Error("Not a watched file");
  const name = path.slice(path.lastIndexOf("/") + 1);
  if (isManifest(name)) {
    const detections = parseManifest(name, text, path);
    for (const d of detections) {
      // Same rule as the CLI: .../foo/v3 is still foo.
      if (d.ecosystem === "go" && !GO_MODULES.has(d.identifier.toLowerCase())) d.identifier = d.identifier.replace(/\/v\d+$/, "");
    }
    return { detections, remoteHosts: [] };
  }
  if (name.endsWith("mcp.json")) {
    const { detections, remoteHosts } = parseMcpConfig(text, path);
    return { detections, remoteHosts: remoteHosts.map((r) => ({ ...r, file_path: path })) };
  }
  return { detections: parseEnvNames(name, text, path), remoteHosts: [] };
}

/** Matches names to vendors the way `policypeek scan` does (packages/cli/src/scanner/index.ts). */
export function vendorsIn(scans: Iterable<FileScan>, customMappings: Record<string, string> = {}): DetectedVendor[] {
  const all = [...scans];
  // No prototype, so a package called "constructor" cannot match an inherited key.
  const mappings: Record<string, string> = Object.assign(Object.create(null), customMappings);
  const vendors = new Map(
    matchDetections(all.flatMap((s) => s.detections), CATALOG_REGISTRY, mappings).map((v) => [v.domain, v]),
  );
  const matched = new Set([...vendors.values()].flatMap((v) => v.sources.map((s) => `${s.file_path}:${s.identifier}`)));
  for (const { host, file_path, line } of all.flatMap((s) => s.remoteHosts)) {
    if (matched.has(`${file_path}:${host}`) || !isPublicHost(host)) continue;
    const entry = CATALOG_REGISTRY.entries.find((e) => host === e.domain || host.endsWith(`.${e.domain}`));
    const domain = entry?.domain ?? host;
    const v = vendors.get(domain) ?? { domain, inferred_name: entry?.name ?? host, inferred_context: "api_sdk", sources: [] };
    v.sources.push({ ecosystem: "mcp", identifier: host, file_path, line });
    vendors.set(domain, v);
  }
  return [...vendors.values()].sort((a, b) => (a.domain < b.domain ? -1 : a.domain > b.domain ? 1 : 0));
}

/** Adds what a full scan found in files the live view doesn't read. The live view stays right about its own files. */
export function withSourceFiles(live: DetectedVendor[], full: DetectedVendor[]): DetectedVendor[] {
  const vendors = new Map(live.map((v) => [v.domain, { ...v, sources: [...v.sources] }]));
  for (const v of full) {
    const sources = v.sources.filter((s) => !isWatchedFile(s.file_path));
    if (!sources.length) continue;
    const known = vendors.get(v.domain);
    if (known) known.sources.push(...sources);
    else vendors.set(v.domain, { ...v, sources });
  }
  return [...vendors.values()].sort((a, b) => (a.domain < b.domain ? -1 : a.domain > b.domain ? 1 : 0));
}

import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import {
  matchDetections,
  type DetectedVendor,
  type DetectionInput,
  type RegistryDocument,
} from "../../../core/src/index.ts";
import { CATALOG_REGISTRY } from "../../../core/src/registry/index.ts";
import { isAgentConfig, parseAgentConfig } from "./agents.ts";
import { isComposeFile, isDockerfile, parseCompose, parseDockerfile } from "./docker.ts";
import { isEnvFile, parseEnvNames } from "./env.ts";
import { hostMatcher, isSourceFile } from "./hosts.ts";
import { isAlwaysIgnored, isIgnored, parseIgnore, type IgnoreRule } from "./ignore.ts";
import { isManifest, parseManifest } from "./manifests.ts";
import { isMcpConfig, parseMcpConfig } from "./mcp.ts";
import { withLocalNames } from "./names.ts";
import { isTerraform, parseTerraform } from "./terraform.ts";
import { isWorkflow, parseWorkflow } from "./workflows.ts";

const MAX_SOURCE_BYTES = 256 * 1024;
const MAX_CONFIG_BYTES = 2 * 1024 * 1024;
/** Editor and MCP configs are written by hand and searched once per key. */
const MAX_AGENT_CONFIG_BYTES = 256 * 1024;
const MAX_FILES = 50_000;

export interface ScanOptions {
  registry?: RegistryDocument;
  ignorePaths?: string[];
  /** identifier -> vendor domain, from policypeek.json */
  customMappings?: Record<string, string>;
}

export interface ScanResult {
  vendors: DetectedVendor[];
  filesScanned: number;
  /** Files that could not be read or parsed. Never includes file content. */
  warnings: string[];
}

/**
 * Finds AI vendors in a directory. Entirely local. What it returns is limited to
 * registry identifiers, the fixed names in names.ts, identifiers the user mapped,
 * remote MCP and model host names, file paths and line numbers.
 */
export function scanDirectory(root: string, options: ScanOptions = {}): ScanResult {
  const registry = options.registry ?? CATALOG_REGISTRY;
  const findHosts = hostMatcher(registry);
  const goModules = new Set(registry.entries.flatMap((e) => e.go ?? []).map((m) => m.toLowerCase()));
  // No prototype, so a package called "constructor" cannot match an inherited key.
  const mappings: Record<string, string> = Object.assign(Object.create(null), options.customMappings);
  const inputs: DetectionInput[] = [];
  const remote: { host: string; file_path: string; line: number }[] = [];
  const warnings: string[] = [];
  let filesScanned = 0;
  let truncated = false;

  if (!statSync(root).isDirectory()) throw new Error(`Not a directory: ${root}`);

  const scanFile = (name: string, path: string) => {
    // Whatever else the name looks like (.env.dockerfile, .env-prod.tf), a real .env stays closed.
    if (/^\.env/i.test(name) && !isEnvFile(name)) return;
    const source = isSourceFile(name);
    const config =
      isManifest(name) || isEnvFile(name) || isMcpConfig(name) || isAgentConfig(path) || isDockerfile(name) || isWorkflow(path) || isTerraform(name);
    if (!source && !config) return;
    if (++filesScanned > MAX_FILES) {
      truncated = true;
      return;
    }
    const full = join(root, path);
    const limit = isMcpConfig(name) || isAgentConfig(path) ? MAX_AGENT_CONFIG_BYTES : config ? MAX_CONFIG_BYTES : MAX_SOURCE_BYTES;
    try {
      if (statSync(full).size > limit) {
        if (config) warnings.push(`${path}: too large, skipped`);
        return;
      }
      const text = readFileSync(full, "utf8");
      if (isManifest(name)) inputs.push(...parseManifest(name, text, path));
      else if (isEnvFile(name)) {
        inputs.push(...parseEnvNames(name, text, path));
        if (isComposeFile(name)) inputs.push(...parseCompose(text, path));
      } else if (isDockerfile(name)) inputs.push(...parseDockerfile(text, path));
      else if (isWorkflow(path)) inputs.push(...parseWorkflow(text, path));
      else if (isTerraform(name)) inputs.push(...parseTerraform(text, path));
      else if (isMcpConfig(name) || isAgentConfig(path)) {
        const mcp = (isAgentConfig(path) ? parseAgentConfig : parseMcpConfig)(text, path);
        inputs.push(...mcp.detections);
        remote.push(...mcp.remoteHosts.map((r) => ({ ...r, file_path: path })));
      } else inputs.push(...findHosts(text, path));
    } catch {
      // A parser message can quote the file, so only the path is reported.
      warnings.push(`${path}: could not be read, skipped`);
    }
  };

  const walk = (dir: string, parentRules: IgnoreRule[]) => {
    let entries;
    try {
      entries = readdirSync(join(root, dir), { withFileTypes: true });
    } catch {
      warnings.push(`${dir || "."}: could not be read, skipped`);
      return;
    }
    let rules = parentRules;
    if (entries.some((e) => e.name === ".gitignore" && e.isFile())) {
      try {
        rules = [...rules, ...parseIgnore(readFileSync(join(root, dir, ".gitignore"), "utf8"), dir)];
      } catch {
        warnings.push(`${dir ? `${dir}/` : ""}.gitignore: could not be read`);
      }
    }
    for (const entry of entries.sort((a, b) => (a.name < b.name ? -1 : 1))) {
      if (truncated) return;
      const path = dir ? `${dir}/${entry.name}` : entry.name;
      // Symbolic links are neither: following one could leave the repo.
      if (entry.isDirectory()) {
        if (!isAlwaysIgnored(entry.name) && !isIgnored(rules, path, true) && !isIgnored(extra, path, true)) walk(path, rules);
      } else if (entry.isFile() && !isIgnored(rules, path, false) && !isIgnored(extra, path, false)) scanFile(entry.name, path);
    }
  };
  const extra = parseIgnore((options.ignorePaths ?? []).join("\n"));
  walk("", []);
  if (truncated) warnings.push(`Stopped after ${MAX_FILES} files. Use ignore_paths to narrow the scan.`);

  for (const input of inputs) {
    // A new major version of a Go module has a new path: .../foo/v3 is still foo.
    if (input.ecosystem === "go" && !goModules.has(input.identifier.toLowerCase())) {
      input.identifier = input.identifier.replace(/\/v\d+$/, "");
    }
  }
  const vendors = matchDetections(inputs, withLocalNames(registry), mappings);

  // A remote MCP server or model address nobody has rated still receives data, so it is listed as
  // an unknown vendor.
  const matched = new Set(vendors.flatMap((v) => v.sources.map((s) => `${s.file_path}:${s.identifier}`)));
  const unlisted = new Map<string, DetectedVendor>();
  for (const { host, file_path, line } of remote) {
    if (matched.has(`${file_path}:${host}`) || !isPublicHost(host)) continue;
    const source = { ecosystem: "mcp" as const, identifier: host, file_path, line };
    // mcp.vendor.example belongs to vendor.example when that is in the catalog.
    const entry = registry.entries.find((e) => host === e.domain || host.endsWith(`.${e.domain}`));
    const known = entry && vendors.find((v) => v.domain === entry.domain);
    if (known) {
      known.sources.push(source);
      continue;
    }
    const domain = entry?.domain ?? host;
    const v = unlisted.get(domain) ?? { domain, inferred_name: entry?.name ?? host, inferred_context: "api_sdk", sources: [] };
    v.sources.push(source);
    unlisted.set(domain, v);
  }
  return {
    vendors: [...vendors, ...unlisted.values()].sort((a, b) => (a.domain < b.domain ? -1 : a.domain > b.domain ? 1 : 0)),
    filesScanned,
    warnings,
  };
}

/** False for localhost, IP addresses and private-network names. */
export function isPublicHost(host: string): boolean {
  return (
    /^[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}$/.test(host) &&
    !/(^|\.)(localhost|local|internal|intranet|lan|corp|home|test|invalid|localdomain)$/.test(host)
  );
}

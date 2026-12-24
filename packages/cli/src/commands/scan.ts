import { basename, isAbsolute, relative, resolve, sep } from "node:path";
import { statSync } from "node:fs";
import type { DetectedVendor, PolicyConfig } from "../../../core/src/index.ts";
import { auditVendors, type AuditOutput } from "../audit.ts";
import { offlineCatalog, PolicyPeekApi } from "../catalog.ts";
import { loadConfig } from "../config.ts";
import { CliError } from "../errors.ts";
import { formatMarkdown } from "../formatters/markdown.ts";
import { formatPretty } from "../formatters/pretty.ts";
import { formatSarif } from "../formatters/sarif.ts";
import { parseContext, parsePreset } from "../policy.ts";
import { scanDirectory } from "../scanner/index.ts";
import { VERSION, type Io } from "../io.ts";

export interface ScanFlags {
  config?: string;
  context?: string;
  preset?: string;
  format?: string;
  out?: string;
  offline?: boolean;
  "api-base"?: string;
  "api-key"?: string;
  sign?: boolean;
  "no-fail"?: boolean;
}

export interface ScanRun extends AuditOutput {
  config: PolicyConfig;
  warnings: string[];
}

/** The directory and the policy it is judged by, with the flags applied. */
export function scanSetup(io: Io, dirArg: string | undefined, flags: ScanFlags): { dir: string; config: PolicyConfig } {
  const dir = resolve(io.cwd, dirArg ?? ".");
  if (!statSync(dir, { throwIfNoEntry: false })?.isDirectory()) throw new CliError(`Not a directory: ${dirArg}`);
  const config = loadConfig(dir, flags.config && resolve(io.cwd, flags.config));
  if (flags.context) config.context = parseContext(flags.context);
  if (flags.preset) config.preset = parsePreset(flags.preset);
  return { dir, config };
}

export async function runScan(io: Io, dirArg: string | undefined, flags: ScanFlags): Promise<ScanRun> {
  if (flags.sign && flags.offline) throw new CliError("--sign needs the live catalog, so it cannot be used with --offline");
  const { dir, config } = scanSetup(io, dirArg, flags);
  const scan = scanDirectory(dir, { ignorePaths: config.ignore_paths, customMappings: config.custom_mappings });
  for (const w of scan.warnings) io.err(`warning: ${w}`);

  const audit = await runAudit(io, dir, config, scan.vendors, flags);
  return { ...audit, config, warnings: scan.warnings };
}

export async function runAudit(io: Io, dir: string, config: PolicyConfig, vendors: DetectedVendor[], flags: ScanFlags): Promise<AuditOutput> {
  const api = flags.offline
    ? null
    : new PolicyPeekApi({ base: flags["api-base"], apiKey: flags["api-key"] ?? io.env.POLICYPEEK_API_KEY, fetch: io.fetch });
  const audit = await auditVendors({
    vendors,
    config,
    catalog: api ?? offlineCatalog,
    project: {
      name: io.env.GITHUB_REPOSITORY?.split("/")[1] || basename(dir) || "project",
      repository: io.env.GITHUB_REPOSITORY || null,
      commitSha: io.env.GITHUB_SHA || null,
    },
  });
  if (flags.sign && api) audit.pbom = await api.sign(audit.pbom);
  return audit;
}

/** GitHub reads SARIF paths from the repo root, which is where the command runs. */
function pathFromCwd(io: Io, dir: string | undefined): string {
  const path = relative(io.cwd, resolve(io.cwd, dir ?? "."));
  return isAbsolute(path) || path.split(sep)[0] === ".." ? "" : path.split(sep).join("/");
}

export async function scanCommand(io: Io, dir: string | undefined, flags: ScanFlags): Promise<number> {
  const format = flags.format ?? "pretty";
  const renderers: Record<string, (a: AuditOutput) => string> = {
    pretty: (a) => formatPretty(a, flags.out ? (_, t) => t : io.paint),
    json: (a) => `${JSON.stringify(a.result, null, 2)}\n`,
    pbom: (a) => `${JSON.stringify(a.pbom, null, 2)}\n`,
    sarif: (a) => formatSarif(a, VERSION, pathFromCwd(io, dir)),
    markdown: formatMarkdown,
  };
  if (!Object.hasOwn(renderers, format)) throw new CliError(`Unknown format "${format}". Use one of: ${Object.keys(renderers).join(", ")}`);
  if (flags.sign && format !== "pbom") throw new CliError("--sign needs --format pbom, the only format that carries a signature");

  const audit = await runScan(io, dir, flags);
  io.write(renderers[format]!(audit), flags.out);
  return audit.result.passed || flags["no-fail"] ? 0 : 1;
}

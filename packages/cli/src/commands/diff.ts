import type { DetectedVendor } from "../../../core/src/index.ts";
import { CliError } from "../errors.ts";
import { formatPretty, plain } from "../formatters/pretty.ts";
import { changedFiles, filesAt } from "../git.ts";
import type { Io } from "../io.ts";
import { isScannable, MAX_CONFIG_BYTES, scanDirectory, scanTexts, type ScanOptions } from "../scanner/index.ts";
import { runAudit, scanSetup, type ScanFlags } from "./scan.ts";

/**
 * Vendors in the files changed since `ref`, split into those the project did not
 * use before and those it did. Only the new ones are judged. Real .env files are
 * neither read from disk nor from git.
 */
export async function diffCommand(io: Io, ref: string | undefined, flags: ScanFlags): Promise<number> {
  if (!ref) throw new CliError("Compared with what? For example: policypeek diff main");
  const format = flags.format ?? "pretty";
  if (format !== "pretty" && format !== "json") throw new CliError(`Unknown format "${format}". diff supports pretty and json`);

  const { base, files } = changedFiles(io.cwd, ref);
  const { dir, config } = scanSetup(io, undefined, flags);
  const options: ScanOptions = { ignorePaths: config.ignore_paths, customMappings: config.custom_mappings };
  const changed = new Set(files.filter(isScannable));

  const now = scanDirectory(dir, { ...options, include: (path) => changed.has(path) });
  for (const w of now.warnings) io.err(`warning: ${plain(w)}`);
  const known = new Set(now.vendors.length ? scanTexts(filesAt(dir, base, changed, MAX_CONFIG_BYTES), options).vendors.map((v) => v.domain) : []);
  // A vendor that an unchanged file already uses is not new to the project. The
  // rest of the repo is only looked at when that question comes up.
  if (now.vendors.some((v) => !known.has(v.domain))) {
    for (const v of scanDirectory(dir, { ...options, include: (path) => !changed.has(path) }).vendors) known.add(v.domain);
  }
  const added = now.vendors.filter((v) => !known.has(v.domain));
  const existing = now.vendors.filter((v) => known.has(v.domain));

  const audit = await runAudit(io, dir, config, added, flags);
  if (format === "json") {
    const report = {
      base_ref: ref,
      base_commit: base,
      changed_files: files.length,
      scanned_files: now.filesScanned,
      new_vendors: added,
      existing_vendors: existing,
      result: audit.result,
    };
    io.write(`${JSON.stringify(report, null, 2)}\n`, flags.out);
  } else {
    const paint = flags.out ? (_: unknown, t: string) => t : io.paint;
    const names = (list: DetectedVendor[]) => list.map((v) => plain(v.inferred_name)).join(", ");
    const lines = [
      "",
      `Compared with ${plain(ref)} (${base.slice(0, 7)}): ${files.length} file(s) changed, ${now.filesScanned} scanned`,
      added.length ? paint("bold", `NEW: ${added.length} AI vendor(s) introduced: ${names(added)}`) : paint("green", "No new AI vendors introduced."),
      ...(existing.length ? [paint("gray", `Already used before: ${names(existing)}`)] : []),
      "",
    ];
    io.write(lines.join("\n") + (added.length ? formatPretty(audit, paint) : ""), flags.out);
  }
  return audit.result.passed || flags["no-fail"] ? 0 : 1;
}

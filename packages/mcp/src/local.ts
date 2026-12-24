import { basename, resolve } from "node:path";
import { statSync } from "node:fs";
import { loadConfig } from "../../cli/src/config.ts";
import { CliError } from "../../cli/src/errors.ts";
import { scanDirectory } from "../../cli/src/scanner/index.ts";
import type { LocalScanner } from "./server.ts";

export const localScanner =
  (cwd: string): LocalScanner =>
  (path) => {
    const dir = resolve(cwd, path ?? ".");
    if (!statSync(dir, { throwIfNoEntry: false })?.isDirectory()) throw new CliError(`Not a directory: ${path}`);
    const config = loadConfig(dir);
    const { vendors, warnings } = scanDirectory(dir, { ignorePaths: config.ignore_paths, customMappings: config.custom_mappings });
    return { vendors, warnings, config, name: basename(dir) || "project" };
  };

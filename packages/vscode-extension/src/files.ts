import { constants } from "node:fs";
import { lstat, open, readdir } from "node:fs/promises";
import { join } from "node:path";
import { isAlwaysIgnored, isIgnored, parseIgnore, type IgnoreRule } from "../../cli/src/scanner/ignore.ts";

/**
 * The only files the live view reads. A real `.env` matches none of these, and
 * neither does `.env.local`, `.env.production` or `.dev.vars`.
 */
const NAMES =
  /^(package\.json|requirements[\w.-]*\.txt|pyproject\.toml|go\.mod|Cargo\.toml|\.env\.(example|template|sample)|wrangler\.toml|\.mcp\.json)$/;
const MCP_IN_FOLDER = /(^|\/)\.(cursor|vscode)\/mcp\.json$/;

/** For the VS Code file watcher. It only reports paths, never content. */
export const WATCH_GLOB =
  "**/{package.json,requirements*.txt,pyproject.toml,go.mod,Cargo.toml,.env.example,.env.template,.env.sample,wrangler.toml,.mcp.json,mcp.json,policypeek.json,.gitignore}";

const MAX_BYTES = 2 * 1024 * 1024;
const MAX_DIRS = 20_000;

/** `path` is relative to the workspace folder, with forward slashes. */
export function isWatchedFile(path: string): boolean {
  return NAMES.test(path.slice(path.lastIndexOf("/") + 1)) || MCP_IN_FOLDER.test(path);
}

export const inIgnoredFolder = (path: string) => path.split("/").slice(0, -1).some(isAlwaysIgnored);

/** Refuses symbolic links: `.env.example` could point at `.env`. Null when it can't be read. */
export async function readPlainFile(path: string): Promise<string | null> {
  let file;
  try {
    if (!(await lstat(path)).isFile()) return null;
    file = await open(path, constants.O_RDONLY | (constants.O_NOFOLLOW ?? 0));
    if ((await file.stat()).size > MAX_BYTES) return null;
    return await file.readFile("utf8");
  } catch {
    return null;
  } finally {
    await file?.close();
  }
}

/** Finds the watched files in a folder. Skips what .gitignore and the CLI skip, and never follows links. */
export async function findWatchedFiles(root: string, ignorePaths: string[] = []): Promise<string[]> {
  const extra = parseIgnore(ignorePaths.join("\n"));
  const found: string[] = [];
  let dirs = 0;
  const walk = async (dir: string, parentRules: IgnoreRule[]): Promise<void> => {
    if (++dirs > MAX_DIRS) return;
    let entries;
    try {
      entries = await readdir(join(root, dir), { withFileTypes: true });
    } catch {
      return;
    }
    let rules = parentRules;
    if (entries.some((e) => e.name === ".gitignore" && e.isFile())) {
      rules = [...rules, ...parseIgnore((await readPlainFile(join(root, dir, ".gitignore"))) ?? "", dir)];
    }
    for (const entry of entries) {
      const path = dir ? `${dir}/${entry.name}` : entry.name;
      if (entry.isDirectory()) {
        if (!isAlwaysIgnored(entry.name) && !isIgnored(rules, path, true) && !isIgnored(extra, path, true)) await walk(path, rules);
      } else if (entry.isFile() && isWatchedFile(path) && !isIgnored(rules, path, false) && !isIgnored(extra, path, false)) found.push(path);
    }
  };
  await walk("", []);
  return found.sort();
}

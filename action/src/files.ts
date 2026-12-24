import { existsSync, lstatSync, mkdirSync, realpathSync, writeFileSync } from "node:fs";
import { dirname, isAbsolute, relative, resolve, sep } from "node:path";
import { CliError } from "../../packages/cli/src/index.ts";

const inside = (root: string, path: string) => {
  const rel = relative(root, path);
  return rel !== ".." && !rel.startsWith(`..${sep}`) && !isAbsolute(rel);
};

/**
 * A path in the workspace, with symbolic links resolved. The files belong to the
 * pull request, so a link could point at anything else on the runner.
 */
export function workspacePath(workspace: string, path: string): string {
  const root = realpathSync(workspace);
  const full = resolve(root, path);
  if (!inside(root, full)) throw new CliError(`Path is outside the workspace: ${path}`);
  let existing = full;
  while (!existsSync(existing) && existing !== root) existing = dirname(existing);
  if (!inside(root, realpathSync(existing))) throw new CliError(`Path leads outside the workspace: ${path}`);
  return full;
}

export function writeInside(workspace: string, path: string, text: string): string {
  const full = workspacePath(workspace, path);
  // existsSync follows links, so a link to a missing file needs its own check.
  if (lstatSync(full, { throwIfNoEntry: false })?.isSymbolicLink()) throw new CliError(`Refusing to write through a symbolic link: ${path}`);
  mkdirSync(dirname(full), { recursive: true });
  writeFileSync(full, text);
  return relative(realpathSync(workspace), full).split(sep).join("/");
}

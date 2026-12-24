import { execFile } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { promisify } from "node:util";

const exec = promisify(execFile);

/**
 * Checks out the base commit in a temporary directory and hands it to `use`.
 * Null when the commit cannot be had, such as a shallow clone without credentials.
 */
export async function withBaseCheckout<T>(workspace: string, sha: string, use: (dir: string) => T): Promise<T | null> {
  if (!/^[0-9a-f]{40,64}$/.test(sha)) return null;
  // Hooks and LFS downloads are off: only small text files are read.
  const git = (...args: string[]) =>
    exec("git", ["-c", "core.hooksPath=/dev/null", "-C", workspace, ...args], {
      env: { ...process.env, GIT_LFS_SKIP_SMUDGE: "1", GIT_TERMINAL_PROMPT: "0" },
      timeout: 120_000,
    });
  const temp = mkdtempSync(join(tmpdir(), "policypeek-base-"));
  const tree = join(temp, "base");
  try {
    const present = await git("cat-file", "-e", `${sha}^{commit}`).then(() => true, () => false);
    if (!present) await git("fetch", "--quiet", "--no-tags", "--depth=1", "origin", sha);
    await git("worktree", "add", "--quiet", "--detach", tree, sha);
    return use(tree);
  } catch {
    return null;
  } finally {
    await git("worktree", "remove", "--force", tree).catch(() => {});
    rmSync(temp, { recursive: true, force: true });
  }
}

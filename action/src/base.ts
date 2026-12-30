import { execFile } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { promisify } from "node:util";

const exec = promisify(execFile);

/**
 * Settings that the workspace's own files must not decide, as in packages/cli/src/git.ts.
 * Without safe.bareRepository, git treats a folder that merely contains HEAD, objects/, refs/
 * and config as a repository, and that config can name commands to run.
 */
const SAFE_CONFIG = ["core.hooksPath=/dev/null", "core.fsmonitor=false", "safe.bareRepository=explicit"].flatMap((c) => ["-c", c]);

/**
 * Checks out the base commit in a temporary directory and hands it to `use`.
 * Null when the commit cannot be had, such as a shallow clone without credentials.
 */
export async function withBaseCheckout<T>(workspace: string, sha: string, use: (dir: string) => T): Promise<T | null> {
  if (!/^[0-9a-f]{40,64}$/.test(sha)) return null;
  // Hooks and LFS downloads are off: only small text files are read.
  const git = (...args: string[]) =>
    exec("git", [...SAFE_CONFIG, "-C", workspace, ...args], {
      // The ceiling stops git from using a repository that the workspace merely sits inside.
      env: { ...process.env, GIT_CEILING_DIRECTORIES: dirname(workspace), GIT_LFS_SKIP_SMUDGE: "1", GIT_TERMINAL_PROMPT: "0" },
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

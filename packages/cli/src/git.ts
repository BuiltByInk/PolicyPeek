import { execFileSync } from "node:child_process";
import { CliError } from "./errors.ts";
import { plain } from "./formatters/pretty.ts";

/**
 * Branches, tags, commit ids and forms like HEAD~2, @{u} or origin/main. There is
 * no shell, so the danger is a value git reads as an option (--output=file), a
 * range (a..b) or a path in a tree (ref:.env).
 */
const REF = /^[\p{L}\p{N}_@][\p{L}\p{N}_./@{}^~+#=,%-]{0,249}$/u;

export function checkRef(ref: string): string {
  if (!REF.test(ref) || ref.includes("..")) {
    throw new CliError(`Not a branch, tag or commit: "${plain(ref.slice(0, 80))}". For example: policypeek diff main`);
  }
  return ref;
}

/**
 * Settings that a repo's own files must not decide. Without safe.bareRepository, git
 * treats a folder that merely contains HEAD, objects/, refs/ and config as a repository.
 * Such a folder can be committed to any project, and its config can name commands to run.
 */
const SAFE_CONFIG = ["core.hooksPath=/dev/null", "core.fsmonitor=false", "safe.bareRepository=explicit"].flatMap((c) => ["-c", c]);

const BATCH_BYTES = 32 * 1024 * 1024;

function git(cwd: string, args: string[], input?: string): Buffer {
  return execFileSync("git", [...SAFE_CONFIG, ...args], {
    cwd,
    input: input ?? "",
    shell: false,
    // Git's own messages can quote file names and contents, so they are dropped.
    stdio: ["pipe", "pipe", "ignore"],
    maxBuffer: 256 * 1024 * 1024,
    // A partial clone must not start downloading, and nothing may prompt.
    env: { ...process.env, GIT_TERMINAL_PROMPT: "0", GIT_NO_LAZY_FETCH: "1", GIT_OPTIONAL_LOCKS: "0" },
  });
}
const nulList = (out: Buffer) => out.toString("utf8").split("\0").filter(Boolean);

export interface ChangedFiles {
  /** The commit compared against: where this branch left `ref`. */
  base: string;
  /** Changed, added, deleted or untracked, relative to `dir`, with "/" separators. */
  files: string[];
}

/** File names only. No file is opened here. */
export function changedFiles(dir: string, ref: string): ChangedFiles {
  checkRef(ref);
  try {
    git(dir, ["rev-parse", "--git-dir"]);
  } catch {
    throw new CliError("diff needs git, and a directory inside a git repository");
  }
  let commit: string;
  try {
    commit = git(dir, ["rev-parse", "--verify", "--quiet", `${ref}^{commit}`]).toString("utf8").trim();
  } catch {
    commit = "";
  }
  if (!/^[0-9a-f]{40,64}$/.test(commit)) {
    throw new CliError(`No commit found for "${plain(ref)}". Fetch it first, or try origin/${plain(ref)}. In GitHub Actions, give actions/checkout fetch-depth: 0.`);
  }
  let base = commit;
  try {
    base = git(dir, ["merge-base", commit, "HEAD"]).toString("utf8").trim() || commit;
  } catch {
    // No shared history, such as a shallow clone. Compare with the commit itself.
  }
  try {
    const tracked = git(dir, ["diff", "--name-only", "-z", "--no-renames", "--no-ext-diff", "--no-textconv", "--relative", base, "--"]);
    const untracked = git(dir, ["ls-files", "--others", "--exclude-standard", "-z"]);
    return { base, files: [...new Set([...nulList(tracked), ...nulList(untracked)])].sort() };
  } catch {
    throw new CliError(`Could not compare with "${plain(ref)}"`);
  }
}

/** The contents that `files` had in `commit`. Files that did not exist there are left out. */
export function* filesAt(dir: string, commit: string, files: ReadonlySet<string>, maxBytes: number): Generator<{ path: string; text: string }> {
  let batch: { path: string; oid: string }[] = [];
  let bytes = 0;
  try {
    for (const row of nulList(git(dir, ["ls-tree", "-r", "-l", "-z", commit]))) {
      // Regular files only: "100644 blob <oid>    <size>\t<path>"
      const m = /^100\d{3} blob ([0-9a-f]{40,64}) +(\d+)\t([^]+)$/.exec(row);
      if (!m || !files.has(m[3]!) || Number(m[2]) > maxBytes) continue;
      batch.push({ path: m[3]!, oid: m[1]! });
      bytes += Number(m[2]);
      if (bytes > BATCH_BYTES) {
        yield* readBlobs(dir, batch);
        batch = [];
        bytes = 0;
      }
    }
    yield* readBlobs(dir, batch);
  } catch {
    throw new CliError("Could not read the base version of the changed files. Fetch the full history first.");
  }
}

function* readBlobs(dir: string, batch: { path: string; oid: string }[]): Generator<{ path: string; text: string }> {
  if (!batch.length) return;
  const out = git(dir, ["cat-file", "--batch"], batch.map((b) => `${b.oid}\n`).join(""));
  let at = 0;
  for (const { path } of batch) {
    // "<oid> blob <size>\n<content>\n"
    const eol = out.indexOf(10, at);
    const size = Number(/ blob (\d+)$/.exec(out.toString("utf8", at, eol))?.[1] ?? NaN);
    if (!Number.isInteger(size)) throw new Error("unexpected cat-file output");
    yield { path, text: out.toString("utf8", eol + 1, eol + 1 + size) };
    at = eol + 1 + size + 1;
  }
}

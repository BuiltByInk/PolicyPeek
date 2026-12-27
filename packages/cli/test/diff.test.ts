import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { appendFileSync, existsSync, mkdirSync, readdirSync, renameSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { describe, it, type TestContext } from "node:test";
import { changedFiles, checkRef, filesAt } from "../src/git.ts";
import { isScannable } from "../src/scanner/index.ts";
import { run, SECRET, tempRepo } from "./helpers.ts";

const git = (dir: string, ...args: string[]) =>
  execFileSync("git", ["-c", "user.name=t", "-c", "user.email=t@example.com", "-c", "commit.gpgsign=false", ...args], { cwd: dir, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
const commit = (dir: string) => {
  git(dir, "add", "-A", "-f");
  git(dir, "commit", "-qm", "c", "--allow-empty");
};
const put = (dir: string, path: string, text: string) => {
  mkdirSync(dirname(join(dir, path)), { recursive: true });
  writeFileSync(join(dir, path), text);
};
const deps = (...names: string[]) => JSON.stringify({ dependencies: Object.fromEntries(names.map((n) => [n, "1"])) });

/** main has `files`. The checked-out branch starts there. */
function gitRepo(t: TestContext, files: Record<string, string>): string {
  const dir = tempRepo(t, files);
  git(dir, "init", "-q", "-b", "main");
  commit(dir);
  git(dir, "checkout", "-qb", "feature");
  return dir;
}
async function diff(dir: string, ref = "main", ...argv: string[]) {
  const r = await run(dir, ["diff", ref, "--offline", "--format", "json", ...argv]);
  assert.notEqual(r.code, 2, r.err);
  const json = JSON.parse(r.out);
  const names = (list: { domain: string }[]) => list.map((v) => v.domain);
  return { ...r, json, added: names(json.new_vendors), existing: names(json.existing_vendors) };
}

describe("diff", () => {
  it("tells new vendors from ones already in the changed file", async (t) => {
    const dir = gitRepo(t, { "package.json": deps("openai"), "other/requirements.txt": "anthropic\n" });
    put(dir, "package.json", deps("openai", "cohere-ai"));
    commit(dir);
    const r = await diff(dir);
    assert.deepEqual([r.added, r.existing], [["cohere.com"], ["openai.com"]]);
    assert.deepEqual([r.json.changed_files, r.json.scanned_files], [1, 1]);
    assert.match((await run(dir, ["diff", "main", "--offline"])).out, /NEW: 1 AI vendor\(s\) introduced: Cohere/);
  });

  it("does not call a vendor new when an unchanged file uses it, or when a file moved", async (t) => {
    const dir = gitRepo(t, { "a/requirements.txt": "anthropic\n", "old/package.json": deps("openai") });
    put(dir, "b/requirements.txt", "anthropic\n");
    git(dir, "mv", "old", "new");
    commit(dir);
    const r = await diff(dir);
    assert.deepEqual([r.added, r.existing], [[], ["claude.com", "openai.com"]]);
    assert.match((await run(dir, ["diff", "main", "--offline"])).out, /No new AI vendors/);
  });

  it("sees uncommitted and untracked files, but not ignored ones", async (t) => {
    const dir = gitRepo(t, { "package.json": deps(), ".gitignore": "tmp/\n" });
    put(dir, "package.json", deps("openai"));
    put(dir, "new/requirements.txt", "anthropic\n");
    put(dir, "tmp/requirements.txt", "cohere\n");
    assert.deepEqual((await diff(dir)).added, ["claude.com", "openai.com"]);
  });

  it("compares with where the branch started, not with later work on main", async (t) => {
    const dir = gitRepo(t, { "package.json": deps(), "requirements.txt": "anthropic\n" });
    git(dir, "checkout", "-q", "main");
    put(dir, "requirements.txt", "flask\n");
    commit(dir);
    git(dir, "checkout", "-q", "feature");
    put(dir, "package.json", deps("openai"));
    commit(dir);
    const r = await diff(dir);
    assert.deepEqual([r.added, r.json.changed_files], [["openai.com"], 1]);
  });

  it("works from a subdirectory, and accepts tags, commits and HEAD~1", async (t) => {
    const dir = gitRepo(t, { "app/package.json": deps(), "x.txt": "" });
    git(dir, "tag", "v1.0");
    put(dir, "app/package.json", deps("openai"));
    put(dir, "requirements.txt", "anthropic\n");
    commit(dir);
    assert.deepEqual((await diff(join(dir, "app"))).added, ["openai.com"]);
    for (const ref of ["v1.0", "HEAD~1", "main^{commit}", git(dir, "rev-parse", "main").trim()]) assert.equal((await diff(dir, ref)).added.length, 2, ref);
  });

  it("fails only for a new vendor that breaks the policy", async (t) => {
    const dir = gitRepo(t, { "package.json": deps("deepl-node") });
    put(dir, "package.json", `${deps("deepl-node")}\n`);
    assert.equal((await run(dir, ["scan", "--offline"])).code, 1);
    assert.equal((await diff(dir)).code, 0);
    put(dir, "requirements.txt", "stability-sdk\n");
    put(dir, ".mcp.json", `{"mcpServers":{"x":{"url":"https://mcp.unrated.example/sse"}}}`);
    assert.equal((await diff(dir, "main", "--preset", "enterprise-audit")).code, 1);
    assert.equal((await diff(dir, "main", "--preset", "enterprise-audit", "--no-fail")).code, 0);
  });

  it("sends the API only the new vendors", async (t) => {
    const dir = gitRepo(t, { "package.json": deps("openai") });
    put(dir, "package.json", deps("openai", "cohere-ai"));
    const bodies: unknown[] = [];
    await run(dir, ["diff", "main"], { api: (_, init) => (bodies.push(JSON.parse(String(init.body))), { body: { result: { evaluations: [], unknown_domains: [] }, catalog_snapshot_date: null } }) });
    assert.deepEqual(bodies, [{ domains: ["cohere.com"], context: "api_sdk" }]);
  });

  it("explains a missing repo, ref or argument", async (t) => {
    const plainDir = tempRepo(t, {});
    assert.match((await run(plainDir, ["diff", "main"])).err, /git repository/);
    const dir = gitRepo(t, {});
    assert.match((await run(dir, ["diff", "nope"])).err, /No commit found/);
    assert.equal((await run(dir, ["diff"])).code, 2);
    assert.equal((await run(dir, ["diff", "main", "--format", "sarif"])).code, 2);
  });
});

describe("diff security", () => {
  it("never lets a base ref run a command, act as a git option or name a file", async (t) => {
    const dir = gitRepo(t, { "package.json": deps("openai"), ".env": `A=${SECRET}\n` });
    const before = readdirSync(dir).sort();
    const bad = [
      "--output=pwned", "-o", "-", "--help", "--upload-pack=touch pwned", "main;touch pwned", "main && touch pwned", "main|touch pwned", "$(touch pwned)", "`touch pwned`",
      "main\ntouch pwned", "main\0x", "main --output=pwned", "main..HEAD", "main...HEAD", "main:.env", ":/c", ":.env", "main'", 'main"', "main>pwned", "main*", "C:\\x", "", " ", "a".repeat(300),
    ];
    for (const ref of bad) {
      assert.throws(() => checkRef(ref), /Not a branch/, JSON.stringify(ref));
      const r = await run(dir, ["diff", "--offline", "--", ref]);
      assert.equal(r.code, 2, JSON.stringify(ref));
      assert.ok(!(r.out + r.err).includes(SECRET));
      assert.doesNotMatch(r.err, /[\0\u001b]/);
    }
    assert.deepEqual(readdirSync(dir).sort(), before);
    for (const ok of ["main", "origin/main", "feature/x-1", "v1.2.3", "HEAD~2", "HEAD^", "HEAD@{1}", "@{u}", "@", "fix/#12", "größe"]) assert.equal(checkRef(ok), ok);
  });

  it("copes with hostile file names", { skip: process.platform === "win32" }, async (t) => {
    const dir = gitRepo(t, { "x.txt": "" });
    for (const d of ["$(touch pwned)", "--output=pwned", "a\nb", 'q"uo`te', "; touch pwned"]) put(dir, `${d}/package.json`, deps("openai"));
    commit(dir);
    const before = readdirSync(dir).sort();
    const r = await diff(dir);
    assert.deepEqual([r.added, r.json.new_vendors[0].sources.length], [["openai.com"], 5]);
    // The same names again, this time as the base version.
    git(dir, "tag", "v2");
    for (const d of ["a\nb", "$(touch pwned)"]) put(dir, `${d}/package.json`, deps("openai", "cohere-ai"));
    const again = await diff(dir, "v2");
    assert.deepEqual([again.added, again.existing], [["cohere.com"], ["openai.com"]]);
    assert.deepEqual(readdirSync(dir).sort(), before);
  });

  it("never opens a real .env, on disk or in git, and prints no values", async (t) => {
    const env = `ELEVENLABS_API_KEY=${SECRET}\n`;
    const names = [".env", ".env.local", ".env.production", "app/.env", ".envrc", ".env.dockerfile", ".env-prod.tf", ".ENV"];
    const dir = gitRepo(t, { ...Object.fromEntries(names.map((n) => [n, `REPLIT_TOKEN=${SECRET}\n`])), "package.json": deps() });
    for (const n of names) put(dir, n, env);
    put(dir, ".env.example", `OPENAI_API_KEY=${SECRET}\nPRIVATE_NAME=${SECRET}\n`);
    for (const n of names) assert.equal(isScannable(n), false, n);
    for (const format of ["json", "pretty"]) {
      const r = await run(dir, ["diff", "main", "--offline", "--format", format]);
      assert.equal(r.code, 0, r.err);
      for (const s of [SECRET, "PRIVATE_NAME", "ELEVENLABS", ...names.slice(1)]) assert.ok(!(r.out + r.err).includes(s), `${format} leaks ${s}`);
    }
    const r = await diff(dir);
    assert.deepEqual([r.added, r.json.scanned_files], [["openai.com"], 1]);
  });

  it("does not follow a symbolic link out of the repo", { skip: process.platform === "win32" }, async (t) => {
    const outside = tempRepo(t, { "package.json": deps("openai") });
    const dir = gitRepo(t, { "x.txt": "" });
    symlinkSync(join(outside, "package.json"), join(dir, "package.json"));
    commit(dir);
    assert.deepEqual((await diff(dir)).added, []);
    git(dir, "tag", "linked");
    rmSync(join(dir, "package.json"));
    const { files } = changedFiles(dir, "linked");
    assert.deepEqual([files, [...filesAt(dir, "linked", new Set(files), 1e6)]], [["package.json"], []]);
  });

  it("runs no hook, external diff or textconv from the repo's git config", { skip: process.platform === "win32" }, async (t) => {
    const dir = gitRepo(t, { "package.json": deps(), ".gitattributes": "*.json diff=evil\n" });
    for (const key of ["diff.external", "diff.evil.command", "diff.evil.textconv", "core.fsmonitor"]) git(dir, "config", key, `touch ${dir}/pwned;`);
    appendFileSync(join(dir, "package.json"), "\n");
    rmSync(join(dir, "pwned"), { force: true });
    await diff(dir);
    assert.ok(!readdirSync(dir).includes("pwned"));
  });
});

describe("diff in a folder that is itself a planted bare repository", () => {
  it("doesn't run the commands named in that folder's config", async (t) => {
    // The files of a bare repository are ordinary files, so any project can contain them.
    const outer = gitRepo(t, { "package.json": deps("openai") });
    const dir = join(outer, "examples");
    mkdirSync(dir);
    git(dir, "init", "-q", "-b", "main", ".");
    put(dir, "package.json", deps());
    put(dir, ".gitattributes", "* filter=x\n");
    commit(dir);
    for (const name of readdirSync(join(dir, ".git"))) renameSync(join(dir, ".git", name), join(dir, name));
    rmSync(join(dir, ".git"), { recursive: true });
    const marker = join(outer, "command-was-run");
    appendFileSync(join(dir, "config"), `[core]\n\tworktree = .\n[filter "x"]\n\tclean = "touch '${marker}'; cat"\n`);
    put(dir, "package.json", deps("cohere-ai"));

    // Proof that the trap works: plain git falls for it.
    git(dir, "diff", "--name-only", "main", "--");
    assert.equal(existsSync(marker), true);
    rmSync(marker);

    const r = await run(dir, ["diff", "main", "--offline"]);
    assert.equal(existsSync(marker), false);
    assert.equal(r.code, 2);
    assert.match(r.err, /needs git/);
  });

  it("still works in a worktree of a bare repository, which is a normal setup", async (t) => {
    const source = gitRepo(t, { "package.json": deps() });
    const home = tempRepo(t, {});
    git(home, "clone", "-q", "--bare", source, "project.git");
    git(join(home, "project.git"), "worktree", "add", "-q", "-b", "work", join(home, "work"), "main");
    put(join(home, "work"), "package.json", deps("openai"));
    assert.deepEqual((await diff(join(home, "work"))).added, ["openai.com"]);
  });
});

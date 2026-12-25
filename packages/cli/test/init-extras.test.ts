import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { chmodSync, existsSync, mkdirSync, readdirSync, readFileSync, symlinkSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { describe, it } from "node:test";
import { AGENT_RULES, BLOCK_END, BLOCK_START, PRE_COMMIT, RULES_FILE, upsertBlock } from "../src/commands/initExtras.ts";
import { run, SECRET, tempRepo } from "./helpers.ts";

describe("init --agent-rules", () => {
  it("writes one file, the same every time, with nothing from the repo in it", async (t) => {
    const dir = tempRepo(t);
    const before = readdirSync(dir);
    const first = await run(dir, ["init", "--agent-rules"]);
    assert.equal(first.code, 0, first.err);
    assert.equal(readFileSync(join(dir, RULES_FILE), "utf8"), AGENT_RULES);
    assert.deepEqual(readdirSync(dir).sort(), [...before, RULES_FILE].sort());
    const again = await run(dir, ["init", "--agent-rules"]);
    assert.match(again.out, /up to date/);
    assert.equal(readFileSync(join(dir, RULES_FILE), "utf8"), AGENT_RULES);
    assert.ok(!(first.out + first.err + AGENT_RULES).includes(SECRET));
    assert.equal(first.requests.length, 0);
  });

  it("covers SDKs, API keys, MCP servers and policypeek.json", () => {
    for (const s of ["AI SDK", "API key", "MCP server", "policypeek.json", "allow_domains", "deny_domains", "policypeek lookup", "policypeek diff HEAD"]) assert.ok(AGENT_RULES.includes(s), s);
  });

  it("adds a block to CLAUDE.md and .cursorrules and keeps the rest", async (t) => {
    for (const [target, file] of [["claude", "CLAUDE.md"], ["cursor", ".cursorrules"]] as const) {
      const mine = "# Mine\n\nkeep this";
      const dir = tempRepo(t, { [file]: mine, "policypeek.json": `{"version":"1"}` });
      assert.equal((await run(dir, ["init", "--agent-rules", "--target", target])).code, 0);
      const once = readFileSync(join(dir, file), "utf8");
      assert.equal(once, `${mine}\n\n${AGENT_RULES}`);
      await run(dir, ["init", "--agent-rules", "--target", target]);
      assert.equal(readFileSync(join(dir, file), "utf8"), once);
      assert.equal(readFileSync(join(dir, "policypeek.json"), "utf8"), `{"version":"1"}`);
      assert.ok(!existsSync(join(dir, RULES_FILE)));
    }
  });

  it("creates the target when it is missing", async (t) => {
    const dir = tempRepo(t, {});
    assert.equal((await run(dir, ["init", "--agent-rules", "--target", "claude"])).code, 0);
    assert.equal(readFileSync(join(dir, "CLAUDE.md"), "utf8"), AGENT_RULES);
  });

  it("replaces only its own block, and keeps line endings and a byte order mark", () => {
    assert.equal(upsertBlock(`a  \n${BLOCK_START}\nold $& $1\n${BLOCK_END}\n\tb`), `a  \n${AGENT_RULES.trimEnd()}\n\tb`);
    const crlf = upsertBlock("\ufeffa\r\nb\r\n")!;
    assert.ok(crlf.startsWith("\ufeffa\r\nb\r\n\r\n"));
    assert.ok(!/[^\r]\n/.test(crlf));
    assert.equal(upsertBlock(crlf), crlf);
  });

  it("writes nothing when the markers are damaged", async (t) => {
    for (const text of [BLOCK_START, BLOCK_END, `${BLOCK_END}\n${BLOCK_START}`, `${BLOCK_START}${BLOCK_START}${BLOCK_END}`, `${AGENT_RULES}${AGENT_RULES}`]) {
      const dir = tempRepo(t, { "CLAUDE.md": text });
      const r = await run(dir, ["init", "--agent-rules", "--target", "claude"]);
      assert.deepEqual([r.code, readFileSync(join(dir, "CLAUDE.md"), "utf8")], [2, text]);
    }
  });

  it("does not write through a link that leaves the project", async (t) => {
    const outside = tempRepo(t, { "victim.md": SECRET });
    const dir = tempRepo(t, {});
    symlinkSync(join(outside, "victim.md"), join(dir, "CLAUDE.md"));
    symlinkSync(join(outside, "new.md"), join(dir, ".cursorrules"));
    symlinkSync(outside, join(dir, RULES_FILE));
    for (const args of [["--target", "claude"], ["--target", "cursor"], []]) {
      const r = await run(dir, ["init", "--agent-rules", ...args]);
      assert.equal(r.code, 2);
      assert.ok(!(r.out + r.err).includes(SECRET) && !r.err.includes(outside));
    }
    assert.equal(readFileSync(join(outside, "victim.md"), "utf8"), SECRET);
    assert.deepEqual(readdirSync(outside), ["victim.md"]);
  });

  it("follows a link that stays in the project", async (t) => {
    const dir = tempRepo(t, { "AGENTS.md": "# Agents\n" });
    symlinkSync("AGENTS.md", join(dir, "CLAUDE.md"));
    assert.equal((await run(dir, ["init", "--agent-rules", "--target", "claude"])).code, 0);
    assert.equal(readFileSync(join(dir, "AGENTS.md"), "utf8"), `# Agents\n\n${AGENT_RULES}`);
  });

  it("refuses a directory, text that is not UTF-8, and options that do not fit", async (t) => {
    const dir = tempRepo(t, {});
    mkdirSync(join(dir, "CLAUDE.md"));
    const latin1 = Buffer.from([0x63, 0x61, 0x66, 0xe9]);
    writeFileSync(join(dir, ".cursorrules"), latin1);
    for (const args of [
      ["--agent-rules", "--target", "claude"],
      ["--agent-rules", "--target", "cursor"],
      ["--agent-rules", "--target", "../../etc/passwd"],
      ["--agent-rules", "--target", "constructor"],
      ["--agent-rules", "--target", ""],
      ["--target", "claude"],
      ["--target", "", "--yes"],
      ["--agent-rules", "--force"],
      ["--pre-commit", "--preset", "strict-gdpr"],
      ["--agent-rules", "missing"],
    ]) assert.equal((await run(dir, ["init", ...args])).code, 2, args.join(" "));
    assert.deepEqual(readFileSync(join(dir, ".cursorrules")), latin1);
    assert.deepEqual(readdirSync(dir).sort(), [".cursorrules", "CLAUDE.md"]);
  });
});

describe("init --pre-commit", () => {
  it("prints both snippets and writes nothing", async (t) => {
    const dir = tempRepo(t);
    const before = readdirSync(dir);
    const r = await run(dir, ["init", "--pre-commit"]);
    assert.deepEqual([r.code, r.out, r.err], [0, PRE_COMMIT, ""]);
    assert.deepEqual(readdirSync(dir), before);
    assert.equal(r.out.split("policypeek diff HEAD").length - 1, 2);
  });

  it("gives a hook that blocks a commit adding a failing vendor", (t) => {
    const dir = tempRepo(t, { "package.json": "{}" });
    const bin = tempRepo(t, {});
    // Stands in for `npx --yes policypeek`, so the test needs no network.
    writeFileSync(join(bin, "npx"), `#!/bin/sh\nshift 2\nexec "${process.execPath}" "${join(import.meta.dirname, "../src/cli.ts")}" "$@"\n`);
    chmodSync(join(bin, "npx"), 0o755);
    const env = { PATH: `${bin}:${process.env.PATH}`, HOME: bin, GIT_CONFIG_NOSYSTEM: "1" };
    const git = (...args: string[]) => spawnSync("git", ["-c", "user.name=t", "-c", "user.email=t@example.com", "-c", "commit.gpgsign=false", ...args], { cwd: dir, env, encoding: "utf8" });
    execFileSync("git", ["init", "-q"], { cwd: dir, env });
    const hook = join(dir, ".git/hooks/pre-commit");
    mkdirSync(join(dir, ".git/hooks"), { recursive: true });
    writeFileSync(hook, PRE_COMMIT.slice(PRE_COMMIT.indexOf("#!/bin/sh")));
    chmodSync(hook, 0o755);
    const commit = (json: string) => {
      writeFileSync(join(dir, "package.json"), json);
      git("add", "-A");
      return git("commit", "-m", "x");
    };
    assert.equal(commit("{}").status, 0, "first commit");
    assert.equal(commit(`{"dependencies":{"openai":"1"}}`).status, 0, "passing vendor");
    const blocked = commit(`{"dependencies":{"openai":"1","deepl-node":"1"}}`);
    assert.notEqual(blocked.status, 0);
    assert.match(blocked.stdout + blocked.stderr, /DeepL/);
  });
});

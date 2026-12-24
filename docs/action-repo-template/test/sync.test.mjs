// Builds the standalone repo in a temporary folder and runs the action from there, as GitHub would.
// Run: node --test docs/action-repo-template/test/*.test.mjs
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { appendFileSync, cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { test } from "node:test";
import { FILES, moduleSpecifiers, names, sync, validateRepo } from "../sync-from-monorepo.mjs";

const MONOREPO = resolve(import.meta.dirname, "../../..");
const SCRIPT = join(import.meta.dirname, "../sync-from-monorepo.mjs");
const text = (...p) => readFileSync(join(...p), "utf8");
const edit = (path, from, to) => {
  const before = text(path);
  assert.ok(before.includes(from), `${path} has no ${from}`);
  writeFileSync(path, before.replace(from, to));
};
function temp(t) {
  const dir = mkdtempSync(join(tmpdir(), "policypeek-kit-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  return dir;
}
function standalone(t) {
  const dir = join(temp(t), "policypeek-action");
  sync(dir);
  return dir;
}
/** Only the files the sync reads, so a test can break one. */
function fakeMonorepo(t) {
  const dir = join(temp(t), "mono");
  for (const f of [...Object.values(FILES), "action/action.yml", "LICENSE"]) cpSync(join(MONOREPO, f), join(dir, f));
  return dir;
}

/** Runs dist/index.js with the defaults from action.yml, on a pull request that adds `files`. */
function runAction(t, repo, files, inputs = {}) {
  const dir = temp(t);
  const ws = join(dir, "ws");
  mkdirSync(ws);
  const git = (...args) => execFileSync("git", ["-c", "user.name=t", "-c", "user.email=t@example.com", "-c", "commit.gpgsign=false", "-C", ws, ...args], { encoding: "utf8" }).trim();
  git("init", "-q");
  writeFileSync(join(ws, "README.md"), "x");
  git("add", "-A");
  git("commit", "-qm", "base");
  const sha = git("rev-parse", "HEAD");
  for (const [path, body] of Object.entries(files)) {
    mkdirSync(dirname(join(ws, path)), { recursive: true });
    writeFileSync(join(ws, path), body);
  }
  const event = join(dir, "event.json");
  writeFileSync(event, JSON.stringify({ pull_request: { number: 7, base: { sha }, head: { sha } } }));

  const yml = text(repo, "action.yml");
  const defaults = Object.fromEntries(names(yml, "inputs").map((n) => {
    const raw = yml.match(new RegExp(`^ {2}${n}:\\n(?: {4}.*\\n)*? {4}default: (.*)$`, "m"))[1];
    return [n, raw.replace(/^"(.*)"$/, "$1")];
  }));
  // No comment and no server: this test must not use the network.
  const all = { ...defaults, "github-token": "", "comment-on-pr": "false", offline: "true", ...inputs };
  const env = { PATH: process.env.PATH, GITHUB_WORKSPACE: ws, GITHUB_REPOSITORY: "acme/app", GITHUB_EVENT_PATH: event, GITHUB_OUTPUT: join(dir, "output"), GITHUB_STEP_SUMMARY: join(dir, "summary") };
  for (const [k, v] of Object.entries(all)) env[`INPUT_${k.toUpperCase()}`] = v;
  const main = yml.match(/^ {2}main: (.*)$/m)[1];
  const r = spawnSync(process.execPath, [join(repo, main)], { cwd: ws, env, encoding: "utf8" });
  const raw = existsSync(env.GITHUB_OUTPUT) ? text(env.GITHUB_OUTPUT) : "";
  const outputs = Object.fromEntries([...raw.matchAll(/^(\S+)<<(\S+)\n([\s\S]*?)\n\2$/gm)].map((m) => [m[1], m[3]]));
  return { ws, code: r.status, log: r.stdout + r.stderr, outputs, summary: existsSync(env.GITHUB_STEP_SUMMARY) ? text(env.GITHUB_STEP_SUMMARY) : "" };
}
const deps = (...list) => ({ "package.json": JSON.stringify({ dependencies: Object.fromEntries(list.map((d) => [d, "1"])) }) });

test("the command fills an empty folder with exactly the published files", (t) => {
  const dir = join(temp(t), "new/policypeek-action");
  const r = spawnSync(process.execPath, [SCRIPT, dir], { encoding: "utf8" });
  assert.equal(r.status, 0, r.stderr);
  const found = readdirSync(dir, { recursive: true, withFileTypes: true }).filter((e) => e.isFile()).map((e) => join(e.parentPath, e.name).slice(dir.length + 1)).sort();
  assert.deepEqual(found, Object.keys(FILES).sort());
  assert.deepEqual(validateRepo(dir), []);
  assert.equal(text(dir, "dist/index.js"), text(MONOREPO, "action/dist/index.js"));
  assert.equal(spawnSync(process.execPath, [SCRIPT]).status, 2);
});

test("a second sync updates the files and leaves the rest of the checkout alone", (t) => {
  const dir = standalone(t);
  mkdirSync(join(dir, ".git"));
  writeFileSync(join(dir, ".git/HEAD"), "ref: refs/heads/main\n");
  writeFileSync(join(dir, "dist/index.js"), "old");
  sync(dir);
  assert.equal(text(dir, ".git/HEAD"), "ref: refs/heads/main\n");
  assert.equal(text(dir, "dist/index.js"), text(MONOREPO, "action/dist/index.js"));
});

test("the bundle imports only Node built-ins", (t) => {
  const specs = moduleSpecifiers(text(standalone(t), "dist/index.js"));
  assert.ok(specs.length > 3);
  assert.deepEqual(specs.filter((s) => !s.startsWith("node:")), []);
});

test("the action runs from the standalone repo with startup-default and writes SARIF", (t) => {
  const a = runAction(t, standalone(t), deps("openai"));
  assert.ok(a.code === 0 || a.code === 1, a.log);
  assert.equal(a.outputs["vendor-count"], "1");
  assert.equal(a.outputs["new-vendors-json"], '["openai.com"]');
  assert.match(a.summary, /Policy `startup-default`/);
  const sarif = JSON.parse(text(a.ws, a.outputs["sarif-path"]));
  assert.equal(sarif.version, "2.1.0");
  assert.equal(sarif.runs[0].tool.driver.name, "PolicyPeek");
  assert.equal(JSON.parse(text(a.ws, a.outputs["pbom-path"])).payload.vendors.length, 1);
  assert.deepEqual(Object.keys(a.outputs).sort(), names(text(MONOREPO, FILES["action.yml"]), "outputs").sort());
});

test("the README's policypeek.json works, and its deny list fails the check", (t) => {
  const repo = standalone(t);
  const config = text(repo, "README.md").match(/```json\n([\s\S]*?)```/)[1].replace("blocked-vendor.example", "deepseek.com");
  const files = { "policypeek.json": config, ".env.example": "DEEPSEEK_API_KEY=\n" };
  const a = runAction(t, repo, files);
  assert.equal(a.code, 1, a.log);
  assert.match(a.summary, /Policy `custom`/);
  const results = JSON.parse(text(a.ws, a.outputs["sarif-path"])).runs[0].results;
  assert.ok(results.some((r) => r.ruleId === "policypeek/deny-domain/deepseek.com" && r.level === "error"));
  assert.equal(runAction(t, repo, files, { "fail-on-violation": "false" }).code, 0);
});

test("the README matches action.yml", () => {
  const yml = text(MONOREPO, FILES["action.yml"]);
  const readme = text(MONOREPO, FILES["README.md"]);
  const table = (title) => [...readme.split(`## ${title}\n`)[1].split("\n## ")[0].matchAll(/^\| `([\w-]+)`/gm)].map((m) => m[1]);
  assert.deepEqual(table("Inputs"), names(yml, "inputs"));
  assert.deepEqual(table("Outputs"), names(yml, "outputs"));
  assert.ok(!readme.includes("PolicyPeek/action@"));
  const steps = [...readme.matchAll(/uses: BuiltByInk\/policypeek-action@(\S+)\n(?: {8}id: .*\n)? {8}with:\n((?: {10}.*\n)+)/g)];
  assert.equal(steps.length, readme.split("uses: BuiltByInk/policypeek-action@").length - 1);
  for (const [, ref, block] of steps) {
    assert.equal(ref, "v1");
    for (const [, input] of block.matchAll(/^ {10}([\w-]+):/gm)) assert.ok(names(yml, "inputs").includes(input), input);
  }
});

test("validation reports what would break the standalone repo", (t) => {
  const cases = [
    ["action.yml", "using: node24", "using: node22", /does not support "using: node22"/],
    ["action.yml", "color: green", "color: pink", /branding color/],
    ["package.json", '"type": "module"', '"type": "commonjs"', /"type": "module"/],
    ["README.md", "[MIT licence](LICENSE)", "[MIT licence](../LICENSE)", /broken link: \.\.\/LICENSE/],
  ];
  for (const [file, from, to, expected] of cases) {
    const dir = standalone(t);
    edit(join(dir, file), from, to);
    assert.match(validateRepo(dir).join("\n"), expected);
  }
  const lines = {
    'import x from "../../packages/core/src/index.ts";': /broken relative import: \.\.\/\.\.\/packages/,
    'import {\n  a,\n  b\n} from "./chunk.js";': /broken relative import: \.\/chunk\.js/,
    'const y = await import("./lazy.js");': /broken relative import: \.\/lazy\.js/,
    'new URL("./data.json", import.meta.url);': /broken relative import: \.\/data\.json/,
    'import yaml from "yaml";': /imports the package "yaml"/,
  };
  for (const [line, expected] of Object.entries(lines)) {
    const dir = standalone(t);
    appendFileSync(join(dir, "dist/index.js"), `\n${line}\n`);
    assert.match(validateRepo(dir).join("\n"), expected);
  }
  const dir = standalone(t);
  rmSync(join(dir, "dist"), { recursive: true });
  assert.deepEqual(validateRepo(dir), ["Missing dist/index.js"]);
});

test("the sync refuses a changed action.yml, a missing bundle and a target in the monorepo", (t) => {
  const out = join(temp(t), "out");
  const drifted = fakeMonorepo(t);
  edit(join(drifted, "action/action.yml"), "outputs:", "  extra:\n    description: New input\noutputs:");
  assert.throws(() => sync(out, drifted), /differs from action\/action\.yml/);
  const unbuilt = fakeMonorepo(t);
  rmSync(join(unbuilt, "action/dist"), { recursive: true });
  assert.throws(() => sync(out, unbuilt), /Not found in the monorepo: action\/dist\/index\.js/);
  const mono = fakeMonorepo(t);
  assert.throws(() => sync(join(mono, "standalone"), mono), /outside the monorepo/);
  assert.ok(!existsSync(out) && !existsSync(join(mono, "standalone")));
});

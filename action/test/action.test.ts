import assert from "node:assert/strict";
import { execFile, execFileSync } from "node:child_process";
import { appendFileSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, renameSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { describe, it, type TestContext } from "node:test";
import { MARKER } from "../src/github.ts";
import { run } from "../src/main.ts";

const SECRET = "super-secret-123";
const BASE = { "package.json": `{\n "dependencies": {\n  "@notionhq/client": "1"\n }\n}`, "README.md": "x" };
const HEAD = {
  "package.json": `{\n "dependencies": {\n  "@notionhq/client": "1",\n  "openai": "4"\n }\n}`,
  ".env": `MISTRAL_API_KEY=${SECRET}\n`,
  ".env.example": `ELEVENLABS_API_KEY=${SECRET}\nPRIVATE_NAME=${SECRET}\n`,
  ".mcp.json": `{"mcpServers":{"x":{"url":"https://mcp.unrated.example/${SECRET}","headers":{"Authorization":"${SECRET}"}}}}`,
};
const git = (cwd: string, ...args: string[]) => execFileSync("git", ["-c", "user.name=t", "-c", "user.email=t@example.com", "-c", "commit.gpgsign=false", "-C", cwd, ...args], { encoding: "utf8" }).trim();

function write(dir: string, files: Record<string, string>) {
  for (const [path, text] of Object.entries(files)) {
    mkdirSync(dirname(join(dir, path)), { recursive: true });
    writeFileSync(join(dir, path), text);
  }
}
/** A repo with a base commit and, on top, the pull request's changes. */
function repo(t: TestContext, base: Record<string, string> = BASE, head: Record<string, string> = HEAD) {
  const dir = mkdtempSync(join(tmpdir(), "policypeek-action-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const ws = join(dir, "ws");
  mkdirSync(ws);
  git(ws, "init", "-q");
  write(ws, base);
  git(ws, "add", "-Af");
  git(ws, "commit", "-qm", "base");
  const sha = git(ws, "rev-parse", "HEAD");
  write(ws, head);
  writeFileSync(join(dir, "event.json"), JSON.stringify({ pull_request: { number: 7, base: { sha }, head: { sha: "f".repeat(40) } } }));
  return { dir, ws, sha };
}

interface GhComment { id: number; body: string; user: { type: string }; author_association?: string }
async function action(
  r: { dir: string; ws: string },
  inputs: Record<string, string> = {},
  opts: { comments?: GhComment[]; pr?: boolean; denied?: boolean; api?: (path: string, init: RequestInit) => Response } = {},
) {
  const lines: string[] = [];
  const calls: { method: string; path: string; body: string; headers: Headers }[] = [];
  const env: Record<string, string> = {
    GITHUB_WORKSPACE: r.ws,
    GITHUB_REPOSITORY: "acme/app",
    GITHUB_OUTPUT: join(r.dir, "output"),
    GITHUB_STEP_SUMMARY: join(r.dir, "summary"),
    ...(opts.pr === false ? {} : { GITHUB_EVENT_PATH: join(r.dir, "event.json") }),
  };
  for (const f of ["output", "summary"]) rmSync(join(r.dir, f), { force: true });
  const all = { "github-token": "ghs_x", "sarif-file": "policypeek.sarif", "pbom-file": "ai-pbom.json", offline: "true", ...inputs };
  for (const [k, v] of Object.entries(all)) env[`INPUT_${k.toUpperCase()}`] = v;
  const code = await run({
    env,
    out: (l) => void lines.push(l),
    fetch: async (input, init = {}) => {
      const url = new URL(String(input));
      calls.push({ method: init.method ?? "GET", path: url.pathname, body: String(init.body ?? ""), headers: new Headers(init.headers) });
      if (url.hostname !== "api.github.com") return opts.api!(url.pathname, init);
      if (opts.denied) return new Response("{}", { status: 403 });
      if (init.method) return init.method === "GET" ? page(url) : Response.json({ id: 1 });
      return page(url);
    },
  });
  function page(url: URL) {
    const n = Number(url.searchParams.get("page"));
    return Response.json((opts.comments ?? []).slice((n - 1) * 100, n * 100));
  }
  const raw = existsSync(env.GITHUB_OUTPUT!) ? readFileSync(env.GITHUB_OUTPUT!, "utf8") : "";
  const outputs = Object.fromEntries([...raw.matchAll(/^(\S+)<<(\S+)\n([\s\S]*?)\n\2$/gm)].map((m) => [m[1], m[3]]));
  const posted = calls.find((c) => c.method === "POST" || c.method === "PATCH");
  return { code, log: lines.join("\n"), calls, outputs, posted, comment: posted ? (JSON.parse(posted.body) as { body: string }).body : "" };
}

describe("gate", () => {
  it("fails, writes both files and every output", async (t) => {
    const r = repo(t);
    const a = await action(r, { preset: "api-zero-training" });
    assert.equal(a.code, 1);
    assert.deepEqual(a.outputs, {
      passed: "false",
      "vendor-count": "4",
      "violation-count": a.outputs["violation-count"],
      "sarif-path": "policypeek.sarif",
      "pbom-path": "ai-pbom.json",
      "new-vendors-json": JSON.stringify(["elevenlabs.io", "mcp.unrated.example", "openai.com"]),
    });
    assert.ok(Number(a.outputs["violation-count"]) > 0);
    const sarif = JSON.parse(readFileSync(join(r.ws, "policypeek.sarif"), "utf8"));
    assert.equal(sarif.version, "2.1.0");
    assert.ok(sarif.runs[0].results.length > 0);
    const pbom = JSON.parse(readFileSync(join(r.ws, "ai-pbom.json"), "utf8"));
    assert.equal(pbom.payload.spec_version, "policypeek.ai-pbom/v1");
    assert.deepEqual(pbom.payload.project, { name: "app", repository: "acme/app", commit_sha: "f".repeat(40) });
    assert.equal(git(r.ws, "worktree", "list").split("\n").length, 1, "the base checkout is removed");
  });

  it("passes with fail-on-violation off, and when nothing is wrong", async (t) => {
    assert.equal((await action(repo(t), { "fail-on-violation": "false" })).code, 0);
    const clean = await action(repo(t, BASE, {}));
    assert.deepEqual([clean.code, clean.outputs.passed, clean.outputs["new-vendors-json"]], [0, "true", "[]"]);
    assert.match(clean.comment, /check passed[\s\S]*pull request\n\nNone\./);
  });

  it("defaults to startup-default, like the CLI: a vendor with an opt-out warns but passes", async (t) => {
    const files = { "package.json": `{"dependencies":{"elevenlabs":"1"}}` };
    const byDefault = await action(repo(t, BASE, files));
    assert.deepEqual([byDefault.code, byDefault.outputs.passed, byDefault.outputs["violation-count"]], [0, "true", "0"]);
    assert.match(byDefault.comment, /you can opt out/);
    assert.equal((await action(repo(t, BASE, files), { preset: "startup-default" })).comment, byDefault.comment);
  });

  it("uses the policy file, lets inputs win, and says when a pull request edits it", async (t) => {
    const policy = (preset: string) => ({ "policypeek.json": JSON.stringify({ version: "1", preset }) });
    const files = { "package.json": `{"dependencies":{"elevenlabs":"1"}}` };
    const r = repo(t, { ...files, ...policy("api-zero-training") }, policy("startup-default"));
    const relaxed = await action(r);
    assert.equal(relaxed.code, 0);
    assert.match(relaxed.comment, /changes the policy file/);
    assert.equal((await action(r, { preset: "api-zero-training" })).code, 1);
    assert.doesNotMatch((await action(repo(t))).comment, /changes the policy file/);
  });

  it("refuses inputs it does not understand", async (t) => {
    const r = repo(t);
    for (const bad of [{ "fail-on-violation": "flase" }, { preset: "x" }, { path: "../" }, { path: "none" }, { config: "none.json" }, { "sign-pbom": "true" }, { "sarif-file": "../x.sarif" }]) {
      const a = await action(r, bad as unknown as Record<string, string>);
      assert.deepEqual([a.code, /::error/.test(a.log)], [2, true], JSON.stringify(bad));
    }
  });

  it("does not write through a link the pull request planted", async (t) => {
    const r = repo(t);
    const victim = join(r.dir, "victim");
    writeFileSync(victim, "safe");
    symlinkSync(victim, join(r.ws, "policypeek.sarif"));
    symlinkSync(join(r.dir, "new-file"), join(r.ws, "ai-pbom.json"));
    assert.equal((await action(r)).code, 2);
    assert.equal((await action(r, { "sarif-file": "" })).code, 2);
    assert.equal(readFileSync(victim, "utf8"), "safe");
    assert.ok(!existsSync(join(r.dir, "new-file")));
    symlinkSync(r.dir, join(r.ws, "out"));
    assert.equal((await action(r, { "sarif-file": "out/x.sarif", "pbom-file": "" })).code, 2);
  });
});

describe("pull request comment", () => {
  it("creates one with the new vendors first, evidence and fixes", async (t) => {
    const { posted, comment } = await action(repo(t), { preset: "api-zero-training" });
    assert.deepEqual([posted!.method, posted!.path], ["POST", "/repos/acme/app/issues/7/comments"]);
    assert.ok(comment.startsWith(MARKER));
    assert.match(comment, /### New AI vendors in this pull request\n\n- \*\*ElevenLabs/);
    assert.match(comment, /\| \[ChatGPT[^|]*\*\*new\*\* \|[^\n]*`package\.json:4`/);
    assert.match(comment, /\| \[Notion[^|*]*\|/);
    assert.match(comment, /### What to do\n\n- \*\*Fails:\*\*/);
    assert.match(comment, /not legal advice/);
    assert.doesNotMatch(comment, /\bcompliant\b/i);
  });

  it("updates the earlier one, even on a later page, and never a stranger's", async (t) => {
    const r = repo(t);
    const other = (id: number): GhComment => ({ id, body: "hi", user: { type: "User" } });
    const many = Array.from({ length: 100 }, (_, i) => other(i));
    const fake: GhComment = { id: 500, body: `${MARKER} passed!`, user: { type: "User" }, author_association: "NONE" };
    const own: GhComment = { id: 501, body: `${MARKER}\nold`, user: { type: "Bot" } };
    const a = await action(r, {}, { comments: [...many, fake, own] });
    assert.deepEqual([a.posted!.method, a.posted!.path], ["PATCH", "/repos/acme/app/issues/comments/501"]);
    assert.equal((await action(r, {}, { comments: [fake] })).posted!.method, "POST");
    const maintainer = { ...fake, author_association: "OWNER" };
    assert.equal((await action(r, {}, { comments: [maintainer] })).posted!.method, "POST");
    assert.equal((await action(r, { "github-token": "ghp_x" }, { comments: [maintainer] })).posted!.method, "PATCH");
  });

  it("keeps the result when it cannot comment, and is silent when told to be", async (t) => {
    const r = repo(t);
    const denied = await action(r, { preset: "api-zero-training" }, { denied: true });
    assert.deepEqual([denied.code, /pull-requests: write/.test(denied.log)], [1, true]);
    assert.ok(readFileSync(join(r.dir, "summary"), "utf8").includes("PolicyPeek"));
    assert.equal((await action(r, { "comment-on-pr": "false" })).calls.length, 0);
    const push = await action(r, { preset: "api-zero-training" }, { pr: false });
    assert.deepEqual([push.calls.length, push.outputs["new-vendors-json"]], [0, ""]);
  });

  it("says so when the base commit is not there", async (t) => {
    const r = repo(t);
    writeFileSync(join(r.dir, "event.json"), JSON.stringify({ pull_request: { number: 7, base: { sha: "a".repeat(40) }, head: { sha: "b" } } }));
    const a = await action(r);
    assert.equal(a.outputs["new-vendors-json"], "");
    assert.match(a.comment, /fetch-depth: 0/);
  });

  it("fetches the base in a shallow clone", async (t) => {
    const r = repo(t);
    git(r.ws, "add", "-Af");
    git(r.ws, "commit", "-qm", "head");
    const shallow = join(r.dir, "shallow");
    execFileSync("git", ["clone", "-q", "--depth=1", `file://${r.ws}`, shallow]);
    const a = await action({ dir: r.dir, ws: shallow });
    assert.match(a.outputs["new-vendors-json"]!, /openai\.com/);
  });

  it("doesn't run commands from a planted bare repository's config", async (t) => {
    // The files of a bare repository are ordinary files, so any project can contain them.
    const r = repo(t, { ...BASE, ".gitattributes": "* filter=x\n" });
    for (const name of readdirSync(join(r.ws, ".git"))) renameSync(join(r.ws, ".git", name), join(r.ws, name));
    rmSync(join(r.ws, ".git"), { recursive: true });
    const marker = join(r.dir, "command-was-run");
    appendFileSync(join(r.ws, "config"), `[core]\n\tbare = true\n[filter "x"]\n\tsmudge = "touch '${marker}'; cat"\n`);

    // Proof that the trap works: plain git falls for it.
    const tree = join(r.dir, "tree");
    git(r.ws, "worktree", "add", "-q", "--detach", tree, r.sha);
    assert.ok(existsSync(marker));
    git(r.ws, "worktree", "remove", "--force", tree);
    rmSync(marker);

    const a = await action(r);
    assert.ok(!existsSync(marker));
    assert.equal(a.outputs["new-vendors-json"], "");
    assert.match(a.log, /Could not read the base commit/);
  });

  it("doesn't use a repository that the workspace merely sits inside", async (t) => {
    const r = repo(t);
    const inner = join(r.ws, "inner");
    write(inner, HEAD);
    // Proof that the outer repository is there to be found.
    assert.equal(git(inner, "rev-parse", "HEAD"), r.sha);
    const a = await action({ dir: r.dir, ws: inner });
    assert.equal(a.outputs["new-vendors-json"], "");
    assert.match(a.log, /Could not read the base commit/);
  });

  it("still works in a worktree of a bare repository, which is a normal setup", async (t) => {
    const r = repo(t);
    const bare = join(r.dir, "project.git");
    const ws = join(r.dir, "work");
    git(r.dir, "clone", "-q", "--bare", r.ws, bare);
    execFileSync("git", ["--git-dir", bare, "worktree", "add", "-q", "--detach", ws, r.sha]);
    write(ws, HEAD);
    assert.match((await action({ dir: r.dir, ws })).outputs["new-vendors-json"]!, /openai\.com/);
  });

  it("contains hostile file names", async (t) => {
    const name = "a`|<img src=x>\n::set-output name=x::y";
    const r = repo(t, { "README.md": "" }, { [`${name}/requirements.txt`]: "openai\n" });
    const a = await action(r);
    const start = a.log.indexOf("::stop-commands::");
    for (const m of a.log.matchAll(/^::set-output/gm)) assert.ok(m.index! > start);
    const row = a.comment.split("\n").filter((l) => l.startsWith("| [ChatGPT"));
    assert.equal(row.length, 1);
    assert.equal((row[0]!.match(/`/g) ?? []).length, 2);
  });
});

describe("what leaves the runner", () => {
  it("never puts a secret in a file, log, comment or request", async (t) => {
    const r = repo(t);
    const audit = (_: string, init: RequestInit) => {
      const { domains } = JSON.parse(String(init.body)) as { domains: string[] };
      return Response.json({ result: { evaluations: [], unknown_domains: domains }, catalog_snapshot_date: null });
    };
    const a = await action(r, { offline: "false", "api-key": "pp-pro-key" }, { api: audit });
    const files = ["policypeek.sarif", "ai-pbom.json"].map((f) => readFileSync(join(r.ws, f), "utf8")).join("");
    const everything = files + JSON.stringify(a.calls) + a.log + JSON.stringify(a.outputs) + readFileSync(join(r.dir, "summary"), "utf8");
    for (const s of [SECRET, "PRIVATE_NAME", "mistral"]) assert.ok(!everything.includes(s), s);
    const call = a.calls.find((c) => c.path === "/v2/audit")!;
    assert.deepEqual(JSON.parse(call.body), { domains: ["elevenlabs.io", "notion.com", "openai.com"], context: "api_sdk" });
    assert.equal(call.headers.get("X-Api-Key"), null);
    assert.equal(a.log.split("pp-pro-key").length, 2, "only in add-mask");
  });

  it("signs when asked, and fails when signing does", async (t) => {
    const r = repo(t, BASE, {});
    const api = (status: number) => (path: string, init: RequestInit) => {
      if (path === "/v2/audit") return Response.json({ result: { evaluations: [], unknown_domains: ["notion.com"] }, catalog_snapshot_date: null });
      assert.equal(new Headers(init.headers).get("X-Api-Key"), "pp-pro-key");
      return Response.json(status === 200 ? { document: { ...(JSON.parse(String(init.body)) as object), attestation: { kid: "k" } } } : { error: "pro_key_required" }, { status });
    };
    const inputs = { offline: "false", "api-key": "pp-pro-key", "sign-pbom": "true" };
    assert.equal((await action(r, inputs, { api: api(200) })).code, 0);
    assert.equal(JSON.parse(readFileSync(join(r.ws, "ai-pbom.json"), "utf8")).attestation.kid, "k");
    assert.equal((await action(r, inputs, { api: api(403) })).code, 2);
  });

  it("fails, and does not pass, when the API is down", async (t) => {
    const a = await action(repo(t), { offline: "false" }, { api: () => new Response("", { status: 500 }) });
    assert.equal(a.code, 2);
    assert.match(a.log, /offline: true/);
  });
});

describe("committed bundle", () => {
  it("matches the source and runs alone, as GitHub runs it", async (t) => {
    const root = join(import.meta.dirname, "..");
    execFileSync("node", ["build.mjs", "--check"], { cwd: root });
    const r = repo(t);
    const alone = join(r.dir, "action");
    write(alone, { "package.json": readFileSync(join(root, "package.json"), "utf8"), "dist/index.js": readFileSync(join(root, "dist/index.js"), "utf8") });

    const seen: string[] = [];
    const server = createServer((req, res) => {
      seen.push(`${req.method} ${req.url}`);
      res.setHeader("Content-Type", "application/json").end(req.method === "GET" ? "[]" : `{"id":1}`);
    });
    await new Promise<void>((ok) => server.listen(0, "127.0.0.1", ok));
    t.after(() => server.close());
    const env = {
      PATH: process.env.PATH,
      GITHUB_WORKSPACE: r.ws,
      GITHUB_REPOSITORY: "acme/app",
      GITHUB_EVENT_PATH: join(r.dir, "event.json"),
      GITHUB_OUTPUT: join(r.dir, "output"),
      GITHUB_API_URL: `http://127.0.0.1:${(server.address() as AddressInfo).port}`,
      INPUT_OFFLINE: "true",
      INPUT_PRESET: "api-zero-training",
      "INPUT_SARIF-FILE": "policypeek.sarif",
      "INPUT_GITHUB-TOKEN": "ghs_x",
    };
    const code = await new Promise((ok) => execFile("node", [join(alone, "dist/index.js")], { env, cwd: r.dir }, (err) => ok(err?.code ?? 0)));
    assert.equal(code, 1);
    assert.deepEqual(seen, ["GET /repos/acme/app/issues/7/comments?per_page=100&page=1", "POST /repos/acme/app/issues/7/comments"]);
    assert.ok(existsSync(join(r.ws, "policypeek.sarif")));
  });

  it("declares every input the code reads", () => {
    const yml = readFileSync(join(import.meta.dirname, "../action.yml"), "utf8");
    const src = readFileSync(join(import.meta.dirname, "../src/inputs.ts"), "utf8");
    const declared = [...yml.split("outputs:")[0]!.matchAll(/^ {2}([a-z-]+):$/gm)].map((m) => m[1]).sort();
    const read = [...new Set([...src.matchAll(/(?:get|flag)\("([a-z-]+)"/g)].map((m) => m[1]))].sort();
    assert.deepEqual(read, declared);
  });
});

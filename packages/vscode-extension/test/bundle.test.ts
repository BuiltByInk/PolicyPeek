import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as fsp from "node:fs/promises";
import Module, { createRequire } from "node:module";
import { basename, join } from "node:path";
import { test, type TestContext } from "node:test";
import { setTimeout as wait } from "node:timers/promises";
import { fakeVscode } from "./fake-vscode.ts";
import { makeRepo, REPO, SECRET } from "./helpers.ts";

// These run dist/extension.cjs, the file that ships.
const BUNDLE = join(import.meta.dirname, "../dist/extension.cjs");
const require = createRequire(import.meta.url);

async function run(t: TestContext, root: string, settings: Record<string, unknown> = {}, before?: (f: ReturnType<typeof fakeVscode>) => void) {
  const fake = fakeVscode(root, settings);
  before?.(fake);
  const opened: string[] = [];
  const record = <T extends object>(real: T): T =>
    new Proxy(real, {
      get(target, key) {
        const value = Reflect.get(target, key);
        if (typeof value !== "function" || !/^(open|readFile|createReadStream)/.test(String(key))) return value;
        return (path: unknown, ...rest: unknown[]) => (opened.push(String(path)), value.call(target, path, ...rest));
      },
    });
  const requests: string[] = [];
  t.mock.method(globalThis, "fetch", async (url: unknown) => {
    requests.push(String(url));
    return new Response(JSON.stringify({ version: "2099-01-01", tools: [] }));
  });
  const loader = Module as unknown as { _load: (id: string, ...rest: unknown[]) => unknown };
  const original = loader._load;
  loader._load = (id, ...rest) => {
    if (id === "vscode") return fake.api;
    if (id === "node:fs") return record(fs);
    if (id === "node:fs/promises") return record(fsp);
    return original(id, ...rest);
  };
  delete require.cache[BUNDLE];
  let extension;
  try {
    extension = require(BUNDLE);
  } finally {
    loader._load = original;
  }
  const stored = new Map<string, unknown>();
  const context = { subscriptions: [] as { dispose(): void }[], globalState: { get: (k: string) => stored.get(k), update: async (k: string, v: unknown) => void stored.set(k, v) } };
  t.after(() => context.subscriptions.forEach((s) => s.dispose()));
  await extension.activate(context);
  return { ...fake, opened, requests, stored };
}
const everything = (r: Awaited<ReturnType<typeof run>>) =>
  JSON.stringify([[...r.seen.diagnostics], r.seen.status, r.seen.output, r.seen.messages, r.seen.edits, [...r.stored]]);

test("underlines the declaring lines and sums them up", async (t) => {
  const r = await run(t, makeRepo(t));
  assert.deepEqual([...r.seen.diagnostics.keys()].sort(), [".cursor/mcp.json", ".env.example", ".mcp.json", "api/requirements.txt", "go/go.mod", "ml/pyproject.toml", "package.json", "rs/Cargo.toml", "wrangler.toml"]);
  const [d] = r.seen.diagnostics.get(".env.example")!;
  assert.deepEqual([d.range.start.line, d.range.start.character, d.range.end.character, d.source], [1, 0, 14, "PolicyPeek"]);
  assert.match(String(d.code.target), /^https:\/\/getpolicypeek\.com\/tools\/openai\.com\/$/);
  assert.match(r.seen.status.text, /^PolicyPeek: \d+ AI vendors · (Pass|Fail)/);
});

test("never opens a real env file, reads an open one, or shows a value", async (t) => {
  const root = makeRepo(t);
  fs.symlinkSync(join(root, ".env"), join(root, ".env.sample"));
  const refuse = () => assert.fail("read an env file from the editor");
  const r = await run(t, root, {}, (f) => f.documents.push(f.doc(".env", refuse), f.doc(".env.local", refuse), f.doc(".env.sample", refuse)));
  for (const d of r.documents) r.events.change.fire({ document: d, contentChanges: [{}] });
  r.events.changed.fire(r.api.Uri.file(join(root, ".env.sample")));
  await wait(700);
  await r.seen.commands.get("policypeek.auditWorkspace")!();
  await r.seen.commands.get("policypeek.generateReport")!();
  const allowed = /^(package\.json|requirements\.txt|pyproject\.toml|go\.mod|Cargo\.toml|\.env\.example|wrangler\.toml|\.?mcp\.json|\.gitignore|AI-PRIVACY\.md)$/;
  assert.ok(r.opened.length > 15);
  for (const path of r.opened) assert.match(basename(path), allowed);
  assert.ok(!everything(r).includes(SECRET));
  assert.ok(!fs.readFileSync(join(root, "AI-PRIVACY.md"), "utf8").includes(SECRET));
  assert.ok(!everything(r).includes("MY_PRIVATE_THING"));
  assert.deepEqual(r.requests, []);
});

test("unsaved edits count, and half-typed JSON keeps the last result", async (t) => {
  const root = makeRepo(t, { "package.json": "{}" });
  let text = '{"dependencies":{"openai":"1"}}';
  const r = await run(t, root, {}, (f) => f.documents.push(f.doc("package.json", () => text)));
  assert.match(r.seen.status.text, /1 AI vendor /);
  const edit = async (next: string) => {
    text = next;
    r.events.change.fire({ document: r.documents[0], contentChanges: [{}] });
    await wait(350);
  };
  await edit('{"dependencies":{"openai":"1","@anthropic-ai/sdk":');
  assert.match(r.seen.status.text, /1 AI vendor /);
  await edit('{"dependencies":{"openai":"1","@anthropic-ai/sdk":"1"}}');
  assert.match(r.seen.status.text, /2 AI vendors/);
});

test("hover and quick fixes", async (t) => {
  const root = makeRepo(t, { "package.json": '{"dependencies":{"thing":"1"}}', "policypeek.json": '{"version":"1","preset":"api-zero-training","context":"consumer_free","custom_mappings":{"thing":"claude.com"}}' });
  const r = await run(t, root);
  const doc = r.doc("package.json", () => "");
  const [d] = r.seen.diagnostics.get("package.json")!;
  assert.equal(d.severity, 0);
  const hover = r.seen.hover(doc, d.range.start);
  assert.equal(hover.contents.length, 1);
  assert.match(hover.contents[0].value, /Claude/);
  assert.equal(hover.contents[0].isTrusted, undefined);
  assert.equal(r.seen.hover(doc, new r.api.Position(5, 0)), undefined);
  const actions = r.seen.actions(doc, d.range);
  assert.deepEqual(actions.map((a: any) => a.title), ["Open vendor opt-out page (Claude)", "Open PolicyPeek evidence card (Claude)", "Allow claude.com in policypeek.json"]);
  for (const a of actions.slice(0, 2)) assert.match(String(a.command.arguments[0]), /^https:\/\//);
  assert.equal(actions[0].diagnostics.length, 1);
  await r.seen.commands.get("policypeek.allowDomain")!(...actions[2].command.arguments);
  const [change] = r.seen.edits;
  assert.equal(change.replace, join(root, "policypeek.json"));
  assert.deepEqual(JSON.parse(change.text).rules, { allow_domains: ["claude.com"] });
  assert.equal(JSON.parse(change.text).context, "consumer_free");
});

test("a broken policypeek.json is reported, never judged by a fallback", async (t) => {
  const r = await run(t, makeRepo(t, { ...REPO, "policypeek.json": '{"version":"1","rulez":{}}' }));
  assert.deepEqual([...r.seen.diagnostics.keys()], ["policypeek.json"]);
  assert.match(r.seen.diagnostics.get("policypeek.json")![0].message, /unknown key "rulez"/);
  assert.match(r.seen.status.text, /needs fixing/);
  await r.seen.commands.get("policypeek.auditWorkspace")!();
  assert.ok(!r.seen.output.join().includes("PASSED"));
});

test("Generate asks before replacing a changed file, and leaves links alone", async (t) => {
  const root = makeRepo(t, { "package.json": REPO["package.json"]!, "AI-PRIVACY.md": "mine\n" });
  const r = await run(t, root);
  const generate = r.seen.commands.get("policypeek.generateReport")!;
  await generate();
  assert.equal(fs.readFileSync(join(root, "AI-PRIVACY.md"), "utf8"), "mine\n");
  r.seen.answer = "Replace";
  await generate();
  assert.match(fs.readFileSync(join(root, "AI-PRIVACY.md"), "utf8"), /# AI vendors and your data/);
  fs.rmSync(join(root, "AI-PRIVACY.md"));
  fs.writeFileSync(join(root, "target"), "keep");
  fs.symlinkSync(join(root, "target"), join(root, "AI-PRIVACY.md"));
  await generate();
  assert.equal(fs.readFileSync(join(root, "target"), "utf8"), "keep");
});

test("no network by default; one fixed download when turned on", async (t) => {
  const root = makeRepo(t);
  const off = await run(t, root);
  await wait(50);
  assert.deepEqual(off.requests, []);
  const on = await run(t, root, { catalogRefresh: "daily" });
  await wait(300);
  assert.deepEqual(on.requests, ["https://getpolicypeek.com/data/policypeek.json"]);
  assert.match(on.seen.status.tooltip, /2099-01-01/);
  on.events.config.fire({ affectsConfiguration: () => true });
  await wait(50);
  assert.equal(on.requests.length, 1);
});

test("the bundle can't phone home or run programs", () => {
  const code = fs.readFileSync(BUNDLE, "utf8");
  const required = [...code.matchAll(/require\("([^"]+)"\)/g)].map((m) => m[1]);
  assert.deepEqual([...new Set(required)].sort(), ["node:fs", "node:fs/promises", "node:path", "vscode"]);
  assert.equal(code.match(/(?<!-)\bfetch\b/g)?.length, 1, "one use of fetch");
  assert.doesNotMatch(code, /TelemetryLogger|XMLHttpRequest|WebSocket|sendBeacon|\beval\(|new Function|machineId|api\.getpolicypeek\.com/);
});

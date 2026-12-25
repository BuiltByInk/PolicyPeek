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
type Run = Awaited<ReturnType<typeof run>>;

/** Every row of the sidebar as VS Code would draw it, by walking the provider. */
async function rows(r: Run, node?: any, depth = 0): Promise<{ depth: number; node: any; item: any }[]> {
  const out = [];
  for (const child of await r.seen.tree.getChildren(node)) {
    out.push({ depth, node: child, item: r.seen.tree.getTreeItem(child) }, ...(await rows(r, child, depth + 1)));
  }
  return out;
}
const command = (r: Run, name: string, ...args: unknown[]) => r.seen.commands.get(`policypeek.${name}`)!(...args);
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

test("the sidebar groups vendors and its places open the right line", async (t) => {
  const root = makeRepo(t);
  const r = await run(t, root);
  const all = await rows(r);
  assert.deepEqual(all.filter((x) => x.depth === 0).map((x) => x.item.label).filter((l) => l === "Unknown Vendors" || l === "Compliant / Allowed"), ["Compliant / Allowed", "Unknown Vendors"]);
  assert.equal(new Set(all.map((x) => x.item.id)).size, all.length, "ids are unique");
  const place = all.find((x) => x.item.label === ".env.example:2")!;
  assert.equal(place.item.command.command, "vscode.open");
  const [uri, { selection }] = place.item.command.arguments;
  assert.equal(uri.fsPath, join(root, ".env.example"));
  assert.deepEqual([selection.start.line, selection.start.character, selection.end.character], [1, 0, 14]);
  const vendors = new Set(all.filter((x) => x.node.kind === "vendor").map((x) => x.node.id));
  assert.match(r.seen.status.text, new RegExp(`: ${vendors.size} AI vendors`));
  assert.equal(all.find((x) => x.node.kind === "vendor")!.item.collapsibleState, 1);
});

test("Refresh adds source files, and they stay while manifests change", async (t) => {
  const root = makeRepo(t, { "package.json": "{}", "src/a.ts": '\nfetch("https://api.openai.com/v1");\n' });
  const r = await run(t, root);
  assert.deepEqual(await rows(r), []);
  const before = r.seen.treeChanges;
  await command(r, "refreshScan");
  assert.ok(r.seen.treeChanges > before);
  const labels = async () => (await rows(r)).filter((x) => x.node.kind === "place").map((x) => x.item.label);
  assert.deepEqual(await labels(), ["src/a.ts:2"]);
  assert.equal(r.seen.diagnostics.size, 0, "no underline in a file that isn't followed");
  assert.match(r.seen.status.text, /1 AI vendor /);
  fs.writeFileSync(join(root, "package.json"), '{"dependencies":{"@anthropic-ai/sdk":"1"}}');
  r.events.changed.fire(r.api.Uri.file(join(root, "package.json")));
  await wait(700);
  assert.deepEqual((await labels()).sort(), ["package.json:1", "src/a.ts:2"]);
  assert.equal(r.seen.view.message, undefined);
  // New settings make the kept result stale, so it is scanned again.
  fs.writeFileSync(join(root, "policypeek.json"), '{"version":"1","ignore_paths":["src"]}');
  r.events.created.fire(r.api.Uri.file(join(root, "policypeek.json")));
  await wait(700);
  assert.deepEqual(await labels(), ["package.json:1"]);
});

test("no sidebar action opens a real env file or shows a value", async (t) => {
  const env = `OPENAI_API_KEY=${SECRET}\nELEVENLABS_API_KEY=${SECRET}\n`;
  const real = [".env", ".env.local", ".env.production", ".env.example.local", ".env.ts", "api/.env", "api/.env.test", ".dev.vars"];
  const root = makeRepo(t, { ...REPO, "src/a.ts": 'fetch("https://api.openai.com")', ...Object.fromEntries(real.map((p) => [p, env])) });
  fs.symlinkSync(join(root, ".env"), join(root, ".env.sample"));
  fs.symlinkSync(join(root, ".env"), join(root, "src/b.ts"));
  const refuse = () => assert.fail("read an env file from the editor");
  const r = await run(t, root, {}, (f) => f.documents.push(...real.map((p) => f.doc(p, refuse))));
  await command(r, "refreshScan");
  await command(r, "generateHtmlReport");
  await command(r, "openConfig");
  await command(r, "openVendorPage");
  await command(r, "refreshScan");
  const all = await rows(r);
  assert.ok(r.opened.some((p) => p.endsWith("a.ts")), "the full scan ran");
  const closed = new Set([...real, ".env.sample", "src/b.ts"].map((p) => join(root, p)));
  for (const path of [...r.opened, ...r.seen.shown, ...all.flatMap((x) => x.item.resourceUri?.fsPath ?? [])]) assert.ok(!closed.has(path), path);
  const shown = JSON.stringify([all, r.seen.quickPicks]) + everything(r) + fs.readFileSync(join(root, "AI-PRIVACY.html"), "utf8") + fs.readFileSync(join(root, "policypeek.json"), "utf8");
  assert.ok(!shown.includes(SECRET));
  assert.ok(!shown.includes("ELEVENLABS"));
  assert.deepEqual(r.requests, []);
  // A policypeek.json that links to .env is neither read nor opened.
  fs.rmSync(join(root, "policypeek.json"));
  fs.symlinkSync(join(root, ".env"), join(root, "policypeek.json"));
  r.seen.shown.length = r.opened.length = 0;
  await command(r, "refreshScan");
  await command(r, "openConfig");
  assert.deepEqual(r.seen.shown, []);
  assert.ok(!r.opened.some((p) => /\.env$|policypeek\.json$/.test(p)));
  assert.match(r.seen.messages.at(-1)!, /not a normal file/);
  assert.match((await rows(r))[0]!.item.label, /needs fixing/);
});

test("the HTML report is written locally, and asks before replacing", async (t) => {
  const root = makeRepo(t);
  const r = await run(t, root);
  const file = join(root, "AI-PRIVACY.html");
  await command(r, "generateHtmlReport");
  assert.match(fs.readFileSync(file, "utf8"), /<title>Executive AI Privacy Report/);
  assert.deepEqual(r.seen.external, [], "opens nothing unasked");
  fs.writeFileSync(file, "mine");
  await command(r, "generateHtmlReport");
  assert.equal(fs.readFileSync(file, "utf8"), "mine");
  fs.rmSync(file);
  r.seen.answer = "Open in Browser";
  await command(r, "generateHtmlReport");
  assert.deepEqual(r.seen.external, [`file://${file}`]);
});

test("Open policypeek.json creates it once and never changes an existing one", async (t) => {
  const root = makeRepo(t, { "package.json": REPO["package.json"]! });
  const r = await run(t, root);
  const file = join(root, "policypeek.json");
  await command(r, "openConfig");
  assert.equal(JSON.parse(fs.readFileSync(file, "utf8")).preset, "startup-default");
  fs.writeFileSync(file, "// mine");
  await command(r, "openConfig");
  assert.equal(fs.readFileSync(file, "utf8"), "// mine");
  assert.deepEqual(r.seen.shown, [file, file]);
});

test("vendor pages: https only, from the button, the selection or a list", async (t) => {
  const r = await run(t, makeRepo(t));
  const all = await rows(r);
  const claude = all.find((x) => x.item.label === "Claude" && x.node.kind === "vendor")!;
  assert.equal(claude.item.contextValue, "vendorWithLinks");
  await command(r, "openVendorPage", claude.node);
  assert.equal(r.seen.external.length, 1);
  assert.match(r.seen.external[0]!, /^https:\/\//);
  // A row under the vendor counts as the vendor.
  r.seen.view.selection = [claude.node.children[0]];
  await command(r, "openVendorPage");
  assert.equal(r.seen.external[1], r.seen.external[0]);
  const unlisted = all.find((x) => x.item.label === "mcp.unlisted.dev")!;
  assert.equal(unlisted.item.contextValue, "vendor");
  await command(r, "openVendorPage", unlisted.node);
  assert.match(r.seen.messages.at(-1)!, /no policy link/);
  r.seen.view.selection = [];
  r.seen.quickPicks.length = 0;
  await command(r, "openVendorPage");
  assert.ok(r.seen.quickPicks[0]!.some((i) => i.label === "Claude"));
  const count = r.seen.external.length;
  for (const url of ["http://a.com", "javascript:alert(1)", "file:///etc/passwd", "command:x", "https://u:p@a.com", "vscode://x"]) {
    await command(r, "openVendorPage", { links: [{ title: "x", url }] });
  }
  assert.equal(r.seen.external.length, count);
});

test("every command and view in package.json exists, and the toolbar has the four buttons", async (t) => {
  const { contributes } = JSON.parse(fs.readFileSync(join(import.meta.dirname, "../package.json"), "utf8"));
  const r = await run(t, makeRepo(t));
  const ids = contributes.commands.map((c: any) => c.command);
  for (const id of ids) assert.ok(r.seen.commands.has(id), id);
  const toolbar = contributes.menus["view/title"];
  assert.deepEqual(toolbar.map((m: any) => m.command.split(".")[1]), ["refreshScan", "generateHtmlReport", "openConfig", "openVendorPage"]);
  for (const m of [...toolbar, ...contributes.menus["view/item/context"]]) {
    assert.ok(contributes.commands.find((c: any) => c.command === m.command).icon, m.command);
    assert.ok(m.when.includes(contributes.views.policypeek[0].id));
  }
  assert.ok(fs.existsSync(join(import.meta.dirname, "..", contributes.viewsContainers.activitybar[0].icon)));
});

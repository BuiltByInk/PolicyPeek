import assert from "node:assert/strict";
import { symlinkSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { evaluateContext, resolvePolicyRules, type PolicyConfig, type ToolRecordV2 } from "../../core/src/index.ts";
import { auditVendors } from "../../cli/src/audit.ts";
import { loadConfig } from "../../cli/src/config.ts";
import { presetLabel, validateConfig } from "../../cli/src/policy.ts";
import { scanDirectory } from "../../cli/src/scanner/index.ts";
import { parseJsonc } from "../../cli/src/scanner/manifests.ts";
import { allowDomain, NEW_CONFIG } from "../src/allow.ts";
import { BUNDLED, catalogOf, DATASET_URL, fetchDataset, mergeDataset } from "../src/catalog.ts";
import { findWatchedFiles, isWatchedFile, readPlainFile } from "../src/files.ts";
import { DEFAULT_CONFIG, findingsOf, statusText } from "../src/findings.ts";
import { hoverMarkdown, unknownHover } from "../src/hover.ts";
import { scanText, vendorsIn, withSourceFiles } from "../src/scan.ts";
import { groupOf, linksOf, vendorGroups, type TreeNode } from "../src/tree.ts";
import { makeRepo, REPO, SECRET } from "./helpers.ts";

const audit = async (files: Record<string, string>, config: PolicyConfig = DEFAULT_CONFIG) => {
  const vendors = vendorsIn(Object.entries(files).map(([p, t]) => scanText(p, t)), config.custom_mappings);
  const out = await auditVendors({ vendors, config, catalog: catalogOf(BUNDLED), project: { name: "x" } });
  return { ...out, findings: findingsOf(out, config) };
};
const find = (test: (t: ToolRecordV2) => boolean) => [...BUNDLED.tools.values()].find(test)!;

test("only the listed files are watched, and never a real env file", () => {
  for (const p of ["package.json", "a/requirements-dev.txt", "pyproject.toml", "go.mod", "Cargo.toml", ".env.example", "x/.env.template", ".env.sample", "wrangler.toml", ".mcp.json", ".cursor/mcp.json", "a/.vscode/mcp.json"]) {
    assert.ok(isWatchedFile(p), p);
  }
  for (const p of [".env", "a/.env", ".env.local", ".env.production", ".env.example.local", ".env.example/.env", ".dev.vars", "mcp.json", "src/index.ts", "id_rsa.pem", ".ENV"]) {
    assert.ok(!isWatchedFile(p), p);
    assert.throws(() => scanText(p, `OPENAI_API_KEY=${SECRET}`));
  }
});

test("the folder walk skips ignored folders, .gitignore, ignore_paths and links", async (t) => {
  const root = makeRepo(t, { ...REPO, ".gitignore": "go/\n", "nested/package.json": "{}" });
  symlinkSync(join(root, ".env"), join(root, ".env.template"));
  symlinkSync(join(root, "api"), join(root, "linked"));
  const found = await findWatchedFiles(root, ["nested"]);
  assert.deepEqual(found, [".cursor/mcp.json", ".env.example", ".mcp.json", "api/requirements.txt", "ml/pyproject.toml", "package.json", "rs/Cargo.toml", "wrangler.toml"]);
  assert.equal(await readPlainFile(join(root, ".env.template")), null);
});

test("finds the same vendors on the same lines as the CLI", async (t) => {
  const root = makeRepo(t);
  const files = await findWatchedFiles(root);
  const mine = vendorsIn(files.map((p) => scanText(p, REPO[p]!)), { flask: "flask.example" });
  const cli = scanDirectory(root, { customMappings: { flask: "flask.example" }, ignorePaths: ["other"] }).vendors;
  const flat = (v: typeof cli) => v.flatMap((x) => x.sources.map((s) => `${x.domain} ${s.ecosystem} ${s.identifier} ${s.file_path}:${s.line}`)).sort();
  assert.deepEqual(flat(mine), flat(cli));
  assert.ok(mine.length >= 5);
});

test("positions cover the name, and nothing read from a value is kept", () => {
  const scan = scanText(".env.example", REPO[".env.example"]!);
  assert.deepEqual(scan.columns.get("2:OPENAI_API_KEY"), [0, 14]);
  const pkg = scanText("package.json", REPO["package.json"]!);
  const line = pkg.detections.find((d) => d.identifier === "openai")!.line!;
  const [from, to] = pkg.columns.get(`${line}:openai`)!;
  assert.equal(REPO["package.json"]!.split("\n")[line - 1]!.slice(from, to), "openai");
  for (const [path, text] of Object.entries(REPO)) {
    if (!isWatchedFile(path)) continue;
    const s = scanText(path, text);
    assert.ok(!JSON.stringify([s, [...s.columns]]).includes(SECRET), path);
  }
});

test("severity follows the policy", async () => {
  const caveats = find((t) => t.compliance_status === "compliant_with_caveats" && !t.tier_facts.api_sdk);
  const files = { "package.json": '{"dependencies":{"thing":"1"}}' };
  const config = (extra: object): PolicyConfig => ({ version: "1", context: "api_sdk", custom_mappings: { thing: caveats.domain }, ...extra });
  const severity = async (c: PolicyConfig) => (await audit(files, c)).findings[0]!;
  const failed = await severity(config({ preset: "api-zero-training" }));
  assert.equal(failed.severity, "error");
  assert.match(failed.message, /Trains by default, you can opt out.*haven't verified its API/);
  assert.equal((await severity(config({}))).severity, "warning");
  const allowed = await severity(config({ preset: "api-zero-training", rules: { allow_domains: [caveats.domain] } }));
  assert.equal(allowed.severity, "info");
  assert.match(allowed.message, /Allowed in policypeek\.json/);
  const denied = await severity(config({ rules: { deny_domains: [caveats.domain] } }));
  assert.equal(denied.severity, "error");
  assert.equal(denied.canAllow, false);
});

test("without a policypeek.json, the editor and the CLI use the same policy: startup-default", async (t) => {
  assert.equal(DEFAULT_CONFIG.preset, "startup-default");
  const cli = loadConfig(makeRepo(t, {}));
  assert.deepEqual([presetLabel(DEFAULT_CONFIG), DEFAULT_CONFIG.context], [presetLabel(cli), cli.context]);
  assert.deepEqual(resolvePolicyRules(DEFAULT_CONFIG), resolvePolicyRules(cli));
  const caveats = find((x) => x.compliance_status === "compliant_with_caveats" && !x.tier_facts.api_sdk);
  const custom_mappings = { thing: caveats.domain };
  const files = { "package.json": '{"dependencies":{"thing":"1"}}' };
  const [editor, terminal] = [await audit(files, { ...DEFAULT_CONFIG, custom_mappings }), await audit(files, { ...cli, custom_mappings })];
  assert.deepEqual(editor.findings, terminal.findings);
  assert.equal(editor.findings[0]!.severity, "warning");
  const { findings } = await audit({ "package.json": REPO["package.json"]! });
  assert.equal(findings.find((f) => f.domain === "claude.com")!.severity, "info");
});

test("an unlisted remote MCP server is a warning without an evidence card", async () => {
  const { findings } = await audit({ ".mcp.json": REPO[".mcp.json"]! });
  assert.equal(findings.length, 1);
  assert.deepEqual([findings[0]!.domain, findings[0]!.severity, findings[0]!.evidenceUrl, findings[0]!.canAllow], ["mcp.unlisted.dev", "warning", null, true]);
  assert.ok(!JSON.stringify(findings).includes(SECRET));
});

test("status bar wording", async () => {
  const of = async (files: Record<string, string>) => (await audit(files)).result;
  const good = await of({ "package.json": '{"dependencies":{"@anthropic-ai/sdk":"1"}}' });
  assert.equal(statusText([good], 0), "PolicyPeek: 1 AI vendor · Pass");
  assert.equal(statusText([good, good], 0), "PolicyPeek: 1 AI vendor · Pass");
  assert.equal(statusText([await of({ ".mcp.json": REPO[".mcp.json"]! })], 0), "PolicyPeek: 1 AI vendor · Pass, 1 warning");
  const bad = { ...good, passed: false, summary: { ...good.summary, error_count: 2 } };
  assert.equal(statusText([bad], 0), "PolicyPeek: 1 AI vendor · Fail, 2 errors");
  assert.equal(statusText([], 0), "PolicyPeek: no AI vendors found");
  assert.match(statusText([good], 1), /needs fixing/);
});

test("the hover card shows both plans, dates and links", () => {
  const md = hoverMarkdown(BUNDLED.tools.get("claude.com")!, "api_sdk");
  assert.match(md, /\| \| Consumer \/ free \| API \/ SDK \|/);
  assert.match(md, /\| Trains by default \| Yes \| No \|/);
  assert.match(md, /\| DPA offered \| Not on file \| Yes \|/);
  assert.match(md, /\| Retention \| 30 days \| Not on file \|/);
  assert.match(md, /\| Last checked \| \d{4}-\d\d-\d\d \| \d{4}-\d\d-\d\d \|/);
  assert.match(md, /\[Evidence card\]\(https:\/\/getpolicypeek\.com\/tools\/claude\.com\/\)/);
  assert.match(md, /\[Source\]\(https:/);
  assert.match(md, /\[Opt-out page\]\(https:/);
  assert.match(md, /not legal advice/);
});

test("no hover card loads an image, and an unverified plan isn't given consumer facts", () => {
  for (const tool of BUNDLED.tools.values()) {
    for (const context of ["api_sdk", "consumer_free", "business_team"] as const) {
      const md = hoverMarkdown(tool, context);
      assert.doesNotMatch(md, /!\[|<img|command:|undefined|null/, tool.domain);
      const shown = context === "consumer_free" ? "api_sdk" : context;
      if (!evaluateContext(tool, shown).tier_verified) assert.match(md, /\| Trains by default \| [^|]+ \| Not on file \|/, tool.domain);
    }
  }
  assert.doesNotMatch(unknownHover("evil](command:x).dev"), /[^\\]\]\(command/);
});

test("allowing a domain keeps comments, and the result is valid", () => {
  const created = allowDomain(null, "openai.com");
  assert.deepEqual(validateConfig(JSON.parse(created)), { ...DEFAULT_CONFIG, rules: { allow_domains: ["openai.com"] } });
  const source = '{\n  // ours\n  "version": "1",\n  "preset": "strict-gdpr",\n  "rules": {\n    "allow_domains": ["a.com"],\n  },\n}\n';
  const next = allowDomain(source, "openai.com");
  assert.match(next, /\/\/ ours/);
  const parsed = validateConfig(parseJsonc(next));
  assert.equal(parsed.preset, "strict-gdpr");
  assert.deepEqual(parsed.rules, { allow_domains: ["a.com", "openai.com"] });
  assert.equal(allowDomain(next, "openai.com"), next);
  for (const text of ['{"version":"1"}', '{"version":"1","rules":{}}', '{"version":"1","rules":{"allow_domains":[]}}']) {
    assert.deepEqual(validateConfig(parseJsonc(allowDomain(text, "b.com"))).rules, { allow_domains: ["b.com"] });
  }
  assert.throws(() => allowDomain(null, 'x","y'));
});

test("the optional update is one fixed request with nothing about the user in it", async () => {
  const calls: [unknown, RequestInit | undefined][] = [];
  await fetchDataset((async (url: unknown, init?: RequestInit) => {
    calls.push([url, init]);
    return new Response("{}");
  }) as typeof fetch);
  assert.equal(calls.length, 1);
  assert.equal(calls[0]![0], DATASET_URL);
  const { signal, ...rest } = calls[0]![1]!;
  assert.ok(signal);
  assert.deepEqual(rest, { redirect: "error", credentials: "omit" });
});

test("a newer dataset updates consumer facts only, and bad rows are ignored", () => {
  const row = {
    domain: "claude.com", verdict: "not_compliant", trains_by_default: "yes", opt_out_url: "javascript:alert(1)",
    source_url: "https://www.anthropic.com/legal/privacy", last_verified_at: "2099-01-02", retention_days: 5,
  };
  const merged = mergeDataset(BUNDLED, { version: "2099-01-02", tools: [row, null, { ...row, domain: "new.example" }, { ...row, domain: "openai.com", verdict: "great" }, { ...row, domain: "cohere.com", source_url: "http://x" }] });
  const claude = merged.tools.get("claude.com")!;
  assert.equal(merged.date, "2099-01-02");
  assert.equal(evaluateContext(claude, "consumer_free").effective_status, "not_compliant");
  assert.equal(evaluateContext(claude, "consumer_free").opt_out_url, null);
  assert.equal(evaluateContext(claude, "api_sdk").effective_status, "compliant");
  assert.equal(merged.tools.size, BUNDLED.tools.size);
  assert.equal(merged.tools.get("openai.com"), BUNDLED.tools.get("openai.com"));
  assert.equal(merged.tools.get("cohere.com"), BUNDLED.tools.get("cohere.com"));
  for (const bad of [null, "x", {}, { version: "2000-01-01", tools: [row] }, { version: "2099-01-02", tools: {} }]) assert.equal(mergeDataset(BUNDLED, bad), BUNDLED);
});

const thing = { "package.json": '{"dependencies":{"thing":"1"}}' };
const groupsFor = async (domain: string, extra: Partial<PolicyConfig> = {}) => {
  const config: PolicyConfig = { version: "1", context: "api_sdk", custom_mappings: { thing: domain }, ...extra };
  const out = await audit(thing, config);
  return vendorGroups("/w", out.findings, out, config);
};
const facts = (groups: TreeNode[]) => Object.fromEntries(groups[0]!.children![0]!.children!.filter((n) => n.kind === "fact").map((n) => [n.label, n.description]));

test("each vendor lands in one group, decided by the policy first", async () => {
  const caveats = find((t) => t.compliance_status === "compliant_with_caveats" && !t.tier_facts.api_sdk).domain;
  const label = async (...a: Parameters<typeof groupsFor>) => (await groupsFor(...a)).map((g) => `${g.label} ${g.description}`);
  assert.deepEqual(await label("claude.com"), ["Compliant / Allowed 1"]);
  assert.deepEqual(await label(caveats), ["Warnings / Caveats 1"]);
  assert.deepEqual(await label(caveats, { preset: "api-zero-training" }), ["Errors / Policy Violations 1"]);
  assert.deepEqual(await label(caveats, { rules: { allow_domains: [caveats] } }), ["Compliant / Allowed 1"]);
  // The policy ignoring a verdict doesn't make it clean.
  assert.deepEqual(await label(caveats, { rules: { fail_on_status: [], warn_on_status: [] } }), ["Warnings / Caveats 1"]);
  assert.deepEqual(await label("new.example"), ["Unknown Vendors 1"]);
  assert.deepEqual(await label("new.example", { rules: { fail_on_unknown: true } }), ["Errors / Policy Violations 1"]);
  assert.deepEqual(await label("claude.com", { rules: { deny_domains: ["claude.com"], allow_domains: ["claude.com"] } }), ["Errors / Policy Violations 1"]);
});

test("every verdict in the catalog gets a group and plain wording", async () => {
  for (const tool of BUNDLED.tools.values()) {
    const [group, ...rest] = await groupsFor(tool.domain);
    assert.equal(rest.length, 0);
    if (group!.id.endsWith(":ok")) assert.ok(["compliant", "not_ai_tool"].includes(evaluateContext(tool, "api_sdk").effective_status), tool.domain);
    assert.doesNotMatch(JSON.stringify(group), /undefined|null|not_compliant|with_caveats/, tool.domain);
  }
});

test("a vendor shows its plan verdict, training, opt-out, DPA and places", async () => {
  const groups = await groupsFor("claude.com");
  assert.deepEqual(facts(groups), {
    "API / SDK plan": "Doesn't train on your data", "Policy check": "Passes", "Trains by default": "No", "Opt-out": "Not needed", "DPA offered": "Yes",
  });
  const place = groups[0]!.children![0]!.children!.at(-1)!;
  assert.deepEqual([place.label, place.at], ["package.json:1", { folder: "/w", file: "package.json", line: 1, columns: [0, 0] }]);
  const unverified = find((t) => t.compliance_status === "compliant_with_caveats" && !t.tier_facts.api_sdk && t.policy_facts?.trains_by_default === "yes");
  const borrowed = facts(await groupsFor(unverified.domain, { preset: "dpa-required" }));
  assert.match(borrowed["API / SDK plan"]!, /^Not verified\. Consumer verdict: /);
  assert.equal(borrowed["Trains by default"], "Yes (consumer terms)");
  assert.equal(borrowed["DPA offered"], "Not on file");
  assert.match(borrowed["Policy error"]!, /DPA/);
});

test("vendor links are https or left out", async () => {
  const { findings } = await audit({ "package.json": REPO["package.json"]! });
  const f = findings.find((x) => x.domain === "claude.com")!;
  assert.ok(linksOf(f).length);
  const evaluation = { ...f.evaluation!, opt_out_url: "http://a.com", source_urls: ["javascript:alert(1)"], dpa_url: "https://a.com/dpa" };
  assert.deepEqual(linksOf({ ...f, evaluation }), [{ title: "Data processing agreement", url: "https://a.com/dpa" }]);
  assert.deepEqual(linksOf({ ...f, evaluation: null }), []);
  assert.equal(groupOf({ ...f, evaluation: null }, DEFAULT_CONFIG), "unknown");
});

test("a full scan only adds files the live view doesn't read", () => {
  const vendor = (domain: string, ...files: string[]) => ({ domain, inferred_name: domain, inferred_context: "api_sdk" as const, sources: files.map((file_path) => ({ ecosystem: "npm" as const, identifier: "x", file_path, line: 1 })) });
  const live = [vendor("b.com", "package.json")];
  const merged = withSourceFiles(live, [vendor("a.com", "src/a.ts"), vendor("b.com", "package.json", "src/b.ts"), vendor("c.com", "go.mod")]);
  assert.deepEqual(merged.map((v) => [v.domain, v.sources.map((s) => s.file_path)]), [["a.com", ["src/a.ts"]], ["b.com", ["package.json", "src/b.ts"]]]);
  assert.equal(live[0]!.sources.length, 1);
});

test("a new policypeek.json is valid and changes nothing", () => {
  const config = validateConfig(JSON.parse(NEW_CONFIG));
  assert.deepEqual(resolvePolicyRules(config), resolvePolicyRules(DEFAULT_CONFIG));
  assert.equal(presetLabel(config), presetLabel(DEFAULT_CONFIG));
  assert.doesNotMatch(NEW_CONFIG, /https?:/);
});

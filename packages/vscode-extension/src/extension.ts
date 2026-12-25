import { lstat, writeFile } from "node:fs/promises";
import { basename, join, relative, sep } from "node:path";
import * as vscode from "vscode";
import type { DetectedVendor, PolicyConfig } from "../../core/src/index.ts";
import { auditVendors, type AuditOutput } from "../../cli/src/audit.ts";
import type { ScanRun } from "../../cli/src/commands/scan.ts";
import { formatHtml, safeUrl } from "../../cli/src/formatters/html.ts";
import { formatMarkdown } from "../../cli/src/formatters/markdown.ts";
import { formatPretty } from "../../cli/src/formatters/pretty.ts";
import { CONFIG_FILE, validateConfig } from "../../cli/src/policy.ts";
import { scanDirectory, type ScanResult } from "../../cli/src/scanner/index.ts";
import { parseJsonc } from "../../cli/src/scanner/manifests.ts";
import { allowDomain, NEW_CONFIG } from "./allow.ts";
import { BUNDLED, catalogOf, fetchDataset, mergeDataset, type CatalogData } from "./catalog.ts";
import { findWatchedFiles, inIgnoredFolder, isWatchedFile, readPlainFile, WATCH_GLOB } from "./files.ts";
import { DEFAULT_CONFIG, findingsOf, statusText, type Finding } from "./findings.ts";
import { hoverMarkdown, unknownHover } from "./hover.ts";
import { scanText, vendorsIn, withSourceFiles, type FileScan } from "./scan.ts";
import { StackView, VIEW } from "./sidebar.ts";
import { vendorGroups, type TreeNode, type VendorLink } from "./tree.ts";

const REPORT = "AI-PRIVACY.md";
const HTML_REPORT = "AI-PRIVACY.html";
const DAY_MS = 24 * 60 * 60 * 1000;
const STORED = "catalogDataset";

interface Placed extends Finding {
  range: vscode.Range;
}
interface FolderState {
  scans: Map<string, FileScan>;
  config: PolicyConfig;
  configError: string | null;
  audit: AuditOutput | null;
  findings: Placed[];
}
/** The last full scan's vendors, and the settings it ran with. */
interface FullScan {
  settings: string;
  vendors: DetectedVendor[];
}
const settingsOf = (c: PolicyConfig) => JSON.stringify([c.ignore_paths, c.custom_mappings]);

const SEVERITY = {
  error: vscode.DiagnosticSeverity.Error,
  warning: vscode.DiagnosticSeverity.Warning,
  info: vscode.DiagnosticSeverity.Information,
};

class PolicyPeek {
  private readonly diagnostics = vscode.languages.createDiagnosticCollection("policypeek");
  private readonly status = vscode.window.createStatusBarItem("policypeek.status", vscode.StatusBarAlignment.Left, 0);
  private readonly output = vscode.window.createOutputChannel("PolicyPeek");
  private readonly folders = new Map<string, FolderState>();
  /** Kept until the next full scan, so vendors in source files stay listed while manifests change. */
  private readonly fullScans = new Map<string, FullScan>();
  private readonly tree = new StackView(async () => {
    await this.queue;
    return this.treeRoots();
  });
  private readonly view = vscode.window.createTreeView(VIEW, { treeDataProvider: this.tree, showCollapseAll: true });
  private readonly timers = new Map<string, NodeJS.Timeout>();
  /** Scans run one at a time, so an older one can't overwrite a newer one. */
  private queue: Promise<void> = Promise.resolve();
  private catalog: CatalogData = BUNDLED;
  private readonly context: vscode.ExtensionContext;

  constructor(context: vscode.ExtensionContext) {
    this.context = context;
    this.status.name = "PolicyPeek";
    this.status.command = "policypeek.auditWorkspace";
  }

  start(): Promise<void> {
    const watcher = vscode.workspace.createFileSystemWatcher(WATCH_GLOB);
    const onDisk = (uri: vscode.Uri) => {
      const at = this.locate(uri);
      if (at && !inIgnoredFolder(at.path)) this.later(at.folder, null);
    };
    const selector: vscode.DocumentSelector = { scheme: "file", pattern: WATCH_GLOB };
    this.context.subscriptions.push(
      this.diagnostics, this.status, this.output, this.view, this.tree, watcher,
      { dispose: () => this.timers.forEach((t) => clearTimeout(t)) },
      watcher.onDidCreate(onDisk), watcher.onDidChange(onDisk), watcher.onDidDelete(onDisk),
      vscode.workspace.onDidChangeTextDocument((e) => {
        if (e.contentChanges.length) this.edited(e.document);
      }),
      vscode.workspace.onDidCloseTextDocument((d) => this.edited(d)),
      vscode.workspace.onDidChangeWorkspaceFolders(() => this.scanAll()),
      vscode.workspace.onDidChangeConfiguration((e) => {
        if (e.affectsConfiguration("policypeek.catalogRefresh")) void this.refreshCatalog();
      }),
      vscode.languages.registerHoverProvider(selector, { provideHover: (d, p) => this.hover(d, p) }),
      vscode.languages.registerCodeActionsProvider(selector, { provideCodeActions: (d, r) => this.actions(d, r) }, {
        providedCodeActionKinds: [vscode.CodeActionKind.QuickFix],
      }),
      vscode.commands.registerCommand("policypeek.auditWorkspace", () => this.auditCommand()),
      vscode.commands.registerCommand("policypeek.generateReport", () => this.reportCommand()),
      vscode.commands.registerCommand("policypeek.generateHtmlReport", () => this.htmlReportCommand()),
      vscode.commands.registerCommand("policypeek.refreshScan", () => this.refreshCommand()),
      vscode.commands.registerCommand("policypeek.openConfig", (folder?: unknown) => this.openConfigCommand(folder)),
      vscode.commands.registerCommand("policypeek.openVendorPage", (node?: TreeNode) => this.openVendorCommand(node)),
      vscode.commands.registerCommand("policypeek.allowDomain", (folder: string, domain: string) => this.allow(folder, domain)),
    );
    const timer = setInterval(() => void this.refreshCatalog(), DAY_MS / 24);
    this.context.subscriptions.push({ dispose: () => clearInterval(timer) });
    void this.refreshCatalog();
    return this.scanAll();
  }

  // --- Scanning ---

  private locate(uri: vscode.Uri): { folder: string; path: string } | null {
    if (uri.scheme !== "file") return null;
    const folder = vscode.workspace.getWorkspaceFolder(uri)?.uri.fsPath;
    return folder ? { folder, path: relative(folder, uri.fsPath).split(sep).join("/") } : null;
  }

  private edited(doc: vscode.TextDocument): void {
    const at = this.locate(doc.uri);
    if (!at) return;
    if (at.path === CONFIG_FILE) this.later(at.folder, null);
    else if (this.folders.get(at.folder)?.scans.has(at.path)) this.later(at.folder, at.path);
  }

  /** `path` null rescans the folder. */
  private later(folder: string, path: string | null): void {
    const key = `${folder}\n${path ?? ""}`;
    clearTimeout(this.timers.get(key));
    this.timers.set(key, setTimeout(() => {
      this.timers.delete(key);
      void this.run(() => (path === null ? this.scanFolder(folder) : this.scanFile(folder, path)));
    }, path === null ? 500 : 250));
  }

  private run(work: () => Promise<void>): Promise<void> {
    // The error itself could quote a file, so it isn't logged.
    this.queue = this.queue.then(work).catch(() => this.output.appendLine("A scan failed. The last result is still shown."));
    return this.queue;
  }

  /** `full` also scans source files, as the command-line tool does. */
  private scanAll(full = false): Promise<void> {
    const open = (vscode.workspace.workspaceFolders ?? []).filter((f) => f.uri.scheme === "file").map((f) => f.uri.fsPath);
    return this.run(async () => {
      for (const folder of this.folders.keys()) {
        if (open.includes(folder)) continue;
        this.folders.delete(folder);
        this.fullScans.delete(folder);
      }
      for (const folder of open) await this.scanFolder(folder, full);
      this.publish();
    });
  }

  /** The editor's text if the file is open, so unsaved edits count. */
  private async read(folder: string, path: string): Promise<string | null> {
    const full = join(folder, path);
    const doc = vscode.workspace.textDocuments.find((d) => d.uri.scheme === "file" && d.uri.fsPath === full);
    return doc ? doc.getText() : readPlainFile(full);
  }

  private async readConfig(folder: string): Promise<{ config: PolicyConfig; text: string | null; error: string | null }> {
    const info = await lstat(join(folder, CONFIG_FILE)).catch(() => null);
    if (!info) return { config: DEFAULT_CONFIG, text: null, error: null };
    const text = info.isFile() ? await this.read(folder, CONFIG_FILE) : null;
    if (text === null) return { config: DEFAULT_CONFIG, text, error: `${CONFIG_FILE}: could not be read. It must be a normal file.` };
    let raw: unknown;
    try {
      raw = parseJsonc(text);
    } catch {
      return { config: DEFAULT_CONFIG, text, error: `${CONFIG_FILE}: not valid JSON` };
    }
    try {
      return { config: validateConfig(raw), text, error: null };
    } catch (e) {
      return { config: DEFAULT_CONFIG, text, error: (e as Error).message };
    }
  }

  private async scanFolder(folder: string, full = false): Promise<void> {
    if (!vscode.workspace.workspaceFolders?.some((f) => f.uri.fsPath === folder)) return;
    const { config, error } = await this.readConfig(folder);
    const state: FolderState = { scans: new Map(), config, configError: error, audit: null, findings: [] };
    for (const path of await findWatchedFiles(folder, config.ignore_paths)) {
      const text = await this.read(folder, path);
      if (text !== null) this.addScan(state, path, text);
    }
    const last = this.fullScans.get(folder);
    if (!error && (full || (last && last.settings !== settingsOf(config)))) this.scanEverything(folder, config);
    this.folders.set(folder, state);
    await this.judge(folder, state);
  }

  private async scanFile(folder: string, path: string): Promise<void> {
    const state = this.folders.get(folder);
    if (!state?.scans.has(path)) return;
    const text = await this.read(folder, path);
    // Half-typed JSON keeps the last result until it parses again.
    if (text === null || !this.addScan(state, path, text)) return;
    await this.judge(folder, state);
  }

  private addScan(state: FolderState, path: string, text: string): boolean {
    try {
      state.scans.set(path, scanText(path, text));
      return true;
    } catch {
      if (!state.scans.has(path)) state.scans.set(path, { detections: [], remoteHosts: [], columns: new Map() });
      return false;
    }
  }

  private async judge(folder: string, state: FolderState): Promise<void> {
    if (state.configError) {
      // Not judged by a fallback policy: that could show a pass the real one wouldn't give.
      state.audit = null;
      state.findings = [];
    } else {
      const live = vendorsIn(state.scans.values(), state.config.custom_mappings);
      state.audit = await this.audit(folder, state.config, withSourceFiles(live, this.fullScans.get(folder)?.vendors ?? []));
      state.findings = findingsOf(state.audit, state.config).map((f) => {
        const [from, to] = state.scans.get(f.file)?.columns.get(`${f.line}:${f.identifier}`) ?? [0, 0];
        return { ...f, range: new vscode.Range(f.line - 1, from, f.line - 1, to) };
      });
    }
    this.publish();
  }

  private audit(folder: string, config: PolicyConfig, vendors: AuditOutput["vendors"]): Promise<AuditOutput> {
    return auditVendors({ vendors, config, catalog: catalogOf(this.catalog), project: { name: basename(folder) || "project" } });
  }

  // --- What the editor shows ---

  private publish(): void {
    this.diagnostics.clear();
    for (const [folder, state] of this.folders) {
      const byFile = new Map<string, vscode.Diagnostic[]>();
      for (const f of state.findings) {
        // Source files aren't followed as they change, so an underline there could sit on the wrong line.
        if (!state.scans.has(f.file)) continue;
        const d = new vscode.Diagnostic(f.range, f.message, SEVERITY[f.severity]);
        d.source = "PolicyPeek";
        d.code = f.evidenceUrl ? { value: f.rule, target: vscode.Uri.parse(f.evidenceUrl) } : f.rule;
        byFile.set(f.file, [...(byFile.get(f.file) ?? []), d]);
      }
      if (state.configError) {
        byFile.set(CONFIG_FILE, [new vscode.Diagnostic(new vscode.Range(0, 0, 0, 1), state.configError, SEVERITY.error)]);
      }
      for (const [file, list] of byFile) this.diagnostics.set(vscode.Uri.file(join(folder, file)), list);
    }
    this.tree.refresh();
    this.view.message = this.folders.size > this.fullScans.size && [...this.folders.values()].some((s) => s.findings.length)
      ? "Manifests and configs only. Refresh to include source files."
      : undefined;
    const states = [...this.folders.values()];
    if (!states.length) return this.status.hide();
    const results = states.flatMap((s) => s.audit?.result ?? []);
    const broken = states.filter((s) => s.configError).length;
    this.status.text = statusText(results, broken);
    this.status.backgroundColor =
      broken || results.some((r) => !r.passed) ? new vscode.ThemeColor("statusBarItem.errorBackground") : undefined;
    this.status.tooltip = `From manifests, env templates and MCP configs, and source files after a full scan. Catalog checked ${this.catalog.date}.\nClick to audit the workspace, including source files.`;
    this.status.show();
  }

  private at(doc: vscode.TextDocument, range: vscode.Range): { folder: string; state: FolderState; found: Placed[] } | null {
    const at = this.locate(doc.uri);
    const state = at && this.folders.get(at.folder);
    if (!at || !state || !isWatchedFile(at.path)) return null;
    return { folder: at.folder, state, found: state.findings.filter((f) => f.file === at.path && f.range.intersection(range)) };
  }

  private hover(doc: vscode.TextDocument, position: vscode.Position): vscode.Hover | undefined {
    const here = this.at(doc, new vscode.Range(position, position));
    if (!here?.found.length) return undefined;
    const seen = new Set<string>();
    const cards = here.found.filter((f) => !seen.has(f.domain) && seen.add(f.domain)).map((f) => {
      const tool = this.catalog.tools.get(f.domain);
      // Not trusted, so a link in it can't run a command.
      return new vscode.MarkdownString(tool ? hoverMarkdown(tool, here.state.config.context) : unknownHover(f.domain), true);
    });
    return new vscode.Hover(cards, here.found[0]!.range);
  }

  private actions(doc: vscode.TextDocument, range: vscode.Range): vscode.CodeAction[] {
    const here = this.at(doc, range);
    if (!here) return [];
    const out = new Map<string, vscode.CodeAction>();
    const add = (title: string, f: Placed, command: string, args: unknown[]) => {
      const action = new vscode.CodeAction(title, vscode.CodeActionKind.QuickFix);
      action.command = { title, command, arguments: args };
      action.diagnostics = this.diagnostics.get(doc.uri)?.filter((d) => d.range.isEqual(f.range) && d.message === f.message);
      out.set(title, action);
    };
    for (const f of here.found) {
      const name = f.evaluation?.name ?? f.domain;
      if (f.optOutUrl?.startsWith("https://")) add(`Open vendor opt-out page (${name})`, f, "vscode.open", [vscode.Uri.parse(f.optOutUrl)]);
      if (f.evidenceUrl) add(`Open PolicyPeek evidence card (${name})`, f, "vscode.open", [vscode.Uri.parse(f.evidenceUrl)]);
      if (f.canAllow) add(`Allow ${f.domain} in ${CONFIG_FILE}`, f, "policypeek.allowDomain", [here.folder, f.domain]);
    }
    return [...out.values()];
  }

  private treeRoots(): TreeNode[] {
    const roots = [...this.folders].map(([folder, state]): TreeNode => {
      const problem: TreeNode = {
        id: `${folder}\nproblem`, kind: "problem", label: `${CONFIG_FILE} needs fixing`,
        description: state.configError ?? "", tooltip: state.configError ?? "", icon: "error", color: "list.errorForeground",
      };
      const columns = new Map(state.findings.map((f) => [f, [f.range.start.character, f.range.end.character] as [number, number]]));
      const children = state.audit
        ? vendorGroups(folder, state.findings, state.audit, state.config, (f) => columns.get(f as Placed) ?? [0, 0])
        : state.configError ? [problem] : [];
      return { id: folder, kind: "folder", label: basename(folder) || folder, icon: "root-folder", tooltip: folder, children };
    });
    return roots.length === 1 ? roots[0]!.children! : roots.filter((r) => r.children!.length);
  }

  // --- Commands ---

  private async refreshCommand(): Promise<void> {
    await vscode.window.withProgress({ location: { viewId: VIEW } }, () => this.scanAll(true));
  }

  /** Null when nothing is open, or the user picked nothing. */
  private async pickFolder(): Promise<string | null> {
    const folders = [...this.folders.keys()];
    if (!folders.length) void vscode.window.showInformationMessage("Open a folder first.");
    const folder = folders.length > 1 ? (await vscode.window.showWorkspaceFolderPick())?.uri.fsPath : folders[0];
    return folder && this.folders.has(folder) ? folder : null;
  }

  private async openConfigCommand(from?: unknown): Promise<void> {
    const folder = typeof from === "string" && this.folders.has(from) ? from : await this.pickFolder();
    if (!folder) return;
    const path = join(folder, CONFIG_FILE);
    const info = await lstat(path).catch(() => null);
    // A link could point at a real .env.
    if (info && !info.isFile()) return void vscode.window.showErrorMessage(`${CONFIG_FILE} is not a normal file, so it was not opened.`);
    try {
      // "wx" never replaces a file that appeared in the meantime.
      if (!info) await writeFile(path, NEW_CONFIG, { flag: "wx" });
    } catch {
      return void vscode.window.showErrorMessage(`Could not create ${CONFIG_FILE}.`);
    }
    await vscode.window.showTextDocument(vscode.Uri.file(path));
  }

  /** From a vendor's own button, else the vendor selected in the sidebar, else a list to pick from. */
  private async openVendorCommand(node?: TreeNode): Promise<void> {
    let links: VendorLink[] | undefined = node?.links ?? this.view.selection[0]?.links;
    if (!links) {
      const vendors = new Map<string, TreeNode>();
      const collect = (n: TreeNode): void => {
        if (n.kind !== "vendor") n.children?.forEach(collect);
        else if (n.links?.length) vendors.set(n.id.split("\n")[1]!, n);
      };
      this.treeRoots().forEach(collect);
      if (!vendors.size) return void vscode.window.showInformationMessage("No vendor with a policy link was found.");
      const items = [...vendors.values()].map((n) => ({ label: n.label, description: n.description, links: n.links }));
      links = (await vscode.window.showQuickPick(items, { placeHolder: "Which vendor?" }))?.links;
      if (!links) return;
    }
    if (!links.length) return void vscode.window.showInformationMessage("We have no policy link on file for this vendor.");
    const choice = links.length === 1
      ? links[0]
      : (await vscode.window.showQuickPick(links.map((l) => ({ label: l.title, description: l.url, url: l.url })), { placeHolder: "Which page?" }));
    // Checked again here: other extensions can call this command with anything.
    const url = safeUrl(choice?.url);
    if (url) await vscode.env.openExternal(vscode.Uri.parse(url, true));
  }

  private async allow(folder: string, domain: string): Promise<void> {
    if (!this.folders.has(folder)) return;
    const { text, error } = await this.readConfig(folder);
    if (error) return void vscode.window.showErrorMessage(`Fix this first. ${error}`);
    const uri = vscode.Uri.file(join(folder, CONFIG_FILE));
    const next = allowDomain(text, domain);
    const edit = new vscode.WorkspaceEdit();
    if (text === null) edit.createFile(uri, { contents: Buffer.from(next) });
    else {
      const doc = await vscode.workspace.openTextDocument(uri);
      edit.replace(uri, new vscode.Range(doc.positionAt(0), doc.positionAt(doc.getText().length)), next);
    }
    if (!(await vscode.workspace.applyEdit(edit))) return void vscode.window.showErrorMessage(`Could not change ${CONFIG_FILE}.`);
    // This loosens the policy, so show the change. Saving it is up to the user.
    await vscode.window.showTextDocument(uri);
    this.later(folder, null);
  }

  /** The CLI's full scan, which also looks for vendor API hosts in source files. It never opens a real `.env`. */
  private scanEverything(folder: string, config: PolicyConfig): ScanResult {
    const scan = scanDirectory(folder, { ignorePaths: config.ignore_paths, customMappings: config.custom_mappings });
    for (const w of scan.warnings) this.output.appendLine(`warning: ${w}`);
    this.fullScans.set(folder, { settings: settingsOf(config), vendors: scan.vendors });
    return scan;
  }

  private async fullAudit(folder: string): Promise<ScanRun | null> {
    const { config, error } = await this.readConfig(folder);
    if (error) {
      void vscode.window.showErrorMessage(error);
      return null;
    }
    return vscode.window.withProgress({ location: vscode.ProgressLocation.Window, title: "PolicyPeek: scanning" }, async () => {
      const { vendors, warnings } = this.scanEverything(folder, config);
      // So the sidebar lists what the report does.
      await this.run(() => this.scanFolder(folder));
      return { ...(await this.audit(folder, config, vendors)), config, warnings };
    });
  }

  private async auditCommand(): Promise<void> {
    if (!this.folders.size) return void vscode.window.showInformationMessage("Open a folder to audit it.");
    this.output.clear();
    let failed = false;
    let vendors = 0;
    for (const folder of this.folders.keys()) {
      const audit = await this.fullAudit(folder);
      if (!audit) return;
      this.output.appendLine(`${basename(folder)}${formatPretty(audit, (_, t) => t)}`);
      failed ||= !audit.result.passed;
      vendors += audit.result.summary.total_vendors;
    }
    this.output.show(true);
    const text = `PolicyPeek found ${vendors} AI vendor${vendors === 1 ? "" : "s"}. ${failed ? "Policy check failed." : "Policy check passed."}`;
    void (failed ? vscode.window.showWarningMessage(text) : vscode.window.showInformationMessage(text));
  }

  private async reportCommand(): Promise<void> {
    const path = await this.writeReport(REPORT, formatMarkdown);
    if (path) await vscode.window.showTextDocument(vscode.Uri.file(path));
  }

  /** The same page as `policypeek report --format html`, made here from the catalog in use. */
  private async htmlReportCommand(): Promise<void> {
    const path = await this.writeReport(HTML_REPORT, formatHtml);
    if (!path) return;
    const uri = vscode.Uri.file(path);
    const answer = await vscode.window.showInformationMessage(`Wrote ${HTML_REPORT}.`, "Open in Browser", "Open in Editor");
    // A remote folder's files can't be opened by the local browser.
    if (answer === "Open in Editor" || (answer === "Open in Browser" && !(await vscode.env.openExternal(uri)))) await vscode.window.showTextDocument(uri);
  }

  /** The path written, or null. Asks before replacing a file that differs. */
  private async writeReport(name: string, format: (run: ScanRun) => string): Promise<string | null> {
    const folder = await this.pickFolder();
    const audit = folder && (await this.fullAudit(folder));
    if (!folder || !audit) return null;
    const text = format(audit);
    const path = join(folder, name);
    const info = await lstat(path).catch(() => null);
    if (info && !info.isFile()) {
      void vscode.window.showErrorMessage(`${name} is not a normal file, so it was left alone.`);
      return null;
    }
    if (info && (await readPlainFile(path)) !== text) {
      const answer = await vscode.window.showWarningMessage(`Replace the existing ${name}?`, { modal: true }, "Replace");
      if (answer !== "Replace") return null;
    }
    await writeFile(path, text);
    return path;
  }

  // --- Optional catalog update ---

  private async refreshCatalog(): Promise<void> {
    const on = vscode.workspace.getConfiguration("policypeek").get("catalogRefresh") === "daily";
    const stored = this.context.globalState.get<{ at: number; dataset: unknown }>(STORED);
    const use = (dataset: unknown) => {
      const next = mergeDataset(BUNDLED, dataset);
      if (next.date === this.catalog.date) return;
      this.catalog = next;
      void this.scanAll();
    };
    if (!on) return use(null);
    if (stored) use(stored.dataset);
    if (stored && Date.now() - stored.at < DAY_MS) return;
    try {
      const dataset = await fetchDataset();
      await this.context.globalState.update(STORED, { at: Date.now(), dataset });
      use(dataset);
    } catch {
      // Offline or blocked. The catalog in use stays, and its date is in the tooltip.
      await this.context.globalState.update(STORED, { at: Date.now(), dataset: stored?.dataset ?? null });
    }
  }
}

export function activate(context: vscode.ExtensionContext): Promise<void> {
  return new PolicyPeek(context).start();
}
export function deactivate(): void {}

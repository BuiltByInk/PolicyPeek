import { readFileSync } from "node:fs";
import { sep } from "node:path";

/** The parts of the VS Code API the extension uses, recording what it is given. */
export function fakeVscode(root: string, settings: Record<string, unknown> = {}) {
  class Position {
    line: number; character: number; constructor(line: number, character: number) { this.line = line; this.character = character; }
  }
  class Range {
    readonly start: Position;
    readonly end: Position;
    constructor(a: Position | number, b: Position | number, c?: number, d?: number) {
      this.start = typeof a === "number" ? new Position(a, b as number) : a;
      this.end = typeof a === "number" ? new Position(c!, d!) : (b as Position);
    }
    intersection(o: Range) {
      const n = (p: Position) => p.line * 1e6 + p.character;
      return n(this.start) <= n(o.end) && n(o.start) <= n(this.end) ? this : undefined;
    }
    isEqual(o: Range) {
      return JSON.stringify(this) === JSON.stringify(o);
    }
  }
  const file = (fsPath: string) => ({ scheme: "file", fsPath, toString: () => `file://${fsPath}` });
  type Uri = ReturnType<typeof file>;
  const event = () => {
    const listeners: ((x: unknown) => void)[] = [];
    return { on: (f: (x: unknown) => void) => (listeners.push(f), { dispose() {} }), fire: (x: unknown) => listeners.forEach((f) => f(x)) };
  };
  const events = { change: event(), close: event(), folders: event(), config: event(), created: event(), changed: event(), deleted: event() };
  const seen = {
    diagnostics: new Map<string, any[]>(),
    status: {} as any,
    output: [] as string[],
    messages: [] as string[],
    edits: [] as any[],
    shown: [] as string[],
    commands: new Map<string, (...a: any[]) => any>(),
    hover: null as any,
    actions: null as any,
    answer: undefined as string | undefined,
    /** Links and files handed to the browser. */
    external: [] as string[],
    quickPicks: [] as any[][],
    pick: (items: any[]): any => items[0],
    tree: null as any,
    view: null as any,
    treeChanges: 0,
  };
  const documents: any[] = [];
  const doc = (path: string, text: () => string) => ({
    uri: file(`${root}${sep}${path}`),
    getText: text,
    positionAt: (n: number) => new Position(0, n),
  });
  const message = async (text: string) => (seen.messages.push(text), seen.answer);
  const api = {
    Position, Range,
    Diagnostic: class { range: Range; message: string; severity: number; constructor(range: Range, message: string, severity: number) { this.range = range; this.message = message; this.severity = severity; } },
    DiagnosticSeverity: { Error: 0, Warning: 1, Information: 2 },
    StatusBarAlignment: { Left: 1 },
    ThemeColor: class { id: string; constructor(id: string) { this.id = id; } },
    ThemeIcon: class { static File = { id: "file" }; id: string; color: unknown; constructor(id: string, color?: unknown) { this.id = id; this.color = color; } },
    TreeItemCollapsibleState: { None: 0, Collapsed: 1, Expanded: 2 },
    TreeItem: class { label: string; collapsibleState: number; constructor(label: string, state: number) { this.label = label; this.collapsibleState = state; } },
    EventEmitter: class { private e = event(); event = this.e.on; fire(x: unknown) { this.e.fire(x); } dispose() {} },
    env: { openExternal: async (u: any) => (seen.external.push(String(u)), true) },
    MarkdownString: class { isTrusted = undefined; value: string; supportThemeIcons: boolean; constructor(value: string, supportThemeIcons: boolean) { this.value = value; this.supportThemeIcons = supportThemeIcons; } },
    Hover: class { contents: any[]; range: Range; constructor(contents: any[], range: Range) { this.contents = contents; this.range = range; } },
    CodeActionKind: { QuickFix: "quickfix" },
    CodeAction: class { title: string; kind: string; constructor(title: string, kind: string) { this.title = title; this.kind = kind; } },
    ProgressLocation: { Window: 10 },
    WorkspaceEdit: class {
      ops: any[] = [];
      createFile(uri: Uri, o: any) { this.ops.push({ create: uri.fsPath, text: String(o.contents) }); }
      replace(uri: Uri, _range: Range, text: string) { this.ops.push({ replace: uri.fsPath, text }); }
    },
    Uri: { file, parse: (s: string) => ({ scheme: s.split(":")[0], toString: () => s }) },
    languages: {
      createDiagnosticCollection: () => ({
        set: (u: Uri, l: any[]) => seen.diagnostics.set(u.fsPath.slice(root.length + 1).split(sep).join("/"), l),
        get: (u: Uri) => seen.diagnostics.get(u.fsPath.slice(root.length + 1).split(sep).join("/")),
        clear: () => seen.diagnostics.clear(),
        dispose() {},
      }),
      registerHoverProvider: (_s: unknown, p: any) => ((seen.hover = p.provideHover), { dispose() {} }),
      registerCodeActionsProvider: (_s: unknown, p: any) => ((seen.actions = p.provideCodeActions), { dispose() {} }),
    },
    window: {
      createStatusBarItem: () => Object.assign(seen.status, { show() { seen.status.visible = true; }, hide() { seen.status.visible = false; }, dispose() {} }),
      createOutputChannel: () => ({ appendLine: (s: string) => seen.output.push(s), clear: () => (seen.output.length = 0), show() {}, dispose() {} }),
      showInformationMessage: message, showWarningMessage: message, showErrorMessage: message,
      showTextDocument: async (u: Uri) => seen.shown.push(u.fsPath),
      showQuickPick: async (items: any[]) => (seen.quickPicks.push(items), seen.pick(items)),
      showWorkspaceFolderPick: async () => undefined,
      createTreeView: (_id: string, o: any) => {
        seen.tree = o.treeDataProvider;
        seen.tree.onDidChangeTreeData(() => seen.treeChanges++);
        return (seen.view = { selection: [], message: undefined, dispose() {} });
      },
      withProgress: (_o: unknown, work: () => unknown) => work(),
    },
    workspace: {
      workspaceFolders: [{ uri: file(root) }],
      textDocuments: documents,
      getWorkspaceFolder: (u: Uri) => (u.fsPath.startsWith(root + sep) ? { uri: file(root) } : undefined),
      createFileSystemWatcher: () => ({ onDidCreate: events.created.on, onDidChange: events.changed.on, onDidDelete: events.deleted.on, dispose() {} }),
      onDidChangeTextDocument: events.change.on,
      onDidCloseTextDocument: events.close.on,
      onDidChangeWorkspaceFolders: events.folders.on,
      onDidChangeConfiguration: events.config.on,
      getConfiguration: () => ({ get: (k: string) => settings[k] }),
      openTextDocument: async (u: Uri) => doc(u.fsPath.slice(root.length + 1), () => readFileSync(u.fsPath, "utf8")),
      applyEdit: async (e: any) => (seen.edits.push(...e.ops), true),
    },
    commands: { registerCommand: (id: string, f: any) => (seen.commands.set(id, f), { dispose() {} }) },
  };
  return { api, seen, events, documents, doc };
}

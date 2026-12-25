import { join } from "node:path";
import * as vscode from "vscode";
import type { TreeNode } from "./tree.ts";

export const VIEW = "policypeek.stack";

/** Draws the nodes it is given. `load` waits for a running scan. */
export class StackView implements vscode.TreeDataProvider<TreeNode>, vscode.Disposable {
  private readonly changed = new vscode.EventEmitter<void>();
  readonly onDidChangeTreeData = this.changed.event;
  private readonly load: () => Promise<TreeNode[]>;

  constructor(load: () => Promise<TreeNode[]>) {
    this.load = load;
  }
  refresh(): void {
    this.changed.fire();
  }
  dispose(): void {
    this.changed.dispose();
  }

  getChildren(node?: TreeNode): vscode.ProviderResult<TreeNode[]> {
    return node ? (node.children ?? []) : this.load();
  }

  getTreeItem(node: TreeNode): vscode.TreeItem {
    const { None, Collapsed, Expanded } = vscode.TreeItemCollapsibleState;
    const item = new vscode.TreeItem(node.label, !node.children ? None : node.kind === "vendor" ? Collapsed : Expanded);
    item.id = node.id;
    item.description = node.description;
    item.tooltip = node.tooltip;
    if (node.icon) item.iconPath = new vscode.ThemeIcon(node.icon, node.color ? new vscode.ThemeColor(node.color) : undefined);
    // package.json shows the link button on "vendorWithLinks" only.
    item.contextValue = node.kind === "vendor" && node.links?.length ? "vendorWithLinks" : node.kind;
    if (node.at) {
      const { folder, file, line, columns } = node.at;
      const selection = new vscode.Range(line - 1, columns[0], line - 1, columns[1]);
      item.resourceUri = vscode.Uri.file(join(folder, file));
      item.iconPath = vscode.ThemeIcon.File;
      item.command = { title: "Go to Line", command: "vscode.open", arguments: [item.resourceUri, { selection }] };
    } else if (node.kind === "problem") {
      item.command = { title: "Open policypeek.json", command: "policypeek.openConfig", arguments: [node.id.split("\n")[0]] };
    }
    return item;
  }
}

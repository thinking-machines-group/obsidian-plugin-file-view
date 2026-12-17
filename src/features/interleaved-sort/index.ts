import { EventRef, Notice, WorkspaceLeaf } from "obsidian";
import type { FeatureContext, PluginFeature } from "../types";
import { compareItems } from "./comparator";
import type { FileExplorerView, FileTreeItem } from "./types";

const LOG = "[autowiki:interleaved-sort]";

export class InterleavedSortFeature implements PluginFeature {
  readonly id = "interleaved-sort" as const;
  readonly name = "Interleaved File Explorer sort";
  readonly description =
    "Sorts files and folders together in one merged list so Johnny Decimal IDs display in true numeric order.";
  readonly defaultEnabled = true;

  private ctx: FeatureContext | null = null;
  private enabled = false;
  private restorers: Array<() => void> = [];
  private eventRefs: EventRef[] = [];
  private patchStatus = "not attempted";

  registerCommands(ctx: FeatureContext): void {
    ctx.plugin.addCommand({
      id: "interleaved-sort-diagnose",
      name: "Interleaved sort: Diagnose File Explorer internals",
      checkCallback: (checking) => {
        if (!ctx.isEnabled(this.id)) return false;
        if (!checking) this.diagnose();
        return true;
      },
    });

    ctx.plugin.addCommand({
      id: "interleaved-sort-reapply",
      name: "Interleaved sort: Re-apply sort patch",
      checkCallback: (checking) => {
        if (!ctx.isEnabled(this.id)) return false;
        if (!checking) {
          this.unpatch();
          this.tryPatch();
          new Notice(`${LOG} ${this.patchStatus}`);
        }
        return true;
      },
    });
  }

  enable(ctx: FeatureContext): void {
    this.ctx = ctx;
    this.enabled = true;

    ctx.app.workspace.onLayoutReady(() => {
      if (this.enabled) this.tryPatch();
    });

    const ref = ctx.app.workspace.on("layout-change", () => {
      if (this.enabled && this.restorers.length === 0) {
        this.tryPatch();
      }
    });
    this.eventRefs.push(ref);

    if (ctx.app.workspace.layoutReady) {
      this.tryPatch();
    }
  }

  disable(ctx: FeatureContext): void {
    this.enabled = false;
    while (this.eventRefs.length > 0) {
      const ref = this.eventRefs.pop();
      if (ref) ctx.app.workspace.offref(ref);
    }
    this.unpatch();
    this.requestResort();
    this.ctx = null;
  }

  private getView(): FileExplorerView | null {
    const app = this.ctx?.app;
    if (!app) return null;
    const leaf: WorkspaceLeaf | undefined = app.workspace.getLeavesOfType("file-explorer")[0];
    return (leaf?.view as unknown as FileExplorerView) ?? null;
  }

  private requestResort(): void {
    const view = this.getView();
    if (!view) return;
    if (typeof view.requestSort === "function") view.requestSort();
    else if (typeof view.sort === "function") view.sort();
  }

  private unpatch(): void {
    while (this.restorers.length > 0) {
      try {
        this.restorers.pop()!();
      } catch (err) {
        console.error(LOG, "restore failed", err);
      }
    }
    this.patchStatus = "unpatched";
  }

  private tryPatch(): void {
    if (this.restorers.length > 0) return;
    const view = this.getView();
    if (!view) {
      this.patchStatus = "no file-explorer view";
      console.warn(LOG, this.patchStatus);
      return;
    }

    // Strategy 1: patch FolderTreeItem.prototype.sort
    const rootItem = view.fileItems?.["/"];
    if (rootItem) {
      const proto = Object.getPrototypeOf(rootItem) as FileTreeItem;
      if (typeof proto.sort === "function") {
        this.patchFolderSort(proto, view);
        return;
      }
    }

    // Strategy 2: patch FileExplorerView.prototype methods commonly used to produce sorted children
    const viewProto = Object.getPrototypeOf(view) as Record<string, unknown>;
    const candidateNames = ["getSortedFolderItems", "getSortedFileItems", "sortItems", "sort"];
    for (const name of candidateNames) {
      if (typeof viewProto[name] === "function") {
        this.patchViewMethod(viewProto, name, view);
        return;
      }
    }

    this.patchStatus = "no sort surface found (run Diagnose command)";
    console.warn(LOG, this.patchStatus, {
      viewKeys: Object.getOwnPropertyNames(viewProto),
      rootKeys: rootItem ? Object.getOwnPropertyNames(Object.getPrototypeOf(rootItem)) : null,
    });
  }

  private patchFolderSort(proto: FileTreeItem, view: FileExplorerView): void {
    const original = proto.sort!;
    const childrenProp = this.detectChildrenProp(view.fileItems);
    proto.sort = function patchedSort(this: FileTreeItem) {
      const order = view.sortOrder ?? "alphabetical";
      const rawAny = this as unknown as Record<string, unknown>;
      const raw = (childrenProp ? rawAny[childrenProp] : rawAny.children) as
        | FileTreeItem[]
        | undefined;
      if (!Array.isArray(raw) || !this.vChildren) {
        return (original as (...a: unknown[]) => unknown).apply(
          this,
          arguments as unknown as unknown[]
        );
      }
      const merged = raw.slice().sort((a, b) => compareItems(order, a, b));
      if (typeof this.vChildren.setChildren === "function") {
        this.vChildren.setChildren(merged);
      } else if (this.vChildren._children) {
        this.vChildren._children = merged;
      } else {
        this.vChildren.children = merged;
      }
    };
    this.restorers.push(() => {
      proto.sort = original;
    });
    this.patchStatus = `patched FolderTreeItem.sort (children prop: ${childrenProp ?? "children"})`;
    console.info(LOG, this.patchStatus);
    this.requestResort();
  }

  private patchViewMethod(
    viewProto: Record<string, unknown>,
    name: string,
    view: FileExplorerView
  ): void {
    const original = viewProto[name] as (...args: unknown[]) => unknown;
    viewProto[name] = function patched(this: unknown, ...args: unknown[]) {
      const result = original.apply(this, args);
      if (Array.isArray(result) && result.length > 0 && (result[0] as FileTreeItem).file) {
        const order = view.sortOrder ?? "alphabetical";
        return result
          .slice()
          .sort((a, b) => compareItems(order, a as FileTreeItem, b as FileTreeItem));
      }
      return result;
    } as unknown;
    this.restorers.push(() => {
      viewProto[name] = original;
    });
    this.patchStatus = `patched view.${name}`;
    console.info(LOG, this.patchStatus);
    this.requestResort();
  }

  private detectChildrenProp(fileItems: Record<string, FileTreeItem> | undefined): string | null {
    if (!fileItems) return null;
    for (const item of Object.values(fileItems)) {
      const anyItem = item as unknown as Record<string, unknown>;
      for (const k of ["children", "tChildren", "_children"]) {
        const v = anyItem[k];
        if (Array.isArray(v) && v.length > 0 && (v[0] as FileTreeItem).file) return k;
      }
    }
    return null;
  }

  private diagnose(): void {
    const view = this.getView();
    const lines: string[] = [];
    lines.push(`status: ${this.patchStatus}`);
    if (!view) {
      lines.push("no file-explorer view");
    } else {
      const viewProto = Object.getPrototypeOf(view) as object;
      lines.push(`view prototype: ${Object.getOwnPropertyNames(viewProto).join(", ")}`);
      const root = view.fileItems?.["/"];
      if (root) {
        const rootProto = Object.getPrototypeOf(root) as object;
        lines.push(`root item prototype: ${Object.getOwnPropertyNames(rootProto).join(", ")}`);
        lines.push(`root item own keys: ${Object.keys(root).join(", ")}`);
        const childrenProp = this.detectChildrenProp(view.fileItems);
        lines.push(`detected children prop: ${childrenProp ?? "none"}`);
        if (childrenProp) {
          const c = (root as unknown as Record<string, FileTreeItem[]>)[childrenProp];
          lines.push(`root.${childrenProp} length: ${c?.length ?? "n/a"}`);
        }
        lines.push(
          `vChildren keys: ${root.vChildren ? Object.keys(root.vChildren).join(", ") : "n/a"}`
        );
      } else {
        lines.push("no root file item");
      }
      lines.push(`sortOrder: ${view.sortOrder}`);
    }
    const out = lines.join("\n");
    console.group(LOG + " diagnose");
    console.log(out);
    console.log("view:", view);
    console.log("root:", view?.fileItems?.["/"]);
    console.groupEnd();
    new Notice(out, 15000);
  }
}

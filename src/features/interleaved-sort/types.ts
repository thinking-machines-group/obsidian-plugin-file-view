import type { TAbstractFile, View } from "obsidian";

export type SortOrder =
  | "alphabetical"
  | "alphabeticalReverse"
  | "byModifiedTime"
  | "byModifiedTimeReverse"
  | "byCreatedTime"
  | "byCreatedTimeReverse";

export interface SortableFile {
  name: string;
  basename?: string;
  stat?: {
    mtime: number;
    ctime: number;
  };
}

export interface SortableItem {
  file: SortableFile;
}

export interface FileTreeItem extends SortableItem {
  file: TAbstractFile;
  children?: FileTreeItem[];
  vChildren?: {
    setChildren?: (items: FileTreeItem[]) => void;
    _children?: FileTreeItem[];
    children?: FileTreeItem[];
  };
  sort?: (...args: unknown[]) => unknown;
}

export interface FileExplorerView extends View {
  sortOrder?: SortOrder;
  fileItems?: Record<string, FileTreeItem>;
  requestSort?: () => void;
  sort?: () => void;
}

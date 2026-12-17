import type { SortOrder, SortableFile, SortableItem } from "./types";

export function sortKey(file: SortableFile): string {
  return (typeof file.basename === "string" ? file.basename : file.name).toLowerCase();
}

export function mtime(item: SortableItem): number {
  return typeof item.file.stat?.mtime === "number" ? item.file.stat.mtime : 0;
}

export function ctime(item: SortableItem): number {
  return typeof item.file.stat?.ctime === "number" ? item.file.stat.ctime : 0;
}

export function compareItems(
  order: SortOrder,
  a: SortableItem,
  b: SortableItem
): number {
  switch (order) {
    case "alphabeticalReverse":
      return sortKey(b.file).localeCompare(sortKey(a.file), undefined, { numeric: true });
    case "byModifiedTime":
      return mtime(b) - mtime(a);
    case "byModifiedTimeReverse":
      return mtime(a) - mtime(b);
    case "byCreatedTime":
      return ctime(b) - ctime(a);
    case "byCreatedTimeReverse":
      return ctime(a) - ctime(b);
    case "alphabetical":
    default:
      return sortKey(a.file).localeCompare(sortKey(b.file), undefined, { numeric: true });
  }
}

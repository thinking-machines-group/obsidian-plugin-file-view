import { describe, expect, it } from "vitest";
import { compareItems, ctime, mtime, sortKey } from "../src/features/interleaved-sort/comparator";
import type { SortableItem } from "../src/features/interleaved-sort/types";

function makeFile(basename: string, stat = { mtime: 0, ctime: 0 }): SortableItem {
  return {
    file: {
      name: `${basename}.md`,
      basename,
      stat,
    },
  };
}

function makeFolder(name: string): SortableItem {
  return {
    file: {
      name,
    },
  };
}

describe("interleaved-sort comparator", () => {
  it("extracts lowercase basename for files and name for folders", () => {
    expect(sortKey(makeFile("46.01_PROJECT").file)).toBe("46.01_project");
    expect(sortKey(makeFolder("46.02_LinkedIn").file)).toBe("46.02_linkedin");
  });

  it("interleaves files and folders in numeric Johnny Decimal order (A -> Z)", () => {
    const items: SortableItem[] = [
      makeFolder("46.02_linkedin-posts"),
      makeFile("46.10_summary"),
      makeFolder("46.03_pilots"),
      makeFile("46.01_PROJECT"),
      makeFile("46.04_notes"),
    ];

    const sorted = items.slice().sort((a, b) => compareItems("alphabetical", a, b));
    expect(sorted.map((i) => i.file.name)).toEqual([
      "46.01_PROJECT.md",
      "46.02_linkedin-posts",
      "46.03_pilots",
      "46.04_notes.md",
      "46.10_summary.md",
    ]);
  });

  it("reverses interleaved order for alphabeticalReverse (Z -> A)", () => {
    const items: SortableItem[] = [
      makeFile("46.01_PROJECT"),
      makeFolder("46.02_linkedin-posts"),
      makeFile("46.10_summary"),
    ];

    const sorted = items.slice().sort((a, b) => compareItems("alphabeticalReverse", a, b));
    expect(sorted.map((i) => i.file.name)).toEqual([
      "46.10_summary.md",
      "46.02_linkedin-posts",
      "46.01_PROJECT.md",
    ]);
  });

  it("sorts by modified time (new -> old and old -> new)", () => {
    const items: SortableItem[] = [
      makeFile("old", { mtime: 100, ctime: 50 }),
      makeFolder("folder"),
      makeFile("new", { mtime: 300, ctime: 200 }),
    ];

    expect(mtime(makeFolder("folder"))).toBe(0);

    const newestFirst = items.slice().sort((a, b) => compareItems("byModifiedTime", a, b));
    expect(newestFirst.map((i) => i.file.name)).toEqual(["new.md", "old.md", "folder"]);

    const oldestFirst = items.slice().sort((a, b) => compareItems("byModifiedTimeReverse", a, b));
    expect(oldestFirst.map((i) => i.file.name)).toEqual(["folder", "old.md", "new.md"]);
  });

  it("sorts by created time (new -> old and old -> new)", () => {
    const items: SortableItem[] = [
      makeFile("first", { mtime: 500, ctime: 100 }),
      makeFolder("folder"),
      makeFile("second", { mtime: 100, ctime: 400 }),
    ];

    expect(ctime(makeFolder("folder"))).toBe(0);

    const newestFirst = items.slice().sort((a, b) => compareItems("byCreatedTime", a, b));
    expect(newestFirst.map((i) => i.file.name)).toEqual(["second.md", "first.md", "folder"]);

    const oldestFirst = items.slice().sort((a, b) => compareItems("byCreatedTimeReverse", a, b));
    expect(oldestFirst.map((i) => i.file.name)).toEqual(["folder", "first.md", "second.md"]);
  });
});

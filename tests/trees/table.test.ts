import { existsSync, readFileSync } from "node:fs";
import { expect, test } from "vitest";
import { parseFamilyMarkdown } from "@/lib/parser/parseFamily";
import { NEW_FILES, TREES } from "@/scripts/trees-table";

test("35 trees, each once, with a unique house slug", () => {
  expect(TREES.map((t) => t.n).sort((a, b) => a - b)).toEqual(Array.from({ length: 35 }, (_, i) => i + 1));
  expect(new Set(TREES.map((t) => t.slug)).size).toBe(35);
});

test("every page is one of the book's tree pages", () => {
  for (const t of TREES) for (const p of t.pages) expect(p, `tree ${t.n}`).toBeGreaterThanOrEqual(74);
  for (const t of TREES) for (const p of t.pages) expect(p, `tree ${t.n}`).toBeLessThanOrEqual(105);
});

test("the slug is what the parser derives from the file name, and the file exists unless it is new and not yet written", () => {
  for (const t of TREES) {
    const path = `wiki/families/${t.file}.md`;
    // files new in this plan may not be written yet
    if (!existsSync(path)) {
      expect(NEW_FILES.has(t.file), `${path} missing`).toBe(true);
      continue;
    }
    expect(parseFamilyMarkdown(`${t.file}.md`, readFileSync(path, "utf-8")).slug).toBe(t.slug);
  }
});

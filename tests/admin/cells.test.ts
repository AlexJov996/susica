import { readFileSync } from "node:fs";
import matter from "gray-matter";
import { expect, test } from "vitest";
import { cellText, fromGrid, parseCell, removeColumn, toGrid } from "@/lib/admin/cells";

test("a number cell reads Serbian and book notation; a text cell stays text", () => {
  expect(parseCell("1.234", true)).toBe(1234);
  expect(parseCell("1 234", true)).toBe(1234);
  expect(parseCell("12,5", true)).toBe(12.5);
  expect(parseCell("  ", true)).toBeNull();
  expect(parseCell("575", true)).toBe(575);
  expect(parseCell("-3", true)).toBe(-3);
  expect(() => parseCell("око 50", true)).toThrow(/број/);
  expect(parseCell(" Ниш ", false)).toBe("Ниш");
  expect(parseCell("", false)).toBeNull();
  expect(cellText(12.5)).toBe("12,5");
  expect(cellText(null)).toBe("");
});

const table = () => {
  const d = matter(readFileSync("wiki/brojevi/iseljeni.md", "utf-8")).data;
  return { columns: d.columns, rows: d.rows, total: d.total, chart: d.chart, notes: d.notes };
};

test("removing a column removes its value from every row, the total and the chart", () => {
  const t = table();
  const key = t.chart.y[0];
  const out = removeColumn(t, key);
  expect(out.columns.map((c: { key: string }) => c.key)).not.toContain(key);
  expect(out.rows.every((r: Record<string, unknown>) => !(key in r))).toBe(true);
  if (t.total) expect(key in out.total!).toBe(false);
  expect(out.chart).toBeUndefined();
});

test("the grid gives back the same table when nothing is touched", () => {
  const t = table();
  expect(fromGrid(toGrid(t), t)).toEqual(t);
});

import { expect, test } from "vitest";
import { renderToString } from "react-dom/server";
import { TreeThumb } from "@/components/tree/TreeThumb";
import type { TreeNode } from "@/lib/tree/types";

const n = (id: string, children: TreeNode[] = []): TreeNode => ({ id, name: id, href: `/loze/h/${id}`, children });
const data = n("a", [n("b", [n("c"), n("d", [n("e"), n("f")])]), n("g", [n("h")]), n("i")]);

test("the thumbnail writes whole-number coordinates, so /loze stays small", () => {
  const svg = renderToString(<TreeThumb data={data} />);
  const numbers = svg.match(/-?\d+(\.\d+)?/g)!;
  expect(numbers.filter((x) => x.includes(".") && x.split(".")[1].length > 1)).toEqual([]);
});

test("a big house is a handful of SVG elements, not one per branch", () => {
  const wide = (d: number): TreeNode => n(`w${d}-${Math.random()}`, d ? [wide(d - 1), wide(d - 1), wide(d - 1)] : []);
  const svg = renderToString(<TreeThumb data={wide(4)} />); // 121 people
  expect((svg.match(/<(path|circle)\b/g) ?? []).length).toBeLessThanOrEqual(16);
});

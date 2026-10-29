import { expect, test } from "vitest";
import { layoutTree } from "@/lib/tree/layout";
import type { TreeNode } from "@/lib/tree/types";

const n = (id: string, children: TreeNode[] = []): TreeNode => ({ id, name: id, href: `/loze/h/${id}`, children });
const tree = n("a", [n("b", [n("d"), n("e", [n("g")])]), n("c", [n("f")])]);

test("the same tree lays out the same way every time", () => {
  const one = layoutTree(tree).nodes.map((x) => [x.X, x.Y]);
  const two = layoutTree(tree).nodes.map((x) => [x.X, x.Y]);
  expect(one).toEqual(two);
});

test("children grow above their parent and stay inside the world", () => {
  for (const x of layoutTree(tree).nodes) {
    if (x.p) expect(x.Y).toBeLessThan(x.p.Y);
    expect(x.X).toBeGreaterThanOrEqual(0);
    expect(x.X).toBeLessThanOrEqual(1400);
    expect(x.Y).toBeGreaterThanOrEqual(0);
    expect(x.Y).toBeLessThanOrEqual(1000);
  }
});

test("root counts every descendant and D is the deepest generation", () => {
  const l = layoutTree(tree);
  expect(l.nodes[0].desc).toBe(7);
  expect(l.D).toBe(3);
  expect(l.L).toBe(3);
});

test("a single person still lays out", () => {
  const l = layoutTree(n("solo"));
  expect(l.nodes).toHaveLength(1);
  expect(Number.isFinite(l.nodes[0].X) && Number.isFinite(l.nodes[0].Y)).toBe(true);
});

test("every branch finishes growing by the end, however shallow the house", () => {
  const chain = (d: number, k: number): TreeNode => ({ id: `${d}-${k}`, name: "x", children: d ? [chain(d - 1, 0), chain(d - 1, 1)] : [] });
  for (let depth = 1; depth <= 12; depth++) {
    const { nodes } = layoutTree(chain(depth, 0));
    for (const n of nodes) if (n.p) expect(n.s1!).toBeLessThanOrEqual(1);
  }
});

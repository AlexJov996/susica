// @vitest-environment happy-dom
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { GrowingTree } from "@/components/tree/engine";
import type { TreeNode } from "@/lib/tree/types";

const n = (id: string, name: string, children: TreeNode[] = []): TreeNode => ({ id, name, href: `/loze/h/${id}`, children });
const people: TreeNode = { id: "house:h", name: "Кућа", house: true, children: [n("a", "Јован", [n("b", "Јелена")]), n("c", "Марко", [n("d", "јаков")])] };

let el: HTMLElement;
let reduced = false;
beforeEach(() => {
  reduced = false;
  vi.stubGlobal("matchMedia", (q: string) => ({ matches: q.includes("reduce") ? reduced : false, addEventListener() {}, removeEventListener() {} }));
  vi.stubGlobal("requestAnimationFrame", vi.fn(() => 7));
  vi.stubGlobal("cancelAnimationFrame", vi.fn());
  HTMLCanvasElement.prototype.getContext = (() => new Proxy({}, { get: () => () => {}, set: () => true })) as never;
  el = document.createElement("div");
  el.innerHTML = '<canvas></canvas><div class="people"></div>';
  document.body.append(el);
});
afterEach(() => vi.unstubAllGlobals());

test("one button per person, none for the house root", () => {
  new GrowingTree(el, { data: people });
  const buttons = el.querySelectorAll(".people button");
  expect(buttons).toHaveLength(4);
  expect(buttons[0].getAttribute("aria-label")).toBe("Јован");
});

test("find is a case-insensitive prefix match on the name", () => {
  const t = new GrowingTree(el, { data: people });
  expect(t.find("ј").map((x) => x.node.name)).toEqual(["Јован", "Јелена", "јаков"]);
  expect(t.find("  ")).toEqual([]);
});

test("destroy stops the loop and empties the people layer", () => {
  const t = new GrowingTree(el, { data: people });
  t.destroy();
  expect(cancelAnimationFrame).toHaveBeenCalledWith(7);
  expect(el.querySelector(".people")!.children).toHaveLength(0);
});

test("under reduced motion the tree is always fully grown", () => {
  reduced = true;
  const t = new GrowingTree(el, { data: people });
  t.setProgress(0.2);
  expect(t.progress).toBe(1);
});

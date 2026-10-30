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
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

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

test("find takes a name typed in Latin", () => {
  const t = new GrowingTree(el, { data: people });
  expect(t.find("jo").map((x) => x.node.name)).toEqual(["Јован"]);
  expect(t.find("Jelena").map((x) => x.node.name)).toEqual(["Јелена"]);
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

test("a press on a zoom button while zoomed in is not a drag of the tree", () => {
  const t = new GrowingTree(el, { data: people });
  (t as unknown as { view: { z: number } }).view.z = 2;
  vi.spyOn(performance, "now").mockReturnValue(10_000); // far from the last tap, so this is not a double tap
  el.setPointerCapture = vi.fn();
  const zoom = document.createElement("div");
  zoom.className = "tree-zoom";
  const btn = document.createElement("button");
  zoom.append(btn);
  el.append(zoom);
  btn.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, pointerId: 1, clientX: 5, clientY: 5 }));
  expect(el.setPointerCapture).not.toHaveBeenCalled();
});

function counting() {
  const calls: Record<string, number> = {};
  HTMLCanvasElement.prototype.getContext = (() =>
    new Proxy({}, { get: (_t, k: string) => (...a: unknown[]) => void (calls[k] = (calls[k] ?? 0) + 1, a), set: () => true })) as never;
  let frame: FrameRequestCallback = () => {};
  vi.stubGlobal("requestAnimationFrame", vi.fn((f: FrameRequestCallback) => ((frame = f), 7)));
  return { calls, tick: (ms: number) => frame(ms) };
}

test("under reduced motion a still tree is drawn once, not on every frame", () => {
  reduced = true;
  const { calls, tick } = counting();
  const t = new GrowingTree(el, { data: people });
  tick(16);
  tick(32);
  tick(48);
  expect(calls.clearRect).toBe(1);
  t.zoomAt(2);
  tick(64);
  expect(calls.clearRect).toBe(2);
});

test("a frame draws each branch with a few strokes, not one per segment", () => {
  reduced = true;
  const { calls, tick } = counting();
  new GrowingTree(el, { data: people });
  tick(16);
  // 4 branches + 7 roots, three passes each, plus the leaves
  expect((calls.stroke ?? 0) + (calls.fill ?? 0)).toBeLessThan(11 * 3 + 10);
});

test("a name that has not grown yet is skipped by Tab; once grown it is reachable", () => {
  const { tick } = counting();
  const t = new GrowingTree(el, { data: people });
  tick(16);
  const tabs = () => [...el.querySelectorAll<HTMLButtonElement>(".person")].map((b) => b.tabIndex);
  expect(tabs().every((i) => i === -1)).toBe(true);
  t.setProgress(1);
  tick(32);
  expect(tabs().every((i) => i === 0)).toBe(true);
});

test("after destroy the tree no longer reacts to the pointer", () => {
  const t = new GrowingTree(el, { data: people });
  (t as unknown as { view: { z: number } }).view.z = 2;
  vi.spyOn(performance, "now").mockReturnValue(10_000);
  el.setPointerCapture = vi.fn();
  t.destroy();
  el.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, pointerId: 1, clientX: 5, clientY: 5 }));
  expect(el.setPointerCapture).not.toHaveBeenCalled();
});

test("founders under a house root are drawn as founders, their children one size down", () => {
  new GrowingTree(el, { data: people });
  const cls = (name: string) => [...el.querySelectorAll<HTMLButtonElement>(".person")].find((b) => b.querySelector(".nm")!.textContent === name)!.className;
  expect(cls("Јован")).toMatch(/\bg0\b/);
  expect(cls("Јелена")).toMatch(/\bg1\b/);
});

test("a person's initial is decoration: the button's spoken name starts with the visible name", () => {
  new GrowingTree(el, { data: people });
  const b = el.querySelector<HTMLButtonElement>(".people button")!;
  expect(b.querySelector(".face")!.getAttribute("aria-hidden")).toBe("true");
  expect(b.getAttribute("aria-label")!.startsWith(b.querySelector(".nm")!.textContent!)).toBe(true);
});

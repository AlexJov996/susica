// @vitest-environment happy-dom
import { act } from "react";
import { createRoot } from "react-dom/client";
import { expect, test } from "vitest";
import { DescriptionEditor } from "@/components/admin/DescriptionEditor";
import { TreeEditor } from "@/components/admin/TreeEditor";
import type { Block, TreePerson } from "@/lib/admin/tree";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const p = (key: string, depth: number, name: string, more: Partial<TreePerson> = {}): TreePerson => ({ key, depth, name, nickname: "", birth: null, death: null, spouse: "", spouseBirth: null, spouseDeath: null, fallen: false, note: "", ...more });
const PEOPLE = [p("p0", 0, "Аца", { birth: 1900, spouse: "Мара" }), p("p1", 1, "Бора"), p("p2", 0, "Ема")];

async function mount(node: React.ReactNode) {
  const el = document.createElement("div");
  document.body.append(el);
  const root = createRoot(el);
  await act(async () => root.render(node));
  return { el, root };
}
const type = async (input: HTMLInputElement | HTMLTextAreaElement, text: string) => {
  const proto = input instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
  await act(async () => {
    Object.getOwnPropertyDescriptor(proto, "value")!.set!.call(input, text);
    input.dispatchEvent(new Event("input", { bubbles: true }));
  });
};
const click = async (b: Element) => act(async () => void (b as HTMLElement).click());

/** A TreeEditor that keeps its own state, as TreeForm does; `last` is what it last emitted. */
async function editor() {
  const out = { last: PEOPLE };
  const { useState } = await import("react");
  function Host() {
    const [v, setV] = useState(PEOPLE);
    return <TreeEditor value={v} onChange={(x) => (setV(x), (out.last = x))} />;
  }
  const { el, root } = await mount(<Host />);
  return { el, root, out };
}
const rows = (el: HTMLElement) => [...el.querySelectorAll(".tr-row")];

test("each person is a row, in order, with years and spouse in words", async () => {
  const { el, root } = await editor();
  expect(rows(el).map((r) => r.querySelector(".tr-name")!.textContent)).toEqual(["Аца", "Бора", "Ема"]);
  expect(rows(el)[0].textContent).toContain("1900");
  expect(rows(el)[0].textContent).toContain("Мара");
  await act(async () => root.unmount());
});

test("„+ дете“ adds a child after the person's subtree and opens its form", async () => {
  const { el, root, out } = await editor();
  await click(rows(el)[0].querySelector('[aria-label="Додај дете"]')!);
  await type(el.querySelector<HTMLInputElement>('input[aria-label="Име"]')!, "Нови");
  expect(out.last.map((x) => `${x.depth}${x.name}`)).toEqual(["0Аца", "1Бора", "1Нови", "0Ема"]);
  await act(async () => root.unmount());
});

test("↓ moves a person with everyone under them", async () => {
  const { el, root, out } = await editor();
  await click(rows(el)[0].querySelector('[aria-label="Помери доле"]')!);
  expect(out.last.map((x) => x.name)).toEqual(["Ема", "Аца", "Бора"]);
  await act(async () => root.unmount());
});

test("the form edits a person: the war checkbox sets fallen", async () => {
  const { el, root, out } = await editor();
  await click(rows(el)[1].querySelector(".tr-name")!);
  await click(el.querySelector('input[aria-label="Погинуо/ла у рату"]')!);
  expect(out.last[1].fallen).toBe(true);
  await type(el.querySelector<HTMLInputElement>('input[aria-label="Рођен(а)"]')!, "1931");
  expect(out.last[1].birth).toBe(1931);
  await act(async () => root.unmount());
});

test("editing a description paragraph changes only that text", async () => {
  const blocks: Block[] = [{ kind: "h", text: "Породица" }, { kind: "p", text: "Први." }, { kind: "p", text: "Други." }];
  let last = blocks;
  const { el, root } = await mount(<DescriptionEditor value={blocks} onChange={(b) => (last = b)} />);
  const areas = el.querySelectorAll("textarea");
  await type(areas[1], "Други, исправљен.");
  expect(last).toEqual([{ kind: "h", text: "Породица" }, { kind: "p", text: "Први." }, { kind: "p", text: "Други, исправљен." }]);
  await act(async () => root.unmount());
});

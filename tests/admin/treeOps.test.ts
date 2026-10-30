import { expect, test } from "vitest";
import type { TreePerson } from "@/lib/admin/tree";
import { readHouse, writeHouse } from "@/lib/admin/tree";
import { addChild, addRoot, indent, moveDown, moveUp, outdent, parentOf, remove, subtreeEnd } from "@/lib/admin/treeOps";
import { parseFamilyMarkdown } from "@/lib/parser/parseFamily";

const p = (name: string, depth: number): TreePerson => ({ key: name, depth, name, nickname: "", birth: null, death: null, spouse: "", spouseBirth: null, spouseDeath: null, fallen: false, note: "" });
// A; A>B; B>C; A>D; E
const L = [p("Аца", 0), p("Бора", 1), p("Цана", 2), p("Дуле", 1), p("Ема", 0)];
const shape = (l: TreePerson[]) => l.map((x) => `${x.depth}${x.name}`).join(" ");
const FILE = "---\ntitle: \"Породица Проба\"\n---\n\n## Опис\n\nТекст.\n\n## Породично стабло (текстуални приказ)\n\n- **Аца**\n\n## Напомене о читању\n\n- ништа\n";
const parents = (l: TreePerson[]) => {
  const people = parseFamilyMarkdown("Проба.md", writeHouse(FILE, { description: readHouse(FILE).description, people: l })).people;
  return Object.fromEntries(people.map((x) => [x.name, x.parentTempId === null ? null : people[x.parentTempId].name]));
};

test("subtreeEnd and parentOf", () => {
  expect(subtreeEnd(L, 1)).toBe(3);
  expect(subtreeEnd(L, 0)).toBe(4);
  expect(parentOf(L, 2)).toBe(1);
  expect(parentOf(L, 4)).toBe(null);
});

test("a child goes last under its parent", () => {
  const out = addChild(L, 1, p("Нови", 0));
  expect(shape(out)).toBe("0Аца 1Бора 2Цана 2Нови 1Дуле 0Ема");
  expect(parents(out).Нови).toBe("Бора");
  expect(shape(addRoot(L, p("Корен", 3)))).toBe("0Аца 1Бора 2Цана 1Дуле 0Ема 0Корен");
});

test("moving swaps with a sibling, subtree and all", () => {
  expect(shape(moveDown(L, 1))).toBe("0Аца 1Дуле 1Бора 2Цана 0Ема");
  expect(shape(moveUp(L, 3))).toBe("0Аца 1Дуле 1Бора 2Цана 0Ема");
  expect(shape(moveUp(L, 0))).toBe(shape(L));
  expect(shape(moveDown(L, 3))).toBe(shape(L));
  expect(shape(moveDown(L, 0))).toBe("0Ема 0Аца 1Бора 2Цана 1Дуле");
});

test("indent makes a person the last child of the sibling above", () => {
  const out = indent(L, 3);
  expect(shape(out)).toBe("0Аца 1Бора 2Цана 2Дуле 0Ема");
  expect(parents(out).Дуле).toBe("Бора");
  expect(shape(indent(L, 1))).toBe(shape(L));
});

test("outdent makes a person the next sibling of the parent", () => {
  const out = outdent(L, 2);
  expect(shape(out)).toBe("0Аца 1Бора 1Цана 1Дуле 0Ема");
  expect(parents(out).Цана).toBe("Аца");
  expect(shape(outdent(L, 1))).toBe("0Аца 1Дуле 0Бора 1Цана 0Ема");
  expect(parents(outdent(L, 1)).Бора).toBe(null);
  expect(shape(outdent(L, 0))).toBe(shape(L));
});

test("remove takes the person and everyone under them", () => {
  expect(shape(remove(L, 1))).toBe("0Аца 1Дуле 0Ема");
});

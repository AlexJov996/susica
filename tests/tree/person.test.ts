import { expect, test } from "vitest";
import { assignPersonSlugs } from "@/lib/parser/personSlug";
import { personView } from "@/lib/tree/person";
import { house, person } from "./fixtures";

// two Jovans in one house, with different fathers
const raw = [
  person({ id: "r", name: "Ивко" }),
  person({ id: "m", name: "Марко", parentId: "r", generation: 1, siblingOrder: 0 }),
  person({ id: "p", name: "Петар", parentId: "r", generation: 1, siblingOrder: 1, nickname: "Магда", spouseName: "Магда" }),
  person({ id: "j1", name: "Јован", parentId: "m", generation: 2, birthYear: 1860 }),
  person({ id: "j2", name: "Јован", parentId: "p", generation: 2, siblingOrder: 0, nickname: "Ванче", isCasualty: true, casualtyNote: "погинуо 1943." }),
  person({ id: "s", name: "Сава", parentId: "p", generation: 2, siblingOrder: 1 }),
];
const slugs = assignPersonSlugs(raw.map((p, i) => ({ tempId: i, name: p.name, birthYear: p.birthYear, parentTempId: p.parentId ? raw.findIndex((q) => q.id === p.parentId) : null })));
const h = house(raw.map((p, i) => ({ ...p, slug: slugs.get(i)! })), { slug: "krstic" });
const slugOf = (id: string) => h.people.find((p) => p.id === id)!.slug;

test("same name, different fathers: each view finds its own father", () => {
  expect(slugOf("j1")).not.toBe(slugOf("j2"));
  expect(personView(h, slugOf("j2"))!.parent!.name).toBe("Петар");
  expect(personView(h, slugOf("j1"))!.parent!.name).toBe("Марко");
});

test("line goes from the parent to the founder", () => {
  expect(personView(h, slugOf("j2"))!.line.map((r) => r.name)).toEqual(["Петар", "Ивко"]);
});

test("children link to their pages; siblings exclude the person", () => {
  const v = personView(h, slugOf("p"))!;
  expect(v.children.map((c) => c.href)).toEqual([`/loze/krstic/${slugOf("j2")}`, `/loze/krstic/${slugOf("s")}`]);
  expect(v.siblings.map((s) => s.name)).toEqual(["Марко"]);
});

test("previous and next sibling follow siblingOrder", () => {
  const v = personView(h, slugOf("j2"))!;
  expect(v.prevSibling).toBeUndefined();
  expect(v.nextSibling!.name).toBe("Сава");
  expect(personView(h, slugOf("s"))!.prevSibling!.name).toBe("Јован");
});

test("bookNote is the nickname only when it is not the spouse again", () => {
  expect(personView(h, slugOf("p"))!.bookNote).toBeUndefined();
  expect(personView(h, slugOf("j2"))!.bookNote).toBe("Ванче");
});

test("unknown slug gives null", () => {
  expect(personView(h, "nepostoji")).toBeNull();
});

test("founders of a several-founder house are not called siblings", () => {
  const two = house([person({ id: "a", name: "Ђула", slug: "djula" }), person({ id: "b", name: "Исен", slug: "isen", siblingOrder: 1 })], { slug: "k" });
  const v = personView(two, "djula")!;
  expect(v.siblings).toEqual([]);
  expect(v.nextSibling).toBeUndefined();
});

test("the person page shows the spouse with years", () => {
  const one = house([person({ id: "a", name: "Крста", slug: "krsta", spouseName: "Магда", spouseBirth: 1820, spouseDeath: 1900 })], { slug: "k" });
  expect(personView(one, "krsta")!.spouse).toBe("Магда (1820–1900)");
});

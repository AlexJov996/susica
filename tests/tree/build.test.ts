import { expect, test } from "vitest";
import { buildHouseTree, displayName, houseParagraphs, yearsLabel } from "@/lib/tree/build";
import { person } from "./fixtures";

const h = { surname: "Андрејевић", slug: "h" };

test("one root: that person is the root, children in siblingOrder", () => {
  const t = buildHouseTree(h, [
    person({ id: "a", name: "Петар", slug: "petar" }),
    person({ id: "c", name: "Марко", slug: "marko", parentId: "a", generation: 1, siblingOrder: 1 }),
    person({ id: "b", name: "Јован", slug: "jovan", parentId: "a", generation: 1, siblingOrder: 0 }),
  ])!;
  expect(t.name).toBe("Петар");
  expect(t.house).toBeUndefined();
  expect(t.children.map((c) => c.name)).toEqual(["Јован", "Марко"]);
});

test("several roots hang under a house root that is not a person", () => {
  const t = buildHouseTree(h, ["Бранислав", "Сава", "Благоје"].map((name, i) => person({ id: String(i), name, siblingOrder: i })))!;
  expect(t.house).toBe(true);
  expect(t.name).toBe("Андрејевић");
  expect(t.href).toBeUndefined();
  expect(t.children).toHaveLength(3);
});

test("no people, no tree", () => {
  expect(buildHouseTree(h, [])).toBeNull();
});

test("every person links to their page; years and spouse travel with them", () => {
  const t = buildHouseTree(h, [person({ id: "a", name: "КРСТА", slug: "krsta", birthYear: 1818, deathYear: 1928, spouseName: "Магда" })])!;
  expect(t.href).toBe("/loze/h/krsta");
  expect(t.name).toBe("Крста");
  expect(t.years).toBe("1818–1928");
  expect(t.spouse).toBe("Магда");
});

test("displayName title-cases words written in capitals only", () => {
  expect(displayName("НИКОЛА")).toBe("Никола");
  expect(displayName("МАКСИМ и ЂИРКО")).toBe("Максим и Ђирко");
  expect(displayName("Јован")).toBe("Јован");
});

test("yearsLabel", () => {
  expect(yearsLabel(1818, 1928)).toBe("1818–1928");
  expect(yearsLabel(1922, null)).toBe("1922–");
  expect(yearsLabel(null, 1973)).toBe("–1973");
  expect(yearsLabel(null, null)).toBeUndefined();
});

test("houseParagraphs splits on blank lines and on the literal \\n\\n of the wiki source", () => {
  expect(houseParagraphs("а\\n\\nб\n\nв")).toEqual(["а", "б", "в"]);
  expect(houseParagraphs(null)).toEqual([]);
});

test("plural picks the Serbian form for the number", async () => {
  const { plural } = await import("@/lib/tree/build");
  const f = (n: number) => plural(n, "особа", "особе", "особа");
  expect([1, 2, 4, 5, 11, 12, 21, 22, 52, 164].map(f)).toEqual(["особа", "особе", "особе", "особа", "особа", "особа", "особа", "особе", "особе", "особе"]);
});

test("the spouse carries the years the book gives", () => {
  const t = buildHouseTree(h, [person({ id: "a", name: "Стојан", spouseName: "Добрила", spouseBirth: 1925, spouseDeath: null })])!;
  expect(t.spouse).toBe("Добрила (1925–)");
});

test("a ### line in the description becomes a heading", async () => {
  const { paragraphsHtml } = await import("@/lib/tree/build");
  expect(paragraphsHtml(["Први пасус.", "### Породице Столић", "Стола је…"])).toBe("<p>Први пасус.</p>\n<h3>Породице Столић</h3>\n<p>Стола је…</p>");
});

import { expect, test } from "vitest";
import { CLANS, groupHouses } from "@/lib/tree/clans";
import { house, person } from "./fixtures";

const one = [person({ id: "x", name: "Х" })];
const houses = [
  house(one, { slug: "a", surname: "Мицић", clan: "MARKOVCANI", treeNumber: 12 }),
  house([], { slug: "roma", surname: "Породице Рома", clan: "ROMA" }),
  house(one, { slug: "b", surname: "Данић", clan: "RAJKOVCANI", treeNumber: 2 }),
  house(one, { slug: "c", surname: "Крстић", clan: "RAJKOVCANI", treeNumber: 1 }),
  house(one, { slug: "d", surname: "Велић", clan: "OTHER_SERBIAN", treeNumber: null }),
  house(one, { slug: "e", surname: "Бранковић", clan: "OTHER_SERBIAN", treeNumber: null }),
];

test("clans come in the book's order and empty houses are left out", () => {
  const g = groupHouses(houses);
  expect(g.map((x) => x.clan.key)).toEqual(["RAJKOVCANI", "MARKOVCANI", "OTHER_SERBIAN"]);
  expect(g.flatMap((x) => x.houses.map((h) => h.slug))).not.toContain("roma");
});

test("houses inside a clan go by tree number, then surname", () => {
  const g = groupHouses(houses);
  expect(g[0].houses.map((h) => h.slug)).toEqual(["c", "b"]);
  expect(g[2].houses.map((h) => h.slug)).toEqual(["e", "d"]);
});

test("every clan has a Cyrillic title", () => {
  expect(CLANS.map((c) => c.title)).toEqual(["Рајковчани", "Марковчани", "Остале српске куће", "Албанске куће", "Ромске куће"]);
});

test("a person's surname is shown only when the house is one surname", async () => {
  const { personSurname } = await import("@/lib/tree/clans");
  expect(personSurname({ surname: "Крстић", branch: null })).toBe("Крстић");
  expect(personSurname({ surname: "Јовановић", branch: "Глигорија" })).toBe("Јовановић");
  expect(personSurname({ surname: "Јовановић и Столић", branch: null })).toBeNull();
  expect(personSurname({ surname: "Петковић, Петровић и Јовановић", branch: null })).toBeNull();
});

test("no surname when the branch names other surnames, or for tree 12's overview rows", async () => {
  const { personSurname } = await import("@/lib/tree/clans");
  expect(personSurname({ surname: "Максимовић", branch: "Аксић и Максимовић Стеве" })).toBeNull();
  expect(personSurname({ surname: "Трајковић", branch: "Ивић - Трајковић" })).toBeNull();
  expect(personSurname({ surname: "Краснићи", branch: "Краснићи - Алимчевићи" })).toBeNull();
  expect(personSurname({ surname: "Јовановић", branch: "Глигорија" })).toBe("Јовановић");
  expect(personSurname({ surname: "Мицић", branch: null, treeNumber: 12 }, { generation: 1 })).toBeNull();
  expect(personSurname({ surname: "Мицић", branch: null, treeNumber: 12 }, { generation: 5 })).toBe("Мицић");
});

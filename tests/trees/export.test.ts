import { expect, test } from "vitest";
import { serializeFamilies, type FamilyWithPeople } from "@/lib/data/export";

const fam = (people: FamilyWithPeople["people"]): FamilyWithPeople => ({
  slug: "proba", surname: "Проба", branch: null, clan: "RAJKOVCANI", founderName: null, description: null, treeNumber: 1, pdfPages: null, people,
});
const a = { id: "a", name: "Ана", nickname: null, spouseName: null, spouseBirth: null, spouseDeath: null, birthYear: 1900, deathYear: null, parentId: null, generation: 0, siblingOrder: 0, isCasualty: false, casualtyNote: null, notes: null };
const b = { ...a, id: "b", name: "Боба", parentId: "a", generation: 1 };

test("the same data in a different order serializes byte for byte the same", () => {
  expect(serializeFamilies([fam([b, a])])).toBe(serializeFamilies([fam([a, b])]));
});

test("the output parses back to the same people", () => {
  const back = JSON.parse(serializeFamilies([fam([a, b])]));
  expect(back.families[0].people).toHaveLength(2);
  expect(back.families[0].people[1].parentId).toBe("a");
});

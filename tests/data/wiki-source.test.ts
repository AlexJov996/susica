import { afterEach, expect, test, vi } from "vitest";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetModules();
});

test("with SITE_DATA=wiki the houses come from wiki/families, as the seed would write them", async () => {
  vi.stubEnv("SITE_DATA", "wiki");
  const { loadHouses } = await import("@/lib/data/houses");
  const houses = await loadHouses();
  expect(houses).toHaveLength(35);
  expect(houses.reduce((a, h) => a + h.people.length, 0)).toBe(1654);
  const krstic = houses.find((h) => h.slug === "krstic")!;
  expect(krstic.surname).toBe("Крстић");
  expect(krstic.people.some((p) => p.slug === "milutin" && p.birthYear === 1934)).toBe(true);
});

test("the people index from the wiki gives the same slugs the pages use", async () => {
  vi.stubEnv("SITE_DATA", "wiki");
  const { loadPeopleIndex } = await import("@/lib/data/people");
  const { loadHouses } = await import("@/lib/data/houses");
  const [index, houses] = await Promise.all([loadPeopleIndex(), loadHouses()]);
  const fromHouses = houses.flatMap((h) => h.people.map((p) => `${h.slug}/${p.slug}`)).sort();
  expect(index.people.map((p) => `${p.familySlug}/${p.slug}`).sort()).toEqual(fromHouses);
  const s = houses.find((h) => h.slug === "jovanovic-i-stolic")!;
  const sr = s.people.find((p) => p.name === "Срђан")!;
  expect(s.people.find((p) => p.id === sr.parentId)!.name).toBe("Велимир");
});

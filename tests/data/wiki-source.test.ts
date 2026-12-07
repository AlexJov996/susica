import { readFileSync } from "node:fs";
import { afterEach, expect, test, vi } from "vitest";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetModules();
});

test("the houses come from the wiki without SITE_DATA", async () => {
  vi.stubEnv("SITE_DATA", "");
  const { loadHouses } = await import("@/lib/data/houses");
  const houses = await loadHouses();
  expect(houses).toHaveLength(36);
  expect(houses.reduce((a, h) => a + h.people.length, 0)).toBe(1884); // 1654 from Krstić, then Милић 2024 (2026-12-03): new people in the trees and the house Петровић
  const krstic = houses.find((h) => h.slug === "krstic")!;
  expect(krstic.surname).toBe("Крстић");
  expect(krstic.people.some((p) => p.slug === "milutin" && p.birthYear === 1934)).toBe(true);
});

test("the people index from the wiki gives the same slugs the pages use", async () => {
  const { loadPeopleIndex } = await import("@/lib/data/people");
  const { loadHouses } = await import("@/lib/data/houses");
  const [index, houses] = await Promise.all([loadPeopleIndex(), loadHouses()]);
  const fromHouses = houses.flatMap((h) => h.people.map((p) => `${h.slug}/${p.slug}`)).sort();
  expect(index.people.map((p) => `${p.familySlug}/${p.slug}`).sort()).toEqual(fromHouses);
  const s = houses.find((h) => h.slug === "jovanovic-i-stolic")!;
  const sr = s.people.find((p) => p.name === "Срђан")!;
  expect(s.people.find((p) => p.id === sr.parentId)!.name).toBe("Велимир");
});

test("a draft of a family file changes the houses inside withOverlay only", async () => {
  const { loadHouses } = await import("@/lib/data/houses");
  const { loadPeopleIndex } = await import("@/lib/data/people");
  const { withOverlay } = await import("@/lib/content/wikiFs"); // the same module instance the loaders use
  const path = "wiki/families/Крстић.md";
  const text = readFileSync(path, "utf-8").replace("**Милутин**", "**Милутинко**");
  const named = (hs: Awaited<ReturnType<typeof loadHouses>>) => hs.flatMap((h) => h.people).filter((p) => p.name === "Милутинко");
  expect(named(await loadHouses())).toHaveLength(0);
  await withOverlay(new Map([[path, text]]), async () => {
    expect(named(await loadHouses())).toHaveLength(1);
    expect((await loadPeopleIndex()).people.some((p) => p.slug.startsWith("milutinko"))).toBe(true);
  });
  expect(named(await loadHouses())).toHaveLength(0);
});

test("the tree editor's slugs (lib/parser/fileSlugs) are the slugs the pages use, for every house", async () => {
  const { readdirSync, readFileSync: read } = await import("node:fs");
  const { fileSlugs } = await import("@/lib/parser/fileSlugs");
  const { slugify } = await import("@/lib/parser/slugify");
  const { loadHouses } = await import("@/lib/data/houses");
  const houses = new Map((await loadHouses()).map((h) => [h.slug, h]));
  for (const f of readdirSync("wiki/families").filter((f) => f.endsWith(".md") && f !== "_index.md")) {
    const house = houses.get(slugify(f.replace(/\.md$/, "")))!;
    const bySlug = [...fileSlugs(read(`wiki/families/${f}`, "utf-8")).values()].sort();
    expect(bySlug, f).toEqual(house.people.map((p) => p.slug).sort());
  }
});

import { expect, test } from "vitest";
import { buildRegistry } from "@/lib/links/registry";
import { input } from "./fixtures";

const reg = buildRegistry(input);

test("person href is /loze/<kuca>/<slug>", () => {
  expect(reg.byKey("person:krstic/jordan")?.href).toBe("/loze/krstic/jordan");
});

test("tacka year range is reachable by the full range and its start year", () => {
  const years = reg.years();
  expect(years.get("1690")?.key).toBe("letopis:1690-seoba");
  expect(years.get("1737")).toBeUndefined(); // end years are not indexed (final review fix)
  expect(years.get("1690–1737")?.key).toBe("letopis:1690-seoba");
  expect(years.get("1455")?.href).toBe("/letopis/1455-defter");
});

test("lookupAlias('Јован') in krstic returns both Jovans", () => {
  const hits = reg.lookupAlias("Јован", { familySlug: "krstic" });
  expect(hits.map((e) => e.key).sort()).toEqual(["person:krstic/jovan-1860", "person:krstic/jovan-1912"]);
});

test("place aliases from frontmatter are indexed", () => {
  expect(reg.lookupAlias("Доњи бунар")[0]?.href).toBe("/atar/dojan-bunar");
  expect(reg.lookupAlias("Дојан бунар")[0]?.key).toBe("atar:dojan-bunar");
});

test("family is reachable by surname", () => {
  expect(reg.lookupAlias("Крстић")[0]?.href).toBe("/loze/krstic");
});

test("person alias with birth year is unique", () => {
  expect(reg.lookupAlias("Јован 1912").map((e) => e.key)).toEqual(["person:krstic/jovan-1912"]);
});

test("person is reachable by full name with the house surname", () => {
  expect(reg.lookupAlias("Јордан Крстић").map((e) => e.key)).toEqual(["person:krstic/jordan"]);
});

test("a house whose branch repeats the surname is found once, not twice", () => {
  const r = buildRegistry({ families: [{ slug: "jevtic-jevtic", surname: "Јевтић", branch: "Јевтић" }], people: [], pages: [] });
  expect(r.lookupAlias("Јевтић").map((e) => e.key)).toEqual(["family:jevtic-jevtic"]);
});

test("no full-name alias for a house that joins several surnames", () => {
  const r = buildRegistry({ families: [{ slug: "m", surname: "Максимовић", branch: "Аксић и Максимовић Стеве" }], people: [{ slug: "kota", name: "Кота", familySlug: "m" }], pages: [] });
  expect(r.lookupAlias("Кота Максимовић")).toEqual([]);
  expect(r.lookupAlias("Кота").length).toBe(1);
});

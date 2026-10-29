import { expect, test } from "vitest";
import { assignPersonSlugs } from "@/lib/parser/personSlug";

test("unique names get bare slug", () => {
  const m = assignPersonSlugs([{ tempId: 1, name: "Ивко" }]);
  expect(m.get(1)).toBe("ivko");
});

test("duplicates get birth year", () => {
  const m = assignPersonSlugs([
    { tempId: 1, name: "Јован", birthYear: 1860 },
    { tempId: 2, name: "Јован", birthYear: 1912 },
  ]);
  expect(m.get(1)).toBe("jovan-1860");
  expect(m.get(2)).toBe("jovan-1912");
});

test("duplicates without year get parent", () => {
  const m = assignPersonSlugs([
    { tempId: 1, name: "Станимир" },
    { tempId: 2, name: "Александар" },
    { tempId: 3, name: "Злата", parentTempId: 1 },
    { tempId: 4, name: "Злата", parentTempId: 2 },
  ]);
  expect(m.get(3)).toBe("zlata-stanimir");
  expect(m.get(4)).toBe("zlata-aleksandar");
});

test("fully identical get counter", () => {
  const m = assignPersonSlugs([
    { tempId: 1, name: "Злата" },
    { tempId: 2, name: "Злата" },
  ]);
  expect(m.get(1)).toBe("zlata");
  expect(m.get(2)).toBe("zlata-2");
});

test("one unique name stays bare even when another name repeats", () => {
  const m = assignPersonSlugs([
    { tempId: 1, name: "Крста", birthYear: 1818 },
    { tempId: 2, name: "Јован", birthYear: 1860 },
    { tempId: 3, name: "Јован", birthYear: 1912 },
  ]);
  expect(m.get(1)).toBe("krsta");
});

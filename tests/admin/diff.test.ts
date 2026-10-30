import { expect, test } from "vitest";
import { changedFields, plainText, wordDiff } from "@/lib/admin/diff";

test("one changed word is one removal and one insertion", () => {
  const d = wordDiff("Дом је подигнут 1954. године.", "Дом је подигнут 1955. године.");
  expect(d.filter((p) => p.op !== "=")).toEqual([
    { op: "-", text: "1954" },
    { op: "+", text: "1955" },
  ]);
  expect(d.filter((p) => p.op !== "+").map((p) => p.text).join("")).toBe("Дом је подигнут 1954. године.");
});

test("the compared text is what a reader sees: link labels, no markup", () => {
  expect(plainText("## Дом\n\nНа [[atar:brekce|Брекчету]] и **[[!Грачаница]]**.\n\n> Цитат. <cite>Јевтић, 2020</cite>\n\n![[jevtic/1-08.webp]]")).toBe(
    "Дом\n\nНа Брекчету и Грачаница.\n\nЦитат. — Јевтић, 2020\n\n[слика: jevtic/1-08.webp]",
  );
});

test("changed fields are listed with their old and new values", () => {
  expect(changedFields({ title: "А", summary: "Б", sources: ["x"] }, { title: "А", summary: "В", sources: ["x", "y"] })).toEqual([
    { label: "Кратак опис", before: "Б", after: "В" },
    { label: "Извори", before: "x", after: "x\ny" },
  ]);
});

test("paragraph breaks stay where they were on each side", () => {
  const before = "Зидали су мајстори.\n\nДом се састоји од сале.";
  const after = "Зидали су мајстори. Дом је обновљен 1985.\n\nДом се састоји од сале.";
  const d = wordDiff(before, after);
  expect(d.filter((p) => p.op !== "+").map((p) => p.text).join("")).toBe(before);
  expect(d.filter((p) => p.op !== "-").map((p) => p.text).join("")).toBe(after);
});

test("a changed place and a removed alias are listed with their labels", async () => {
  const { changedValues } = await import("@/lib/admin/diff");
  const { specsFor } = await import("@/lib/admin/schema");
  const specs = specsFor("wiki/letopis/x.md", { type: "tacka" });
  const rows = changedValues(specs, { places: ["crkviste"], aliases: ["Дефтер"], year: 1455 }, { places: ["crkviste", "livade"], year: 1455 });
  expect(rows).toEqual([
    { label: "Места у атару", before: "crkviste", after: "crkviste, livade" },
    { label: "Друга имена", before: "Дефтер", after: "—" },
  ]);
});

test("a table edit lists only the changed rows", async () => {
  const { changedValues } = await import("@/lib/admin/diff");
  const { specsFor } = await import("@/lib/admin/schema");
  const specs = specsFor("wiki/brojevi/x.md", { type: "tabela" });
  const columns = [{ key: "mesto", label: "Место" }, { key: "n", label: "Породице", num: true }];
  const before = { columns, rows: [{ mesto: "Ниш", n: 3 }, { mesto: "Ковин", n: 95 }] };
  const after = { columns, rows: [{ mesto: "Ниш", n: 3 }, { mesto: "Ковин", n: 96 }, { mesto: "Проба", n: 1 }] };
  expect(changedValues(specs, before, after)).toEqual([
    { label: "Редови табеле", before: "Ковин · 95", after: "Ковин · 96\nПроба · 1" },
  ]);
});

// ── 6d: tree changes ─────────────────────────────────────────────────────────
import { readFileSync } from "node:fs";
import { treeChanges } from "@/lib/admin/diff";
import { readHouse, writeHouse } from "@/lib/admin/tree";
import { addChild } from "@/lib/admin/treeOps";
import { loadPeopleIndex } from "@/lib/data/people";

const KR = "wiki/families/Крстић.md";
const kr = readFileSync(KR, "utf-8");

test("a death-year change is one changed pair", () => {
  const h = readHouse(kr);
  const i = h.people.findIndex((p) => p.death === null && p.birth !== null);
  h.people[i] = { ...h.people[i], death: 2001 };
  const c = treeChanges(KR, kr, writeHouse(kr, h));
  expect(c.added).toEqual([]);
  expect(c.removed).toEqual([]);
  expect(c.changed).toHaveLength(1);
  expect(c.changed[0].after).toContain("2001");
  expect(c.changed[0].before).toContain(h.people[i].name);
  expect(c.gone).toEqual([]);
});

test("an added child is one added line naming the parent", () => {
  const h = readHouse(kr);
  const kid = { key: "n1", depth: 0, name: "Новица", nickname: "", birth: 2019, death: null, spouse: "", spouseBirth: null, spouseDeath: null, fallen: false, note: "" };
  const c = treeChanges(KR, kr, writeHouse(kr, { ...h, people: addChild(h.people, 0, kid) }));
  expect(c.added).toHaveLength(1);
  expect(c.added[0]).toContain("Новица");
  expect(c.added[0]).toContain(h.people[0].name);
  expect(c.changed).toEqual([]);
});

test("a renamed person's old address is gone", async () => {
  const h = readHouse(kr);
  const index = (await loadPeopleIndex()).people.filter((p) => p.familySlug === "krstic");
  const i = h.people.findIndex((p) => index.filter((x) => x.name === p.name).length === 1);
  const slug = index.find((x) => x.name === h.people[i].name)!.slug;
  h.people[i] = { ...h.people[i], name: "Преименован" };
  const c = treeChanges(KR, kr, writeHouse(kr, h));
  expect(c.gone).toContain(`/loze/krstic/${slug}`);
  expect(c.changed[0].after.startsWith("Преименован")).toBe(true); // and their children, whose parent's name changed
  expect(c.added).toEqual([]);
});

test("an unchanged file has no tree changes", () => {
  expect(treeChanges(KR, kr, kr)).toEqual({ added: [], removed: [], changed: [], moved: [], gone: [] });
});

test("renaming a parent shows the children as changed, not removed and added", () => {
  const h = readHouse(kr);
  const i = h.people.findIndex((p, j) => h.people[j + 1]?.depth === p.depth + 1);
  h.people[i] = { ...h.people[i], name: "Преименован" };
  const c = treeChanges(KR, kr, writeHouse(kr, h));
  expect(c.added).toEqual([]);
  expect(c.removed).toEqual([]);
  expect(c.changed.some((x) => x.after.includes("родитељ: Преименован"))).toBe(true);
});

test("a person moved among siblings is listed as moved, not added and removed", async () => {
  const { moveDown } = await import("@/lib/admin/treeOps");
  const h = readHouse(kr);
  const i = h.people.findIndex((p, j) => j > 0 && h.people.some((q, k) => k > j && q.depth === p.depth) && h.people[j + 1]?.depth === p.depth);
  const c = treeChanges(KR, kr, writeHouse(kr, { ...h, people: moveDown(h.people, i) }));
  expect(c.added).toEqual([]);
  expect(c.removed).toEqual([]);
  expect(c.moved).toHaveLength(1);
  expect(c.moved[0]).toContain(h.people[i].name);
});

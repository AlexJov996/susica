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

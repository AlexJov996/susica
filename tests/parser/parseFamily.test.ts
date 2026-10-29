import { expect, test } from "vitest";
import { parseFamilyMarkdown } from "@/lib/parser/parseFamily";

const wrap = (body: string, desc = "") => `---
title: "Породица Проба"
---
## Опис

${desc}

## Породично стабло (текстуални приказ)

${body}
`;

test("a note after the spouse is kept as the note, not swallowed into the spouse", () => {
  const f = parseFamilyMarkdown("Проба.md", wrap("- **Срђан** (1962–) × Верица (1971–) — дипл. инжењер електронике"));
  const p = f.people[0];
  expect(p.spouseName).toBe("Верица");
  expect(p.spouseBirth).toBe(1971);
  expect(p.notes).toBe("дипл. инжењер електронике");
});

test("the description is read to its end even when it contains a Latin Z", () => {
  const f = parseFamilyMarkdown("Проба.md", wrap("- **Ана**", "Први пасус о Zagrebu.\n\nДруги пасус."));
  expect(f.description).toContain("Други пасус.");
});

test("a second wife in the note stays a note and the casualty note is separate", () => {
  const f = parseFamilyMarkdown("Проба.md", wrap("- **Станко** (1860–1947) × Лена (1862–1898) — друга жена Ката (1868–1941)\n- **Јорга** (1895–1916) × Тоса (1896–) ⚔️ — погинуо у интернацији у Бугарској"));
  expect(f.people[0].spouseName).toBe("Лена");
  expect(f.people[0].notes).toBe("друга жена Ката (1868–1941)");
  expect(f.people[1].isCasualty).toBe(true);
  expect(f.people[1].casualtyNote).toBe("погинуо у интернацији у Бугарској");
});

test("a lone year after the dash is the year of death", () => {
  const f = parseFamilyMarkdown("Проба.md", wrap("- **Петра** (–1973) × Јорга (–1916)"));
  expect(f.people[0].birthYear).toBeNull();
  expect(f.people[0].deathYear).toBe(1973);
  expect(f.people[0].spouseBirth).toBeNull();
  expect(f.people[0].spouseDeath).toBe(1916);
});

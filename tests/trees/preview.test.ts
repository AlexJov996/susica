import { expect, test } from "vitest";
import { parseFamilyMarkdown } from "@/lib/parser/parseFamily";
import { previewFamily } from "@/lib/parser/previewFamily";

const md = `---
title: "Породица Проба"
---
## Породично стабло (текстуални приказ)

- **Велимир** (1918–1987) × Десанка (1916–1990)
  - **Срђан** (1962–) × Верица (1971–) — дипл. инжењер електронике
    - **Александар** (1996–)
  - **Гордана** (1947–) — удата у Грачаници
`;

test("one <li> per person, nested by parent, with years, spouse and note", () => {
  const html = previewFamily(parseFamilyMarkdown("Проба.md", md));
  expect(html.match(/<li>/g)).toHaveLength(4);
  expect(html).toMatch(/Велимир[^]*?<ul>[^]*?Срђан[^]*?<ul>[^]*?Александар/);
  expect(html).toContain("× Десанка (1916–1990)");
  expect(html).toContain("дипл. инжењер електронике");
  expect(html).toContain("1962–");
});

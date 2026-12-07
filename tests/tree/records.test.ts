import { describe, expect, it } from "vitest";
import { parseFamilyMarkdown } from "@/lib/parser/parseFamily";
import { parseRecords, recordPages } from "@/lib/tree/records";

const FILE = `---
title: "Породица Проба"
---

# Породица Проба

## Опис

Кратак опис.

## Породично стабло (текстуални приказ)

- **Кита** (1870–1947)
  - **Благоје** (1894–1971)

## Напомене о читању

- Цртеж нема празних кутија.

## Записи Радована Милића

### Рајковчани

**[[proba/kita|ПРОБА Дана Кита]]** (1870-1947), рођен је у Сушици. Са Стојном\\* из Сушице имају синове Благоја. {стр. 144}

**ПРОБА Благоје Милутин** (1922-2008\\*), рођен је у Сушици. {стр. 145}
`;

describe("Милић records", () => {
  const parsed = parseFamilyMarkdown("Проба.md", FILE);

  it("reads the section apart from the description, the notes and the tree", () => {
    expect(parsed.description).toBe("Кратак опис.");
    expect(parsed.notes).toBe("- Цртеж нема празних кутија.");
    expect(parsed.people.map((p) => p.name)).toEqual(["Кита", "Благоје"]);
    expect(parsed.records).toMatch(/^### Рајковчани/);
  });

  it("splits headings and records, with the page and the linked tree person", () => {
    const blocks = parseRecords(parsed.records);
    expect(blocks).toHaveLength(3);
    expect(blocks[0]).toEqual({ kind: "h", text: "Рајковчани" });
    expect(blocks[1]).toMatchObject({ kind: "r", page: 144, person: "proba/kita" });
    expect(blocks[1].kind === "r" && blocks[1].md.endsWith("Благоја.")).toBe(true);
    expect(blocks[2]).toMatchObject({ kind: "r", page: 145, person: null });
    expect(recordPages(blocks)).toBe("стр. 144–145");
  });

  it("finds the linked head behind the book's stars", () => {
    const [a, b] = parseRecords("\\***[[proba/kita|ПРОБА Дана Кита]]** (1870). {стр. 1}\n\n\\*\\*\\*\\* **[[proba/blagoje|ПРОБА Кита Благоје]]** (1894). {стр. 2}");
    expect(a).toMatchObject({ person: "proba/kita", page: 1 });
    expect(b).toMatchObject({ person: "proba/blagoje", page: 2 });
  });

  it("is empty for a house the book does not describe", () => {
    expect(parseFamilyMarkdown("Проба.md", FILE.split("## Записи")[0]).records).toBeNull();
    expect(recordPages(parseRecords(null))).toBeNull();
  });
});

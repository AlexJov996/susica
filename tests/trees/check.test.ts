import { expect, test } from "vitest";
import { checkFamily } from "@/lib/parser/checkFamily";
import type { TreeRow } from "@/scripts/trees-table";

const row: TreeRow = { n: 99, file: "Проба", slug: "proba", pages: [90] };
const file = (front: string, tree: string, notes = "") => `---
title: "Породица Проба"
${front}
---
## Опис

Текст.

## Породично стабло (текстуални приказ)

${tree}
${notes ? `\n## Напомене о читању\n\n${notes}\n` : ""}`;

const good = "- **Велимир** (1918–1987) × Десанка (1916–1990)\n  - **Срђан** (1962–) × Верица (1971–) — инжењер\n    - **Александар** (1996–)";
const front = "reread: 2026-10-29\npeopleInDrawing: 3\npeopleInText: 3";

test("a correct file passes with its count", () => {
  expect(checkFamily("Проба.md", file(front, good), row)).toEqual({ status: "ok", count: 3, errors: [] });
});

test("a file not yet re-read is skipped", () => {
  expect(checkFamily("Проба.md", file("peopleInDrawing: 3", good), row).status).toBe("skipped");
});

test("a merged spouse name is an error", () => {
  const r = checkFamily("Проба.md", file(front, "- **Радивоје Милија**\n  - **Душица**\n  - **Зорица**"), row);
  expect(r.errors.join("\n")).toMatch(/Радивоје Милија.*spouse/);
});

test("the count must match the drawing unless the notes declare the difference", () => {
  const two = "- **Велимир** (1918–1987)\n  - **Срђан** (1962–)";
  expect(checkFamily("Проба.md", file(front, two), row).errors.join("\n")).toMatch(/2 .*3/);
  expect(checkFamily("Проба.md", file(front, two, "- -1 нечитко: трећа кутија у другом реду"), row).status).toBe("ok");
  expect(checkFamily("Проба.md", file(front, good + "\n  - **Гордана**"), row).errors).toHaveLength(1);
  expect(checkFamily("Проба.md", file(front, good + "\n  - **Гордана**", "- +1 Гордана: у прози, не у цртежу"), row).status).toBe("ok");
});

test("a changed slug, an empty name and an impossible year are errors", () => {
  expect(checkFamily("Проба.md", file(front, good), { ...row, slug: "drugo" }).errors.join("\n")).toMatch(/slug/);
  expect(checkFamily("Проба.md", file(front, "- **Велимир** (1818–2087)\n  - **Срђан**\n    - **Ана**"), row).errors.join("\n")).toMatch(/2087/);
  expect(checkFamily("Проба.md", file("reread: 2026-10-29\npeopleInDrawing: 3", good), row).errors.join("\n")).toMatch(/peopleInText/);
});

test("a +N line must name someone who is in the tree", () => {
  const plus = good + "\n  - **Гордана**";
  const r = checkFamily("Проба.md", file(front, plus, "- +1 Марија: у прози, не у цртежу"), row);
  expect(r.errors.join("\n")).toMatch(/Марија.*not in the tree/);
  expect(checkFamily("Проба.md", file(front, plus, "- +1 ГОРДАНА (1950): у прози"), row).status).toBe("ok");
});

test("a file with peopleByAdmins passes the count gate with that many more people", () => {
  const four = good + "\n  - **Гордана** (2019–)";
  expect(checkFamily("Проба.md", file(front, four), row).status).toBe("error");
  expect(checkFamily("Проба.md", file(front + "\npeopleByAdmins: 1", four), row)).toEqual({ status: "ok", count: 4, errors: [] });
});

test("a year after 2005 but not in the future passes", () => {
  const ok = "- **Велимир** (1918–1987) × Десанка (1916–1990)\n  - **Срђан** (1962–) × Верица (1971–)\n    - **Александар** (2019–)";
  expect(checkFamily("Проба.md", file(front, ok), row).status).toBe("ok");
  const future = ok.replace("2019", String(new Date().getFullYear() + 1));
  expect(checkFamily("Проба.md", file(front, future), row).status).toBe("error");
});

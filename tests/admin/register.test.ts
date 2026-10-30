import { readFileSync } from "node:fs";
import { expect, test } from "vitest";
import { appendRows, changedRows, readRows, setRows } from "@/lib/admin/register";

const register = readFileSync("wiki/photos.md", "utf-8");

test("editing one caption changes one line of the register", () => {
  const out = setRows(register, new Map([["jevtic/1-02.webp", { caption: "Сушица у снегу" }]]));
  const a = register.split("\n");
  const b = out.split("\n");
  expect(b).toHaveLength(a.length);
  expect(a.filter((l, i) => l !== b[i])).toEqual(["| jevtic/1-02.webp |  | Јевтић 2020, део 1 |  |  |"]);
  expect(readRows(out).find((r) => r.file === "jevtic/1-02.webp")).toMatchObject({ caption: "Сушица у снегу", source: "Јевтић 2020, део 1" });
});

test("a caption with a bar stays one cell, and hiding a picture is written as да", () => {
  const out = setRows(register, new Map([["jevtic/1-02.webp", { caption: "Лево | десно", skip: true }]]));
  expect(readRows(out).find((r) => r.file === "jevtic/1-02.webp")).toMatchObject({ caption: "Лево | десно", skip: true });
  expect(out).toContain("| jevtic/1-02.webp | Лево \\| десно | Јевтић 2020, део 1 |  | да |");
});

test("an edit that changes nothing leaves the register as it was", () => {
  expect(setRows(register, new Map([["jevtic/1-01.webp", { caption: readRows(register)[0].caption }]]))).toBe(register);
});

test("appending a row keeps every other byte", () => {
  const out = appendRows(register, [{ file: "admin/x-abc123.webp", caption: "К", source: "И", author: "", skip: false }]);
  expect(out.replace("| admin/x-abc123.webp | К | И |  |  |\n", "")).toBe(register);
});

test("the rows an edit changed, before and after", () => {
  const out = setRows(register, new Map([["jevtic/1-02.webp", { caption: "Сушица у снегу" }]]));
  expect(changedRows(register, out)).toEqual([
    { file: "jevtic/1-02.webp", before: expect.objectContaining({ caption: "" }), after: expect.objectContaining({ caption: "Сушица у снегу" }) },
  ]);
});

import { readdirSync, readFileSync } from "node:fs";
import matter from "gray-matter";
import { parse } from "yaml";
import { expect, test } from "vitest";
import { writeValues } from "@/lib/admin/frontmatter";
import { readValues, specsFor } from "@/lib/admin/schema";

const COLLECTIONS = ["letopis", "atar", "crkva", "zivot", "ljudi", "dokumenti", "spomen", "brojevi"];
const files = [...COLLECTIONS.flatMap((c) => readdirSync(`wiki/${c}`).filter((f) => f.endsWith(".md")).map((f) => `wiki/${c}/${f}`)), "wiki/recnik.md"];
const read = (path: string) => {
  const raw = readFileSync(path, "utf-8");
  const data = (parse(/^---\n([\s\S]*?)\n---/.exec(raw)![1]) ?? {}) as Record<string, unknown>;
  const specs = specsFor(path, data);
  return { raw, data, specs, values: readValues(specs, data) };
};
const changed = (a: string, b: string) => {
  const x = a.split("\n");
  const y = b.split("\n");
  return { removed: x.filter((l) => !y.includes(l)), added: y.filter((l) => !x.includes(l)) };
};

test("every editable file's data written back unchanged gives the same bytes", () => {
  const broken = files.filter((path) => {
    const { raw, specs, values } = read(path);
    return writeValues(raw, specs, structuredClone(values)) !== raw;
  });
  expect(files.length).toBeGreaterThan(120);
  expect(broken).toEqual([]);
});

test("changing one place keeps the flow list on one line", () => {
  const path = readdirSync("wiki/letopis").map((f) => `wiki/letopis/${f}`).find((p) => /^places: \[crkviste\]$/m.test(readFileSync(p, "utf-8")))!;
  const { raw, specs, values } = read(path);
  const out = writeValues(raw, specs, { ...values, places: ["crkviste", "livade"] });
  expect(changed(raw, out)).toEqual({ removed: ["places: [crkviste]"], added: ["places: [crkviste, livade]"] });
});

test("changing one memorial name rewrites only that line; adding one inserts a line after the last", () => {
  const { raw, specs, values } = read("wiki/spomen/1999.md");
  const names = structuredClone(values.names) as { name: string; ref?: string; note?: string }[];
  names[1].note = "погинуо 1999. године";
  names.push({ name: "Проба Пробић" });
  const out = writeValues(raw, specs, { ...values, names });
  const d = changed(raw, out);
  expect(d.removed).toHaveLength(1);
  expect(d.removed[0]).toContain("Микић Зоран");
  expect(d.added).toEqual(["  - { name: Микић Зоран, ref: mikic-stevan-i-miladin/zoran, note: погинуо 1999. године }", "  - { name: Проба Пробић }"]);
  expect(matter(out).data.names[(values.names as unknown[]).length]).toEqual({ name: "Проба Пробић" });
  expect(out.indexOf("Проба Пробић")).toBeGreaterThan(out.indexOf("Јовановић Предраг"));
});

test("removing the last alias drops the key; removing a required list's last item is refused", () => {
  const path = readdirSync("wiki/atar").map((f) => `wiki/atar/${f}`).find((p) => /^aliases:/m.test(readFileSync(p, "utf-8")))!;
  const { raw, specs, values } = read(path);
  const out = writeValues(raw, specs, { ...values, aliases: [] });
  expect(matter(out).data.aliases).toBeUndefined();
  expect(out.split("\n").length).toBeLessThan(raw.split("\n").length);
  const s = read("wiki/spomen/1999.md");
  expect(() => writeValues(s.raw, s.specs, { ...s.values, names: [] })).toThrow(/Имена/);
});

test("a table cell change rewrites one row line", () => {
  const { raw, specs, values } = read("wiki/brojevi/domacinstva-1991.md");
  const table = structuredClone(values.table) as { rows: Record<string, unknown>[] };
  table.rows[2].g1991 = 212;
  const out = writeValues(raw, specs, { ...values, table });
  const d = changed(raw, out);
  expect(d.removed).toEqual(['  - { tabela: 17, skup: "Активно", g1981: null, g1991: 211 }']);
  expect(d.added).toHaveLength(1);
  expect(matter(out).data.rows[2]).toEqual({ tabela: 17, skup: "Активно", g1981: null, g1991: 212 });
});

test("coordinates are written as [x, y] and stay numbers", () => {
  const path = readdirSync("wiki/atar").filter((f) => !f.startsWith("_")).map((f) => `wiki/atar/${f}`)[0];
  const { raw, specs, values } = read(path);
  const out = writeValues(raw, specs, { ...values, coords: [41.5, 63] });
  expect(out).toMatch(/^coords: \[41\.5, 63\]$/m);
  expect(matter(out).data.coords).toEqual([41.5, 63]);
});

test("a year typed as a range stays text, a plain year a number", () => {
  const { raw, specs, values } = read("wiki/letopis/1455-defter.md");
  expect(matter(writeValues(raw, specs, { ...values, year: 1456 })).data.year).toBe(1456);
  expect(matter(writeValues(raw, specs, { ...values, year: "1455–1456" })).data.year).toBe("1455–1456");
});

test("joinFile writes the form's values together with the title and the body", async () => {
  const { joinFile, splitFile } = await import("@/lib/admin/file");
  const { raw, specs, values } = read("wiki/letopis/1455-defter.md");
  const { fields, body } = splitFile(raw);
  const out = joinFile(raw, { fields: { ...fields, title: "Дефтер 1455." }, body, values: { ...values, onHome: false }, specs });
  expect(matter(out).data).toMatchObject({ title: "Дефтер 1455.", onHome: false });
  expect(joinFile(raw, { fields, body, values, specs })).toBe(raw);
});

import { readdirSync, readFileSync } from "node:fs";
import { parse } from "yaml";
import { expect, test } from "vitest";
import { joinFile, splitFile, EDITABLE } from "@/lib/admin/file";
import { editableFiles, hrefForPath } from "@/lib/admin/pages";
import { validateDraft } from "@/lib/admin/publish";
import { readValues, specsFor } from "@/lib/admin/schema";
import { valuesFromClient } from "@/lib/admin/values";

process.env.SITE_DATA = "wiki";

const edit = (path: string, change: (v: Record<string, unknown>) => Record<string, unknown>) => {
  const raw = readFileSync(path, "utf-8");
  const data = (parse(/^---\n([\s\S]*?)\n---/.exec(raw)![1]) ?? {}) as Record<string, unknown>;
  const specs = specsFor(path, data);
  const { fields, body } = splitFile(raw);
  return { path, content: joinFile(raw, { fields, body, specs, values: change(readValues(specs, data)) }) };
};
const place = readdirSync("wiki/atar").filter((f) => !f.startsWith("_")).map((f) => `wiki/atar/${f}`)[0];

test("a draft with coordinates out of the map is refused at approval with the reason", async () => {
  const errors = await validateDraft(edit(place, (v) => ({ ...v, coords: [150, 20] })));
  expect(errors.join("\n")).toMatch(/coords/);
});

test("a row value in a column that no longer exists is refused", async () => {
  const errors = await validateDraft(edit("wiki/brojevi/domacinstva-1991.md", (v) => {
    const t = structuredClone(v.table) as { columns: { key: string }[] };
    t.columns = t.columns.filter((c) => c.key !== "g1981");
    return { ...v, table: t };
  }));
  expect(errors.join("\n")).toMatch(/g1981/);
});

test("a memorial ref that is no tree person is an error", async () => {
  const errors = await validateDraft(edit("wiki/spomen/1999.md", (v) => ({ ...v, names: [...(v.names as object[]), { name: "Нико Никић", ref: "nema/nikoga" }] })));
  expect(errors.join("\n")).toMatch(/nema\/nikoga is not a person/);
});

test("a glossary vidi to a missing page is refused", async () => {
  const errors = await validateDraft(edit("wiki/recnik.md", (v) => {
    const words = structuredClone(v.words) as { vidi?: string }[];
    words[0].vidi = "zivot:nema-te-strane";
    return { ...v, words };
  }));
  expect(errors.join("\n")).toMatch(/zivot:nema-te-strane/);
});

test("keys a client sends outside the schema are ignored", () => {
  const path = "wiki/letopis/1455-defter.md";
  const data = (parse(/^---\n([\s\S]*?)\n---/.exec(readFileSync(path, "utf-8"))![1]) ?? {}) as Record<string, unknown>;
  const v = valuesFromClient(path, data, JSON.stringify({ onHome: false, slug: "hakovano", order: 99, type: "tema" }));
  expect(v).toEqual(expect.objectContaining({ onHome: false }));
  expect(Object.keys(v)).not.toContain("slug");
  expect(Object.keys(v)).not.toContain("order");
  expect(Object.keys(v)).not.toContain("type");
});

test("each new section's files are listed and lead to their anchor on the site", async () => {
  for (const p of ["wiki/spomen/1999.md", "wiki/brojevi/popisi.md", "wiki/recnik.md"]) expect(EDITABLE(p)).toBe(true);
  const files = await editableFiles();
  expect(files.find((f) => f.path === "wiki/spomen/1999.md")).toMatchObject({ section: "Спомен" });
  expect(files.find((f) => f.path === "wiki/brojevi/popisi.md")).toMatchObject({ section: "Бројеви" });
  expect(files.find((f) => f.path === "wiki/recnik.md")).toMatchObject({ section: "Речник", title: "Речник" });
  expect(hrefForPath("wiki/spomen/1999.md", readFileSync("wiki/spomen/1999.md", "utf-8"))).toBe("/spomen#1999");
  expect(hrefForPath("wiki/brojevi/popisi.md", readFileSync("wiki/brojevi/popisi.md", "utf-8"))).toBe("/brojevi#popisi");
  expect(hrefForPath("wiki/recnik.md", "")).toBe("/recnik");
});

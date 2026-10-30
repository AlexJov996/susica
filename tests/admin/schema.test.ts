import { readdirSync, readFileSync } from "node:fs";
import { parse } from "yaml";
import { expect, test } from "vitest";
import { NOT_EDITABLE, readValues, specsFor, TABLE_KEYS } from "@/lib/admin/schema";

const COLLECTIONS = ["letopis", "atar", "crkva", "zivot", "ljudi", "dokumenti", "spomen", "brojevi"];
const files = [
  ...COLLECTIONS.flatMap((c) => readdirSync(`wiki/${c}`).filter((f) => f.endsWith(".md")).map((f) => `wiki/${c}/${f}`)),
  "wiki/recnik.md",
  "wiki/o-knjigama.md",
];
const dataOf = (path: string) => (parse(/^---\n([\s\S]*?)\n---/.exec(readFileSync(path, "utf-8"))![1]) ?? {}) as Record<string, unknown>;
// what the 6a/6b form already edits
const FORM = ["title", "summary", "sources", "hero"];

test("every editable file gets the schema of its type: no key is silently left out", () => {
  const left: string[] = [];
  for (const path of files) {
    const data = dataOf(path);
    // a table spec stands for the table's parts in the file
    const keys = new Set([...specsFor(path, data).flatMap((s) => (s.kind === "table" ? TABLE_KEYS : [s.key])), ...FORM, ...NOT_EDITABLE]);
    for (const k of Object.keys(data)) if (!keys.has(k)) left.push(`${path}: ${k}`);
  }
  expect(left).toEqual([]);
});

test("a letopis point offers its places as atar pages and its related pages as wikilinks", () => {
  const path = "wiki/letopis/1455-defter.md";
  const specs = specsFor(path, dataOf(path));
  const by = new Map(specs.map((s) => [s.key, s]));
  expect(by.get("places")).toMatchObject({ kind: "list", item: { kind: "target", of: "place" } });
  expect(by.get("related")).toMatchObject({ kind: "list", item: { kind: "target", of: "page" } });
  expect(by.get("year")).toMatchObject({ kind: "year", required: true });
  expect(by.get("onHome")).toMatchObject({ kind: "bool" });
});

test("a memorial group's names are records with a tree person, the glossary's words have a page to see", () => {
  const spomen = specsFor("wiki/spomen/1999.md", dataOf("wiki/spomen/1999.md")).find((s) => s.key === "names");
  expect(spomen).toMatchObject({ kind: "records", required: true });
  expect(spomen && "fields" in spomen && spomen.fields.map((f) => [f.key, f.kind])).toEqual([["name", "text"], ["ref", "target"], ["note", "text"]]);
  const words = specsFor("wiki/recnik.md", dataOf("wiki/recnik.md")).find((s) => s.key === "words");
  expect(words && "fields" in words && words.fields.find((f) => f.key === "vidi")).toMatchObject({ kind: "target", of: "page" });
});

test("a table file is edited as one table; the books page has no data fields", () => {
  const t = readdirSync("wiki/brojevi").map((f) => `wiki/brojevi/${f}`)[0];
  expect(specsFor(t, dataOf(t)).map((s) => s.kind)).toEqual(["table"]);
  expect(specsFor("wiki/o-knjigama.md", dataOf("wiki/o-knjigama.md"))).toEqual([]);
});

test("the form starts from the file's values, with empty lists for missing optional ones", () => {
  const path = "wiki/letopis/1455-defter.md";
  const v = readValues(specsFor(path, dataOf(path)), dataOf(path));
  expect(v.year).toBe(1455);
  expect(Array.isArray(v.aliases)).toBe(true);
});

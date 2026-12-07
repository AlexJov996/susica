import { readFileSync } from "node:fs";
import { expect, test } from "vitest";
import { EDITABLE } from "@/lib/admin/file";
import { editableFiles, hrefForPath } from "@/lib/admin/pages";
import { validateDraft } from "@/lib/admin/publish";
import { readHouse, writeHouse, type TreePerson } from "@/lib/admin/tree";
import { addChild, remove } from "@/lib/admin/treeOps";
import { checkFamily, declaredAdditions } from "@/lib/parser/checkFamily";
import { TREES } from "@/scripts/trees-table";

const read = (p: string) => readFileSync(p, "utf-8");
const KRSTIC = "wiki/families/Крстић.md";
const kid: TreePerson = { key: "n1", depth: 0, name: "Новица", nickname: "", birth: 2019, death: null, spouse: "", spouseBirth: null, spouseDeath: null, fallen: false, note: "" };

test("a renamed person named elsewhere is a dead link at approval", async () => {
  // wiki/ljudi and wiki/letopis link [[andrejevic-trajka/stanoje|…]]
  const path = "wiki/families/Андрејевић-Трајка.md";
  const raw = read(path);
  const h = readHouse(raw);
  const i = h.people.findIndex((p) => p.name === "Станоје");
  h.people[i] = { ...h.people[i], name: "Станојко" };
  const errors = await validateDraft({ path, content: writeHouse(raw, h) });
  expect(errors.join("\n")).toContain("andrejevic-trajka/stanoje");
});

test("a new child passes approval and the count gate", async () => {
  const raw = read(KRSTIC);
  const h = readHouse(raw);
  const content = writeHouse(raw, { ...h, people: addChild(h.people, 0, kid) });
  expect(await validateDraft({ path: KRSTIC, content })).toEqual([]);
  expect(checkFamily("Крстић.md", content, TREES.find((t) => t.file === "Крстић")!).status).toBe("ok");
});

test("removing a person a „+“ note names is refused at approval", async () => {
  // a house whose „+“ note names someone only one person in the tree is called
  const first = (n: string) => n.split(" ")[0];
  const found = TREES.flatMap((t) => {
    const path = `wiki/families/${t.file}.md`;
    const h = readHouse(read(path));
    return declaredAdditions(read(path)).filter((n) => h.people.filter((p) => first(p.name) === n).length === 1).map((name) => ({ path, name, h }));
  })[0];
  const { path, name, h } = found;
  const content = writeHouse(read(path), { ...h, people: remove(h.people, h.people.findIndex((p) => first(p.name) === name)) });
  expect((await validateDraft({ path, content })).join("\n")).toContain(name);
});

test("family files are listed and lead to their house", async () => {
  expect(EDITABLE(KRSTIC)).toBe(true);
  expect(EDITABLE("wiki/families/_index.md")).toBe(false);
  expect(EDITABLE("wiki/families/Cafe\u0301.md")).toBe(false); // decomposed é
  expect(EDITABLE("wiki/families/Caf\u00e9.md")).toBe(true);
  expect(hrefForPath(KRSTIC, read(KRSTIC))).toBe("/loze/krstic");
  expect(hrefForPath("wiki/families/Андрејевић-Трајка.md", "")).toBe("/loze/andrejevic-trajka");
  const files = await editableFiles();
  const houses = files.filter((f) => f.section === "Стабла");
  expect(houses).toHaveLength(36);
  expect(houses.find((f) => f.path === KRSTIC)?.title).toMatch(/^Породица Крстић/);
});

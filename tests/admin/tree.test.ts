import { readdirSync, readFileSync } from "node:fs";
import { diffLines } from "diff";
import { expect, test } from "vitest";
import { personLine, readHouse, treeErrors, writeHouse, type TreePerson } from "@/lib/admin/tree";
import { parseFamilyMarkdown } from "@/lib/parser/parseFamily";

const FILES = readdirSync("wiki/families").filter((f) => f.endsWith(".md") && f !== "_index.md").map((f) => `wiki/families/${f}`);
const KRSTIC = "wiki/families/Крстић.md";
const read = (p: string) => readFileSync(p, "utf-8");
const fields = (p: ReturnType<typeof parseFamilyMarkdown>["people"][number]) => ({
  name: p.name, nickname: p.nickname, birth: p.birthYear, death: p.deathYear, spouse: p.spouseName, sb: p.spouseBirth, sd: p.spouseDeath, fallen: p.isCasualty, note: p.notes,
});
const tree = (lines: string) => `---\ntitle: "Породица Проба"\n---\n\n## Породично стабло (текстуални приказ)\n\n${lines}\n`;
const person = (o: Partial<TreePerson>): TreePerson => ({ key: "n1", depth: 0, name: "Петар", nickname: "", birth: null, death: null, spouse: "", spouseBirth: null, spouseDeath: null, fallen: false, note: "", ...o });
const changed = (a: string, b: string) => diffLines(a, b).filter((d) => d.added || d.removed);

test("every family file reads and writes back to the same bytes", () => {
  expect(FILES).toHaveLength(36);
  for (const p of FILES) expect(writeHouse(read(p), readHouse(read(p))), p).toBe(read(p));
});

test("every person written fresh reads back the same", () => {
  for (const p of FILES) {
    const parsed = parseFamilyMarkdown("x.md", read(p)).people;
    readHouse(read(p)).people.forEach((x, i) => {
      const again = parseFamilyMarkdown("x.md", tree(personLine({ ...x, line: undefined, depth: 0 }))).people;
      expect(again.map(fields), `${p} ${x.name}`).toEqual([fields(parsed[i])]);
    });
  }
});

test("a changed person gets a new line and the others keep theirs", () => {
  const raw = read(KRSTIC);
  const h = readHouse(raw);
  const i = h.people.findIndex((p) => p.death === null && p.birth !== null);
  h.people[i] = { ...h.people[i], death: 2001 };
  const out = writeHouse(raw, h);
  const d = changed(raw, out);
  expect(d.filter((x) => x.removed).map((x) => x.value.trim())).toEqual([h.people[i].line!.trim()]);
  expect(d.filter((x) => x.added)).toHaveLength(1);
  expect(parseFamilyMarkdown("Крстић.md", out).people[i].deathYear).toBe(2001);
});

test("a new child is written under its parent", () => {
  const raw = read(KRSTIC);
  const h = readHouse(raw);
  const parent = 3;
  let end = parent + 1;
  while (end < h.people.length && h.people[end].depth > h.people[parent].depth) end++;
  h.people.splice(end, 0, person({ depth: h.people[parent].depth + 1, name: "Новица", birth: 2019 }));
  const out = parseFamilyMarkdown("Крстић.md", writeHouse(raw, h)).people;
  const kid = out.find((p) => p.name === "Новица")!;
  expect(out.find((p) => p.tempId === kid.parentTempId)!.name).toBe(h.people[parent].name);
});

test("a description edit changes only the Опис section", () => {
  const raw = read(KRSTIC);
  const h = readHouse(raw);
  const i = h.description.findIndex((b) => b.kind === "p");
  h.description[i] = { kind: "p", text: "Нови пасус." };
  const out = writeHouse(raw, h);
  expect(out.slice(out.indexOf("## Породично стабло"))).toBe(raw.slice(raw.indexOf("## Породично стабло")));
  expect(out).toContain("\n\nНови пасус.\n\n");
  expect(readHouse(out).description[i].text).toBe("Нови пасус.");
});

test("an added person sets peopleByAdmins, and removing it again takes the key away", () => {
  const raw = read(KRSTIC);
  const h = readHouse(raw);
  const more = writeHouse(raw, { ...h, people: [...h.people, person({ depth: 1, name: "Новица" })] });
  expect(more).toMatch(/\npeopleByAdmins: 1\n/);
  expect(writeHouse(more, readHouse(raw))).toBe(raw);
});

test("names that the tree syntax cannot hold are refused", () => {
  const bad: Partial<TreePerson>[] = [
    { name: "Петар (Пера)" }, { spouse: "Ана (Анка)" }, { note: "-почиње цртом" }, { nickname: "1941" }, { name: "**Јован**" }, { name: "" }, { birth: 3020 },
  ];
  for (const b of bad) expect(treeErrors([person(b)]), JSON.stringify(b)).not.toEqual([]);
  expect(treeErrors([person({ name: "Петар (Пера)" })])[0]).toMatch(/^„Петар \(Пера\)“: /);
  expect(treeErrors([person({ depth: 1 })])).not.toEqual([]);
  expect(treeErrors([person({}), person({ depth: 2, key: "n2" })])).not.toEqual([]);
});

test("a grandchild born in 2019 is accepted", () => {
  expect(treeErrors([person({ birth: 1950 }), person({ key: "n2", depth: 1, name: "Ана", birth: 2019, spouse: "Марко", note: "живи у Београду", fallen: false })])).toEqual([]);
});

test("an edit that moves a person's slug carries the Милић record link along; a removed person loses the link", () => {
  const raw = `---\ntitle: "Породица Проба"\n---\n\n## Породично стабло (текстуални приказ)\n\n- **Кита** (1870–1947)\n  - **Новица** (1950–)\n  - **Благоје** (1894–1971)\n\n## Записи Радована Милића\n\n**[[proba/novica|ПРОБА Кита Новица]]** (1950). {стр. 1}\n\n**[[proba/blagoje|ПРОБА Кита Благоје]]** (1894). {стр. 2}\n`;
  const h = readHouse(raw);
  const people: TreePerson[] = [...h.people.filter((p) => p.name !== "Благоје"), { ...h.people[1], key: "new", line: undefined, birth: 1960 }];
  const out = writeHouse(raw, { ...h, people });
  expect(out).toContain("**[[proba/novica-1950|ПРОБА Кита Новица]]** (1950). {стр. 1}");
  expect(out).toContain("**ПРОБА Кита Благоје** (1894). {стр. 2}");
  expect(out.split("## Записи")[0]).toBe(writeHouse(raw.split("## Записи")[0], { ...h, people }).split("## Записи")[0]);
});

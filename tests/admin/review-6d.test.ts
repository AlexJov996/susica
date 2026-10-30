import { readFileSync } from "node:fs";
import { expect, test } from "vitest";
import { outsideTree } from "@/lib/admin/diff";
import { pageEditable } from "@/lib/admin/file";
import { readHouse, rebaseHouse, treeErrors, trustedPeople, writeHouse, type TreePerson } from "@/lib/admin/tree";
import { addChild } from "@/lib/admin/treeOps";
import { parseFamilyMarkdown } from "@/lib/parser/parseFamily";

const KR = "wiki/families/Крстић.md";
const kr = readFileSync(KR, "utf-8");
const person = (o: Partial<TreePerson>): TreePerson => ({ key: "n1", depth: 0, name: "Петар", nickname: "", birth: null, death: null, spouse: "", spouseBirth: null, spouseDeath: null, fallen: false, note: "", ...o });
const withChild = (raw: string, at: number, name: string) => {
  const h = readHouse(raw);
  return writeHouse(raw, { ...h, people: addChild(h.people, at, person({ key: `n-${name}`, name })) });
};

// ── C-1: a stale tree draft is never carried over line by line ──────────────

test("a tree draft whose tree changed on main meanwhile is refused, not put under another parent", () => {
  const deep = readHouse(kr).people.findIndex((p) => p.depth >= 3);
  const draft = withChild(kr, deep, "Нови");
  const disk = withChild(withChild(kr, 1, "Први"), 1, "Други");
  expect(rebaseHouse(kr, draft, disk)).toBeNull();
});

test("a tree draft is carried over when main changed only outside the tree and the description", () => {
  const draft = withChild(kr, 3, "Нови");
  const disk = kr.replace("## Напомене о читању\n", "## Напомене о читању\n\n- нова белешка уредника\n");
  const out = rebaseHouse(kr, draft, disk)!;
  expect(out).toContain("- нова белешка уредника");
  const people = parseFamilyMarkdown("Крстић.md", out).people;
  const kid = people.find((p) => p.name === "Нови")!;
  expect(people[kid.parentTempId!].name).toBe(readHouse(kr).people[3].name);
  expect(out.match(/^peopleByAdmins:/gm)).toHaveLength(1);
});

// ── I-2: the server keeps only its own lines; pages and trees take their own paths ──

test("a forged line from the browser is not written", () => {
  const h = readHouse(kr);
  const at = h.people.findIndex((p) => /\(\d{4}–\d{4}\)/.test(p.line!));
  const p0 = h.people[at];
  const forged = p0.line!.replace(/\((\d{4})–(\d{4})\)/, "($1–$2 [[kuca/nesto|Х]] https://evil.example)");
  expect(forged).not.toBe(p0.line);
  const sent = h.people.map((p, i) => (i === at ? { ...p, line: forged } : p));
  const out = writeHouse(kr, { ...h, people: trustedPeople(kr, sent) });
  expect(out).not.toContain("evil.example");
  expect(out).toBe(kr);
});

test("a family file is not a page for the text editor", () => {
  expect(pageEditable(KR)).toBe(false);
  expect(pageEditable("wiki/zivot/skola.md")).toBe(true);
});

test("a change outside the description and the tree is shown to the owner", () => {
  const forged = kr.replace("## Напомене о читању\n", "## Напомене о читању\n\n- [[kuca/nesto|подметнуто]]\n");
  expect(outsideTree(kr, forged).join("\n")).toContain("подметнуто");
  expect(outsideTree(kr, withChild(kr, 3, "Нови"))).toEqual([]);
});

// ── I-3: the editor refuses what approval would refuse, in Serbian ──────────

test("a year before 1800 and a name that looks merged with a spouse are refused in the editor", () => {
  expect(treeErrors([person({ birth: 1750 })]).join(" ")).toMatch(/1750/);
  expect(treeErrors([person({ name: "Ана Марија" })]).join(" ")).toMatch(/супружник/);
  expect(treeErrors([person({ name: "Ана Марија" })], { doubleNames: true })).toEqual([]);
  expect(treeErrors([person({ name: "Ана Марија", spouse: "Јован" })])).toEqual([]);
});

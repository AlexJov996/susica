// The count gate for a re-read family file (spec §5.3): the file must say how many people the book's drawing
// and prose hold, and the tree must match that number, person for person, or declare every difference.
import matter from "gray-matter";
import type { TreeRow } from "@/scripts/trees-table";
import { foldName } from "@/lib/tree/search";
import { parseFamilyMarkdown } from "./parseFamily";

export interface CheckResult {
  status: "ok" | "skipped" | "error";
  count: number;
  errors: string[];
}

export const CAPITAL_WORD = /^[\p{Lu}][\p{Ll}]+$/u;
export const YEAR_MIN = 1800;
// the book's people end around 2005; the authors add the ones born since
const YEAR_MAX = new Date().getFullYear();

const noteLines = (content: string) =>
  content.match(/##\s*Напомене о читању[^\n]*\n([\s\S]*?)(?=\n##\s|(?![\s\S]))/)?.[1].split("\n") ?? [];

/** Sum of the `- +N …` / `- -N …` lines under „Напомене о читању“. */
export function declaredDifference(content: string): number {
  let sum = 0;
  for (const line of noteLines(content)) {
    const d = line.match(/^\s*-\s*([+-])(\d+)\b/);
    if (d) sum += (d[1] === "+" ? 1 : -1) * Number(d[2]);
  }
  return sum;
}

/** The first name of every `- +N Име …` line: someone added from the prose, who must then be in the tree. */
export function declaredAdditions(content: string): string[] {
  return noteLines(content).flatMap((line) => {
    const m = line.match(/^\s*-\s*\+\d+\s+([\p{L}]+)/u);
    return m ? [m[1]] : [];
  });
}

export function checkFamily(filename: string, raw: string, row: TreeRow): CheckResult {
  const { data, content } = matter(raw);
  const parsed = parseFamilyMarkdown(filename, raw);
  const count = parsed.people.length;
  if (!data.reread) return { status: "skipped", count, errors: [] };

  const errors: string[] = [];
  if (parsed.slug !== row.slug) errors.push(`slug ${parsed.slug} ≠ ${row.slug} (the house URL must not change)`);
  if (typeof data.peopleInDrawing !== "number") errors.push("peopleInDrawing missing in frontmatter");
  if (typeof data.peopleInText !== "number") errors.push("peopleInText missing in frontmatter");

  if (typeof data.peopleInDrawing === "number") {
    // peopleByAdmins: people the admins added (or removed) after the re-read, counted by the tree editor
    const expected = data.peopleInDrawing + declaredDifference(content) + (typeof data.peopleByAdmins === "number" ? data.peopleByAdmins : 0);
    if (count !== expected) errors.push(`${count} people in the tree, ${expected} expected (peopleInDrawing ${data.peopleInDrawing} ± declared differences)`);
  }

  const firstNames = new Set(parsed.people.map((p) => foldName(p.name).split(" ")[0]));
  for (const name of declaredAdditions(content)) {
    if (!firstNames.has(foldName(name))) errors.push(`"+" note names ${name}, who is not in the tree`);
  }

  const doubleNames = data.doubleNames === true;
  for (const p of parsed.people) {
    if (!p.name.trim()) errors.push(`empty name (person #${p.tempId + 1})`);
    const words = p.name.split(/\s+/);
    if (!doubleNames && words.length >= 2 && words.every((w) => CAPITAL_WORD.test(w)) && !p.spouseName) {
      errors.push(`"${p.name}": looks like a name with the spouse merged in; write "× ${words[1]}"`);
    }
    for (const y of [p.birthYear, p.deathYear, p.spouseBirth, p.spouseDeath]) {
      if (y != null && (y < YEAR_MIN || y > YEAR_MAX)) errors.push(`"${p.name}": year ${y} outside ${YEAR_MIN}–${YEAR_MAX}`);
    }
  }
  return { status: errors.length ? "error" : "ok", count, errors };
}

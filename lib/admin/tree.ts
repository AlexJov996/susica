/**
 * A family file as the tree editor sees it (phase 6d): the house description („## Опис“) as paragraphs and
 * subheadings, and the people of „## Породично стабло“ as a flat list with depth. Written back, every untouched
 * line keeps its bytes; a changed person gets a line in the wiki's form.
 */
import { parse } from "yaml";
import { CAPITAL_WORD, declaredDifference, YEAR_MIN } from "@/lib/parser/checkFamily";
import { fileSlugs } from "@/lib/parser/fileSlugs";
import { parseBulletText } from "@/lib/parser/parseFamily";

export type Block = { kind: "p" | "h"; text: string };
export type TreePerson = {
  key: string;
  depth: number;
  name: string;
  nickname: string;
  birth: number | null;
  death: number | null;
  spouse: string;
  spouseBirth: number | null;
  spouseDeath: number | null;
  fallen: boolean;
  note: string;
  /** the file's own line, kept when the person is unchanged */
  line?: string;
};

const TREE_HEADINGS = [/породично\s+стабло\s*\(текстуални\s+приказ\)/i, /породично\s+стабло/i, /чланови\s+породице/i];
const BULLET = /^(\s*)-\s+(.*)$/;

/** The tree's bullet lines (line indices), by the parser's rules: the first heading by priority that has bullets. */
function bulletLines(lines: string[]): number[] {
  const headings = lines.flatMap((l, i) => (/^##\s/.test(l) ? [i] : []));
  for (const re of TREE_HEADINGS) {
    for (const h of headings) {
      if (!re.test(lines[h].replace(/^#+\s*/, ""))) continue;
      const out: number[] = [];
      for (let i = h + 1; i < lines.length; i++) {
        const line = lines[i];
        if (/^#+\s/.test(line)) break;
        if (!BULLET.test(line)) {
          if (out.length && line.trim() !== "" && !/^\s/.test(line)) break;
          continue;
        }
        out.push(i);
      }
      if (out.length) return out;
    }
  }
  return [];
}

const indentOf = (line: string) => Math.floor(BULLET.exec(line)![1].length / 2);

function fromLine(line: string, depth: number, key: string): TreePerson {
  const p = parseBulletText(BULLET.exec(line)![2].trim());
  return {
    key, depth, line, name: p.name, nickname: p.nickname ?? "", birth: p.birthYear, death: p.deathYear, spouse: p.spouseName ?? "",
    spouseBirth: p.spouseBirth, spouseDeath: p.spouseDeath, fallen: p.isCasualty, note: p.notes ?? "",
  };
}

const squash = (s: string) => s.replace(/\s+/g, " ").trim();
const clean = (p: TreePerson): TreePerson => ({ ...p, name: squash(p.name), nickname: squash(p.nickname), spouse: squash(p.spouse), note: squash(p.note) });
const FIELDS = ["name", "nickname", "birth", "death", "spouse", "spouseBirth", "spouseDeath", "fallen", "note"] as const;
const same = (a: TreePerson, b: TreePerson) => FIELDS.every((k) => a[k] === b[k]);

/** „## Опис“: where its text lies (lines after the heading up to the next heading), or null when the file has none. */
function descriptionRange(lines: string[]): { from: number; to: number } | null {
  const h = lines.findIndex((l) => /^##\s*Опис/.test(l));
  if (h < 0) return null;
  let to = h + 1;
  while (to < lines.length && !/^##\s/.test(lines[to])) to++;
  return { from: h + 1, to };
}

function blocksOf(text: string): Block[] {
  return text
    .split(/\n\s*\n/)
    .map((b) => b.trim())
    .filter(Boolean)
    .map((b) => (b.startsWith("### ") && !b.includes("\n") ? { kind: "h", text: b.slice(4).trim() } : { kind: "p", text: b }));
}

export function readHouse(raw: string): { description: Block[]; people: TreePerson[] } {
  const lines = raw.split("\n");
  const range = descriptionRange(lines);
  const description = range ? blocksOf(lines.slice(range.from, range.to).join("\n")) : [];
  const idx = bulletLines(lines);
  const min = Math.min(...idx.map((i) => indentOf(lines[i])));
  return { description, people: idx.map((i, n) => fromLine(lines[i], indentOf(lines[i]) - min, `p${n}`)) };
}

const years = (b: number | null, d: number | null) => (b === null && d === null ? "" : ` (${b ?? ""}–${d ?? ""})`);

/** One person as a bullet of the tree: `  - **Име (Надимак)** (1900–1950) × Супруга (1905–) ⚔️ — белешка`. */
export function personLine(p: TreePerson): string {
  const c = clean(p);
  const nick = c.nickname ? ` (${c.nickname})` : "";
  const spouse = c.spouse ? ` × ${c.spouse}${years(c.spouseBirth, c.spouseDeath)}` : "";
  return `${"  ".repeat(c.depth)}- **${c.name}${nick}**${years(c.birth, c.death)}${spouse}${c.fallen ? " ⚔️" : ""}${c.note ? ` — ${c.note}` : ""}`;
}

/**
 * Why this list cannot be written (Serbian, one line per problem); empty when it can. The same rules as the count
 * gate at approval (years, a spouse merged into a name), so nothing the editor accepts fails there.
 */
export function treeErrors(people: TreePerson[], { doubleNames = false }: { doubleNames?: boolean } = {}): string[] {
  const errors: string[] = [];
  if (!people.length) return ["Стабло мора имати бар једну особу."];
  const now = new Date().getFullYear();
  people.forEach((raw, i) => {
    const p = clean(raw);
    const who = p.name ? `„${p.name}“` : `Особа ${i + 1}`;
    if (!p.name) errors.push(`${who}: недостаје име.`);
    if (i === 0 && p.depth !== 0) errors.push(`${who}: прва особа у стаблу не може имати родитеља.`);
    if (i > 0 && p.depth > people[i - 1].depth + 1) errors.push(`${who}: особа може бити само дете особе изнад себе.`);
    for (const y of [p.birth, p.death, p.spouseBirth, p.spouseDeath]) {
      if (y !== null && (!Number.isInteger(y) || y < YEAR_MIN || y > now)) errors.push(`${who}: година ${y} није између ${YEAR_MIN} и ${now}.`);
    }
    if (!p.name) return;
    const words = p.name.split(" ");
    if (!doubleNames && !p.spouse && words.length >= 2 && words.every((w) => CAPITAL_WORD.test(w))) {
      errors.push(`${who}: изгледа као име и супружник у истом пољу; супружника упишите у поље „Супружник“.`);
    }
    // the tree's own syntax decides: what does not read back as itself cannot be written
    const back = fromLine(personLine({ ...p, depth: 0 }), 0, p.key);
    if (!same(back, p)) {
      const bad = FIELDS.filter((k) => back[k] !== p[k]).map((k) => ({ name: "име", nickname: "надимак", spouse: "супружник", note: "белешка", birth: "година рођења", death: "година смрти", spouseBirth: "година рођења супружника", spouseDeath: "година смрти супружника", fallen: "погинуо" })[k]);
      errors.push(`${who}: ${bad.join(", ")} садржи знак који стабло не може да сачува (заграде, ×, цртице, звездице).`);
    }
  });
  return errors;
}

/** The file with this description and these people; everything else, and every unchanged line, stays as it was. */
export function writeHouse(raw: string, edit: { description: Block[]; people: TreePerson[] }): string {
  const errors = treeErrors(edit.people, { doubleNames: frontOf(raw).doubleNames === true });
  if (errors.length) throw new Error(errors.join(" "));
  let lines = raw.split("\n");

  // the tree: unchanged people keep their own line, at their own indentation when the depth did not move
  const idx = bulletLines(lines);
  const min = Math.min(...idx.map((i) => indentOf(lines[i])));
  const bullets = edit.people.map((raw) => {
    const p = clean(raw);
    if (p.line && BULLET.test(p.line) && same(fromLine(p.line, p.depth, p.key), p)) {
      return indentOf(p.line) - min === p.depth ? p.line : `${"  ".repeat(p.depth)}${p.line.trimStart()}`;
    }
    return personLine(p);
  });
  const old = idx.map((i) => lines[i]);
  if (bullets.join("\n") !== old.join("\n")) {
    lines = [...lines.slice(0, idx[0]), ...bullets, ...lines.slice(idx[idx.length - 1] + 1)];
  }

  // the description, only when its paragraphs changed
  const range = descriptionRange(lines);
  const blocks = edit.description.map((b) => ({ kind: b.kind, text: b.text.trim() })).filter((b) => b.text);
  if (range && JSON.stringify(blocks) !== JSON.stringify(blocksOf(lines.slice(range.from, range.to).join("\n")))) {
    const text = blocks.map((b) => (b.kind === "h" ? `### ${b.text}` : b.text)).join("\n\n");
    lines = [...lines.slice(0, range.from), "", ...(text ? [...text.split("\n"), ""] : []), ...lines.slice(range.to)];
  }

  return relinkRecords(raw, withAdminCount(lines.join("\n"), edit.people.length), edit.people);
}

/**
 * A person's URL slug follows their name, birth year and namesakes, so a tree edit can move people who were not
 * touched (a second Новица makes the first one „novica-1950“). The records of Милић 2024 at the end of the file
 * link people by slug (lib/tree/records.ts): they follow each person to the new slug, and lose the link when the
 * person is gone. Nothing else in the file changes.
 */
export function relinkRecords(before: string, after: string, people: TreePerson[]): string {
  const h = after.search(/^##\s*Записи Радована Милића/m);
  if (h < 0) return after;
  const oldSlug = fileSlugs(before);
  const newSlug = fileSlugs(after);
  const byKey = new Map(people.map((p, j) => [p.key, newSlug.get(j) ?? null]));
  const moved = new Map<string, string | null>();
  readHouse(before).people.forEach((p, i) => {
    const from = oldSlug.get(i);
    if (from) moved.set(from, byKey.has(p.key) ? byKey.get(p.key)! : null);
  });
  const records = after.slice(h).replace(/\[\[([a-z0-9-]+)\/([a-z0-9-]+)\|([^\]]+)\]\]/g, (m, house: string, slug: string, label: string) => {
    if (!moved.has(slug)) return m;
    const to = moved.get(slug);
    return to ? `[[${house}/${to}|${label}]]` : label;
  });
  return after.slice(0, h) + records;
}

const frontOf = (raw: string) => (parse(/^---\n([\s\S]*?)\n---\n/.exec(raw)?.[1] ?? "") ?? {}) as Record<string, unknown>;

/** Whether the file allows two-word first names (the count gate's `doubleNames`). */
export const doubleNamesOf = (raw: string) => frontOf(raw).doubleNames === true;

/**
 * The people as the browser sent them, with each one's original line taken from the file on the server (by key),
 * never from the browser: a kept line is the file's own, so nothing the owner cannot see rides along.
 */
export function trustedPeople(base: string, people: TreePerson[]): TreePerson[] {
  const lines = new Map(readHouse(base).people.map((p) => [p.key, p.line]));
  return people.map((p) => ({ ...p, line: lines.get(p.key) }));
}

const shape = (raw: string) => {
  const h = readHouse(raw);
  return JSON.stringify({ d: h.description, p: h.people.map(({ key: _k, line: _l, ...rest }) => rest) });
};

/**
 * A tree draft carried onto the page as it is now: only when the tree and the description did not change on the
 * published side (a parent is a position, so a line-by-line carry could hang a child under someone else); null
 * otherwise, and the admin starts again from the new version.
 */
export function rebaseHouse(base: string, draft: string, disk: string): string | null {
  if (base === disk) return draft;
  if (shape(base) !== shape(disk)) return null;
  return writeHouse(disk, readHouse(draft));
}

/** The file without its description, its tree and the lines the editor maintains: what a tree edit must not change. */
export function houseSkeleton(raw: string): string {
  const lines = raw.split("\n");
  const drop = new Set(bulletLines(lines));
  const range = descriptionRange(lines);
  if (range) for (let i = range.from; i < range.to; i++) drop.add(i);
  return lines.filter((l, i) => !drop.has(i) && !/^(updated|peopleByAdmins):/.test(l)).join("\n");
}

/** `peopleByAdmins`: how many people the admins added beyond the book's count, so the count gate still holds. */
function withAdminCount(text: string, count: number): string {
  const m = /^---\n([\s\S]*?)\n---\n/.exec(text);
  if (!m) return text;
  const data = frontOf(text);
  if (typeof data.peopleInDrawing !== "number") return text;
  const want = count - (data.peopleInDrawing + declaredDifference(text.slice(m[0].length)));
  const have = typeof data.peopleByAdmins === "number" ? data.peopleByAdmins : 0;
  if (want === have) return text;
  const front = m[1].split("\n").filter((l) => !/^peopleByAdmins:/.test(l));
  if (want !== 0) front.push(`peopleByAdmins: ${want}`);
  return `---\n${front.join("\n")}\n---\n${text.slice(m[0].length)}`;
}

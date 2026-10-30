import { diffArrays, diffLines, diffWordsWithSpace } from "diff";
import { personSlugs } from "@/lib/data/people";
import { familyRow } from "@/lib/data/source";
import type { Fields } from "./file";
import type { Spec } from "./schema";
import { houseSkeleton, readHouse, type TreePerson } from "./tree";

export type Part = { op: "=" | "+" | "-"; text: string };

/** Word-level changes from `before` to `after`; joining the "=" and "-" parts gives `before` back. */
export function wordDiff(before: string, after: string): Part[] {
  // with space: whitespace is part of each side, so paragraph breaks stay where they were
  return diffWordsWithSpace(before, after).map((c) => ({ op: c.added ? "+" : c.removed ? "-" : "=", text: c.value }));
}

/** A wiki body as a reader sees it: link labels instead of wikilinks, a quote's source after a dash, no markup. */
export function plainText(md: string): string {
  return md
    .replace(/!\[\[([^\]]+)\]\]/g, "[слика: $1]")
    .replace(/\[\[!([^\]|]+)(?:\|([^\]]+))?\]\]/g, (_m, a: string, b?: string) => b ?? a)
    .replace(/\[\[([^\]|]+)\|([^\]]+)\]\]/g, "$2")
    .replace(/\[\[([^\]]+)\]\]/g, "$1")
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/ ?<cite>(.*?)<\/cite>/g, " — $1")
    .replace(/\*\*(.+?)\*\*/g, "$1")
    .replace(/\*([^*\s][^*]*?)\*/g, "$1")
    .replace(/^#{1,6} /gm, "")
    .replace(/^> ?/gm, "");
}

const LABEL: Record<keyof Fields, string> = { title: "Наслов", summary: "Кратак опис", sources: "Извори", hero: "Главна слика" };

/** The form fields an edit changed, old and new, sources one per line. */
export function changedFields(before: Fields, after: Fields): { label: string; before: string; after: string }[] {
  const text = (v: Fields[keyof Fields]) => (Array.isArray(v) ? v.join("\n") : (v ?? ""));
  return (Object.keys(LABEL) as (keyof Fields)[])
    .filter((k) => text(before[k]) !== text(after[k]))
    .map((k) => ({ label: LABEL[k], before: text(before[k]), after: text(after[k]) }));
}

/** Every link of a body as „label → target“: wikilinks and web links, so a changed address shows even when the words do not. */
function links(md: string): string[] {
  const out: string[] = [];
  for (const m of md.matchAll(/\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g)) out.push(`${m[2] ?? m[1]} → ${m[1]}`);
  for (const m of md.matchAll(/(?<!\])\[([^\]]+)\]\(([^)\s]+)\)/g)) out.push(`${m[1]} → ${m[2]}`);
  return out;
}

/** Links an edit removed and added (a link kept as it was is in neither list). */
export function linkChanges(before: string, after: string): { removed: string[]; added: string[] } {
  const minus = (a: string[], b: string[]) => {
    const left = [...b];
    return a.filter((x) => {
      const i = left.indexOf(x);
      if (i < 0) return true;
      left.splice(i, 1);
      return false;
    });
  };
  const a = links(before);
  const b = links(after);
  return { removed: minus(a, b), added: minus(b, a) };
}

const text = (v: unknown): string => {
  if (v === null || v === undefined || v === "" || (Array.isArray(v) && !v.length)) return "—";
  if (Array.isArray(v)) return v.map((x) => (x && typeof x === "object" ? Object.values(x).filter((y) => y !== null && y !== "").join(" — ") : String(x))).join(Array.isArray(v) && v.some((x) => x && typeof x === "object") ? "\n" : ", ");
  if (typeof v === "boolean") return v ? "да" : "не";
  if (typeof v === "object") return Object.values(v).filter((y) => y !== null && y !== "").join(" · ");
  return String(v);
};
const json = (v: unknown) => JSON.stringify(v ?? null);

/** The page data an edit changed (6c), labelled as in the form; for a table, only the rows that differ. */
export function changedValues(specs: Spec[], before: Record<string, unknown>, after: Record<string, unknown>): { label: string; before: string; after: string }[] {
  const out: { label: string; before: string; after: string }[] = [];
  for (const s of specs) {
    if (s.kind === "table") {
      const cols = ((after.columns ?? before.columns) as { key: string; label: string }[]) ?? [];
      const row = (r: Record<string, unknown>) => cols.map((c) => (r[c.key] === null || r[c.key] === undefined ? "—" : String(r[c.key]))).join(" · ");
      const b = ((before.rows as Record<string, unknown>[]) ?? []).map(row);
      const a = ((after.rows as Record<string, unknown>[]) ?? []).map(row);
      const gone = b.filter((x) => !a.includes(x));
      const added = a.filter((x) => !b.includes(x));
      if (gone.length || added.length) out.push({ label: "Редови табеле", before: gone.join("\n") || "—", after: added.join("\n") || "—" });
      const parts: [string, string][] = [["columns", "Колоне"], ["total", "Збир"], ["notes", "Белешке"], ["chart", "График"], ["istaknuto", "Истакнуте године"]];
      for (const [k, label] of parts) {
        if (json(before[k]) === json(after[k])) continue;
        const show = (v: unknown) => (k === "columns" ? text(((v as { label: string }[]) ?? []).map((c) => c.label)) : k === "chart" && v ? `${(v as { kind: string }).kind}: ${(v as { y: string[] }).y.join(", ")}` : text(v));
        out.push({ label, before: show(before[k]), after: show(after[k]) });
      }
      continue;
    }
    const b = before[s.key];
    const a = after[s.key];
    const emptyB = b === undefined || b === null || (Array.isArray(b) && !b.length);
    const emptyA = a === undefined || a === null || (Array.isArray(a) && !a.length);
    if ((emptyB && emptyA) || json(b) === json(a)) continue;
    out.push({ label: s.label, before: text(b), after: text(a) });
  }
  return out;
}

const span = (b: number | null, d: number | null) => (b === null && d === null ? "" : `${b ?? "?"}–${d ?? ""}`);

/** A person in plain words, with the parent: „Милутин (родитељ: Јован) · 1934–2001 · супружник Даница 1938–“. */
function personText(p: TreePerson, parent: string | null): string {
  const parts = [`${p.name}${p.nickname ? ` „${p.nickname}“` : ""}${parent ? ` (родитељ: ${parent})` : ""}`];
  if (span(p.birth, p.death)) parts.push(span(p.birth, p.death));
  if (p.spouse) parts.push(`супружник ${p.spouse}${span(p.spouseBirth, p.spouseDeath) ? ` ${span(p.spouseBirth, p.spouseDeath)}` : ""}`);
  if (p.fallen) parts.push("погинуо/ла у рату");
  if (p.note) parts.push(p.note);
  return parts.join(" · ");
}

function described(text: string) {
  const people = readHouse(text).people;
  const stack: TreePerson[] = [];
  return people.map((p) => {
    stack.length = p.depth;
    const parent = stack[p.depth - 1]?.name ?? null;
    stack[p.depth] = p;
    // the parent is in the text, not the key: renaming a parent shows its children as changed, not removed and added
    return { key: `${p.depth}|${p.name}`, text: personText(p, parent), where: p.depth };
  });
}

/** Person addresses of a house file: /loze/<house>/<person>. */
function addresses(path: string, text: string): string[] {
  const row = familyRow(path.split("/").pop()!, text);
  return row ? personSlugs(row.people).map((s) => `/loze/${row.slug}/${s}`) : [];
}

/**
 * What a tree draft changes, for the owner: people added and removed, people whose data changed (a removed and an
 * added person at the same place count as one change), people moved among their siblings, and the person addresses
 * that will no longer exist.
 */
export function treeChanges(path: string, before: string, after: string): { added: string[]; removed: string[]; changed: { before: string; after: string }[]; moved: string[]; gone: string[] } {
  const a = described(before);
  const b = described(after);
  const out = { added: [] as string[], removed: [] as string[], changed: [] as { before: string; after: string }[], moved: [] as string[], gone: [] as string[] };
  const parts = diffArrays(a, b, { comparator: (x, y) => x.key === y.key });
  let ai = 0;
  let bi = 0;
  for (let k = 0; k < parts.length; k++) {
    const part = parts[k];
    const n = part.count ?? part.value.length;
    if (!part.added && !part.removed) {
      for (let j = 0; j < n; j++) if (a[ai + j].text !== b[bi + j].text) out.changed.push({ before: a[ai + j].text, after: b[bi + j].text });
      ai += n;
      bi += n;
    } else if (part.removed) {
      const next = parts[k + 1];
      const removed = a.slice(ai, ai + n);
      ai += n;
      if (next?.added) {
        const added = b.slice(bi, bi + (next.count ?? next.value.length));
        bi += added.length;
        k++;
        // the same place on both sides: a renamed person, not one gone and another new
        const pairs = Math.min(removed.length, added.length);
        for (let j = 0; j < removed.length; j++) {
          if (j < pairs && removed[j].where === added[j].where) out.changed.push({ before: removed[j].text, after: added[j].text });
          else out.removed.push(removed[j].text);
        }
        for (let j = 0; j < added.length; j++) if (!(j < pairs && removed[j].where === added[j].where)) out.added.push(added[j].text);
      } else out.removed.push(...removed.map((r) => r.text));
    } else {
      out.added.push(...b.slice(bi, bi + n).map((x) => x.text));
      bi += n;
    }
  }
  // the same person, same parent, taken out in one place and put back in another: moved among the siblings
  for (const r of [...out.removed]) {
    const j = out.added.indexOf(r);
    if (j < 0) continue;
    out.added.splice(j, 1);
    out.removed.splice(out.removed.indexOf(r), 1);
    out.moved.push(r);
  }
  const now = new Set(addresses(path, after));
  out.gone = addresses(path, before).filter((x) => !now.has(x));
  return out;
}

/** Lines a house draft changes outside its description and its tree (none, from the tree editor): `- old` / `+ new`. */
export function outsideTree(before: string, after: string): string[] {
  return diffLines(houseSkeleton(before), houseSkeleton(after))
    .filter((d) => d.added || d.removed)
    .flatMap((d) => d.value.split("\n").filter((l) => l.trim()).map((l) => `${d.added ? "+" : "-"} ${l}`));
}

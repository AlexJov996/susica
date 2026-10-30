import { diffWordsWithSpace } from "diff";
import type { Fields } from "./file";
import type { Spec } from "./schema";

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

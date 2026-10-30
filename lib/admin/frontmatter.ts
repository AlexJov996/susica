import { parse, stringify } from "yaml";
import { TABLE_KEYS, type Spec } from "./schema";

/**
 * Form values written back into a wiki file's frontmatter, touching only what changed: a changed key's own lines,
 * a changed list item's own line. Flow style stays flow, block stays block; unchanged items keep their bytes.
 */

const FRONT = /^---\n([\s\S]*?)\n---\n/;

/**
 * A value as one line of YAML flow, in the wiki's own spacing: `[a, b]`, `{ k: v, k2: v2 }`. Scalars are quoted
 * by the yaml library as it would inside a flow list (so a comma or a bracket in a name gets quotes).
 */
function flow(v: unknown): string {
  if (Array.isArray(v)) return `[${v.map(flow).join(", ")}]`;
  if (v && typeof v === "object") return `{ ${Object.entries(v).map(([k, x]) => `${k}: ${flow(x)}`).join(", ")} }`;
  // YAML 1.1 quoting: the site reads with js-yaml, which takes 12:30, 2000-02-18, 1_000, yes as numbers, dates, booleans
  return stringify([v], { collectionStyle: "flow", lineWidth: 0, version: "1.1" }).trim().replace(/^\[\s?/, "").replace(/\s?\]$/, "");
}
const same = (a: unknown, b: unknown) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);
const empty = (v: unknown) => v === null || v === undefined || v === "" || (Array.isArray(v) && v.length === 0);

/** The lines a top-level key occupies: its line and the indented or list lines under it. */
function range(front: string[], key: string): [number, number] | null {
  const i = front.findIndex((l) => l.startsWith(`${key}:`));
  if (i < 0) return null;
  let j = i + 1;
  while (j < front.length && /^(\s|- )/.test(front[j])) j++;
  return [i, j];
}

function replace(front: string[], key: string, lines: string[] | null): string[] {
  const r = range(front, key);
  if (!r) return lines ? [...front, ...lines] : front;
  return [...front.slice(0, r[0]), ...(lines ?? []), ...front.slice(r[1])];
}

/** A scalar or a whole list/map on one line: `key: value`. */
const oneLine = (key: string, value: unknown) => [`${key}: ${flow(value)}`];

/** A list written in the style the file already uses for it (flow when absent). */
function listLines(front: string[], key: string, value: unknown[]): string[] {
  const r = range(front, key);
  const block = r && r[1] - r[0] > 1;
  if (!block) return oneLine(key, value);
  return [`${key}:`, ...value.map((v) => `  - ${flow(v)}`)];
}

/** A list of records: each unchanged item keeps its own line, a new or changed item gets a fresh flow line. */
function recordLines(front: string[], key: string, old: unknown[], value: unknown[]): string[] {
  const r = range(front, key);
  const itemLines = r ? front.slice(r[0] + 1, r[1]) : [];
  // only when every old item is one line can lines be matched to items
  const oneLiners = itemLines.length === old.length && itemLines.every((l) => /^\s*- /.test(l));
  const pool = oneLiners ? old.map((o, i) => ({ json: JSON.stringify(o), line: itemLines[i] })) : [];
  const indent = itemLines[0]?.match(/^(\s*)- /)?.[1] ?? "  ";
  const lines = value.map((v) => {
    const k = pool.findIndex((p) => p.json === JSON.stringify(v));
    if (k >= 0) return pool.splice(k, 1)[0].line;
    return `${indent}- ${flow(v)}`;
  });
  return [`${key}:`, ...lines];
}

function writeKey(front: string[], spec: Pick<Spec, "key" | "label" | "required" | "kind" | "defaultOn">, key: string, old: unknown, value: unknown): string[] {
  if (same(old, value) || (empty(old) && empty(value))) return front;
  // a yes/no that is on by default stays absent while it is on
  if (spec.defaultOn && old === undefined && value === true) return front;
  if (empty(value)) {
    if (spec.required) throw new Error(`„${spec.label}“ не може остати празно.`);
    return replace(front, key, null);
  }
  if (spec.kind === "records" || key === "rows" || key === "columns") return replace(front, key, recordLines(front, key, Array.isArray(old) ? old : [], value as unknown[]));
  if (Array.isArray(value) && spec.kind === "list") return replace(front, key, listLines(front, key, value));
  return replace(front, key, oneLine(key, value));
}

export function writeValues(raw: string, specs: Spec[], values: Record<string, unknown>): string {
  const m = FRONT.exec(raw);
  if (!m) throw new Error("the file has no frontmatter");
  const data = (parse(m[1]) ?? {}) as Record<string, unknown>;
  let front = m[1].split("\n");
  for (const s of specs) {
    if (!(s.key in values)) continue;
    if (s.kind === "table") {
      const table = (values.table ?? {}) as Record<string, unknown>;
      for (const k of TABLE_KEYS) {
        const required = k === "columns" || k === "rows";
        const kind = k === "notes" || k === "istaknuto" ? "list" : "text";
        front = writeKey(front, { key: k, label: k === "rows" ? "Редови" : k === "columns" ? "Колоне" : k, required, kind } as Spec, k, data[k], table[k]);
      }
    } else {
      front = writeKey(front, s, s.key, data[s.key], values[s.key]);
    }
  }
  const out = front.join("\n");
  return out === m[1] ? raw : `---\n${out}\n---\n${raw.slice(m[0].length)}`;
}

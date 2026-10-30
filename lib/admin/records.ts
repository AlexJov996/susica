import type { Spec } from "./schema";

/** A new, empty record for a records spec: every field present and blank, so the form shows them all. */
export function addRecord<T>(list: T[], spec: Spec): (T | Record<string, string>)[] {
  const fields = spec.kind === "records" ? spec.fields : [];
  return [...list, Object.fromEntries(fields.map((f) => [f.key, ""]))];
}

/** The list with item `i` moved one place (`dir` -1 up, +1 down); at an end it stays. */
export function moveItem<T>(list: T[], i: number, dir: -1 | 1): T[] {
  const j = i + dir;
  if (j < 0 || j >= list.length) return list;
  const out = [...list];
  [out[i], out[j]] = [out[j], out[i]];
  return out;
}

export function removeItem<T>(list: T[], i: number): T[] {
  return list.filter((_, k) => k !== i);
}

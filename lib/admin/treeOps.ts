/**
 * The tree editor's moves on the flat list of people (lib/admin/tree.ts): pure, each returns a new list.
 * A person always moves with everyone under them.
 */
import type { TreePerson } from "./tree";

/** Index just past the person's subtree. */
export function subtreeEnd(list: TreePerson[], i: number): number {
  let j = i + 1;
  while (j < list.length && list[j].depth > list[i].depth) j++;
  return j;
}

export function parentOf(list: TreePerson[], i: number): number | null {
  for (let j = i - 1; j >= 0; j--) if (list[j].depth < list[i].depth) return j;
  return null;
}

const shift = (people: TreePerson[], by: number) => people.map((p) => ({ ...p, depth: p.depth + by }));

/** The previous and the next sibling's index, or null. */
function siblings(list: TreePerson[], i: number): { prev: number | null; next: number | null } {
  const d = list[i].depth;
  let prev: number | null = null;
  for (let j = i - 1; j >= 0 && list[j].depth >= d; j--) if (list[j].depth === d) {
    prev = j;
    break;
  }
  const end = subtreeEnd(list, i);
  return { prev, next: end < list.length && list[end].depth === d ? end : null };
}

export function addChild(list: TreePerson[], i: number, person: TreePerson): TreePerson[] {
  const end = subtreeEnd(list, i);
  return [...list.slice(0, end), { ...person, depth: list[i].depth + 1 }, ...list.slice(end)];
}

export function addRoot(list: TreePerson[], person: TreePerson): TreePerson[] {
  return [...list, { ...person, depth: 0 }];
}

export function moveUp(list: TreePerson[], i: number): TreePerson[] {
  const { prev } = siblings(list, i);
  if (prev === null) return list;
  const end = subtreeEnd(list, i);
  return [...list.slice(0, prev), ...list.slice(i, end), ...list.slice(prev, i), ...list.slice(end)];
}

export function moveDown(list: TreePerson[], i: number): TreePerson[] {
  const { next } = siblings(list, i);
  return next === null ? list : moveUp(list, next);
}

export function indent(list: TreePerson[], i: number): TreePerson[] {
  const { prev } = siblings(list, i);
  if (prev === null) return list;
  const end = subtreeEnd(list, i);
  // the sibling above's subtree ends right before i, so the person stays in place one level deeper
  return [...list.slice(0, i), ...shift(list.slice(i, end), 1), ...list.slice(end)];
}

export function outdent(list: TreePerson[], i: number): TreePerson[] {
  const parent = parentOf(list, i);
  if (parent === null) return list;
  const end = subtreeEnd(list, i);
  const moved = shift(list.slice(i, end), -1);
  const rest = [...list.slice(0, i), ...list.slice(end)];
  const at = subtreeEnd(rest, parent);
  return [...rest.slice(0, at), ...moved, ...rest.slice(at)];
}

export function remove(list: TreePerson[], i: number): TreePerson[] {
  return [...list.slice(0, i), ...list.slice(subtreeEnd(list, i))];
}

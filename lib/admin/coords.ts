/** Positions on the atar sketch, in percent of its width and height (the `coords` of a place). */
import type { Spec } from "./schema";

export type Point = [number, number];

const clamp = (v: number) => Math.min(100, Math.max(0, Math.round(v * 10) / 10));

/** Where a click or touch at (x, y) on the screen falls on the sketch drawn in `rect`. */
export function pointAt(x: number, y: number, rect: { left: number; top: number; width: number; height: number }): Point {
  return [clamp(((x - rect.left) / rect.width) * 100), clamp(((y - rect.top) / rect.height) * 100)];
}

/** A point moved by an arrow key: half a percent each press. */
export function nudge(p: Point, dx: number, dy: number): Point {
  return [clamp(p[0] + dx / 2), clamp(p[1] + dy / 2)];
}

const isPoint = (v: unknown): v is Point => Array.isArray(v) && v.length === 2 && v.every((x) => typeof x === "number");

/** A draft's move of its place on the sketch, for the owner's review; null when the file has no position or it did not move. */
export function coordsChange(specs: Spec[], before: Record<string, unknown>, after: Record<string, unknown>): { before: Point; after: Point } | null {
  const s = specs.find((x) => x.kind === "coords");
  if (!s) return null;
  const a = before[s.key];
  const b = after[s.key];
  if (!isPoint(a) || !isPoint(b) || (a[0] === b[0] && a[1] === b[1])) return null;
  return { before: a, after: b };
}

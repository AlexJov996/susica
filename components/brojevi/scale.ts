import type { Tabela } from "@/lib/content/types";

/** A cell as a number, or null when the book gives none. */
export const num = (v: string | number | null | undefined): number | null => (typeof v === "number" && Number.isFinite(v) ? v : null);

export const label = (t: Tabela, key: string) => t.columns.find((c) => c.key === key)?.label ?? key;

/** A round axis top a little above the largest value: 757 → 800, 36 → 40. */
export function niceMax(max: number): number {
  if (max <= 0) return 1;
  const step = 10 ** Math.floor(Math.log10(max));
  return Math.ceil((max * 1.05) / (step / 2)) * (step / 2);
}

export const SERIES = ["chart-s1", "chart-s2"] as const;

/** A horizontal bar from the baseline x0 to x1, square at the baseline, 4px round at its data end. */
export function barPath(x0: number, x1: number, y: number, h: number): string {
  const w = x1 - x0;
  if (Math.abs(w) < 0.5) return "";
  const dir = Math.sign(w);
  const r = Math.min(4, Math.abs(w), h / 2);
  const e = x1 - dir * r;
  const sweep = dir > 0 ? 1 : 0;
  return `M${x0},${y}H${e}A${r},${r} 0 0 ${sweep} ${x1},${y + r}V${y + h - r}A${r},${r} 0 0 ${sweep} ${e},${y + h}H${x0}Z`;
}

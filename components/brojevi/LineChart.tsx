import type { Tabela } from "@/lib/content/types";
import { label, niceMax, num } from "./scale";

const W = 400;
const H = 240;
const PAD = { l: 18, r: 22, t: 30, b: 36 };
/** Closer than this (in viewBox units) and a label would run into its neighbour. */
const MIN_GAP = 34;

/**
 * One series over the years. Only values the table gives are drawn: the line breaks across a missing value and the
 * axis starts at the first year that has one. Every point carries its value (the series is short) and a hover title.
 */
export function LineChart({ table }: { table: Tabela }) {
  const { x, y } = table.chart!;
  const key = y[0];
  const pts = table.rows.map((r) => ({ x: num(r[x]), v: num(r[key]) }));
  const valued = pts.filter((p): p is { x: number; v: number } => p.x !== null && p.v !== null);
  if (valued.length === 0) return null;
  const x0 = valued[0].x;
  const x1 = valued[valued.length - 1].x;
  const top = niceMax(Math.max(...valued.map((p) => p.v)));
  const sx = (v: number) => PAD.l + (x1 === x0 ? 0.5 : (v - x0) / (x1 - x0)) * (W - PAD.l - PAD.r);
  const sy = (v: number) => PAD.t + (1 - v / top) * (H - PAD.t - PAD.b);
  // a new segment after every missing value inside the drawn range
  let d = "";
  let pen = false;
  for (const p of pts) {
    if (p.x === null || p.x < x0 || p.x > x1) continue;
    if (p.v === null) {
      pen = false;
      continue;
    }
    d += `${pen ? "L" : "M"}${sx(p.x).toFixed(1)},${sy(p.v).toFixed(1)}`;
    pen = true;
  }
  const lo = valued.reduce((a, b) => (b.v < a.v ? b : a));
  const hi = valued.reduce((a, b) => (b.v > a.v ? b : a));
  // label a point only when it clears the last labelled one; on a collision the last point and the highlighted
  // years (istaknuto) win over their neighbour, whose value stays in the hover title and the table
  const prefer = new Set(table.istaknuto ?? []);
  const shown: { x: number; px: number }[] = [];
  valued.forEach((p, i) => {
    const px = sx(p.x);
    const prev = shown[shown.length - 1];
    if (!prev || px - prev.px >= MIN_GAP) shown.push({ x: p.x, px });
    else if (i === valued.length - 1 || (prefer.has(p.x) && !prefer.has(prev.x))) shown[shown.length - 1] = { x: p.x, px };
  });
  const labelled = new Set(shown.map((s) => s.x));
  const aria = `${table.title}: ${label(table, key).toLowerCase()} од ${lo.v} (${lo.x}) до ${hi.v} (${hi.x})`;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={aria} className="chart">
      <line x1={PAD.l} x2={W - PAD.r} y1={sy(0)} y2={sy(0)} className="chart-axis" />
      <path d={d} className="chart-line chart-s1" fill="none" />
      {valued.map((p) => (
        <g key={p.x}>
          <circle cx={sx(p.x)} cy={sy(p.v)} r={4.5} className="chart-dot chart-s1">
            <title>{`${p.x}: ${p.v}`}</title>
          </circle>
          {labelled.has(p.x) && (
            <>
              <text x={sx(p.x)} y={sy(p.v) - 12} textAnchor="middle" className="chart-value">
                {p.v}
              </text>
              <text x={sx(p.x)} y={H - PAD.b + 22} textAnchor="middle" className="chart-tick">
                {p.x}
              </text>
            </>
          )}
        </g>
      ))}
    </svg>
  );
}

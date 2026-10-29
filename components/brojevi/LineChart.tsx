import type { Tabela } from "@/lib/content/types";
import { label, niceMax, num } from "./scale";

const W = 640;
const H = 300;
const PAD = { l: 16, r: 28, t: 32, b: 40 };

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
  const aria = `${table.title}: ${label(table, key).toLowerCase()} од ${lo.v} (${lo.x}) до ${hi.v} (${hi.x})`;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={aria} className="chart">
      <line x1={PAD.l} x2={W - PAD.r} y1={sy(0)} y2={sy(0)} className="chart-axis" />
      <path d={d} className="chart-line chart-s1" fill="none" />
      {valued.map((p) => (
        <g key={p.x}>
          <circle cx={sx(p.x)} cy={sy(p.v)} r={5} className="chart-dot chart-s1">
            <title>{`${p.x}: ${p.v}`}</title>
          </circle>
          <text x={sx(p.x)} y={sy(p.v) - 12} textAnchor="middle" className="chart-value">
            {p.v}
          </text>
          <text x={sx(p.x)} y={H - PAD.b + 22} textAnchor="middle" className="chart-tick">
            {p.x}
          </text>
        </g>
      ))}
    </svg>
  );
}

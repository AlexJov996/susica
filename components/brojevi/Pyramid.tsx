import type { Tabela } from "@/lib/content/types";
import { Legend } from "./Legend";
import { barPath, label, niceMax, num, SERIES } from "./scale";

const W = 640;
const MID = 64;
const BAR = 14;
const ROW = 18;

/** Two series back to back on one scale (the first to the left), groups top-down as the table gives them. */
export function Pyramid({ table }: { table: Tabela }) {
  const { x, y } = table.chart!;
  const [a, b] = y;
  const top = niceMax(Math.max(...table.rows.flatMap((r) => [num(r[a]) ?? 0, num(r[b]) ?? 0])));
  const cx = W / 2;
  const half = W / 2 - MID / 2 - 36;
  const len = (v: number) => (v / top) * half;
  const H = table.rows.length * ROW;
  const aria = `${table.title}: ${label(table, a)} лево, ${label(table, b)} десно, по групама од ${table.rows[0][x]} до ${table.rows[table.rows.length - 1][x]}`;
  return (
    <figure className="m-0">
      <Legend names={[label(table, a), label(table, b)]} />
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={aria} className="chart">
        {table.rows.map((r, i) => {
          const va = num(r[a]);
          const vb = num(r[b]);
          const by = i * ROW + (ROW - BAR) / 2;
          return (
            <g key={String(r[x])}>
              <text x={cx} y={by + BAR - 2} textAnchor="middle" className="chart-tick">
                {String(r[x])}
              </text>
              <path className="bar-left" d={va ? barPath(cx - MID / 2, cx - MID / 2 - len(va), by, BAR) : ""} data-series={SERIES[0]}>
                <title>{`${r[x]}, ${label(table, a)}: ${va ?? "—"}`}</title>
              </path>
              <path className="bar-right" d={vb ? barPath(cx + MID / 2, cx + MID / 2 + len(vb), by, BAR) : ""} data-series={SERIES[1]}>
                <title>{`${r[x]}, ${label(table, b)}: ${vb ?? "—"}`}</title>
              </path>
              <text x={cx - MID / 2 - len(va ?? 0) - 6} y={by + BAR - 2} textAnchor="end" className="chart-value">
                {va ?? "—"}
              </text>
              <text x={cx + MID / 2 + len(vb ?? 0) + 6} y={by + BAR - 2} className="chart-value">
                {vb ?? "—"}
              </text>
            </g>
          );
        })}
      </svg>
    </figure>
  );
}

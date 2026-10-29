import type { Tabela } from "@/lib/content/types";
import { Legend } from "./Legend";
import { barPath, label, niceMax, num, SERIES } from "./scale";

const W = 420;
const LABEL = 118;
/** Longer names than this go above their bars: right-aligned to a fixed column they would leave the screen. */
const LONG = 16;
const ABOVE = 22;
const BAR = 18;
const GAP = 2;
const ROW_GAP = 14;

/** Horizontal bars in the table's order, one per series in each row, the value at the bar's end. */
export function BarChart({ table }: { table: Tabela }) {
  const { x, y } = table.chart!;
  const values = table.rows.flatMap((r) => y.map((k) => num(r[k]) ?? 0));
  const top = niceMax(Math.max(...values));
  const above = table.rows.some((r) => String(r[x]).length > LONG);
  const left = above ? 0 : LABEL;
  const sx = (v: number) => left + (v / top) * (W - left - 40);
  const bars = y.length * BAR + (y.length - 1) * GAP;
  const rowH = bars + (above ? ABOVE : 0);
  const H = table.rows.length * (rowH + ROW_GAP);
  const names = y.map((k) => label(table, k));
  const aria = `${table.title}: ${table.rows.map((r) => `${r[x]} ${y.map((k) => r[k] ?? "—").join("/")}`).join(", ")}`;
  return (
    <figure className="m-0">
      <Legend names={names} />
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={aria} className="chart">
        {table.rows.map((r, i) => {
          const y0 = i * (rowH + ROW_GAP);
          return (
            <g key={String(r[x])}>
              {above ? (
                <text x={0} y={y0 + 15} className="chart-tick">
                  {String(r[x])}
                </text>
              ) : (
                <text x={LABEL - 10} y={y0 + rowH / 2 + 5} textAnchor="end" className="chart-tick">
                  {String(r[x])}
                </text>
              )}
              {y.map((k, j) => {
                const v = num(r[k]);
                const by = y0 + (above ? ABOVE : 0) + j * (BAR + GAP);
                return (
                  <g key={k}>
                    {v !== null && v > 0 && (
                      <path d={barPath(left, sx(v), by, BAR)} className={`chart-bar ${SERIES[j]}`}>
                        <title>{`${r[x]}, ${names[j]}: ${v}`}</title>
                      </path>
                    )}
                    <text x={sx(v ?? 0) + 6} y={by + BAR / 2 + 5} className="chart-value">
                      {v ?? "—"}
                    </text>
                  </g>
                );
              })}
            </g>
          );
        })}
      </svg>
    </figure>
  );
}

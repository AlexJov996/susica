/** Number tables (`wiki/brojevi/`) as a grid of text cells, and back. A cell left as it was keeps its value. */

export type Column = { key: string; label: string; num?: boolean };
export type Cell = string | number | null;
export type Table = { columns: Column[]; rows: Record<string, Cell>[]; total?: Record<string, Cell>; chart?: { kind: string; x: string; y: string[] }; notes?: string[]; istaknuto?: number[] };

/** A cell as the admin types it: a numeric column takes 1234, „1.234“, „1 234“, „12,5“; empty is null. */
export function parseCell(input: string, num: boolean | undefined): Cell {
  const s = input.trim();
  if (!s) return null;
  if (!num) return s;
  const plain = s.replace(/[\s  ]/g, "");
  // dots between groups of three digits are thousands (book notation); a comma is the decimal mark
  const n = Number((/^-?\d{1,3}(\.\d{3})+(,\d+)?$/.test(plain) ? plain.replace(/\./g, "") : plain).replace(",", "."));
  if (!Number.isFinite(n)) throw new Error(`„${s}“ није број. Упишите само број (нпр. 1234 или 12,5), или оставите празно.`);
  return n;
}

/** A value as the grid shows it: decimals with a comma, empty for null. */
export function cellText(v: unknown): string {
  if (v === null || v === undefined) return "";
  if (typeof v === "number" && !Number.isInteger(v)) return String(v).replace(".", ",");
  return String(v);
}

export function toGrid(t: Table): string[][] {
  return t.rows.map((r) => t.columns.map((c) => cellText(r[c.key])));
}

/** The rows from the grid: an untouched cell keeps its original value (and type), an empty one that was absent stays absent. */
export function fromGrid(grid: string[][], t: Table): Table {
  const rows = grid.map((cells, i) => {
    const orig = t.rows[i] ?? {};
    const row: Record<string, Cell> = {};
    t.columns.forEach((c, k) => {
      const text = cells[k] ?? "";
      if (c.key in orig && cellText(orig[c.key]) === text) row[c.key] = orig[c.key];
      else if (!(c.key in orig) && !text) return;
      else row[c.key] = parseCell(text, c.num);
    });
    return row;
  });
  return { ...t, rows };
}

/** The table without a column: gone from the columns, every row, the total and the chart (no x left: no chart). */
export function removeColumn(t: Table, key: string): Table {
  const drop = (r: Record<string, Cell>) => Object.fromEntries(Object.entries(r).filter(([k]) => k !== key));
  const out: Table = { ...t, columns: t.columns.filter((c) => c.key !== key), rows: t.rows.map(drop) };
  if (t.total) out.total = drop(t.total);
  if (t.chart) {
    const y = t.chart.y.filter((k) => k !== key);
    if (t.chart.x === key || !y.length) delete out.chart;
    else out.chart = { ...t.chart, y };
  }
  return out;
}

/**
 * The grid as a table even while some cells are wrong: a bad cell keeps the value it had, and its message is
 * returned by position („row:column“) so the grid can mark it; every good edit still gets through.
 */
export function fromGridLenient(grid: string[][], t: Table): { table: Table; errors: Record<string, string> } {
  const errors: Record<string, string> = {};
  const rows = grid.map((cells, i) => {
    const orig = t.rows[i] ?? {};
    const row: Record<string, Cell> = {};
    t.columns.forEach((c, k) => {
      const text = cells[k] ?? "";
      if (c.key in orig && cellText(orig[c.key]) === text) return void (row[c.key] = orig[c.key]);
      if (!(c.key in orig) && !text) return;
      try {
        row[c.key] = parseCell(text, c.num);
      } catch (e) {
        errors[`${i}:${k}`] = (e as Error).message;
        if (c.key in orig) row[c.key] = orig[c.key];
      }
    });
    return row;
  });
  return { table: { ...t, rows }, errors };
}

/** A key no column has yet: kolona1, kolona2, … */
export function nextColumnKey(columns: Column[]): string {
  const taken = new Set(columns.map((c) => c.key));
  let n = 1;
  while (taken.has(`kolona${n}`)) n++;
  return `kolona${n}`;
}
